
using Microsoft.AspNetCore.Identity;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using TechXpressBLL.DTOs.Auth;
using TechXpressBLL.Interfaces;
using TechXpressDAL.Entities;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressBLL.Services
{
    public class AuthService : IAuthService
    {
        public const string CustomerRole = "Customer";

        private const string GenericLoginError =
            "بيانات الدخول غير صحيحة";

        private readonly IUserRepository _users;
        private readonly IRoleRepository _roles;
        private readonly IPasswordHasher<User> _hasher;

        public AuthService(
            IUserRepository users,
            IRoleRepository roles,
            IPasswordHasher<User> hasher)
        {
            _users = users;
            _roles = roles;
            _hasher = hasher;
        }

        // Register New User
        public async Task<AuthResultDto> RegisterAsync(RegisterDto dto)
        {
            if (dto == null)
                return AuthResultDto.Fail("البيانات غير صحيحة");

            var email = dto.Email?.Trim().ToLowerInvariant();
            var fullName = dto.FullName?.Trim();

            if (string.IsNullOrWhiteSpace(email) ||
                string.IsNullOrWhiteSpace(fullName) ||
                string.IsNullOrWhiteSpace(dto.Password))
            {
                return AuthResultDto.Fail(
                    "يرجى إدخال البيانات المطلوبة");
            }

            if (dto.Password != dto.ConfirmPassword)
                return AuthResultDto.Fail(
                    "كلمتا المرور غير متطابقتين");

            if (dto.Password.Length < 6)
                return AuthResultDto.Fail(
                    "كلمة المرور يجب ألا تقل عن 6 أحرف");

            if (await _users.EmailExistsAsync(email))
                return AuthResultDto.Fail(
                    "البريد الإلكتروني مستخدم بالفعل");

            var userName = email.Split('@')[0];

            if (string.IsNullOrWhiteSpace(userName))
                userName = "customer";

            var baseUserName = userName;
            var counter = 1;

            while (await _users.UserNameExistsAsync(userName))
            {
                userName = baseUserName + counter;
                counter++;
            }

            var customerRole =
                await _roles.GetByNameAsync(CustomerRole);

            if (customerRole == null)
                return AuthResultDto.Fail(
                    "حدث خطأ في إعداد النظام، حاول لاحقًا");

            var user = new User
            {
                UserName = userName,
                Email = email,
                FullName = fullName,
                PhoneNumber = dto.PhoneNumber?.Trim(),
                Address = dto.Address?.Trim(),
                City = dto.City?.Trim(),
                CreatedAt = DateTime.UtcNow
            };

            user.PasswordHash =
                _hasher.HashPassword(user, dto.Password);

            user.UserRoles.Add(new UserRole
            {
                Role = customerRole
            });

            await _users.AddAsync(user);
            await _users.SaveChangesAsync();

            return AuthResultDto.Success(
                UserService.ToDto(user, new[] { CustomerRole }));
        }

        // Validate Login Credentials
        public async Task<AuthResultDto> ValidateCredentialsAsync(
            LoginDto dto)
        {
            if (dto == null ||
                string.IsNullOrWhiteSpace(dto.EmailOrUserName) ||
                string.IsNullOrEmpty(dto.Password))
            {
                return AuthResultDto.Fail(GenericLoginError);
            }

            var identifier = dto.EmailOrUserName.Trim();

            User? user;

            if (identifier.Contains('@'))
            {
                user = await _users.GetByEmailAsync(
                    identifier.ToLowerInvariant());
            }
            else
            {
                user = await _users.GetByUserNameAsync(identifier);
            }

            if (user == null ||
                string.IsNullOrEmpty(user.PasswordHash))
            {
                return AuthResultDto.Fail(GenericLoginError);
            }

            var result = _hasher.VerifyHashedPassword(
                user,
                user.PasswordHash,
                dto.Password);

            if (result == PasswordVerificationResult.Failed)
                return AuthResultDto.Fail(GenericLoginError);

            if (result == PasswordVerificationResult.SuccessRehashNeeded)
            {
                user.PasswordHash =
                    _hasher.HashPassword(user, dto.Password);

                await _users.SaveChangesAsync();
            }

            var roles = user.UserRoles
                .Where(ur => ur.Role != null)
                .Select(ur => ur.Role.Name)
                .ToList();

            return AuthResultDto.Success(
                UserService.ToDto(user, roles));
        }

        // Request Password Reset
        public async Task<AuthResultDto> RequestPasswordResetAsync(
            string email)
        {
            if (string.IsNullOrWhiteSpace(email))
                return AuthResultDto.Fail(
                    "يرجى إدخال البريد الإلكتروني");

            email = email.Trim().ToLowerInvariant();

            var user = await _users.GetByEmailAsync(email);

            if (user == null)
                return AuthResultDto.Fail(
                    "البريد الإلكتروني غير مسجل");

            // Generate a random 6-digit code.
            var code = RandomNumberGenerator
                .GetInt32(100000, 1000000)
                .ToString();

            // Hash the code before storing it.
            var codeHash = Convert.ToHexString(
                SHA256.HashData(
                    Encoding.UTF8.GetBytes(code)));

            user.PasswordResetToken = codeHash;

            // Code expires after 10 minutes.
            user.PasswordResetTokenExpiry =
                DateTime.UtcNow.AddMinutes(10);

            _users.Update(user);
            await _users.SaveChangesAsync();

            // Development only: return code to the website.
            return AuthResultDto.Success(
                null,
                resetCode: code);
        }

        // Reset Password
        public async Task<AuthResultDto> ResetPasswordAsync(
            string token,
            string newPassword)
        {
            if (string.IsNullOrWhiteSpace(token) ||
                string.IsNullOrWhiteSpace(newPassword))
            {
                return AuthResultDto.Fail(
                    "يرجى إدخال كود التحقق وكلمة المرور");
            }

            // Validate OTP format.
            if (token.Length != 6 ||
                !token.All(c => c >= '0' && c <= '9'))
            {
                return AuthResultDto.Fail(
                    "كود التحقق يجب أن يتكون من 6 أرقام");
            }

            if (newPassword.Length < 6)
                return AuthResultDto.Fail(
                    "كلمة المرور يجب ألا تقل عن 6 أحرف");

            // Hash the entered code.
            var tokenHash = Convert.ToHexString(
                SHA256.HashData(
                    Encoding.UTF8.GetBytes(token)));

            var user = await _users.GetByPasswordResetTokenAsync(
                tokenHash);

            if (user == null ||
                user.PasswordResetTokenExpiry == null ||
                user.PasswordResetTokenExpiry <= DateTime.UtcNow)
            {
                return AuthResultDto.Fail(
                    "كود التحقق غير صحيح أو انتهت صلاحيته");
            }

            // Update password.
            user.PasswordHash =
                _hasher.HashPassword(user, newPassword);

            // Invalidate code after successful use.
            user.PasswordResetToken = null;
            user.PasswordResetTokenExpiry = null;

            _users.Update(user);
            await _users.SaveChangesAsync();

            return AuthResultDto.Success(
                UserService.ToDto(user, Array.Empty<string>()));
        }
    }
}