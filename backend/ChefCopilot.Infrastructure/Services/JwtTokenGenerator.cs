using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using ChefCopilot.Application.Common.Interfaces;
using ChefCopilot.Domain.Entities;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace ChefCopilot.Infrastructure.Services;

public class JwtSigningCredentialsProvider
{
    public string Issuer { get; }
    public string Audience { get; }
    public int ExpirationMinutes { get; }
    public SymmetricSecurityKey SecurityKey { get; }

    public JwtSigningCredentialsProvider(IConfiguration configuration)
    {
        Issuer = configuration["Jwt:Issuer"] ?? "ChefCopilot";
        Audience = configuration["Jwt:Audience"] ?? "ChefCopilotClient";
        ExpirationMinutes = int.TryParse(configuration["Jwt:ExpirationMinutes"], out var mins) && mins > 0
            ? mins
            : 480;

        var configuredKey = configuration["Jwt:SecretKey"];
        var envName = configuration["ASPNETCORE_ENVIRONMENT"]
            ?? Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT")
            ?? Environment.GetEnvironmentVariable("DOTNET_ENVIRONMENT")
            ?? "Production";
        var isDevelopment = string.Equals(envName, "Development", StringComparison.OrdinalIgnoreCase);

        byte[] keyBytes;
        if (string.IsNullOrWhiteSpace(configuredKey) || Encoding.UTF8.GetByteCount(configuredKey) < 32)
        {
            if (!isDevelopment)
            {
                throw new InvalidOperationException(
                    "Debe configurar Jwt__SecretKey con al menos 32 caracteres en producción.");
            }

            keyBytes = RandomNumberGenerator.GetBytes(32);
        }
        else
        {
            keyBytes = Encoding.UTF8.GetBytes(configuredKey);
        }

        SecurityKey = new SymmetricSecurityKey(keyBytes);
    }
}

public class JwtTokenGenerator : IJwtTokenGenerator
{
    private readonly JwtSigningCredentialsProvider _provider;

    public JwtTokenGenerator(JwtSigningCredentialsProvider provider)
    {
        _provider = provider;
    }

    public (string Token, DateTime ExpiresAt) GenerateToken(User user)
    {
        var expiresAt = DateTime.UtcNow.AddMinutes(_provider.ExpirationMinutes);
        var credentials = new SigningCredentials(_provider.SecurityKey, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Role, user.Role),
            new("restaurant", user.RestaurantName),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var token = new JwtSecurityToken(
            issuer: _provider.Issuer,
            audience: _provider.Audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials);

        var serialized = new JwtSecurityTokenHandler().WriteToken(token);
        return (serialized, expiresAt);
    }
}
