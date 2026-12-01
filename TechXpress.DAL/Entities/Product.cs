using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TechXpress.DAL.Entities
{
    public class Product
    {
        // Primary Key
        public int Id { get; set; }
        
        // Foriegn Key
        public int CategoryId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = null!;
        public decimal price { get; set; }
        public int StockQuantity { get; set; }
        public string ImageUrl { get; set; } = null!;
        public string Brand { get; set; } = null!;
        public bool isActive { get; set; }
        public DateTime CreatedAt { get; set; }

        // Navigation Properties
        public Category Category { get; set; } = null!;

        public ICollection<Cart> Carts { get; set; } = new List<Cart>();

        public ICollection<Wishlist> Wishlists { get; set; } = new List<Wishlist>();

        public ICollection<OrderDetail> OrderDetails { get; set; } = new List<OrderDetail>();
    }
}
