using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TechXpress.DAL.Entities
{
    public class Order
    {
        // primary key
        public int Id { get; set; }

        // forigen key
        public int UserId { get; set; }
        public DateTime OrderDate { get; set; }
        public decimal TotalAmount { get; set; }
        public string Status { get; set; } = null!;
        public string ShippingCity { get; set; } = null!;
        public string ShippingAddress { get; set;} = null!;
        public string PhoneNumber { get; set; } = null!;

        // Navigation Properties
        public Users User { get; set; } = null!;

        public ICollection<OrderDetail> OrderDetails { get; set; } = new List<OrderDetail>();

        public ICollection<Payment> Payments { get; set; } = new List<Payment>();

    }
}
