
using Microsoft.EntityFrameworkCore.Storage;
using TechXpressDAL.Entities;

namespace TechXpressDAL.Repositories.Interfaces
{
    public interface IOrderRepository
    {
        Task<IDbContextTransaction> BeginTransactionAsync();

        Task AddAsync(Order order);

        Task SaveChangesAsync();

        // Customer
        Task<List<Order>> GetByUserAsync(int userId);

        Task<Order?> GetByIdAsync(int orderId);

        Task<Order?> GetByIdForUpdateAsync(int orderId);

        // Admin - Get All
        Task<List<Order>> GetAllAsync();

        // Admin - Search (Legacy)
        Task<List<Order>> SearchAsync(string searchTerm);

        // Admin - Search with pagination and filters
        Task<(List<OrderListRow> Rows, int Total)> SearchAsync(
            string? status,
            string? search,
            int page,
            int pageSize);

        // Get Customer
        Task<User?> GetCustomerAsync(int userId);
    }
}
