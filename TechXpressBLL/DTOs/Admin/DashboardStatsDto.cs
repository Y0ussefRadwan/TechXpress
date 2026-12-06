using System;
using System.Collections.Generic;
using System.Text;

namespace TechXpressBLL.DTOs.Admin
{
    public class DashboardStatsDto
    {
        // Total number of products
        public int TotalProducts { get; set; }

        // Total number of registered users
        public int TotalUsers { get; set; }

        // Total number of orders
        public int TotalOrders { get; set; }

        // Total sales amount
        public decimal TotalSales { get; set; }

        // Number of products with low stock
        public int LowStockProducts { get; set; }

        public List<LowStockProductDto> LowStockProductsList { get; set; } = new List<LowStockProductDto>();
        public List<RecentOrderDto> RecentOrders { get; set; } = new List<RecentOrderDto>();
    }
}
