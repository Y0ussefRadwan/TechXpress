using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TechXpress.DAL.Entities
{
    public class Wishlist
    {
        // composit key
        public int UserId { get; set; }
        public int ProductId { get; set; }

        public DateTime AddedAt { get; set; }

        // Navigation Properties
        public Users User { get; set; } = null!;
        public Product Product { get; set; } = null!;
    }
}
