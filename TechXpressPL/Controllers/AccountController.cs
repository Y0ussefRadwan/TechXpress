
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;

using TechXpressBLL.DTOs.Auth;
using TechXpressBLL.DTOs.Users;
using TechXpressBLL.Interfaces;
using TechXpressPL.ViewModels;

namespace TechXpressPL.Controllers
{
    public class AccountController : Controller
    {
        private readonly IAuthService _authService;
        private readonly IUserService _userService;
        private readonly IWebHostEnvironment _environment;

        public AccountController(
            IAuthService authService,
            IUserService userService,
            IWebHostEnvironment environment)
        {
            _authService = authService;
            _userService = userService;
            _environment = environment;
        }

        // ================= LOGIN =================

        [AllowAnonymous]
        [HttpGet]
        public IActionResult Login()
        {
            if (User.Identity?.IsAuthenticated == true)
                return RedirectToAction(nameof(Index));

            return View();
        }

        [AllowAnonymous]
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Login(LoginViewModel model)
        {
            if (!ModelState.IsValid)
                return View(model);

            var dto = new LoginDto
            {
                EmailOrUserName = model.EmailOrUserName,
                Password = model.Password,
                RememberMe = model.RememberMe
            };

            var result = await _authService.ValidateCredentialsAsync(dto);

            if (!result.Succeeded || result.User == null)
            {
                foreach (var error in result.Errors)
                    ModelState.AddModelError(string.Empty, error);

                return View(model);
            }

            var user = result.User;

            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Name, user.UserName),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim("FullName", user.FullName ?? user.UserName)
            };

            foreach (var role in user.Roles)
                claims.Add(new Claim(ClaimTypes.Role, role));

            var identity = new ClaimsIdentity(
                claims,
                CookieAuthenticationDefaults.AuthenticationScheme);

            var principal = new ClaimsPrincipal(identity);

            var authProperties = new AuthenticationProperties
            {
                IsPersistent = model.RememberMe,
                ExpiresUtc = model.RememberMe
                    ? DateTimeOffset.UtcNow.AddDays(7)
                    : null
            };

            await HttpContext.SignInAsync(
                CookieAuthenticationDefaults.AuthenticationScheme,
                principal,
                authProperties);

            return RedirectToAction(nameof(Index));
        }

        // ================= REGISTER =================

        [AllowAnonymous]
        [HttpGet]
        public IActionResult Register()
        {
            if (User.Identity?.IsAuthenticated == true)
                return RedirectToAction(nameof(Index));

            return View();
        }

        [AllowAnonymous]
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Register(RegisterViewModel model)
        {
            if (!ModelState.IsValid)
                return View(model);

            var dto = new RegisterDto
            {
                FullName = model.FullName,
                Email = model.Email,
                Password = model.Password,
                ConfirmPassword = model.ConfirmPassword
            };

            var result = await _authService.RegisterAsync(dto);

            if (!result.Succeeded)
            {
                foreach (var error in result.Errors)
                    ModelState.AddModelError(string.Empty, error);

                return View(model);
            }

            TempData["SuccessMessage"] =
                "تم إنشاء حسابك بنجاح، يمكنك تسجيل الدخول الآن.";

            return RedirectToAction(nameof(Login));
        }

        // ================= LOGOUT =================

        [Authorize]
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Logout()
        {
            await HttpContext.SignOutAsync(
                CookieAuthenticationDefaults.AuthenticationScheme);

            return RedirectToAction(nameof(Login));
        }

        // ================= ACCOUNT =================

        [Authorize]
        [HttpGet]
        public async Task<IActionResult> Index()
        {
            var userId = GetCurrentUserId();

            if (userId == null)
                return Challenge();

            var user = await _userService.GetByIdAsync(userId.Value);

            if (user == null)
                return NotFound();

            var model = new ProfileViewModel
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                UserName = user.UserName,
                PhoneNumber = user.PhoneNumber,
                Address = user.Address,
                City = user.City,
                CreatedAt = user.CreatedAt
            };

            return View(model);
        }

        [Authorize]
        [HttpGet]
        public IActionResult Wishlist()
        {
            return View();
        }

        // ================= UPDATE PROFILE =================

        [Authorize]
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> UpdateProfile(ProfileViewModel model)
        {
            var userId = GetCurrentUserId();

            if (userId == null)
                return Challenge();

            if (!ModelState.IsValid)
            {
                var currentUser = await _userService.GetByIdAsync(userId.Value);

                if (currentUser == null)
                    return NotFound();

                model.Id = currentUser.Id;
                model.Email = currentUser.Email;
                model.UserName = currentUser.UserName;
                model.CreatedAt = currentUser.CreatedAt;
                model.Address = currentUser.Address;
                model.City = currentUser.City;

                return View("Index", model);
            }

            var dto = new UpdateProfileDto
            {
                FullName = model.FullName,
                PhoneNumber = model.PhoneNumber,
                Address = model.Address,
                City = model.City
            };

            var result = await _userService.UpdateProfileAsync(
                userId.Value,
                dto);

            if (!result.Succeeded)
            {
                foreach (var error in result.Errors)
                    ModelState.AddModelError(string.Empty, error);

                var currentUser = await _userService.GetByIdAsync(userId.Value);

                if (currentUser == null)
                    return NotFound();

                model.Id = currentUser.Id;
                model.Email = currentUser.Email;
                model.UserName = currentUser.UserName;
                model.CreatedAt = currentUser.CreatedAt;
                model.Address = currentUser.Address;
                model.City = currentUser.City;

                return View("Index", model);
            }

            TempData["SuccessMessage"] = "تم تحديث بياناتك بنجاح.";

            return RedirectToAction(nameof(Index));
        }

        // ================= HELPER =================

        private int? GetCurrentUserId()
        {
            var userIdValue = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (int.TryParse(userIdValue, out int userId))
                return userId;

            return null;
        }

        // ================= FORGOT PASSWORD =================

        [AllowAnonymous]
        [HttpGet]
        public IActionResult ForgotPassword()
        {
            return View();
        }

        // Request OTP
        [AllowAnonymous]
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> ForgotPassword(string email)
        {
            var result = await _authService.RequestPasswordResetAsync(email);

            if (!result.Succeeded)
            {
                ViewBag.ErrorMessage =
                    result.Errors.FirstOrDefault()
                    ?? "تعذر تنفيذ الطلب.";

                return View();
            }

            ViewBag.ShowResetForm = true;
            ViewBag.Email = email;

            // Development only
            if (_environment.IsDevelopment())
            {
                ViewBag.ResetCode = result.ResetCode;
            }

            return View();
        }

        // Verify OTP and Reset Password
        [AllowAnonymous]
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> ResetPassword(
            string code,
            string newPassword,
            string confirmPassword)
        {
            ViewBag.ShowResetForm = true;

            if (string.IsNullOrWhiteSpace(newPassword) ||
                newPassword != confirmPassword)
            {
                ViewBag.ErrorMessage =
                    "كلمتا المرور غير متطابقتين أو غير صحيحتين.";

                return View("ForgotPassword");
            }

            var result = await _authService.ResetPasswordAsync(
                code,
                newPassword);

            if (!result.Succeeded)
            {
                ViewBag.ErrorMessage =
                    result.Errors.FirstOrDefault()
                    ?? "كود التحقق غير صحيح أو انتهت صلاحيته.";

                return View("ForgotPassword");
            }

            TempData["SuccessMessage"] =
                "تم تغيير كلمة المرور بنجاح. يمكنك تسجيل الدخول الآن.";

            return RedirectToAction(nameof(Login));
        }
    }
}