using TechXpressBLL.DTOs.Common;
using TechXpressBLL.DTOs.Orders;

namespace TechXpressBLL.Interfaces
{
    public interface IOrderService
    {
        // customer
        Task<ServiceResult<CheckoutResultDto>> CheckoutAsync(int userId, CheckoutRequestDto request);
        Task<List<OrderDto>> GetMyOrdersAsync(int userId);
        Task<ServiceResult<OrderDto>> GetMyOrderAsync(int userId, int orderId);
        Task<ServiceResult> CancelAsync(int userId, int orderId);

        Task<List<OrderDto>> GetAllOrdersAsync();

        Task<ServiceResult<OrderDto>> GetOrderDetailsAsync(int orderId);

        Task<List<OrderDto>> SearchOrdersAsync(string searchTerm);

        Task<ServiceResult> UpdateOrderStatusAsync(int orderId, string newStatus);

        // admin
        Task<ServiceResult<AdminOrderPageDto>> GetAllAsync(AdminOrderQueryDto query);
        Task<ServiceResult<AdminOrderDto>> GetByIdAsync(int orderId);
        Task<ServiceResult> UpdateStatusAsync(int orderId, string newStatus);
    }
}