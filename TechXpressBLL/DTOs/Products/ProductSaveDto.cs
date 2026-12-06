using System.ComponentModel.DataAnnotations;

namespace TechXpressBLL.DTOs.Products
{
    // Used for both Create and Update (admin).
    public class ProductSaveDto
    {
        [Required, StringLength(200)]
        public string Name { get; set; } = "";

        [StringLength(500)]
        public string? Description { get; set; }

        [Range(typeof(decimal), "0.01", "99999999.99")]
        public decimal Price { get; set; }

        [Range(0, int.MaxValue)]
        public int StockQuantity { get; set; }

        [Required, StringLength(100)]
        public string Brand { get; set; } = "";

        [StringLength(500)]
        public string? ImageUrl { get; set; }

        public bool IsActive { get; set; } = true;

        [Range(1, int.MaxValue)]
        public int CategoryId { get; set; }
    }
}
