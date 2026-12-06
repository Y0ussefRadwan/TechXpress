using System;
using System.Collections.Generic;
using System.Text;
using System.Threading.Tasks;
using TechXpressBLL.DTOs.Auth;

namespace TechXpressBLL.Interfaces
{
    public interface IAuthService
    {
        Task<AuthResultDto> RegisterAsync(RegisterDto dto);

        Task<AuthResultDto> ValidateCredentialsAsync(LoginDto dto);

        Task<AuthResultDto> RequestPasswordResetAsync(string email);

        Task<AuthResultDto> ResetPasswordAsync(
            string token,
            string newPassword);
    }
}