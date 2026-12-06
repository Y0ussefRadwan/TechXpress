using TechXpressDAL.Entities;

namespace TechXpressDAL.Repositories.Interfaces
{
    public interface ICategoryRepository
    {
        Task<List<CategorySummary>> GetAllWithCountsAsync();
        Task<Category?> GetByIdAsync(int id, bool track = false);
        Task<bool> ExistsAsync(int id);
        Task<bool> NameExistsAsync(string name, int? excludeId = null);
        Task<bool> HasProductsAsync(int id);
        Task AddAsync(Category category);
        void Remove(Category category);
        Task SaveChangesAsync();
    }
}
