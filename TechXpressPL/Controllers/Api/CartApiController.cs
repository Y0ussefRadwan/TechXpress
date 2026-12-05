using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using TechXpressBLL.Interfaces;

namespace TechXpressPL.Controllers.Api
{
    [Route("api/cart")]
    public class CartApiController : ApiControllerBase
    {
        private readonly ICartService _cart;
        public CartApiController(ICartService cart) => _cart = cart;

        public record AddItemRequest(int ProductId, int Quantity);
        public record UpdateQuantityRequest(int Quantity);

        // مؤقت لحد ما Auth يوسف ينزل: في الـ Debug بس بنستخدم مستخدم تجريبي رقم 1.
        // TODO: امسح الـ #if DEBUG وحط [Authorize] بعد ما الـ Auth يتدمج.
        private int? CurrentUserId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (int.TryParse(claim, out var id)) return id;
#if DEBUG
            return 1;
#else
            return null;
#endif
        }

        [HttpGet]
        public async Task<IActionResult> Get()
        {
            if (CurrentUserId() is not int uid) return Unauthorized();
            return Ok(await _cart.GetCartAsync(uid));
        }

        [HttpPost("items")]
        public async Task<IActionResult> Add([FromBody] AddItemRequest req)
        {
            if (CurrentUserId() is not int uid) return Unauthorized();
            var result = await _cart.AddAsync(uid, req.ProductId, req.Quantity);
            return result.Success ? Ok(await _cart.GetCartAsync(uid)) : ToError(result);
        }

        [HttpPut("items/{productId:int}")]
        public async Task<IActionResult> UpdateQuantity(int productId, [FromBody] UpdateQuantityRequest req)
        {
            if (CurrentUserId() is not int uid) return Unauthorized();
            var result = await _cart.UpdateQuantityAsync(uid, productId, req.Quantity);
            return result.Success ? Ok(await _cart.GetCartAsync(uid)) : ToError(result);
        }

        [HttpDelete("items/{productId:int}")]
        public async Task<IActionResult> Remove(int productId)
        {
            if (CurrentUserId() is not int uid) return Unauthorized();
            var result = await _cart.RemoveAsync(uid, productId);
            return result.Success ? Ok(await _cart.GetCartAsync(uid)) : ToError(result);
        }

        [HttpDelete]
        public async Task<IActionResult> Clear()
        {
            if (CurrentUserId() is not int uid) return Unauthorized();
            await _cart.ClearAsync(uid);
            return NoContent();
        }
    }
}