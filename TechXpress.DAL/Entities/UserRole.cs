using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TechXpress.DAL.Entities
{
    public class UserRole
    {
        public int Userid { get; set; }
        public int Roleid { get; set; } = 0;

        // Navigation Properties
        public Users User { get; set; } = null!;
        public Role Role { get; set; } = null!;
    }
}
