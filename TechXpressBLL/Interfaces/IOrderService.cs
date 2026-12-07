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

        // admin
        Task<ServiceResult<AdminOrderPageDto>> GetAllAsync(AdminOrderQueryDto query);
        Task<ServiceResult<AdminOrderDto>> GetByIdAsync(int orderId);
        Task<ServiceResult> UpdateStatusAsync(int orderId, string newStatus);
    }
}