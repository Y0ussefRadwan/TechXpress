using System;
using System.Collections.Generic;
using System.Text;
using TechXpressBLL.DTOs.Admin;

namespace TechXpressBLL.Interfaces
{
    public interface IAdminService
    {
        Task<DashboardStatsDto> GetDashboardStatsAsync();
    }
}
