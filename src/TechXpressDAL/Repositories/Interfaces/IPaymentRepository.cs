using TechXpressDAL.Entities;

namespace TechXpressDAL.Repositories.Interfaces
{
    public interface IPaymentRepository
    {
        // read-only: payments are created and updated through the Order they belong to,
        // inside OrderService's transaction, and saved by IOrderRepository.SaveChangesAsync().
        Task<List<Payment>> GetByOrderIdAsync(int orderId);
    }
}
