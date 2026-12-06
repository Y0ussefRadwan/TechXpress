using Microsoft.EntityFrameworkCore;
using TechXpressDAL.Entities;

namespace TechXpressDAL.Data
{
    public class TechXpressDbContext : DbContext
    {
        public TechXpressDbContext(DbContextOptions<TechXpressDbContext> options) : base(options) { }

        public DbSet<Product> Products => Set<Product>();
        public DbSet<Category> Categories => Set<Category>();

        // Auth (Youssef)
        public DbSet<User> Users => Set<User>();
        public DbSet<Role> Roles => Set<Role>();
        public DbSet<UserRole> UserRoles => Set<UserRole>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Picks up every IEntityTypeConfiguration<T> in this assembly,
            // so teammates add their own Configuration files without editing this class.
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(TechXpressDbContext).Assembly);
        }
    }
}
