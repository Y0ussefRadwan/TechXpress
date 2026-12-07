using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using TechXpressDAL.Data;
using TechXpressDAL.Entities;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressDAL.Repositories
{
    public class OrderRepository : IOrderRepository
    {
        private readonly TechXpressDbContext _db;
        public OrderRepository(TechXpressDbContext db) => _db = db;

        public Task<IDbContextTransaction> BeginTransactionAsync() => _db.Database.BeginTransactionAsync();

        public async Task AddAsync(Order order) => await _db.Set<Order>().AddAsync(order);

        public Task SaveChangesAsync() => _db.SaveChangesAsync();

        private IQueryable<Order> WithDetails() =>
            _db.Set<Order>().AsNoTracking()
               .Include(o => o.OrderDetails).ThenInclude(d => d.Product)
               .Include(o => o.Payments);

        public Task<List<Order>> GetByUserAsync(int userId) =>
            WithDetails().Where(o => o.UserId == userId)
                         .OrderByDescending(o => o.OrderDate).ThenByDescending(o => o.Id)
                         .ToListAsync();

        public Task<Order?> GetByIdAsync(int orderId) =>
            WithDetails().FirstOrDefaultAsync(o => o.Id == orderId);

        // Tracked (no AsNoTracking) because the caller changes the order and saves it.
        public Task<Order?> GetByIdForUpdateAsync(int orderId) =>
            _db.Set<Order>()
               .Include(o => o.OrderDetails)
               .Include(o => o.Payments)
               .FirstOrDefaultAsync(o => o.Id == orderId);
    }
}