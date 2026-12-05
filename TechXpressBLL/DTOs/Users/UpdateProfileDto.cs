using System;
using System.Collections.Generic;
using System.Text;

using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;


namespace TechXpressBLL.DTOs.Users
{
    // من غير Email أو Roles أو UserName: المستخدم مينفعش يغير هويته أو صلاحياته من هنا
    public class UpdateProfileDto
    {
        [Required(ErrorMessage = "Full name is required")]
        public string FullName { get; set; } = string.Empty;
        public string? PhoneNumber { get; set; }
        public string? Address { get; set; }
        public string? City { get; set; }
    }
}
