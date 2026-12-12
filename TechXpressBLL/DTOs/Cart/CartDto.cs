namespace TechXpressBLL.DTOs.Cart
{
    public class CartItemDto
    {
        public int ProductId { get; set; }
        public string Name { get; set; } = "";
        public string? ImageUrl { get; set; }
        public decimal UnitPrice { get; set; }
        public int Quantity { get; set; }
        public int AvailableStock { get; set; }
        public bool IsAvailable { get; set; }
        public bool HasEnoughStock => IsAvailable && Quantity <= AvailableStock;
        public decimal LineTotal => IsAvailable ? UnitPrice * Quantity : 0;
    }

    public class CartDto
    {
        public List<CartItemDto> Items { get; set; } = new();
        public decimal Subtotal => Items.Sum(i => i.LineTotal);
        public bool CanCheckout => Items.Count > 0 && Items.All(i => i.HasEnoughStock);
    }
}