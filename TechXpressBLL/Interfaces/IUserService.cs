
using System.Collections.Generic;
using System.Threading.Tasks;

using TechXpressBLL.DTOs.Auth;
using TechXpressBLL.DTOs.Users;

namespace TechXpressBLL.Interfaces
{
    public interface IUserService
    {
        Task<UserDto?> GetByIdAsync(int id);

        Task<AuthResultDto> UpdateProfileAsync(
            int userId,
            UpdateProfileDto dto);

        Task<IReadOnlyList<UserDto>> GetAllAsync();

        Task<bool> AssignRoleAsync(
            int adminId,
            int userId,
            int roleId);
    }
}
