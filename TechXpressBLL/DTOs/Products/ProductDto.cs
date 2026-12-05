namespace TechXpressBLL.DTOs.Products
{
    public class ProductDto
    {
        public int Id { get; init; }
        public string Name { get; init; } = "";
        public string? Description { get; init; }
        public decimal Price { get; init; }
        public int StockQuantity { get; init; }
        public bool InStock => StockQuantity > 0;
        public string Brand { get; init; } = "";
        public string? ImageUrl { get; init; }
        public bool IsActive { get; init; }
        public int CategoryId { get; init; }
        public string CategoryName { get; init; } = "";
        public DateTime CreatedAt { get; init; }
    }
}
