using TechXpressBLL.DTOs.Cart;
using TechXpressBLL.DTOs.Common;
using TechXpressBLL.Interfaces;
using TechXpressDAL.Entities;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressBLL.Services
{
    public class CartService : ICartService
    {
        private readonly ICartRepository _carts;
        private readonly IProductService _products;

        public CartService(ICartRepository carts, IProductService products)
        {
            _carts = carts;
            _products = products;
        }

        public async Task<CartDto> GetCartAsync(int userId)
        {
            var rows = await _carts.GetByUserAsync(userId);
            var products = (await _products.GetByIdsAsync(rows.Select(r => r.ProductId)))
                           .ToDictionary(p => p.Id);

            var cart = new CartDto();
            foreach (var r in rows)
            {
                products.TryGetValue(r.ProductId, out var p);
                cart.Items.Add(new CartItemDto
                {
                    ProductId = r.ProductId,
                    Name = p?.Name ?? "Unavailable product",
                    ImageUrl = p?.ImageUrl,
                    UnitPrice = p?.Price ?? 0,
                    Quantity = r.Quantity,
                    AvailableStock = p?.StockQuantity ?? 0,
                    IsAvailable = p != null
                });
            }
            return cart;
        }

        public async Task<ServiceResult> AddAsync(int userId, int productId, int quantity)
        {
            if (quantity < 1)
                return ServiceResult.Fail(ServiceError.Validation, "Quantity must be at least 1.");

            var product = await _products.GetByIdAsync(productId);
            if (!product.Success)
                return ServiceResult.Fail(ServiceError.NotFound, "Product not found or unavailable.");

            var item = await _carts.GetItemAsync(userId, productId);
            var newQty = (item?.Quantity ?? 0) + quantity;
            if (newQty > product.Data!.StockQuantity)
                return ServiceResult.Fail(ServiceError.Conflict, $"Only {product.Data.StockQuantity} left in stock.");

            if (item is null)
                await _carts.AddAsync(new Cart { UserId = userId, ProductId = productId, Quantity = newQty });
            else
                item.Quantity = newQty;

            await _carts.SaveChangesAsync();
            return ServiceResult.Ok();
        }

        public async Task<ServiceResult> UpdateQuantityAsync(int userId, int productId, int quantity)
        {
            if (quantity < 1) return await RemoveAsync(userId, productId);

            var item = await _carts.GetItemAsync(userId, productId);
            if (item is null)
                return ServiceResult.Fail(ServiceError.NotFound, "Item is not in your cart.");

            var product = await _products.GetByIdAsync(productId);
            if (!product.Success)
                return ServiceResult.Fail(ServiceError.NotFound, "Product not found or unavailable.");
            if (quantity > product.Data!.StockQuantity)
                return ServiceResult.Fail(ServiceError.Conflict, $"Only {product.Data.StockQuantity} left in stock.");

            item.Quantity = quantity;
            await _carts.SaveChangesAsync();
            return ServiceResult.Ok();
        }

        public async Task<ServiceResult> RemoveAsync(int userId, int productId)
        {
            var item = await _carts.GetItemAsync(userId, productId);
            if (item is null)
                return ServiceResult.Fail(ServiceError.NotFound, "Item is not in your cart.");

            _carts.Remove(item);
            await _carts.SaveChangesAsync();
            return ServiceResult.Ok();
        }

        public Task ClearAsync(int userId) => _carts.ClearAsync(userId);
    }
}