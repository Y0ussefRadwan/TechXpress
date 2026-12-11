using TechXpressDAL.Entities;

namespace TechXpressDAL.Repositories.Interfaces
{
    public interface IProductRepository
    {
        Task<(List<Product> Items, int TotalCount)> SearchAsync(ProductFilter filter);
        Task<List<BrandCount>> GetBrandCountsAsync(ProductFilter filter);
        Task<decimal> GetMaxPriceAsync(ProductFilter filter);
        Task<Product?> GetByIdAsync(int id, bool includeInactive = false, bool track = false);
        Task<List<Product>> GetByIdsAsync(IReadOnlyCollection<int> ids);

        // Atomic stock changes (single UPDATE ... WHERE StockQuantity >= qty, so two buyers can never oversell).
        // They write directly to the database and do not touch tracked entities.
        Task<StockUpdateResult> TryDecreaseStockAsync(IReadOnlyCollection<StockChange> changes);
        Task<StockUpdateResult> IncreaseStockAsync(IReadOnlyCollection<StockChange> changes);

        Task<int> GetTotalProductsCountAsync();
        Task<List<Product>> GetLowStockProductsAsync(int threshold);

        Task AddAsync(Product product);
        Task SaveChangesAsync();
    }
}
