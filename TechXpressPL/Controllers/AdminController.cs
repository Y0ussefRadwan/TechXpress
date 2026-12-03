using Microsoft.AspNetCore.Mvc;

namespace TechXpressPL.Controllers
{
    public class AdminController : Controller
    {
        public IActionResult Index()
        {
            return View();
        }
    }
}
