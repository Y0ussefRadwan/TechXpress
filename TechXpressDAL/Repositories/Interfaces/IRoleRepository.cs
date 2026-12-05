using System;
using System.Collections.Generic;
using System.Text;
using System.Collections.Generic;
using System.Threading.Tasks;
using TechXpressDAL.Entities;

namespace TechXpressDAL.Repositories.Interfaces;

public interface IRoleRepository
{
    Task<Role?> GetByNameAsync(string name);
    Task<IReadOnlyList<Role>> GetAllAsync();
    Task<bool> UserHasRoleAsync(int userId, int roleId);
    Task AddUserRoleAsync(int userId, int roleId);
    Task<int> SaveChangesAsync();
}