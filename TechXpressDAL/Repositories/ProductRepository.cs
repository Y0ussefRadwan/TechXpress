using Microsoft.EntityFrameworkCore;
using TechXpressDAL.Data;
using TechXpressDAL.Entities;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressDAL.Repositories
{
    public class ProductRepository : IProductRepository
    {
        private readonly TechXpressDbContext _db;

        public ProductRepository(TechXpressDbContext db) => _db = db;

        // Builds the filtered query. Brands/price are optional so facets can ignore them.
        private IQueryable<Product> ApplyFilter(ProductFilter f, bool applyBrands = true, bool applyPrice = true)
        {
            IQueryable<Product> q = _db.Products.AsNoTracking();

            if (!f.IncludeInactive)
                q = q.Where(p => p.IsActive);

            if (f.CategoryId.HasValue)
            {
                var categoryId = f.CategoryId.Value;
                q = q.Where(p => p.CategoryId == categoryId);
            }

            if (!string.IsNullOrWhiteSpace(f.Search))
            {
                var term = f.Search.Trim();
                q = q.Where(p => p.Name.Contains(term) || p.Brand.Contains(term) || p.Category.Name.Contains(term));
            }

            if (applyBrands && f.Brands.Count > 0)
            {
                var brands = f.Brands.ToList();
                q = q.Where(p => brands.Contains(p.Brand));
            }

            if (applyPrice)
            {
                if (f.MinPrice.HasValue)
                {
                    var min = f.MinPrice.Value;
                    q = q.Where(p => p.Price >= min);
                }

                if (f.MaxPrice.HasValue)
                {
                    var max = f.MaxPrice.Value;
                    q = q.Where(p => p.Price <= max);
                }
            }

            if (f.InStockOnly)
                q = q.Where(p => p.StockQuantity > 0);

            return q;
        }

        public async Task<(List<Product> Items, int TotalCount)> SearchAsync(ProductFilter filter)
        {
            var query = ApplyFilter(filter);
            var total = await query.CountAsync();

            // ThenBy Id keeps pagination stable when many rows share the same sort value.
            IOrderedQueryable<Product> ordered = filter.Sort switch
            {
                ProductSort.PriceAsc => query.OrderBy(p => p.Price).ThenBy(p => p.Id),
                ProductSort.PriceDesc => query.OrderByDescending(p => p.Price).ThenBy(p => p.Id),
                ProductSort.Name => query.OrderBy(p => p.Name).ThenBy(p => p.Id),
                _ => query.OrderByDescending(p => p.CreatedAt).ThenByDescending(p => p.Id)
            };

            var items = await ordered
                .Include(p => p.Category)
                .Skip((filter.Page - 1) * filter.PageSize)
                .Take(filter.PageSize)
                .ToListAsync();

            return (items, total);
        }

        public Task<List<BrandCount>> GetBrandCountsAsync(ProductFilter filter) =>
            ApplyFilter(filter, applyBrands: false, applyPrice: false)
                .GroupBy(p => p.Brand)
                .Select(g => new BrandCount(g.Key, g.Count()))
                .OrderBy(b => b.Brand)
                .ToListAsync();

        public async Task<decimal> GetMaxPriceAsync(ProductFilter filter)
        {
            var max = await ApplyFilter(filter, applyBrands: false, applyPrice: false)
                .Select(p => (decimal?)p.Price)
                .MaxAsync();

            return max ?? 0m;
        }

        public Task<Product?> GetByIdAsync(int id, bool includeInactive = false, bool track = false)
        {
            IQueryable<Product> q = track ? _db.Products : _db.Products.AsNoTracking();
            q = q.Include(p => p.Category);

            if (!includeInactive)
                q = q.Where(p => p.IsActive);

            return q.FirstOrDefaultAsync(p => p.Id == id);
        }

        public Task<List<Product>> GetByIdsAsync(IReadOnlyCollection<int> ids)
        {
            var list = ids.ToList();

            return _db.Products
                .AsNoTracking()
                .Include(p => p.Category)
                .Where(p => p.IsActive && list.Contains(p.Id))
                .ToListAsync();
        }

        public async Task<StockUpdateResult> TryDecreaseStockAsync(IReadOnlyCollection<StockChange> changes)
        {
            // If the caller (e.g. the order service) already opened a transaction, join it.
            // Otherwise own a transaction so a partial decrease is never kept.
            var ownsTransaction = _db.Database.CurrentTransaction is null;
            var tx = ownsTransaction ? await _db.Database.BeginTransactionAsync() : null;

            try
            {
                foreach (var change in changes)
                {
                    var id = change.ProductId;
                    var qty = change.Quantity;

                    var affected = await _db.Products
                        .Where(p => p.Id == id && p.IsActive && p.StockQuantity >= qty)
                        .ExecuteUpdateAsync(s => s.SetProperty(p => p.StockQuantity, p => p.StockQuantity - qty));

                    if (affected == 0)
                    {
                        if (tx is not null) await tx.RollbackAsync();
                        return new StockUpdateResult(false, id);
                    }
                }

                if (tx is not null) await tx.CommitAsync();
                return new StockUpdateResult(true);
            }
            catch
            {
                if (tx is not null) await tx.RollbackAsync();
                throw;
            }
            finally
            {
                if (tx is not null) await tx.DisposeAsync();
            }
        }

        public async Task<StockUpdateResult> IncreaseStockAsync(IReadOnlyCollection<StockChange> changes)
        {
            var ownsTransaction = _db.Database.CurrentTransaction is null;
            var tx = ownsTransaction ? await _db.Database.BeginTransactionAsync() : null;

            try
            {
                foreach (var change in changes)
                {
                    var id = change.ProductId;
                    var qty = change.Quantity;

                    // Allowed even for deactivated products (e.g. cancelling an old order).
                    var affected = await _db.Products
                        .Where(p => p.Id == id)
                        .ExecuteUpdateAsync(s => s.SetProperty(p => p.StockQuantity, p => p.StockQuantity + qty));

                    if (affected == 0)
                    {
                        if (tx is not null) await tx.RollbackAsync();
                        return new StockUpdateResult(false, id);
                    }
                }

                if (tx is not null) await tx.CommitAsync();
                return new StockUpdateResult(true);
            }
            catch
            {
                if (tx is not null) await tx.RollbackAsync();
                throw;
            }
            finally
            {
                if (tx is not null) await tx.DisposeAsync();
            }
        }

        public async Task AddAsync(Product product) => await _db.Products.AddAsync(product);

        public Task SaveChangesAsync() => _db.SaveChangesAsync();

        // Admin Dashboard: total active products count.
        public Task<int> GetTotalProductsCountAsync()
        {
            return _db.Products
                .AsNoTracking()
                .CountAsync(p => p.IsActive);
        }

        // Admin Dashboard: products with stock below the specified threshold.
        public Task<List<Product>> GetLowStockProductsAsync(int threshold)
        {
            return _db.Products
                .AsNoTracking()
                .Where(p => p.StockQuantity < threshold && p.IsActive)
                .OrderBy(p => p.StockQuantity)
                .ThenBy(p => p.Name)
                .ToListAsync();
        }
    }
}
