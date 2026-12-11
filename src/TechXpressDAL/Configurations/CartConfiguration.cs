using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TechXpressDAL.Entities;

namespace TechXpressDAL.Configurations
{
    public class CartConfiguration : IEntityTypeConfiguration<Cart>
    {
        public void Configure(EntityTypeBuilder<Cart> builder)
        {
            builder.ToTable("Cart", "dbo", t => t.HasCheckConstraint("CK_Cart_Quantity", "[Quantity] > 0"));
            builder.HasKey(c => c.Id);

            builder.Property(c => c.Quantity).HasDefaultValue(1);
            builder.Property(c => c.AddedAt).HasColumnType("datetime2(0)").HasDefaultValueSql("sysutcdatetime()");

            builder.HasIndex(c => new { c.UserId, c.ProductId }).IsUnique();

            builder.HasOne(c => c.Product).WithMany()
                   .HasForeignKey(c => c.ProductId)
                   .OnDelete(DeleteBehavior.Restrict);
            builder.HasOne<User>().WithMany().HasForeignKey(c => c.UserId).OnDelete(DeleteBehavior.Cascade);
        }
    }
}