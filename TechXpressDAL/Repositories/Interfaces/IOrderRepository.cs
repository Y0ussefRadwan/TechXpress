using Microsoft.EntityFrameworkCore.Storage;
using TechXpressDAL.Entities;

namespace TechXpressDAL.Repositories.Interfaces
{
    public interface IOrderRepository
    {
        Task<IDbContextTransaction> BeginTransactionAsync();
        Task AddAsync(Order order);
        Task SaveChangesAsync();
        Task<List<Order>> GetByUserAsync(int userId);
        Task<Order?> GetByIdAsync(int orderId);
        Task<Order?> GetByIdForUpdateAsync(int orderId);

        Task<List<Order>> GetAllAsync();

        Task<List<Order>> SearchAsync(string searchTerm);
    }
}