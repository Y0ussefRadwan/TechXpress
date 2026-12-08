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

        // admin
        Task<(List<OrderListRow> Rows, int Total)> SearchAsync(string? status, string? search, int page, int pageSize);
        Task<User?> GetCustomerAsync(int userId);
    }
}