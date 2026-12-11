using TechXpressDAL.Entities;

namespace TechXpressBLL.Interfaces
{
    public interface IPaymentService
    {
        // Simulated payment: card is recorded as Paid, cash as Pending. No real gateway.
        Payment CreateFor(string method, decimal amount);

        // Cash orders are paid when they are delivered.
        void MarkPaidOnDelivery(IEnumerable<Payment> payments);

        // Paid -> Refunded, anything else -> Cancelled.
        void SettleOnCancel(IEnumerable<Payment> payments);

        Task<List<Payment>> GetByOrderAsync(int orderId);
    }
}
