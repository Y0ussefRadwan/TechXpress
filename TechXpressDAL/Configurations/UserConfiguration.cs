using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TechXpressDAL.Entities;

namespace TechXpressDAL.Configurations;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("Users");
        builder.HasKey(u => u.Id);

        builder.Property(u => u.UserName).IsRequired().HasMaxLength(50);
        builder.Property(u => u.Email).IsRequired().HasMaxLength(256);
        builder.Property(u => u.PasswordHash).IsRequired().HasMaxLength(500);
        builder.Property(u => u.PhoneNumber).HasMaxLength(20);
        builder.Property(u => u.FullName).IsRequired().HasMaxLength(50);
        builder.Property(u => u.Address).HasMaxLength(300);
        builder.Property(u => u.City).HasMaxLength(100);
        builder.Property(u => u.CreatedAt).HasDefaultValueSql("GETUTCDATE()");

        // منع تكرار الإيميل واسم المستخدم على مستوى الداتابيز
        builder.HasIndex(u => u.Email).IsUnique();
        builder.HasIndex(u => u.UserName).IsUnique();
    }
}