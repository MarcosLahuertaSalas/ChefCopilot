using ChefCopilot.Application.Common.Interfaces;
using ChefCopilot.Infrastructure.Persistence;
using ChefCopilot.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ChefCopilot.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var rawConnectionString = configuration.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(rawConnectionString))
        {
            throw new InvalidOperationException(
                "No se ha configurado ConnectionStrings:DefaultConnection. Usa 'dotnet user-secrets' en desarrollo o la variable de entorno ConnectionStrings__DefaultConnection en producción.");
        }

        var connectionString = NormalizeConnectionString(rawConnectionString);

        services.AddDbContext<ChefCopilotDbContext>(options =>
            options.UseMySql(
                connectionString,
                new MySqlServerVersion(new Version(8, 0, 36)),
                mySqlOptions => mySqlOptions.EnableRetryOnFailure(
                    maxRetryCount: 5,
                    maxRetryDelay: TimeSpan.FromSeconds(10),
                    errorNumbersToAdd: null)));

        services.AddScoped<IApplicationDbContext>(provider =>
            provider.GetRequiredService<ChefCopilotDbContext>());

        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<JwtSigningCredentialsProvider>();
        services.AddSingleton<IJwtTokenGenerator, JwtTokenGenerator>();

        return services;
    }

    private static string NormalizeConnectionString(string raw)
    {
        var trimmed = raw.Trim();
        if (!trimmed.StartsWith("mysql://", StringComparison.OrdinalIgnoreCase) &&
            !trimmed.StartsWith("mysqls://", StringComparison.OrdinalIgnoreCase))
        {
            return trimmed;
        }

        var uri = new Uri(trimmed);
        var host = uri.Host;
        var port = uri.Port > 0 ? uri.Port : 3306;
        var database = uri.AbsolutePath.Trim('/');
        if (string.IsNullOrWhiteSpace(database))
        {
            database = "defaultdb";
        }

        var userInfoParts = uri.UserInfo.Split(':', 2);
        var uid = userInfoParts.Length > 0 ? Uri.UnescapeDataString(userInfoParts[0]) : string.Empty;
        var pwd = userInfoParts.Length > 1 ? Uri.UnescapeDataString(userInfoParts[1]) : string.Empty;

        return $"Server={host};Port={port};Database={database};Uid={uid};Pwd={pwd};SslMode=Required;";
    }
}
