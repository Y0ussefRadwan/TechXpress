using Microsoft.Extensions.DependencyInjection;
using TechXpressDAL.Repositories;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressDAL.Extensions
{
    public static class CartOrdersDataAccessExtensions
    {
        public static IServiceCollection AddCartOrdersDataAccess(this IServiceCollection services)
        {
            services.AddScoped<ICartRepository, CartRepository>();
            return services;
        }
    }
}