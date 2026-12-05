using System.Reflection;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using TechXpressDAL.Data;

namespace TechXpressDAL.Seed
{
    public static class DbSeeder
    {
        // 1) Adopts a database that was created from the original TechXpress.sql (so InitialCreate is not run on top of it).
        // 2) Applies pending EF Core migrations.
        // 3) Loads the dataset ONLY if the Categories and Products tables are both empty.
        // Safe to run on every startup: it never touches existing data.
        public static async Task InitializeAsync(TechXpressDbContext db)
        {
            await BaselineExistingDatabaseAsync(db);
            await db.Database.MigrateAsync();

            if (await db.Categories.AnyAsync() || await db.Products.AnyAsync())
                return;

            var sql = ReadEmbeddedSeed();
            var batches = Regex.Split(sql, @"^\s*GO\s*$", RegexOptions.Multiline | RegexOptions.IgnoreCase)
                               .Where(b => !string.IsNullOrWhiteSpace(b));

            // IDENTITY_INSERT is per-session, so one connection + one transaction for all batches.
            await db.Database.OpenConnectionAsync();
            try
            {
                await using var tx = await db.Database.BeginTransactionAsync();
                var connection = db.Database.GetDbConnection();
                var dbTx = tx.GetDbTransaction();

                foreach (var batch in batches)
                {
                    await using var cmd = connection.CreateCommand();
                    cmd.Transaction = dbTx;
                    cmd.CommandText = batch;
                    cmd.CommandTimeout = 120;
                    await cmd.ExecuteNonQueryAsync();
                }

                await tx.CommitAsync();
            }
            finally
            {
                await db.Database.CloseConnectionAsync();
            }
        }

        // A database created by running the original TechXpress.sql already has Categories and Products
        // but no __EFMigrationsHistory. Without this step MigrateAsync() would try to run InitialCreate
        // and fail with "There is already an object named 'Categories'". Here we only RECORD InitialCreate
        // as applied; no table is created, altered or dropped and no data is touched.
        private static async Task BaselineExistingDatabaseAsync(TechXpressDbContext db)
        {
            if (!await db.Database.CanConnectAsync()) return;                    // brand-new database: nothing to adopt
            if ((await db.Database.GetAppliedMigrationsAsync()).Any()) return;   // already managed by EF

            var tables = await db.Database
                .SqlQueryRaw<string>("SELECT name AS [Value] FROM sys.tables WHERE schema_id = SCHEMA_ID(N'dbo') AND name IN (N'Categories', N'Products')")
                .ToListAsync();

            if (tables.Count == 0) return;                                       // empty database: MigrateAsync creates everything
            if (tables.Count != 2)
                throw new InvalidOperationException(
                    "The database has only one of the Categories/Products tables. Fix it manually; the app will not guess.");

            var productColumns = (await db.Database
                .SqlQueryRaw<int>("SELECT COUNT(*) AS [Value] FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Products]')")
                .ToListAsync())[0];
            var categoryColumns = (await db.Database
                .SqlQueryRaw<int>("SELECT COUNT(*) AS [Value] FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Categories]')")
                .ToListAsync())[0];

            if (productColumns != 10 || categoryColumns != 3)
                throw new InvalidOperationException(
                    $"Existing tables do not match the model (Products has {productColumns} columns, expected 10; " +
                    $"Categories has {categoryColumns}, expected 3). Compare the schema before running any migration.");

            var firstMigration = db.Database.GetMigrations().First();
            var version = typeof(DbContext).Assembly
                              .GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion
                              ?.Split('+')[0] ?? "10.0.0";

            await db.Database.ExecuteSqlRawAsync(@"
IF OBJECT_ID(N'[dbo].[__EFMigrationsHistory]') IS NULL
    CREATE TABLE [dbo].[__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );");

            await db.Database.ExecuteSqlRawAsync(@"
IF NOT EXISTS (SELECT 1 FROM [dbo].[__EFMigrationsHistory] WHERE [MigrationId] = {0})
    INSERT INTO [dbo].[__EFMigrationsHistory] ([MigrationId], [ProductVersion]) VALUES ({0}, {1});",
                firstMigration, version);
        }

        private static string ReadEmbeddedSeed()
        {
            var assembly = typeof(DbSeeder).Assembly;
            var name = assembly.GetManifestResourceNames()
                               .Single(n => n.EndsWith("SeedData.sql", StringComparison.OrdinalIgnoreCase));
            using var stream = assembly.GetManifestResourceStream(name)!;
            using var reader = new StreamReader(stream);
            return reader.ReadToEnd();
        }
    }
}
