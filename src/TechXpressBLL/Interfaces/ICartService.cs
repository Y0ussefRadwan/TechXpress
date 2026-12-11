using TechXpressBLL.DTOs.Cart;
using TechXpressBLL.DTOs.Common;

namespace TechXpressBLL.Interfaces
{
    public interface ICartService
    {
        Task<CartDto> GetCartAsync(int userId);
        Task<ServiceResult> AddAsync(int userId, int productId, int quantity);
        Task<ServiceResult> UpdateQuantityAsync(int userId, int productId, int quantity);
        Task<ServiceResult> RemoveAsync(int userId, int productId);
        Task ClearAsync(int userId);
    }
}