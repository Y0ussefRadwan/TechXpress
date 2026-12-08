using TechXpressBLL.DTOs.Common;
using TechXpressBLL.DTOs.Orders;
using TechXpressBLL.DTOs.Products;
using TechXpressBLL.Interfaces;
using TechXpressDAL.Entities;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressBLL.Services
{
    public class OrderService : IOrderService
    {
        private readonly IOrderRepository _orders;
        private readonly ICartService _cart;
        private readonly IProductService _products;

        public OrderService(IOrderRepository orders, ICartService cart, IProductService products)
        {
            _orders = orders;
            _cart = cart;
            _products = products;
        }

        public async Task<ServiceResult<CheckoutResultDto>> CheckoutAsync(int userId, CheckoutRequestDto request)
        {
            var delivery = request.Delivery?.Trim().ToLowerInvariant();
            var method = request.PaymentMethod?.Trim().ToLowerInvariant();
            var coupon = OrderPricing.NormalizeCoupon(request.CouponCode);

            if (string.IsNullOrWhiteSpace(request.Phone) || string.IsNullOrWhiteSpace(request.Street) || string.IsNullOrWhiteSpace(request.City))
                return Fail(ServiceError.Validation, "Phone, street and city are required.");
            if (request.Phone.Trim().Length > 20 || request.Street.Trim().Length > 300 || request.City.Trim().Length > 100)
                return Fail(ServiceError.Validation, "Phone, street or city is too long.");
            if (delivery is not ("standard" or "express"))
                return Fail(ServiceError.Validation, "Delivery must be 'standard' or 'express'.");
            if (method is not ("card" or "cash"))
                return Fail(ServiceError.Validation, "Payment method must be 'card' or 'cash'.");
            if (coupon is not null && !OrderPricing.IsValidCoupon(coupon))
                return Fail(ServiceError.Validation, "Invalid coupon code.");

            // Prices and stock come from the database, never from the browser.
            var cart = await _cart.GetCartAsync(userId);
            if (cart.Items.Count == 0)
                return Fail(ServiceError.Validation, "Your cart is empty.");
            if (!cart.CanCheckout)
                return Fail(ServiceError.Conflict, "Some items are unavailable or out of stock. Please review your cart.");

            var (discount, shipping, tax, total) = OrderPricing.Calculate(cart.Subtotal, coupon, delivery);

            // One transaction for: stock decrease + order + payment + cart clear.
            // Leaving without CommitAsync rolls everything back.
            await using var tx = await _orders.BeginTransactionAsync();

            var stock = await _products.DecreaseStockAsync(
                cart.Items.Select(i => new StockChangeDto { ProductId = i.ProductId, Quantity = i.Quantity }));
            if (!stock.Success)
                return Fail(stock.Error, stock.Message ?? "Not enough stock.");

            var order = new Order
            {
                UserId = userId,
                OrderDate = DateTime.UtcNow,
                TotalAmount = total,
                Status = OrderStatus.Processing,
                ShippingCity = request.City.Trim(),
                ShippingAddress = request.Street.Trim(),
                PhoneNumber = request.Phone.Trim(),
                OrderDetails = cart.Items.Select(i => new OrderDetail
                {
                    ProductId = i.ProductId,
                    UnitPrice = i.UnitPrice,
                    Quantity = i.Quantity
                }).ToList(),
                Payments =
                {
                    new Payment
                    {
                        PaymentMethod = method,
                        Amount = total,
                        Currency = "USD",
                        PaymentStatus = method == "card" ? "Paid" : "Pending",
                        CreatedAt = DateTime.UtcNow
                    }
                }
            };

            await _orders.AddAsync(order);
            await _orders.SaveChangesAsync();
            await _cart.ClearAsync(userId);
            await tx.CommitAsync();

            var dto = new OrderDto
            {
                Id = order.Id,
                Status = order.Status,
                OrderDate = order.OrderDate,
                Total = total,
                ShippingCity = order.ShippingCity,
                ShippingAddress = order.ShippingAddress,
                PhoneNumber = order.PhoneNumber,
                PaymentMethod = method,
                PaymentStatus = order.Payments.First().PaymentStatus,
                Items = cart.Items.Select(i => new OrderItemDto
                {
                    ProductId = i.ProductId,
                    Name = i.Name,
                    ImageUrl = i.ImageUrl,
                    UnitPrice = i.UnitPrice,
                    Quantity = i.Quantity
                }).ToList()
            };

            return ServiceResult<CheckoutResultDto>.Ok(new CheckoutResultDto
            {
                Order = dto,
                Discount = discount,
                Shipping = shipping,
                Tax = tax
            });
        }

        public async Task<List<OrderDto>> GetMyOrdersAsync(int userId) =>
            (await _orders.GetByUserAsync(userId)).Select(ToDto).ToList();

        public async Task<ServiceResult<OrderDto>> GetMyOrderAsync(int userId, int orderId)
        {
            var order = await _orders.GetByIdAsync(orderId);
            // Someone else's order looks exactly like a missing one.
            if (order is null || order.UserId != userId)
                return ServiceResult<OrderDto>.Fail(ServiceError.NotFound, "Order not found.");
            return ServiceResult<OrderDto>.Ok(ToDto(order));
        }
        public async Task<ServiceResult> CancelAsync(int userId, int orderId)
        {
            var order = await _orders.GetByIdForUpdateAsync(orderId);
            if (order is null || order.UserId != userId)
                return ServiceResult.Fail(ServiceError.NotFound, "Order not found.");
            if (order.Status != OrderStatus.Processing)
                return ServiceResult.Fail(ServiceError.Conflict, "Only orders that are still processing can be cancelled.");

            await using var tx = await _orders.BeginTransactionAsync();

            var restored = await _products.IncreaseStockAsync(
                order.OrderDetails.Select(d => new StockChangeDto { ProductId = d.ProductId, Quantity = d.Quantity }));
            if (!restored.Success) return restored;

            order.Status = OrderStatus.Cancelled;
            foreach (var payment in order.Payments)
                payment.PaymentStatus = payment.PaymentStatus == "Paid" ? "Refunded" : "Cancelled";

            await _orders.SaveChangesAsync();
            await tx.CommitAsync();
            return ServiceResult.Ok();
        }
        private static ServiceResult<CheckoutResultDto> Fail(ServiceError error, string message) =>
            ServiceResult<CheckoutResultDto>.Fail(error, message);

        private static OrderDto ToDto(Order o)
        {
            var pay = o.Payments.OrderByDescending(p => p.Id).FirstOrDefault();
            return new OrderDto
            {
                Id = o.Id,
                CustomerName = o.User.FullName,
                Status = o.Status,
                OrderDate = o.OrderDate,
                Total = o.TotalAmount,
                ShippingCity = o.ShippingCity,
                ShippingAddress = o.ShippingAddress,
                PhoneNumber = o.PhoneNumber,
                PaymentMethod = pay?.PaymentMethod ?? "",
                PaymentStatus = pay?.PaymentStatus ?? "",
                Items = o.OrderDetails.Select(d => new OrderItemDto
                {
                    ProductId = d.ProductId,
                    Name = d.Product?.Name ?? "",
                    ImageUrl = d.Product?.ImageUrl,
                    UnitPrice = d.UnitPrice,
                    Quantity = d.Quantity
                }).ToList()
            };
        }

        // Admin: Get All Orders
        public async Task<List<OrderDto>> GetAllOrdersAsync()
        {
            var orders = await _orders.GetAllAsync();

            return orders.Select(ToDto).ToList();
        }

        // Admin: Get Any Order Details
        public async Task<ServiceResult<OrderDto>> GetOrderDetailsAsync(
            int orderId)
        {
            var order = await _orders.GetByIdAsync(orderId);

            if (order == null)
            {
                return ServiceResult<OrderDto>.Fail(
                    ServiceError.NotFound,
                    "Order not found.");
            }

            return ServiceResult<OrderDto>.Ok(ToDto(order));
        }

        // Admin: Search Orders
        public async Task<List<OrderDto>> SearchOrdersAsync(
            string searchTerm)
        {
            var orders = await _orders.SearchAsync(searchTerm);

            return orders.Select(ToDto).ToList();
        }

        // Admin: Update Order Status
        public async Task<ServiceResult> UpdateOrderStatusAsync(
            int orderId,
            string newStatus)
        {
            if (string.IsNullOrWhiteSpace(newStatus))
            {
                return ServiceResult.Fail(
                    ServiceError.Validation,
                    "New status is required.");
            }
            var allowedStatuses = new[]
            { OrderStatus.Processing,
                OrderStatus.Shipped,
                OrderStatus.Delivered,
                OrderStatus.Cancelled 
            };

            if (!allowedStatuses.Contains(newStatus))
            {
                return ServiceResult.Fail(
                    ServiceError.Validation,
                    "Invalid order status.");
            }

            var order = await _orders.GetByIdForUpdateAsync(orderId);

            if (order == null)
            {
                return ServiceResult.Fail(
                    ServiceError.NotFound,
                    "Order not found.");
            }

            if (order.Status == OrderStatus.Cancelled || order.Status == OrderStatus.Delivered)
            {
                return ServiceResult.Fail(
                    ServiceError.Conflict,
                    "this order cannot be updated because it is already cancelled or delivered.");
            }

            // valid transitions:
            // Processing -> Shipped
            // Shipped -> Delivered
            // Processing -> Cancelled (handled above)

            bool isValidTransition = (order.Status == OrderStatus.Processing && (newStatus == OrderStatus.Shipped || newStatus == OrderStatus.Cancelled)) ||
                                     (order.Status == OrderStatus.Shipped && newStatus == OrderStatus.Delivered);

            if (!isValidTransition)
            {
                return ServiceResult.Fail(
                    ServiceError.Conflict,
                    "This order cannot be updated to cancelled or processing because it is already shipped or delivered.");
            }

     

            order.Status = newStatus;
            await _orders.SaveChangesAsync();
            return ServiceResult.Ok();
        }
    }
}