using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TechXpressDAL.Entities;

namespace TechXpressDAL.Configurations
{
    public class OrderDetailConfiguration : IEntityTypeConfiguration<OrderDetail>
    {
        public void Configure(EntityTypeBuilder<OrderDetail> builder)
        {
            builder.ToTable("OrderDetails", "dbo", t => t.HasCheckConstraint("CK_OrderDetails_Quantity", "[Quantity] > 0"));
            builder.HasKey(d => new { d.OrderId, d.ProductId });
            builder.Property(d => d.UnitPrice).HasColumnType("decimal(10,2)");

            builder.HasOne(d => d.Order).WithMany(o => o.OrderDetails)
                   .HasForeignKey(d => d.OrderId).OnDelete(DeleteBehavior.Cascade);
            builder.HasOne(d => d.Product).WithMany()
                   .HasForeignKey(d => d.ProductId).OnDelete(DeleteBehavior.Restrict);
        }
    }
}