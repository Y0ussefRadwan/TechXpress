using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TechXpressBLL.DTOs.Orders;
using TechXpressBLL.Interfaces;

namespace TechXpressPL.Controllers.Api
{
    [Authorize]
    [Route("api/orders")]
    public class OrdersApiController : ApiControllerBase
    {
        private readonly IOrderService _orders;
        public OrdersApiController(IOrderService orders) => _orders = orders;

        private int? CurrentUserId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(claim, out var id) ? id : null;
        }

        // POST /api/orders/checkout   (the card number never comes here; the demo card check stays in the browser)
        [HttpPost("checkout")]
        public async Task<IActionResult> Checkout([FromBody] CheckoutRequestDto request)
        {
            if (CurrentUserId() is not int uid) return Unauthorized();
            if (User.IsInRole("Admin"))
                return StatusCode(StatusCodes.Status403Forbidden, new { message = "Admin accounts cannot place orders." });

            var result = await _orders.CheckoutAsync(uid, request);
            return result.Success ? Ok(result.Data) : ToError(result);
        }

        // GET /api/orders   (my orders, newest first)
        [HttpGet]
        public async Task<IActionResult> GetMine()
        {
            if (CurrentUserId() is not int uid) return Unauthorized();
            return Ok(await _orders.GetMyOrdersAsync(uid));
        }

        // GET /api/orders/5
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            if (CurrentUserId() is not int uid) return Unauthorized();
            var result = await _orders.GetMyOrderAsync(uid, id);
            return result.Success ? Ok(result.Data) : ToError(result);
        }

        // POST /api/orders/5/cancel
        [HttpPost("{id:int}/cancel")]
        public async Task<IActionResult> Cancel(int id)
        {
            if (CurrentUserId() is not int uid) return Unauthorized();
            var result = await _orders.CancelAsync(uid, id);
            return result.Success ? NoContent() : ToError(result);
        }

        // GET /api/orders/admin
        [HttpGet("admin")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAdminOrderForAdmin()
        {
            var orders = await _orders.GetAllOrdersAsync();
            return Ok(orders);
        }

        // GET /api/orders/admin/5
        [HttpGet("admin/{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAdminOrderDetails(int id)
        {
            var result = await _orders.GetOrderDetailsAsync(id);
            return result.Success ? Ok(result.Data) : ToError(result);
        }

        // patch /api/orders/admin/5/status
        [HttpPatch("admin/{id:int}/status")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateAdminOrderStatus(int id, [FromBody] UpdateOrderStatusRequest request)
        {
            var result = await _orders.UpdateOrderStatusAsync(id, request.Status);
            return result.Success ? NoContent() : ToError(result);
        }
    }
}