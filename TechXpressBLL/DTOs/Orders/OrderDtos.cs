namespace TechXpressBLL.DTOs.Orders
{
    public class CheckoutRequestDto
    {
        public string Phone { get; set; } = "";
        public string Street { get; set; } = "";
        public string City { get; set; } = "";
        public string Delivery { get; set; } = "standard";   // standard | express
        public string PaymentMethod { get; set; } = "cash";  // card | cash
        public string? CouponCode { get; set; }
    }

    public class OrderItemDto
    {
        public int ProductId { get; set; }
        public string Name { get; set; } = "";
        public string? ImageUrl { get; set; }
        public decimal UnitPrice { get; set; }
        public int Quantity { get; set; }
        public decimal LineTotal => UnitPrice * Quantity;
    }

    public class OrderDto
    {
        public int Id { get; set; }
        public string Code => "TX-" + Id;
        public string Status { get; set; } = "";
        public DateTime OrderDate { get; set; }
        public decimal Subtotal => Items.Sum(i => i.LineTotal);
        public decimal Total { get; set; }
        public string ShippingCity { get; set; } = "";
        public string ShippingAddress { get; set; } = "";
        public string PhoneNumber { get; set; } = "";
        public string PaymentMethod { get; set; } = "";
        public string PaymentStatus { get; set; } = "";
        public List<OrderItemDto> Items { get; set; } = new();
    }

    // Returned only by checkout, because the database stores the total but not the breakdown.
    public class CheckoutResultDto
    {
        public OrderDto Order { get; set; } = new();
        public decimal Discount { get; set; }
        public decimal Shipping { get; set; }
        public decimal Tax { get; set; }
    }

    // ---------- admin ----------

    public class AdminOrderQueryDto
    {
        public string? Status { get; set; }   // Processing | Shipped | Delivered | Cancelled
        public string? Search { get; set; }   // "TX-12", "12", customer name or email
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 20;
    }

    public class AdminOrderListItemDto
    {
        public int Id { get; set; }
        public string Code => "TX-" + Id;
        public string CustomerName { get; set; } = "";
        public string CustomerEmail { get; set; } = "";
        public DateTime OrderDate { get; set; }
        public string Status { get; set; } = "";
        public decimal Total { get; set; }
        public int ItemCount { get; set; }
        public string PaymentMethod { get; set; } = "";
        public string PaymentStatus { get; set; } = "";
    }

    public class AdminOrderPageDto
    {
        public List<AdminOrderListItemDto> Items { get; set; } = new();
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }

    public class AdminOrderDto : OrderDto
    {
        public string CustomerName { get; set; } = "";
        public string CustomerEmail { get; set; } = "";
    }
}