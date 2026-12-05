using TechXpressBLL.DTOs.Common;
using TechXpressBLL.DTOs.Products;
using TechXpressBLL.Interfaces;
using TechXpressDAL.Entities;
using TechXpressDAL.Repositories;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressBLL.Services
{
    public class ProductService : IProductService
    {
        private const int MaxPageSize = 60;

        private readonly IProductRepository _products;
        private readonly ICategoryRepository _categories;

        public ProductService(IProductRepository products, ICategoryRepository categories)
        {
            _products = products;
            _categories = categories;
        }

        public async Task<PagedResult<ProductListDto>> GetPagedAsync(ProductQueryDto query, bool includeInactive = false)
        {
            var filter = ToFilter(query, includeInactive);
            filter.Page = Math.Max(1, query.Page);
            filter.PageSize = Math.Clamp(query.PageSize, 1, MaxPageSize);
            filter.Sort = ParseSort(query.Sort);

            var (items, total) = await _products.SearchAsync(filter);

            return new PagedResult<ProductListDto>
            {
                Items = items.Select(ToListDto).ToList(),
                TotalCount = total,
                Page = filter.Page,
                PageSize = filter.PageSize
            };
        }

        public async Task<ProductFacetsDto> GetFacetsAsync(ProductQueryDto query)
        {
            // Facets describe the pool defined by category + search only (not brand/price/stock),
            // exactly like the current catalog.js "pool" logic.
            var filter = new ProductFilter
            {
                CategoryId = query.CategoryId,
                Search = query.Search
            };

            var brands = await _products.GetBrandCountsAsync(filter);
            var maxPrice = await _products.GetMaxPriceAsync(filter);

            return new ProductFacetsDto
            {
                Brands = brands.Select(b => new BrandCountDto { Brand = b.Brand, Count = b.Count }).ToList(),
                MaxPrice = maxPrice
            };
        }

        public async Task<ServiceResult<ProductDto>> GetByIdAsync(int id, bool includeInactive = false)
        {
            var product = await _products.GetByIdAsync(id, includeInactive);
            return product is null
                ? ServiceResult<ProductDto>.Fail(ServiceError.NotFound, "Product not found.")
                : ServiceResult<ProductDto>.Ok(ToDto(product));
        }

        public async Task<ServiceResult<ProductDto>> CreateAsync(ProductSaveDto dto)
        {
            var error = await ValidateAsync(dto);
            if (error is not null)
                return ServiceResult<ProductDto>.Fail(ServiceError.Validation, error);

            var product = new Product();
            Apply(product, dto);

            await _products.AddAsync(product);
            await _products.SaveChangesAsync();

            var created = await _products.GetByIdAsync(product.Id, includeInactive: true);
            return ServiceResult<ProductDto>.Ok(ToDto(created!));
        }

        public async Task<ServiceResult<ProductDto>> UpdateAsync(int id, ProductSaveDto dto)
        {
            var product = await _products.GetByIdAsync(id, includeInactive: true, track: true);
            if (product is null)
                return ServiceResult<ProductDto>.Fail(ServiceError.NotFound, "Product not found.");

            var error = await ValidateAsync(dto);
            if (error is not null)
                return ServiceResult<ProductDto>.Fail(ServiceError.Validation, error);

            Apply(product, dto);
            await _products.SaveChangesAsync();

            var updated = await _products.GetByIdAsync(id, includeInactive: true);
            return ServiceResult<ProductDto>.Ok(ToDto(updated!));
        }

        // Soft enable/disable. Products are never hard-deleted (future orders will reference them).
        public async Task<ServiceResult> SetActiveAsync(int id, bool isActive)
        {
            var product = await _products.GetByIdAsync(id, includeInactive: true, track: true);
            if (product is null)
                return ServiceResult.Fail(ServiceError.NotFound, "Product not found.");

            product.IsActive = isActive;
            await _products.SaveChangesAsync();
            return ServiceResult.Ok();
        }

        public async Task<List<ProductDto>> GetByIdsAsync(IEnumerable<int> ids)
        {
            var wanted = ids.Where(i => i > 0).Distinct().Take(MaxPageSize).ToList();
            if (wanted.Count == 0) return new List<ProductDto>();

            var found = (await _products.GetByIdsAsync(wanted)).ToDictionary(p => p.Id);
            return wanted.Where(found.ContainsKey).Select(i => ToDto(found[i])).ToList();
        }

        public async Task<ServiceResult> DecreaseStockAsync(IEnumerable<StockChangeDto> changes)
        {
            var merged = MergeStockChanges(changes, out var error);
            if (error is not null) return ServiceResult.Fail(ServiceError.Validation, error);

            var result = await _products.TryDecreaseStockAsync(merged);
            return result.Success
                ? ServiceResult.Ok()
                : ServiceResult.Fail(ServiceError.Conflict,
                    $"Not enough stock for product {result.FailedProductId} (or it is unavailable).");
        }

        public async Task<ServiceResult> IncreaseStockAsync(IEnumerable<StockChangeDto> changes)
        {
            var merged = MergeStockChanges(changes, out var error);
            if (error is not null) return ServiceResult.Fail(ServiceError.Validation, error);

            var result = await _products.IncreaseStockAsync(merged);
            return result.Success
                ? ServiceResult.Ok()
                : ServiceResult.Fail(ServiceError.NotFound, $"Product {result.FailedProductId} was not found.");
        }

        // Validates quantities and merges duplicate product lines (2 lines of product 5 => one line).
        private static List<StockChange> MergeStockChanges(IEnumerable<StockChangeDto>? changes, out string? error)
        {
            error = null;
            var list = changes?.ToList() ?? new List<StockChangeDto>();
            if (list.Count == 0) { error = "No stock changes were provided."; return new(); }
            if (list.Any(c => c.ProductId <= 0 || c.Quantity <= 0)) { error = "Product ids and quantities must be greater than zero."; return new(); }

            return list
                .GroupBy(c => c.ProductId)
                .Select(g => new StockChange(g.Key, g.Sum(c => c.Quantity)))
                .OrderBy(c => c.ProductId)   // fixed order avoids deadlocks between concurrent orders
                .ToList();
        }

        // ---------- helpers ----------

        private async Task<string?> ValidateAsync(ProductSaveDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name)) return "Name is required.";
            if (dto.Name.Trim().Length > 200) return "Name must be 200 characters or fewer.";
            if (string.IsNullOrWhiteSpace(dto.Brand)) return "Brand is required.";
            if (dto.Brand.Trim().Length > 100) return "Brand must be 100 characters or fewer.";
            if (dto.Description is { Length: > 500 }) return "Description must be 500 characters or fewer.";
            if (dto.ImageUrl is { Length: > 500 }) return "Image URL must be 500 characters or fewer.";
            if (dto.Price <= 0) return "Price must be greater than zero.";
            if (dto.Price > 99999999.99m) return "Price is too large.";
            if (dto.StockQuantity < 0) return "Stock quantity cannot be negative.";
            if (!await _categories.ExistsAsync(dto.CategoryId)) return "Category does not exist.";
            return null;
        }

        private static void Apply(Product product, ProductSaveDto dto)
        {
            product.Name = dto.Name.Trim();
            product.Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim();
            product.Price = Math.Round(dto.Price, 2);
            product.StockQuantity = dto.StockQuantity;
            product.Brand = dto.Brand.Trim();
            product.ImageUrl = string.IsNullOrWhiteSpace(dto.ImageUrl) ? null : dto.ImageUrl.Trim();
            product.IsActive = dto.IsActive;
            product.CategoryId = dto.CategoryId;
        }

        private static ProductFilter ToFilter(ProductQueryDto q, bool includeInactive) => new()
        {
            Search = q.Search,
            CategoryId = q.CategoryId,
            Brands = q.Brands?.Where(b => !string.IsNullOrWhiteSpace(b)).ToList() ?? new(),
            MinPrice = q.MinPrice,
            MaxPrice = q.MaxPrice,
            InStockOnly = q.InStockOnly,
            IncludeInactive = includeInactive
        };

        private static ProductSort ParseSort(string? sort) => sort?.Trim().ToLowerInvariant() switch
        {
            "low" => ProductSort.PriceAsc,
            "high" => ProductSort.PriceDesc,
            "name" => ProductSort.Name,
            _ => ProductSort.Newest
        };

        private static ProductListDto ToListDto(Product p) => new()
        {
            Id = p.Id,
            Name = p.Name,
            Brand = p.Brand,
            Price = p.Price,
            StockQuantity = p.StockQuantity,
            ImageUrl = p.ImageUrl,
            IsActive = p.IsActive,
            CategoryId = p.CategoryId,
            CategoryName = p.Category?.Name ?? ""
        };

        private static ProductDto ToDto(Product p) => new()
        {
            Id = p.Id,
            Name = p.Name,
            Description = p.Description,
            Price = p.Price,
            StockQuantity = p.StockQuantity,
            Brand = p.Brand,
            ImageUrl = p.ImageUrl,
            IsActive = p.IsActive,
            CategoryId = p.CategoryId,
            CategoryName = p.Category?.Name ?? "",
            CreatedAt = p.CreatedAt
        };
    }
}
