using System.Security.Cryptography;
using ChefCopilot.Application.Auth.Common;
using ChefCopilot.Application.Common.Interfaces;
using ChefCopilot.Domain.Entities;
using ChefCopilot.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace ChefCopilot.Application.Auth.Commands.LoginDemoChef;

public class LoginDemoChefCommand : IRequest<AuthResponseDto>
{
}

public class LoginDemoChefCommandHandler : IRequestHandler<LoginDemoChefCommand, AuthResponseDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;

    public LoginDemoChefCommandHandler(
        IApplicationDbContext context,
        IPasswordHasher passwordHasher,
        IJwtTokenGenerator jwtTokenGenerator)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _jwtTokenGenerator = jwtTokenGenerator;
    }

    public async Task<AuthResponseDto> Handle(LoginDemoChefCommand request, CancellationToken cancellationToken)
    {
        const string demoEmail = "demo@chefcopilot.app";
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Email.ToLower() == demoEmail, cancellationToken);

        if (user == null)
        {
            var randomPassword = Convert.ToBase64String(RandomNumberGenerator.GetBytes(24));
            user = new User
            {
                Id = Guid.NewGuid(),
                Email = demoEmail,
                PasswordHash = _passwordHasher.HashPassword(randomPassword),
                FullName = "Chef Ejecutivo Demo",
                RestaurantName = "Taller Gastronómico (Demo)",
                Role = "Chef Demo",
                CreatedAt = DateTime.UtcNow
            };
            _context.Users.Add(user);
            await _context.SaveChangesAsync(cancellationToken);
        }

        // Sembrar datos gastronómicos de demostración SOLO si la base de datos está vacía
        if (!await _context.Ingredients.AnyAsync(cancellationToken))
        {
            await SeedDemoKitchenAsync(cancellationToken);
        }

        var (token, expiresAt) = _jwtTokenGenerator.GenerateToken(user);

        return new AuthResponseDto
        {
            UserId = user.Id,
            Email = user.Email,
            FullName = user.FullName,
            RestaurantName = user.RestaurantName,
            Role = user.Role,
            CreatedAt = user.CreatedAt,
            Token = token,
            ExpiresAt = expiresAt,
            Message = "Modo Demostración activado."
        };
    }

    private async Task SeedDemoKitchenAsync(CancellationToken cancellationToken)
    {
        var solomillo = new Ingredient
        {
            Id = Guid.NewGuid(),
            Name = "Solomillo de Vaca Vieja",
            UnitOfMeasure = "Kg",
            WastePercentage = 10,
            ReusableWastePercentage = 15,
            CurrentStock = 12m,
            MinimumStock = 8m,
            IsPurchasedByPiece = true,
            MinPortionsPerPiece = 8,
            MaxPortionsPerPiece = 10,
            DefaultProvider = "Cárnicas Norte",
            Allergens = new List<string>(),
            IsVegetarian = false,
            IsVegan = false
        };

        var rodaballo = new Ingredient
        {
            Id = Guid.NewGuid(),
            Name = "Rodaballo Salvaje",
            UnitOfMeasure = "Kg",
            WastePercentage = 20,
            ReusableWastePercentage = 25,
            CurrentStock = 6m,
            MinimumStock = 5m,
            IsPurchasedByPiece = true,
            MinPortionsPerPiece = 4,
            MaxPortionsPerPiece = 5,
            DefaultProvider = "Lonja del Cantábrico",
            Allergens = new List<string> { "Pescado" },
            IsVegetarian = false,
            IsVegan = false
        };

        var arroz = new Ingredient
        {
            Id = Guid.NewGuid(),
            Name = "Arroz Bomba D.O.",
            UnitOfMeasure = "Kg",
            WastePercentage = 0,
            ReusableWastePercentage = 0,
            CurrentStock = 25m,
            MinimumStock = 10m,
            IsPurchasedByPiece = false,
            DefaultProvider = "Molino Valencià",
            Allergens = new List<string>(),
            IsVegetarian = true,
            IsVegan = true
        };

        var trufa = new Ingredient
        {
            Id = Guid.NewGuid(),
            Name = "Trufa Negra Melanosporum",
            UnitOfMeasure = "Kg",
            WastePercentage = 5,
            ReusableWastePercentage = 10,
            CurrentStock = 0.25m,
            MinimumStock = 0.50m,
            IsPurchasedByPiece = false,
            DefaultProvider = "Trufas de Teruel",
            Allergens = new List<string>(),
            IsVegetarian = true,
            IsVegan = true
        };

        var mantequilla = new Ingredient
        {
            Id = Guid.NewGuid(),
            Name = "Mantequilla Noisette",
            UnitOfMeasure = "Kg",
            WastePercentage = 0,
            ReusableWastePercentage = 0,
            CurrentStock = 8m,
            MinimumStock = 4m,
            IsPurchasedByPiece = false,
            DefaultProvider = "Lácteos del Valle",
            Allergens = new List<string> { "Lácteos" },
            IsVegetarian = true,
            IsVegan = false
        };

        var esparrago = new Ingredient
        {
            Id = Guid.NewGuid(),
            Name = "Espárrago Blanco de Navarra",
            UnitOfMeasure = "Kg",
            WastePercentage = 18,
            ReusableWastePercentage = 12,
            CurrentStock = 14m,
            MinimumStock = 6m,
            IsPurchasedByPiece = false,
            DefaultProvider = "Huerta Ribera",
            Allergens = new List<string>(),
            IsVegetarian = true,
            IsVegan = true
        };

        _context.Ingredients.AddRange(solomillo, rodaballo, arroz, trufa, mantequilla, esparrago);

        var dishSolomillo = new Dish
        {
            Id = Guid.NewGuid(),
            Name = "Solomillo Rossini de Vaca Vieja",
            Description = "Medallón marcado a la brasa con jugo reducido de trufa negra y mantequilla noisette.",
            Category = "Principales",
            Ingredients = new List<DishIngredient>
            {
                new() { Id = Guid.NewGuid(), IngredientId = solomillo.Id, Quantity = 0.22m },
                new() { Id = Guid.NewGuid(), IngredientId = trufa.Id, Quantity = 0.008m },
                new() { Id = Guid.NewGuid(), IngredientId = mantequilla.Id, Quantity = 0.025m }
            }
        };

        var dishRodaballo = new Dish
        {
            Id = Guid.NewGuid(),
            Name = "Rodaballo Salvaje al Pil-Pil Suave",
            Description = "Lomo limpio de rodaballo emulsionado en su propio colágeno y espárragos tiernos.",
            Category = "Pescados",
            Ingredients = new List<DishIngredient>
            {
                new() { Id = Guid.NewGuid(), IngredientId = rodaballo.Id, Quantity = 0.26m },
                new() { Id = Guid.NewGuid(), IngredientId = esparrago.Id, Quantity = 0.12m }
            }
        };

        var dishRisottoVegano = new Dish
        {
            Id = Guid.NewGuid(),
            Name = "Arroz Meloso de Trufa y Espárragos (Vegano / Sin Gluten)",
            Description = "Alternativa 100% vegetal sin lactosa ni gluten mantecada con caldo de puntas de espárrago.",
            Category = "Especiales",
            Ingredients = new List<DishIngredient>
            {
                new() { Id = Guid.NewGuid(), IngredientId = arroz.Id, Quantity = 0.09m },
                new() { Id = Guid.NewGuid(), IngredientId = esparrago.Id, Quantity = 0.14m },
                new() { Id = Guid.NewGuid(), IngredientId = trufa.Id, Quantity = 0.01m }
            }
        };

        var dishEntranteEsparrago = new Dish
        {
            Id = Guid.NewGuid(),
            Name = "Espárragos Blancos a la Brasa & Emulsión de Mantequilla",
            Description = "Yemas de Navarra glaseadas con beurre blanc ligero.",
            Category = "Entrantes",
            Ingredients = new List<DishIngredient>
            {
                new() { Id = Guid.NewGuid(), IngredientId = esparrago.Id, Quantity = 0.18m },
                new() { Id = Guid.NewGuid(), IngredientId = mantequilla.Id, Quantity = 0.03m }
            }
        };

        _context.Dishes.AddRange(dishSolomillo, dishRodaballo, dishRisottoVegano, dishEntranteEsparrago);

        var galaEvent = new Event
        {
            Id = Guid.NewGuid(),
            Name = "Gran Gala Finca Los Olivos",
            EventDate = DateTime.UtcNow.Date.AddDays(12),
            StandardGuests = 120,
            Status = EventStatus.Planned,
            MenuDishes = new List<Dish> { dishEntranteEsparrago, dishSolomillo },
            DietaryRequirements = new List<EventDietaryRequirement>
            {
                new()
                {
                    Id = Guid.NewGuid(),
                    RequirementName = "Celíaco / Sin Gluten",
                    GuestCount = 6,
                    ReplacedDishId = dishEntranteEsparrago.Id,
                    SubstituteDishId = dishRodaballo.Id,
                    Notes = "Emplatar en partida separada sin contaminación cruzada"
                },
                new()
                {
                    Id = Guid.NewGuid(),
                    RequirementName = "Vegano",
                    GuestCount = 8,
                    ReplacedDishId = dishSolomillo.Id,
                    SubstituteDishId = dishRisottoVegano.Id,
                    Notes = "Sin mantequilla ni fondos animales"
                }
            }
        };

        _context.Events.Add(galaEvent);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
