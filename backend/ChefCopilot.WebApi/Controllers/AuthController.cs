using ChefCopilot.Application.Auth.Commands.LoginDemoChef;
using ChefCopilot.Application.Auth.Commands.LoginUser;
using ChefCopilot.Application.Auth.Commands.RegisterUser;
using ChefCopilot.Application.Auth.Common;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ChefCopilot.WebApi.Controllers;

[EnableRateLimiting("auth")]
public class AuthController : BaseController
{
    // POST api/auth/register
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponseDto>> Register(RegisterUserCommand command)
    {
        var result = await Mediator.Send(command);
        return Ok(result);
    }

    // POST api/auth/login
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(LoginUserCommand command)
    {
        var result = await Mediator.Send(command);
        return Ok(result);
    }

    // POST api/auth/demo
    [HttpPost("demo")]
    public async Task<ActionResult<AuthResponseDto>> DemoLogin()
    {
        var result = await Mediator.Send(new LoginDemoChefCommand());
        return Ok(result);
    }
}
