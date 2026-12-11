using System;
using System.Collections.Generic;
using System.Text;
using System.Threading.Tasks;
using TechXpressDAL.Entities;

namespace TechXpressDAL.Repositories.Interfaces;

public interface IUserRepository
{
    Task<User?> GetByIdAsync(int id);
    Task<User?> GetByEmailAsync(string email);
    Task<User?> GetByUserNameAsync(string userName);

    // للـ Login: بيدور بالإيميل أو اسم المستخدم وبيرجع معاه الأدوار
    Task<User?> GetByEmailOrUserNameWithRolesAsync(string emailOrUserName);
    Task<User?> GetByPasswordResetTokenAsync(string tokenHash);
    Task<bool> EmailExistsAsync(string email, int? excludeUserId = null);
    Task<bool> UserNameExistsAsync(string userName, int? excludeUserId = null);

    Task AddAsync(User user);
    void Update(User user);
    Task<int> SaveChangesAsync();
    Task<IEnumerable<User>> GetAllAsync();
}