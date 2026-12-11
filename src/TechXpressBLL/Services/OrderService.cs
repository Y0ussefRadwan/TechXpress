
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
        private static readonly string[] KnownStatuses =
        {
            OrderStatus.Processing,
            OrderStatus.Shipped,
            OrderStatus.Delivered,
            OrderStatus.Cancelled
        };

        private static readonly Dictionary<string, string[]> Transitions = new()
        {
            [OrderStatus.Processing] = new[]
            {
                OrderStatus.Shipped,
                OrderStatus.Cancelled
            },
            [OrderStatus.Shipped] = new[]
            {
                OrderStatus.Delivered
            },
            [OrderStatus.Delivered] = Array.Empty<string>(),
            [OrderStatus.Cancelled] = Array.Empty<string>()
        };

        private readonly IOrderRepository _orders;
        private readonly ICartService _cart;
        private readonly IProductService _products;
        private readonly IPaymentService _payments;

        public OrderService(
            IOrderRepository orders,
            ICartService cart,
            IProductService products,
            IPaymentService payments)
        {
            _orders = orders;
            _cart = cart;
            _products = products;
            _payments = payments;
        }

        // ================= CUSTOMER =================

        public async Task<ServiceResult<CheckoutResultDto>> CheckoutAsync(
            int userId,
            CheckoutRequestDto request)
        {
            var delivery = request.Delivery?.Trim().ToLowerInvariant();
            var method = request.PaymentMethod?.Trim().ToLowerInvariant();
            var coupon = OrderPricing.NormalizeCoupon(request.CouponCode);

            if (string.IsNullOrWhiteSpace(request.Phone) ||
                string.IsNullOrWhiteSpace(request.Street) ||
                string.IsNullOrWhiteSpace(request.City))
            {
                return Fail(
                    ServiceError.Validation,
                    "Phone, street and city are required.");
            }

            if (request.Phone.Trim().Length > 20 ||
                request.Street.Trim().Length > 300 ||
                request.City.Trim().Length > 100)
            {
                return Fail(
                    ServiceError.Validation,
                    "Phone, street or city is too long.");
            }

            if (delivery is not ("standard" or "express"))
            {
                return Fail(
                    ServiceError.Validation,
                    "Delivery must be 'standard' or 'express'.");
            }

            if (method is not ("card" or "cash"))
            {
                return Fail(
                    ServiceError.Validation,
                    "Payment method must be 'card' or 'cash'.");
            }

            if (coupon is not null && !OrderPricing.IsValidCoupon(coupon))
            {
                return Fail(
                    ServiceError.Validation,
                    "Invalid coupon code.");
            }

            var cart = await _cart.GetCartAsync(userId);

            if (cart.Items.Count == 0)
            {
                return Fail(
                    ServiceError.Validation,
                    "Your cart is empty.");
            }

            if (!cart.CanCheckout)
            {
                return Fail(
                    ServiceError.Conflict,
                    "Some items are unavailable or out of stock. Please review your cart.");
            }

            var (discount, shipping, tax, total) =
                OrderPricing.Calculate(cart.Subtotal, coupon, delivery);

            await using var tx = await _orders.BeginTransactionAsync();

            var stock = await _products.DecreaseStockAsync(
                cart.Items.Select(i => new StockChangeDto
                {
                    ProductId = i.ProductId,
                    Quantity = i.Quantity
                }));

            if (!stock.Success)
            {
                return Fail(
                    stock.Error,
                    stock.Message ?? "Not enough stock.");
            }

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
                    _payments.CreateFor(method!, total)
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

            return ServiceResult<CheckoutResultDto>.Ok(
                new CheckoutResultDto
                {
                    Order = dto,
                    Discount = discount,
                    Shipping = shipping,
                    Tax = tax
                });
        }

        public async Task<List<OrderDto>> GetMyOrdersAsync(int userId)
        {
            var orders = await _orders.GetByUserAsync(userId);

            return orders.Select(ToDto).ToList();
        }

        public async Task<ServiceResult<OrderDto>> GetMyOrderAsync(
            int userId,
            int orderId)
        {
            var order = await _orders.GetByIdAsync(orderId);

            if (order is null || order.UserId != userId)
            {
                return ServiceResult<OrderDto>.Fail(
                    ServiceError.NotFound,
                    "Order not found.");
            }

            return ServiceResult<OrderDto>.Ok(ToDto(order));
        }

        public async Task<ServiceResult> CancelAsync(
            int userId,
            int orderId)
        {
            var order = await _orders.GetByIdForUpdateAsync(orderId);

            if (order is null || order.UserId != userId)
            {
                return ServiceResult.Fail(
                    ServiceError.NotFound,
                    "Order not found.");
            }

            if (order.Status != OrderStatus.Processing)
            {
                return ServiceResult.Fail(
                    ServiceError.Conflict,
                    "Only orders that are still processing can be cancelled.");
            }

            return await CancelCoreAsync(order);
        }

        // ================= ADMIN =================

        public async Task<ServiceResult<AdminOrderPageDto>> GetAllAsync(
            AdminOrderQueryDto query)
        {
            string? status = null;

            if (!string.IsNullOrWhiteSpace(query.Status))
            {
                status = FindStatus(query.Status);

                if (status is null)
                {
                    return ServiceResult<AdminOrderPageDto>.Fail(
                        ServiceError.Validation,
                        "Status must be one of: " +
                        string.Join(", ", KnownStatuses) + ".");
                }
            }

            var page = Math.Max(1, query.Page);
            var pageSize = Math.Clamp(query.PageSize, 1, 100);

            var (rows, total) = await _orders.SearchAsync(
                status,
                query.Search,
                page,
                pageSize);

            return ServiceResult<AdminOrderPageDto>.Ok(
                new AdminOrderPageDto
                {
                    Items = rows.Select(r => new AdminOrderListItemDto
                    {
                        Id = r.Id,
                        CustomerName = r.CustomerName,
                        CustomerEmail = r.CustomerEmail,
                        OrderDate = r.OrderDate,
                        Status = r.Status,
                        Total = r.TotalAmount,
                        ItemCount = r.ItemCount,
                        PaymentMethod = r.PaymentMethod,
                        PaymentStatus = r.PaymentStatus
                    }).ToList(),

                    TotalCount = total,
                    Page = page,
                    PageSize = pageSize,
                    TotalPages = (int)Math.Ceiling(
                        total / (double)pageSize)
                });
        }

        public async Task<ServiceResult<AdminOrderDto>> GetByIdAsync(
            int orderId)
        {
            var order = await _orders.GetByIdAsync(orderId);

            if (order is null)
            {
                return ServiceResult<AdminOrderDto>.Fail(
                    ServiceError.NotFound,
                    "Order not found.");
            }

            var customer = await _orders.GetCustomerAsync(order.UserId);

            var dto = Fill(new AdminOrderDto(), order);

            dto.CustomerName = customer?.FullName ?? "";
            dto.CustomerEmail = customer?.Email ?? "";

            return ServiceResult<AdminOrderDto>.Ok(dto);
        }

        public async Task<ServiceResult> UpdateStatusAsync(
            int orderId,
            string newStatus)
        {
            var target = FindStatus(newStatus);

            if (target is null)
            {
                return ServiceResult.Fail(
                    ServiceError.Validation,
                    "Status must be one of: " +
                    string.Join(", ", KnownStatuses) + ".");
            }

            var order = await _orders.GetByIdForUpdateAsync(orderId);

            if (order is null)
            {
                return ServiceResult.Fail(
                    ServiceError.NotFound,
                    "Order not found.");
            }

            if (order.Status == target)
                return ServiceResult.Ok();

            if (!Transitions.TryGetValue(order.Status, out var allowed) ||
                !allowed.Contains(target))
            {
                return ServiceResult.Fail(
                    ServiceError.Conflict,
                    $"An order that is {order.Status} cannot become {target}.");
            }

            if (target == OrderStatus.Cancelled)
                return await CancelCoreAsync(order);

            order.Status = target;

            if (target == OrderStatus.Delivered)
            {
                _payments.MarkPaidOnDelivery(order.Payments);
            }

            await _orders.SaveChangesAsync();

            return ServiceResult.Ok();
        }

        // ================= LEGACY ADMIN METHODS =================

        public async Task<List<OrderDto>> GetAllOrdersAsync()
        {
            var orders = await _orders.GetAllAsync();

            return orders.Select(ToDto).ToList();
        }

        public async Task<ServiceResult<OrderDto>> GetOrderDetailsAsync(
            int orderId)
        {
            var order = await _orders.GetByIdAsync(orderId);

            if (order is null)
            {
                return ServiceResult<OrderDto>.Fail(
                    ServiceError.NotFound,
                    "Order not found.");
            }

            return ServiceResult<OrderDto>.Ok(ToDto(order));
        }

        public async Task<List<OrderDto>> SearchOrdersAsync(
            string searchTerm)
        {
            var orders = await _orders.SearchAsync(searchTerm);

            return orders.Select(ToDto).ToList();
        }

        public Task<ServiceResult> UpdateOrderStatusAsync(
            int orderId,
            string newStatus)
        {
            return UpdateStatusAsync(orderId, newStatus);
        }

        // ================= HELPERS =================

        private async Task<ServiceResult> CancelCoreAsync(Order order)
        {
            await using var tx = await _orders.BeginTransactionAsync();

            var restored = await _products.IncreaseStockAsync(
                order.OrderDetails.Select(d => new StockChangeDto
                {
                    ProductId = d.ProductId,
                    Quantity = d.Quantity
                }));

            if (!restored.Success)
                return restored;

            order.Status = OrderStatus.Cancelled;

            _payments.SettleOnCancel(order.Payments);

            await _orders.SaveChangesAsync();
            await tx.CommitAsync();

            return ServiceResult.Ok();
        }

        private static string? FindStatus(string? input)
        {
            return KnownStatuses.FirstOrDefault(
                s => string.Equals(
                    s,
                    input?.Trim(),
                    StringComparison.OrdinalIgnoreCase));
        }

        private static ServiceResult<CheckoutResultDto> Fail(
            ServiceError error,
            string message)
        {
            return ServiceResult<CheckoutResultDto>.Fail(error, message);
        }

        private static OrderDto ToDto(Order order)
        {
            return Fill(new OrderDto(), order);
        }

        private static T Fill<T>(T dto, Order order)
            where T : OrderDto
        {
            var pay = order.Payments
                .OrderByDescending(p => p.Id)
                .FirstOrDefault();

            dto.Id = order.Id;
            dto.CustomerName = order.User?.FullName ?? "";
            dto.Status = order.Status;
            dto.OrderDate = order.OrderDate;
            dto.Total = order.TotalAmount;
            dto.ShippingCity = order.ShippingCity;
            dto.ShippingAddress = order.ShippingAddress;
            dto.PhoneNumber = order.PhoneNumber;
            dto.PaymentMethod = pay?.PaymentMethod ?? "";
            dto.PaymentStatus = pay?.PaymentStatus ?? "";

            dto.Items = order.OrderDetails.Select(d => new OrderItemDto
            {
                ProductId = d.ProductId,
                Name = d.Product?.Name ?? "",
                ImageUrl = d.Product?.ImageUrl,
                UnitPrice = d.UnitPrice,
                Quantity = d.Quantity
            }).ToList();

            return dto;
        }
    }
}
