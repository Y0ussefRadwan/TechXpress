using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TechXpressBLL.DTOs.Products;
using TechXpressBLL.Interfaces;

namespace TechXpressPL.Controllers.Api
{
    [Route("api/products")]
    public class ProductsApiController : ApiControllerBase
    {
        private readonly IProductService _products;

        public ProductsApiController(IProductService products) => _products = products;

        // GET /api/products?search=&categoryId=&brands=a&brands=b&minPrice=&maxPrice=&inStockOnly=&sort=low|high|name|newest&page=1&pageSize=12
        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] ProductQueryDto query) =>
            Ok(await _products.GetPagedAsync(query));

        // GET /api/products/facets?categoryId=&search=   (brand counts + max price for the sidebar)
        [HttpGet("facets")]
        public async Task<IActionResult> GetFacets([FromQuery] ProductQueryDto query) =>
            Ok(await _products.GetFacetsAsync(query));

        // GET /api/products/by-ids?ids=1001&ids=1002   (compare / wishlist screens, max 50)
        [HttpGet("by-ids")]
        public async Task<IActionResult> GetByIds([FromQuery] int[] ids) =>
            Ok(await _products.GetByIdsAsync(ids ?? Array.Empty<int>()));

        // GET /api/products/1001
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var result = await _products.GetByIdAsync(id);
            return result.Success ? Ok(result.Data) : ToError(result);
        }

        // ---- Admin endpoints ----
        // Admin only (Youssef's cookie auth + Admin role).

        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] ProductSaveDto dto)
        {
            var result = await _products.CreateAsync(dto);
            return result.Success
                ? CreatedAtAction(nameof(GetById), new { id = result.Data!.Id }, result.Data)
                : ToError(result);
        }

        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] ProductSaveDto dto)
        {
            var result = await _products.UpdateAsync(id, dto);
            return result.Success ? Ok(result.Data) : ToError(result);
        }

        public record SetActiveRequest(bool IsActive);

        [Authorize(Roles = "Admin")]
        [HttpPatch("{id:int}/active")]
        public async Task<IActionResult> SetActive(int id, [FromBody] SetActiveRequest request)
        {
            var result = await _products.SetActiveAsync(id, request.IsActive);
            return result.Success ? NoContent() : ToError(result);
        }
    }
}
