using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TechXpressBLL.DTOs.Categories;
using TechXpressBLL.Interfaces;

namespace TechXpressPL.Controllers.Api
{
    [Route("api/categories")]
    public class CategoriesApiController : ApiControllerBase
    {
        private readonly ICategoryService _categories;

        public CategoriesApiController(ICategoryService categories) => _categories = categories;

        [HttpGet]
        public async Task<IActionResult> GetAll() => Ok(await _categories.GetAllAsync());

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var result = await _categories.GetByIdAsync(id);
            return result.Success ? Ok(result.Data) : ToError(result);
        }

        // ---- Admin endpoints ----
        // Admin only (Youssef's cookie auth + Admin role).

        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CategorySaveDto dto)
        {
            var result = await _categories.CreateAsync(dto);
            return result.Success
                ? CreatedAtAction(nameof(GetById), new { id = result.Data!.Id }, result.Data)
                : ToError(result);
        }

        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] CategorySaveDto dto)
        {
            var result = await _categories.UpdateAsync(id, dto);
            return result.Success ? Ok(result.Data) : ToError(result);
        }

        [Authorize(Roles = "Admin")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var result = await _categories.DeleteAsync(id);
            return result.Success ? NoContent() : ToError(result);
        }
    }
}
