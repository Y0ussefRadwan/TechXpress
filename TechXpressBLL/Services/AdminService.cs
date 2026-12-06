using System;
using System.Collections.Generic;
using System.Text;
using TechXpressBLL.DTOs.Admin;
using TechXpressBLL.Interfaces;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressBLL.Services
{
    public class AdminService : IAdminService
    {
        private readonly IProductRepository _productRepository;
        public AdminService(IProductRepository productRepository)
        {
            _productRepository = productRepository;
        }
        public async Task<DashboardStatsDto> GetDashboardStatsAsync()
        {
            const int lowStockThreshold = 5;
            var totalProducts = await _productRepository.GetTotalProductsCountAsync();
            var lowStockProducts = await _productRepository.GetLowStockProductsAsync(lowStockThreshold);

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
                TotalUsers = 0,
                TotalOrders = 0,
                TotalSales = 0,

                RecentOrders = new List<RecentOrderDto>()
            };


            return dashboardStats;
        }
    }
}
