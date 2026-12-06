namespace TechXpressBLL.DTOs.Products
{
    // One line of an order: which product and how many units.
    public class StockChangeDto
    {
        public int ProductId { get; set; }
        public int Quantity { get; set; }
    }
}
