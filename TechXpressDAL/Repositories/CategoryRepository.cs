using Microsoft.EntityFrameworkCore;
using TechXpressDAL.Data;
using TechXpressDAL.Entities;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressDAL.Repositories
{
    public class CategoryRepository : ICategoryRepository
    {
        private readonly TechXpressDbContext _db;

        public CategoryRepository(TechXpressDbContext db) => _db = db;

        // ProductCount counts active products only (what the storefront shows).
        public Task<List<CategorySummary>> GetAllWithCountsAsync() =>
            _db.Categories
                .AsNoTracking()
                .OrderBy(c => c.Name)
                .Select(c => new CategorySummary(
                    c.Id,
                    c.Name,
                    c.Description,
                    c.Products.Count(p => p.IsActive)))
                .ToListAsync();

        public Task<Category?> GetByIdAsync(int id, bool track = false)
        {
            IQueryable<Category> q = track ? _db.Categories : _db.Categories.AsNoTracking();
            return q.FirstOrDefaultAsync(c => c.Id == id);
        }

        public Task<bool> ExistsAsync(int id) => _db.Categories.AnyAsync(c => c.Id == id);

        public Task<bool> NameExistsAsync(string name, int? excludeId = null) =>
            _db.Categories.AnyAsync(c => c.Name == name && (excludeId == null || c.Id != excludeId));

        // Includes inactive products: they still reference the category through the FK.
        public Task<bool> HasProductsAsync(int id) => _db.Products.AnyAsync(p => p.CategoryId == id);

        public async Task AddAsync(Category category) => await _db.Categories.AddAsync(category);

        public void Remove(Category category) => _db.Categories.Remove(category);

        public Task SaveChangesAsync() => _db.SaveChangesAsync();
    }
}
