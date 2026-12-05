namespace TechXpressBLL.DTOs.Categories
{
    public class CategoryDto
    {
        public int Id { get; init; }
        public string Name { get; init; } = "";
        public string? Description { get; init; }
        public int ProductCount { get; init; }
    }
}
