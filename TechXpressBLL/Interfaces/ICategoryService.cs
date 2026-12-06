using TechXpressBLL.DTOs.Categories;
using TechXpressBLL.DTOs.Common;

namespace TechXpressBLL.Interfaces
{
    public interface ICategoryService
    {
        Task<List<CategoryDto>> GetAllAsync();
        Task<ServiceResult<CategoryDto>> GetByIdAsync(int id);
        Task<ServiceResult<CategoryDto>> CreateAsync(CategorySaveDto dto);
        Task<ServiceResult<CategoryDto>> UpdateAsync(int id, CategorySaveDto dto);
        // Policy: a category that still has products (active or not) cannot be deleted.
        Task<ServiceResult> DeleteAsync(int id);
    }
}
