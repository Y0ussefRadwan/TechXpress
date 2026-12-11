using System;
using System.Collections.Generic;
using System.Text;
using TechXpressBLL.DTOs.Admin;
using TechXpressBLL.Interfaces;
using TechXpressDAL.Repositories.Interfaces;
using System.Linq;
using TechXpressBLL.DTOs.Users;

namespace TechXpressBLL.Services
{
    public class AdminService : IAdminService
    {
        private readonly IProductRepository _productRepository;
        private readonly IOrderService _orderService;
        private readonly IUserRepository _userRepository;
        public AdminService(IProductRepository productRepository, IOrderService orderService, IUserRepository userRepository)
        {
            _productRepository = productRepository;
            _orderService = orderService;
            _userRepository = userRepository;
        }
        public async Task<DashboardStatsDto> GetDashboardStatsAsync()
        {
            // product statistics
            const int lowStockThreshold = 5;
            var totalProducts = await _productRepository.GetTotalProductsCountAsync();
            var lowStockProducts = await _productRepository.GetLowStockProductsAsync(lowStockThreshold);

            // user statistics
            var totalUsers = await _userRepository.GetAllAsync();
            var totalUsersCount = totalUsers.Count();


            // order statistics

            var orders = await _orderService.GetAllOrdersAsync();
            var totalOrders = orders.Count;
            var totalSales = orders.Where(o => o.Status != "Cancelled")
                .Sum(o => o.Total);

            // recent orders (last 5)
            var recentOrders = orders.OrderByDescending(o => o.OrderDate).Take(5)
                .Select( o => new RecentOrderDto
                {
                    OrderId = o.Id,
                    CustomerName = o.CustomerName,
                    OrderDate = o.OrderDate,
                    TotalAmount = o.Total,
                    Status = o.Status
                }).ToList();


            var dashboardStats = new DashboardStatsDto
            {
                TotalProducts = totalProducts,
                LowStockProducts = lowStockProducts.Count,
                LowStockProductsList = lowStockProducts.Select(p => new LowStockProductDto
                {
                    ProductId = p.Id,
                    ProductName = p.Name,
                    StockQuantity = p.StockQuantity
                }).ToList(),

                // Orders and Users are not implemented yet.
                TotalUsers = totalUsersCount,
                TotalOrders = totalOrders,
                TotalSales = totalSales,
                RecentOrders = recentOrders
            };


            return dashboardStats;
        }

        public async Task<List<CustomerDto>> GetCustomersAsync()
        {
            var users = await _userRepository.GetAllAsync();

            return users
                .Where(u => u.UserRoles.Any(ur =>
                    ur.Role != null &&
                    ur.Role.Name.Equals(
                        "Customer",
                        StringComparison.OrdinalIgnoreCase)))
                .Select(u => new CustomerDto
                {
                    User = UserService.ToDto(u),

                    OrderCount = u.Orders.Count,

                    TotalSpent = u.Orders
                        .Where(o => o.Status != "Cancelled")
                        .Sum(o => o.TotalAmount)
                })
                .ToList();
        }

        
    }
}
