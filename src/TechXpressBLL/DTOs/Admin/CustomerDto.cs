using System;
using System.Collections.Generic;
using System.Text;
using TechXpressBLL.DTOs.Users;

namespace TechXpressBLL.DTOs.Admin
{
    public class CustomerDto
    {
        public UserDto User { get; set; } = new();
        public int OrderCount { get; set; }
        public decimal TotalSpent { get; set; }
    }
}
