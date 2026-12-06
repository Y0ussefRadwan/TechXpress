using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TechXpressDAL.Entities;

namespace TechXpressDAL.Configurations
{
    public class ProductConfiguration : IEntityTypeConfiguration<Product>
    {
        public void Configure(EntityTypeBuilder<Product> builder)
        {
            builder.ToTable("Products", "dbo", t =>
            {
                t.HasCheckConstraint("CK_Products_Price", "[Price] > 0");
                t.HasCheckConstraint("CK_Products_Stock", "[StockQuantity] >= 0");
            });

            builder.HasKey(p => p.Id).HasName("PK_Products");
            builder.Property(p => p.Id).ValueGeneratedOnAdd();

            builder.Property(p => p.Name).IsRequired().HasMaxLength(200);
            builder.Property(p => p.Description).HasMaxLength(500);
            builder.Property(p => p.Price).HasColumnType("decimal(10,2)");
            builder.Property(p => p.StockQuantity).HasDefaultValue(0);
            builder.Property(p => p.Brand).IsRequired().HasMaxLength(100);
            builder.Property(p => p.ImageUrl).HasMaxLength(500);
            builder.Property(p => p.IsActive).HasDefaultValue(true);
            builder.Property(p => p.CreatedAt)
                   .HasColumnType("datetime2(0)")
                   .HasDefaultValueSql("sysutcdatetime()");

            builder.HasIndex(p => p.CategoryId).HasDatabaseName("IX_Products_CategoryId");

            builder.HasOne(p => p.Category)
                   .WithMany(c => c.Products)
                   .HasForeignKey(p => p.CategoryId)
                   .OnDelete(DeleteBehavior.Restrict)
                   .HasConstraintName("FK_Products_Categories");
        }
    }
}
