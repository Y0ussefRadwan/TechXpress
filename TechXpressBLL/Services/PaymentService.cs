using TechXpressBLL.Interfaces;
using TechXpressDAL.Entities;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressBLL.Services
{
    public class PaymentService : IPaymentService
    {
        private const string Paid = "Paid";
        private const string Pending = "Pending";
        private const string Refunded = "Refunded";
        private const string Cancelled = "Cancelled";

        private readonly IPaymentRepository _payments;
        public PaymentService(IPaymentRepository payments) => _payments = payments;

        public Payment CreateFor(string method, decimal amount) => new Payment
        {
            PaymentMethod = method,
            Amount = amount,
            Currency = "USD",
            PaymentStatus = method == "card" ? Paid : Pending,
            CreatedAt = DateTime.UtcNow
        };

        public void MarkPaidOnDelivery(IEnumerable<Payment> payments)
        {
            foreach (var payment in payments.Where(p => p.PaymentStatus == Pending))
                payment.PaymentStatus = Paid;
        }

        public void SettleOnCancel(IEnumerable<Payment> payments)
        {
            foreach (var payment in payments)
                payment.PaymentStatus = payment.PaymentStatus == Paid ? Refunded : Cancelled;
        }

        public Task<List<Payment>> GetByOrderAsync(int orderId) => _payments.GetByOrderIdAsync(orderId);
    }
}
