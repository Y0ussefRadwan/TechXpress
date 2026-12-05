using Microsoft.AspNetCore.Authentication.Cookies;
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
                .AddTechXpressBusinessLogic();

            // Cookie Authentication (Youssef). Roles come from the Users/Roles/UserRoles tables.
            builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
                .AddCookie(options =>
                {
                    options.LoginPath = "/Account/Login";
                    options.LogoutPath = "/Account/Logout";
                    options.AccessDeniedPath = "/Account/Login";

                    options.Cookie.Name = "TechXpress.Auth";
                    options.Cookie.HttpOnly = true;
                    options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
                    options.Cookie.SameSite = SameSiteMode.Lax;

                    options.ExpireTimeSpan = TimeSpan.FromDays(7);
                    options.SlidingExpiration = true;

                    // /api/* must answer 401/403 as JSON clients expect, not redirect to the login page (HTML).
                    options.Events.OnRedirectToLogin = ctx =>
                    {
                        if (ctx.Request.Path.StartsWithSegments("/api")) ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
                        else ctx.Response.Redirect(ctx.RedirectUri);
                        return Task.CompletedTask;
                    };
                    options.Events.OnRedirectToAccessDenied = ctx =>
                    {
                        if (ctx.Request.Path.StartsWithSegments("/api")) ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
                        else ctx.Response.Redirect(ctx.RedirectUri);
                        return Task.CompletedTask;
                    };
                });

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

            app.UseAuthentication();   // must come before UseAuthorization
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
