namespace TechXpressDAL.Repositories
{
    public enum ProductSort
    {
        Newest = 0,
        PriceAsc = 1,
        PriceDesc = 2,
        Name = 3
    }

    public class ProductFilter
    {
        public string? Search { get; set; }
        public int? CategoryId { get; set; }
        public List<string> Brands { get; set; } = new();
        public decimal? MinPrice { get; set; }
        public decimal? MaxPrice { get; set; }
        public bool InStockOnly { get; set; }
        public bool IncludeInactive { get; set; }
        public ProductSort Sort { get; set; } = ProductSort.Newest;
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 12;
    }

    public record BrandCount(string Brand, int Count);

    public record CategorySummary(int Id, string Name, string? Description, int ProductCount);

    public record StockChange(int ProductId, int Quantity);

    // FailedProductId is set when a decrease could not be applied (missing, inactive or not enough stock).
    public record StockUpdateResult(bool Success, int? FailedProductId = null);
}
