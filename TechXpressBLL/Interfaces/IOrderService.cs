using TechXpressBLL.DTOs.Common;
using TechXpressBLL.DTOs.Orders;

namespace TechXpressBLL.Interfaces
{
    public interface IOrderService
    {
        Task<ServiceResult<CheckoutResultDto>> CheckoutAsync(int userId, CheckoutRequestDto request);
        Task<List<OrderDto>> GetMyOrdersAsync(int userId);
        Task<ServiceResult<OrderDto>> GetMyOrderAsync(int userId, int orderId);
        Task<ServiceResult> CancelAsync(int userId, int orderId);
    }
}