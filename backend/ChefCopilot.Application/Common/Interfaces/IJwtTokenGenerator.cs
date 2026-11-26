using ChefCopilot.Domain.Entities;

namespace ChefCopilot.Application.Common.Interfaces;

public interface IJwtTokenGenerator
{
    (string Token, DateTime ExpiresAt) GenerateToken(User user);
}
