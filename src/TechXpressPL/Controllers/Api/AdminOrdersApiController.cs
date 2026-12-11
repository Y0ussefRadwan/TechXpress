using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TechXpressBLL.DTOs.Orders;
using TechXpressBLL.Interfaces;

namespace TechXpressPL.Controllers.Api
{
    // Admin-only: every order of every customer.
    [Authorize(Roles = "Admin")]
    [Route("api/admin/orders")]
    public class AdminOrdersApiController : ApiControllerBase
    {
        private readonly IOrderService _orders;
        public AdminOrdersApiController(IOrderService orders) => _orders = orders;

        public record UpdateStatusRequest(string Status);

        // GET /api/admin/orders?status=Processing&search=ahmed&page=1&pageSize=20
        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] AdminOrderQueryDto query)
        {
            var result = await _orders.GetAllAsync(query);
            return result.Success ? Ok(result.Data) : ToError(result);
        }

        // GET /api/admin/orders/5
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var result = await _orders.GetByIdAsync(id);
            return result.Success ? Ok(result.Data) : ToError(result);
        }

        // PUT /api/admin/orders/5/status   body: { "status": "Shipped" }
        [HttpPut("{id:int}/status")]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateStatusRequest request)
        {
            var result = await _orders.UpdateStatusAsync(id, request.Status);
            return result.Success ? NoContent() : ToError(result);
        }
    }
}