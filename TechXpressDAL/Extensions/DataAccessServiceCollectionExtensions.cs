using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TechXpressDAL.Data;
using TechXpressDAL.Repositories;
using TechXpressDAL.Repositories.Interfaces;

namespace TechXpressDAL.Extensions
{
    public static class DataAccessServiceCollectionExtensions
    {
        public static IServiceCollection AddTechXpressDataAccess(this IServiceCollection services, string connectionString)
        {
            services.AddDbContext<TechXpressDbContext>(options => options.UseSqlServer(connectionString));

            services.AddScoped<IProductRepository, ProductRepository>();
            services.AddScoped<ICategoryRepository, CategoryRepository>();
            services.AddScoped<IUserRepository, UserRepository>();
            services.AddScoped<IRoleRepository, RoleRepository>();

            return services;
        }
    }
}
