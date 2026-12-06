using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using TechXpressDAL.Entities;
using TechXpressBLL.Interfaces;
using TechXpressBLL.Services;

namespace TechXpressBLL.Extensions
{
    public static class BusinessLogicServiceCollectionExtensions
    {
        public static IServiceCollection AddTechXpressBusinessLogic(this IServiceCollection services)
        {
            services.AddScoped<IProductService, ProductService>();
            services.AddScoped<ICategoryService, CategoryService>();
            services.AddScoped<IAdminService, AdminService>();

            // Auth (Youssef)
            services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
            services.AddScoped<IAuthService, AuthService>();
            services.AddScoped<IUserService, UserService>();
            return services;
        }
    }
}
