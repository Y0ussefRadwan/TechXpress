using TechXpressBLL.DTOs.Common;
using TechXpressBLL.DTOs.Products;

namespace TechXpressBLL.Interfaces
{
    public interface IProductService
    {
        // includeInactive is for Admin screens only. Public callers keep the default (false).
        Task<PagedResult<ProductListDto>> GetPagedAsync(ProductQueryDto query, bool includeInactive = false);
        Task<ProductFacetsDto> GetFacetsAsync(ProductQueryDto query);
        Task<ServiceResult<ProductDto>> GetByIdAsync(int id, bool includeInactive = false);
        Task<ServiceResult<ProductDto>> CreateAsync(ProductSaveDto dto);
        Task<ServiceResult<ProductDto>> UpdateAsync(int id, ProductSaveDto dto);
        Task<ServiceResult> SetActiveAsync(int id, bool isActive);

        // Active products by id, in the order requested (max 50). Used by Compare / Wishlist / Cart screens.
        Task<List<ProductDto>> GetByIdsAsync(IEnumerable<int> ids);

        // For the order/checkout service (called in-process, NOT exposed over HTTP).
        // All-or-nothing: if any line cannot be satisfied nothing is changed and a Conflict is returned.
        Task<ServiceResult> DecreaseStockAsync(IEnumerable<StockChangeDto> changes);
        Task<ServiceResult> IncreaseStockAsync(IEnumerable<StockChangeDto> changes);
    }
}
