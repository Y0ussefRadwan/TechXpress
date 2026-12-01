using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TechXpress.DAL.Entities
{
    public class Cart
    {
        // primary key
        public int Id { get; set; }

        // foriegn key
        public int UserID { get; set; }
        public int ProductID { get; set; }
        public DateTime AddedAt { get; set; }
        public int Quantity { get; set; }

        // Navigation Properties
        public Users User { get; set; } = null!;
        public Product Product { get; set; } = null!;
    }
}
