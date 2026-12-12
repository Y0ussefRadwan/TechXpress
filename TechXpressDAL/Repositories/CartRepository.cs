using Microsoft.EntityFrameworkCore;
using TechXpressDAL.Data;
using TechXpressDAL.Entities;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressDAL.Repositories
{
    public class CartRepository : ICartRepository
    {
        private readonly TechXpressDbContext _db;
        public CartRepository(TechXpressDbContext db) => _db = db;

        public Task<List<Cart>> GetByUserAsync(int userId) =>
            _db.Set<Cart>().AsNoTracking()
               .Where(c => c.UserId == userId)
               .OrderBy(c => c.AddedAt).ToListAsync();

        public Task<Cart?> GetItemAsync(int userId, int productId) =>
            _db.Set<Cart>().FirstOrDefaultAsync(c => c.UserId == userId && c.ProductId == productId);

        public async Task AddAsync(Cart item) => await _db.Set<Cart>().AddAsync(item);

        public void Remove(Cart item) => _db.Set<Cart>().Remove(item);

        public Task ClearAsync(int userId) =>
            _db.Set<Cart>().Where(c => c.UserId == userId).ExecuteDeleteAsync();

        public Task SaveChangesAsync() => _db.SaveChangesAsync();
    }
}