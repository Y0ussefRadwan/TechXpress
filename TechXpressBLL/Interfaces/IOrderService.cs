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

        Task<List<OrderDto>> GetAllOrdersAsync();

        Task<ServiceResult<OrderDto>> GetOrderDetailsAsync(int orderId);

        Task<List<OrderDto>> SearchOrdersAsync(string searchTerm);

        Task<ServiceResult> UpdateOrderStatusAsync(int orderId, string newStatus);

    }
}