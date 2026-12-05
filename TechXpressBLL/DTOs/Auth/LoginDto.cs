using System;
using System.Collections.Generic;
using System.Text;

using System;
using System.Collections.Generic;
using System.Text;

namespace TechXpressBLL.DTOs.Auth
{
    public class LoginDto
    {
        /// <summary>Email أو UserName</summary>
        public string EmailOrUserName { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public bool RememberMe { get; set; }
    }
}