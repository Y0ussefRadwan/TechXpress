using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TechXpress.DAL.Entities
{
    public class Payment
    {
        // primary key
        public int Id { get; set; }

        // foriegn key
        public int OrderId { get; set; }

        public string PaymentMethod { get; set; } = null!;
        public string PaymentStatus { get; set; } = null!;
        public string Currency { get; set; } = null!;
        public decimal Amount { get; set; }
        public string StripePaymentIntentId { get; set; } = null!;
        public DateTime CreatedAt { get; set; }

        // Navigation Property
        public Order Order { get; set; } = null!;
    }
}
