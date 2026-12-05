
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

using TechXpressBLL.DTOs.Auth;
using TechXpressBLL.DTOs.Users;
using TechXpressBLL.Interfaces;

using TechXpressDAL.Entities;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressBLL.Services
{
    public class UserService : IUserService
    {
        private const string AdminRole = "Admin";

        private readonly IUserRepository _users;
        private readonly IRoleRepository _roles;

        public UserService(
            IUserRepository users,
            IRoleRepository roles)
        {
            _users = users;
            _roles = roles;
        }

        // Get User By ID
        public async Task<UserDto?> GetByIdAsync(int id)
        {
            var user = await _users.GetByIdAsync(id);

            return user == null ? null : ToDto(user);
        }

        // Update User Profile
        public async Task<AuthResultDto> UpdateProfileAsync(
            int userId,
            UpdateProfileDto dto)
        {
            if (dto == null ||
                string.IsNullOrWhiteSpace(dto.FullName))
            {
                return AuthResultDto.Fail(
                    "يرجى إدخال الاسم بالكامل");
            }

            var user = await _users.GetByIdAsync(userId);

            if (user == null)
                return AuthResultDto.Fail("المستخدم غير موجود");

            user.FullName = dto.FullName.Trim();
            user.PhoneNumber = dto.PhoneNumber?.Trim();
            user.Address = dto.Address?.Trim();
            user.City = dto.City?.Trim();

            await _users.SaveChangesAsync();

            return AuthResultDto.Success(ToDto(user));
        }

        // Get All Users
        public async Task<IReadOnlyList<UserDto>> GetAllAsync()
        {
            var users = await _users.GetAllAsync();

            return users
                .Select(user => ToDto(user))
                .ToList();
        }

        // Assign Role To User (Admin Only)
        public async Task<bool> AssignRoleAsync(
            int adminId,
            int userId,
            int roleId)
        {
            var adminRole = await _roles.GetByNameAsync(AdminRole);

            if (adminRole == null)
                return false;

            // Verify caller is Admin
            var isAdmin = await _roles.UserHasRoleAsync(
                adminId,
                adminRole.Id);

            if (!isAdmin)
                return false;

            // Check Target User
            var targetUser = await _users.GetByIdAsync(userId);

            if (targetUser == null)
                return false;

            // Check Requested Role
            var allRoles = await _roles.GetAllAsync();

            if (!allRoles.Any(role => role.Id == roleId))
                return false;

            // Check Existing Role
            var alreadyHasRole = await _roles.UserHasRoleAsync(
                userId,
                roleId);

            if (alreadyHasRole)
                return false;

            // Assign Role
            await _roles.AddUserRoleAsync(userId, roleId);
            await _roles.SaveChangesAsync();

            return true;
        }

        // Convert User Entity To UserDto
        internal static UserDto ToDto(
            User user,
            IEnumerable<string>? roles = null)
        {
            return new UserDto
            {
                Id = user.Id,
                UserName = user.UserName,
                Email = user.Email,
                FullName = user.FullName,
                PhoneNumber = user.PhoneNumber,
                Address = user.Address,
                City = user.City,
                CreatedAt = user.CreatedAt,

                Roles = (roles ??
                    user.UserRoles
                        .Where(ur => ur.Role != null)
                        .Select(ur => ur.Role.Name))
                    .ToList()
            };
        }
    }
}
