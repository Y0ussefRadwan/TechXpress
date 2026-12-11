namespace TechXpressDAL.Entities;

public class Cart
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int ProductId { get; set; }
    public int Quantity { get; set; } = 1;
    public DateTime AddedAt { get; set; }

    public Product Product { get; set; } = null!;
}