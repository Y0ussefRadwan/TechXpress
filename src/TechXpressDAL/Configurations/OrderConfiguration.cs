using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TechXpressDAL.Entities;

namespace TechXpressDAL.Configurations
{
    public class OrderConfiguration : IEntityTypeConfiguration<Order>
    {
        public void Configure(EntityTypeBuilder<Order> builder)
        {
            builder.ToTable("Orders", "dbo");
            builder.HasKey(o => o.Id);

            builder.Property(o => o.OrderDate).HasColumnType("datetime2(0)").HasDefaultValueSql("sysutcdatetime()");
            builder.Property(o => o.TotalAmount).HasColumnType("decimal(10,2)");
            builder.Property(o => o.Status).IsRequired().HasMaxLength(20);
            builder.Property(o => o.ShippingCity).IsRequired().HasMaxLength(100);
            builder.Property(o => o.ShippingAddress).IsRequired().HasMaxLength(300);
            builder.Property(o => o.PhoneNumber).IsRequired().HasMaxLength(20);

            builder.HasIndex(o => o.UserId);
            builder.HasOne(o => o.User)
                   .WithMany(u => u.Orders)
                   .HasForeignKey(o => o.UserId)
                   .OnDelete(DeleteBehavior.Restrict);
        }
    }
}