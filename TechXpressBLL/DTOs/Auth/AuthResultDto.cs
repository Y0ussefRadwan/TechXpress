
using System.Collections.Generic;
using System.Linq;
using TechXpressBLL.DTOs.Users;

namespace TechXpressBLL.DTOs.Auth
{
    public class AuthResultDto
    {
        public bool Succeeded { get; init; }

        public UserDto? User { get; init; }

        public List<string> Errors { get; init; } = new();

        // Development only: password reset code
        public string? ResetCode { get; init; }

        public static AuthResultDto Success(
            UserDto? user,
            string? resetCode = null) =>
            new()
            {
                Succeeded = true,
                User = user,
                ResetCode = resetCode
            };

        public static AuthResultDto Fail(params string[] errors) =>
            new()
            {
                Succeeded = false,
                Errors = errors.ToList()
            };
    }
}