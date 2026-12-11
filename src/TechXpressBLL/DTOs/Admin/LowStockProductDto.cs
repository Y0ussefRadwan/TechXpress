using System;
using System.Collections.Generic;
using System.Text;

namespace TechXpressBLL.DTOs.Admin
{
    public class LowStockProductDto
    {
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public int StockQuantity { get; set; }
    }
}
