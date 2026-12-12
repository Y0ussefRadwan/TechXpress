using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TechXpressDAL.Entities;

namespace TechXpressDAL.Configurations
{
    public class PaymentConfiguration : IEntityTypeConfiguration<Payment>
    {
        public void Configure(EntityTypeBuilder<Payment> builder)
        {
            builder.ToTable("Payments", "dbo");
            builder.HasKey(p => p.Id);

            builder.Property(p => p.PaymentMethod).IsRequired().HasMaxLength(30);
            builder.Property(p => p.StripePaymentIntentId).HasMaxLength(100);
            builder.Property(p => p.Amount).HasColumnType("decimal(10,2)");
            builder.Property(p => p.Currency).IsRequired().HasMaxLength(3);
            builder.Property(p => p.PaymentStatus).IsRequired().HasMaxLength(20);
            builder.Property(p => p.CreatedAt).HasColumnType("datetime2(0)").HasDefaultValueSql("sysutcdatetime()");

            builder.HasOne(p => p.Order).WithMany(o => o.Payments)
                   .HasForeignKey(p => p.OrderId).OnDelete(DeleteBehavior.Cascade);
        }
    }
}