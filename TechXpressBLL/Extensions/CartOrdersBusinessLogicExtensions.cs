using Microsoft.Extensions.DependencyInjection;
using TechXpressBLL.Interfaces;
using TechXpressBLL.Services;

namespace TechXpressBLL.Extensions
{
    public static class CartOrdersBusinessLogicExtensions
    {
        public static IServiceCollection AddCartOrdersBusinessLogic(this IServiceCollection services)
        {
            services.AddScoped<ICartService, CartService>();
            services.AddScoped<IOrderService, OrderService>();
            services.AddScoped<IPaymentService, PaymentService>();
            return services;
        }
    }
}
