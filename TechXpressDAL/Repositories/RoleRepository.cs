using System;
using System.Collections.Generic;
using System.Text;

using Microsoft.EntityFrameworkCore;
using TechXpressDAL.Data;
using TechXpressDAL.Entities;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressDAL.Repositories;

public class RoleRepository : IRoleRepository
{
    private readonly TechXpressDbContext _context;

    public RoleRepository(TechXpressDbContext context) => _context = context;

    public Task<Role?> GetByNameAsync(string name) =>
        _context.Roles.FirstOrDefaultAsync(r => r.Name == name);

    public async Task<IReadOnlyList<Role>> GetAllAsync() =>
        await _context.Roles.AsNoTracking().ToListAsync();

    public Task<bool> UserHasRoleAsync(int userId, int roleId) =>
        _context.UserRoles.AnyAsync(ur => ur.UserId == userId && ur.RoleId == roleId);

    public async Task AddUserRoleAsync(int userId, int roleId) =>
        await _context.UserRoles.AddAsync(new UserRole { UserId = userId, RoleId = roleId });

    public Task<int> SaveChangesAsync() => _context.SaveChangesAsync();
}