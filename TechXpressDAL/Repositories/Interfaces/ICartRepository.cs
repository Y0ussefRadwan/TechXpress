using TechXpressDAL.Entities;

namespace TechXpressDAL.Repositories.Interfaces
{
    public interface ICartRepository
    {
        Task<List<Cart>> GetByUserAsync(int userId);
        Task<Cart?> GetItemAsync(int userId, int productId);
        Task AddAsync(Cart item);
        void Remove(Cart item);
        Task ClearAsync(int userId);
        Task SaveChangesAsync();
    }
}