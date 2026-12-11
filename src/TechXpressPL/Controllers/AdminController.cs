
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TechXpressBLL.Interfaces;
using TechXpressBLL.DTOs.Products;
using TechXpressBLL.DTOs.Admin;

namespace TechXpressPL.Controllers
{
    [Authorize(Roles = "Admin")]
    public class AdminController : Controller
    {
        private readonly IAdminService _adminService;
        private readonly IProductService _productService;
        private readonly ICategoryService _categoryService;

        public AdminController(
            IAdminService adminService,
            IProductService productService,
            ICategoryService categoryService)
        {
            _adminService = adminService;
            _productService = productService;
            _categoryService = categoryService;
        }

        public async Task<IActionResult> Index()
        {
            var dashboardStats = await _adminService.GetDashboardStatsAsync();
            return View(dashboardStats);
        }

        [HttpGet]
        public async Task<IActionResult> GetProducts([FromQuery] ProductQueryDto query)
        {
            var products = await _productService.GetPagedAsync(query, includeInactive: true);
            return Json(products);
        }

        [HttpGet]
        public async Task<IActionResult> GetCategories()
        {
            var categories = await _categoryService.GetAllAsync();
            return Json(categories);
        }

        [HttpGet]
        public async Task<IActionResult> GetCustomers()
        {
            var customers = await _adminService.GetCustomersAsync();
            return Json(customers);
        }
    }
}
