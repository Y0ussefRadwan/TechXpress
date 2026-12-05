using TechXpressBLL.Extensions;
using Microsoft.Extensions.DependencyInjection;
using TechXpressDAL.Data;
using TechXpressDAL.Extensions;
using TechXpressDAL.Seed;

namespace TechXpressPL
{
    public class Program
    {
        public static async Task Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            // Add services to the container.
            builder.Services.AddControllersWithViews();

            // Connection string comes from appsettings.json by default.
            // If you use SQL authentication, override it with User Secrets or an environment variable
            // (ConnectionStrings__DefaultConnection) so the password never reaches Git.
            var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Connection string 'DefaultConnection' was not found.");

            builder.Services
     
                .AddTechXpressDataAccess(connectionString)
                .AddTechXpressBusinessLogic()
                .AddCartOrdersDataAccess()
                .AddCartOrdersBusinessLogic();

            var app = builder.Build();

            // Applies pending EF Core migrations and loads the dataset once if the DB is empty.
            using (var scope = app.Services.CreateScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<TechXpressDbContext>();
                await DbSeeder.InitializeAsync(db);
            }

            // Configure the HTTP request pipeline.
            if (!app.Environment.IsDevelopment())
            {
                app.UseExceptionHandler("/Home/Error");
                // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
                app.UseHsts();
            }

            app.UseHttpsRedirection();
            app.UseRouting();

            app.UseAuthorization();

            app.MapStaticAssets();
            app.MapControllerRoute(
                name: "default",
                pattern: "{controller=Home}/{action=Index}/{id?}")
                .WithStaticAssets();

            await app.RunAsync();
        }
    }
}
