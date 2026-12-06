using Microsoft.AspNetCore.Mvc;

namespace TechXpressPL.Controllers
{
    public class ProductsController : Controller
    {
        public IActionResult Catalog()
        {
            return View();
        }

        public IActionResult Details()
        {
            return View();
        }

        public IActionResult Compare()
        {
            return View();
        }
    }
}
