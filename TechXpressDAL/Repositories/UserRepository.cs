
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using TechXpressDAL.Data;
using TechXpressDAL.Entities;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressDAL.Repositories;

public class UserRepository : IUserRepository
{
    private readonly TechXpressDbContext _context;

    public UserRepository(TechXpressDbContext context)
    {
        _context = context;
    }

    public Task<User?> GetByIdAsync(int id) =>
        _context.Users
            .Include(u => u.UserRoles)
            .ThenInclude(ur => ur.Role)
            .FirstOrDefaultAsync(u => u.Id == id);

    public Task<User?> GetByEmailAsync(string email) =>
        _context.Users
            .Include(u => u.UserRoles)
            .ThenInclude(ur => ur.Role)
            .FirstOrDefaultAsync(u => u.Email == email);

    public Task<User?> GetByPasswordResetTokenAsync(string tokenHash) =>
        _context.Users
            .FirstOrDefaultAsync(u => u.PasswordResetToken == tokenHash);

    public Task<User?> GetByUserNameAsync(string userName) =>
        _context.Users
            .Include(u => u.UserRoles)
            .ThenInclude(ur => ur.Role)
            .FirstOrDefaultAsync(u => u.UserName == userName);

    public Task<User?> GetByEmailOrUserNameWithRolesAsync(string emailOrUserName) =>
        _context.Users
            .Include(u => u.UserRoles)
            .ThenInclude(ur => ur.Role)
            .FirstOrDefaultAsync(u =>
                u.Email == emailOrUserName ||
                u.UserName == emailOrUserName);

    public Task<bool> EmailExistsAsync(string email, int? excludeUserId = null) =>
        _context.Users.AnyAsync(u =>
            u.Email == email && u.Id != excludeUserId);

    public Task<bool> UserNameExistsAsync(string userName, int? excludeUserId = null) =>
        _context.Users.AnyAsync(u =>
            u.UserName == userName && u.Id != excludeUserId);

    public async Task AddAsync(User user) =>
        await _context.Users.AddAsync(user);

    public void Update(User user) =>
        _context.Users.Update(user);

    public async Task<IEnumerable<User>> GetAllAsync()
    {
        return await _context.Users
            .Include(u => u.UserRoles)
            .ThenInclude(ur => ur.Role)
            .Include(u => u.Orders)
            .AsNoTracking()
            .ToListAsync();
    }

    public Task<int> SaveChangesAsync() =>
        _context.SaveChangesAsync();
}