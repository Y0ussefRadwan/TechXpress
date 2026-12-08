using System;
using System.Collections.Generic;
using System.Text;
using TechXpressBLL.DTOs.Admin;
using System.Threading.Tasks;

namespace TechXpressBLL.Interfaces
{
    public interface IAdminService
    {
        Task<List<CustomerDto>> GetCustomersAsync();
        Task<DashboardStatsDto> GetDashboardStatsAsync();
    }
}
