using Microsoft.EntityFrameworkCore;
using TechXpressDAL.Data;
using TechXpressDAL.Entities;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressDAL.Repositories
{
    public class PaymentRepository : IPaymentRepository
    {
        private readonly TechXpressDbContext _db;
        public PaymentRepository(TechXpressDbContext db) => _db = db;

        public Task<List<Payment>> GetByOrderIdAsync(int orderId) =>
            _db.Set<Payment>().AsNoTracking()
               .Where(p => p.OrderId == orderId)
               .OrderBy(p => p.Id)
               .ToListAsync();
    }
}
