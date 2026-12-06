namespace TechXpressBLL.DTOs.Products
{
    public class ProductQueryDto
    {
        public string? Search { get; set; }
        public int? CategoryId { get; set; }
        public List<string> Brands { get; set; } = new();
        public decimal? MinPrice { get; set; }
        public decimal? MaxPrice { get; set; }
        public bool InStockOnly { get; set; }

        // "newest" (default) | "low" | "high" | "name"  (same values catalog.js already uses)
        public string? Sort { get; set; }

        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 12;
    }

    public class BrandCountDto
    {
        public string Brand { get; init; } = "";
        public int Count { get; init; }
    }

    // Data the catalog sidebar needs (brand checkboxes + price slider limit).
    public class ProductFacetsDto
    {
        public List<BrandCountDto> Brands { get; init; } = new();
        public decimal MaxPrice { get; init; }
    }
}
