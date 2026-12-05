using System.ComponentModel.DataAnnotations;

namespace TechXpressBLL.DTOs.Categories
{
    public class CategorySaveDto
    {
        [Required, StringLength(100)]
        public string Name { get; set; } = "";

        [StringLength(500)]
        public string? Description { get; set; }
    }
}
