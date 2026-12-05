using TechXpressBLL.DTOs.Categories;
using TechXpressBLL.DTOs.Common;
using TechXpressBLL.Interfaces;
using TechXpressDAL.Entities;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressBLL.Services
{
    public class CategoryService : ICategoryService
    {
        private readonly ICategoryRepository _categories;

        public CategoryService(ICategoryRepository categories) => _categories = categories;

        public async Task<List<CategoryDto>> GetAllAsync()
        {
            var all = await _categories.GetAllWithCountsAsync();
            return all.Select(c => new CategoryDto
            {
                Id = c.Id,
                Name = c.Name,
                Description = c.Description,
                ProductCount = c.ProductCount
            }).ToList();
        }

        public async Task<ServiceResult<CategoryDto>> GetByIdAsync(int id)
        {
            var all = await _categories.GetAllWithCountsAsync();
            var match = all.FirstOrDefault(c => c.Id == id);
            return match is null
                ? ServiceResult<CategoryDto>.Fail(ServiceError.NotFound, "Category not found.")
                : ServiceResult<CategoryDto>.Ok(new CategoryDto
                {
                    Id = match.Id,
                    Name = match.Name,
                    Description = match.Description,
                    ProductCount = match.ProductCount
                });
        }

        public async Task<ServiceResult<CategoryDto>> CreateAsync(CategorySaveDto dto)
        {
            var name = dto.Name?.Trim() ?? "";
            if (name.Length == 0) return ServiceResult<CategoryDto>.Fail(ServiceError.Validation, "Name is required.");
            if (name.Length > 100) return ServiceResult<CategoryDto>.Fail(ServiceError.Validation, "Name must be 100 characters or fewer.");
            if (dto.Description is { Length: > 500 }) return ServiceResult<CategoryDto>.Fail(ServiceError.Validation, "Description must be 500 characters or fewer.");
            if (await _categories.NameExistsAsync(name))
                return ServiceResult<CategoryDto>.Fail(ServiceError.Conflict, "A category with this name already exists.");

            var category = new Category
            {
                Name = name,
                Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim()
            };
            await _categories.AddAsync(category);
            await _categories.SaveChangesAsync();

            return ServiceResult<CategoryDto>.Ok(new CategoryDto
            {
                Id = category.Id,
                Name = category.Name,
                Description = category.Description,
                ProductCount = 0
            });
        }

        public async Task<ServiceResult<CategoryDto>> UpdateAsync(int id, CategorySaveDto dto)
        {
            var category = await _categories.GetByIdAsync(id, track: true);
            if (category is null)
                return ServiceResult<CategoryDto>.Fail(ServiceError.NotFound, "Category not found.");

            var name = dto.Name?.Trim() ?? "";
            if (name.Length == 0) return ServiceResult<CategoryDto>.Fail(ServiceError.Validation, "Name is required.");
            if (name.Length > 100) return ServiceResult<CategoryDto>.Fail(ServiceError.Validation, "Name must be 100 characters or fewer.");
            if (dto.Description is { Length: > 500 }) return ServiceResult<CategoryDto>.Fail(ServiceError.Validation, "Description must be 500 characters or fewer.");
            if (await _categories.NameExistsAsync(name, excludeId: id))
                return ServiceResult<CategoryDto>.Fail(ServiceError.Conflict, "A category with this name already exists.");

            category.Name = name;
            category.Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim();
            await _categories.SaveChangesAsync();

            return await GetByIdAsync(id);
        }

        public async Task<ServiceResult> DeleteAsync(int id)
        {
            var category = await _categories.GetByIdAsync(id, track: true);
            if (category is null)
                return ServiceResult.Fail(ServiceError.NotFound, "Category not found.");

            if (await _categories.HasProductsAsync(id))
                return ServiceResult.Fail(ServiceError.Conflict,
                    "This category still has products. Move or remove them before deleting the category.");

            _categories.Remove(category);
            await _categories.SaveChangesAsync();
            return ServiceResult.Ok();
        }
    }
}
