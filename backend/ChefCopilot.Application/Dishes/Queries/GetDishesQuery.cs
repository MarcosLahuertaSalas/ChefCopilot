using ChefCopilot.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace ChefCopilot.Application.Dishes.Queries;

public class DishDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public List<string> Allergens { get; set; } = new();
    public bool IsVegetarian { get; set; }
    public bool IsVegan { get; set; }
    public List<DishIngredientResponseDto> Ingredients { get; set; } = new();
}

public class DishIngredientResponseDto
{
    public Guid IngredientId { get; set; }
    public string IngredientName { get; set; } = string.Empty;
    public string UnitOfMeasure { get; set; } = string.Empty;
    public decimal Quantity { get; set; }
    public decimal WastePercentage { get; set; }
    public decimal ReusableWastePercentage { get; set; }
    public List<string> Allergens { get; set; } = new();
    public bool IsVegetarian { get; set; }
    public bool IsVegan { get; set; }
}

public class GetDishesQuery : IRequest<List<DishDto>> { }

public class GetDishesQueryHandler : IRequestHandler<GetDishesQuery, List<DishDto>>
{
    private readonly IApplicationDbContext _context;

    public GetDishesQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<DishDto>> Handle(GetDishesQuery request, CancellationToken cancellationToken)
    {
        var dishes = await _context.Dishes
            .Include(d => d.Ingredients)
            .ThenInclude(di => di.Ingredient)
            .AsNoTracking()
            .Select(d => new DishDto
            {
                Id = d.Id,
                Name = d.Name,
                Description = d.Description,
                Category = d.Category,
                Ingredients = d.Ingredients.Select(di => new DishIngredientResponseDto
                {
                    IngredientId = di.IngredientId,
                    IngredientName = di.Ingredient.Name,
                    UnitOfMeasure = di.Ingredient.UnitOfMeasure,
                    Quantity = di.Quantity,
                    WastePercentage = di.Ingredient.WastePercentage,
                    ReusableWastePercentage = di.Ingredient.ReusableWastePercentage,
                    Allergens = di.Ingredient.Allergens,
                    IsVegetarian = di.Ingredient.IsVegetarian,
                    IsVegan = di.Ingredient.IsVegan
                }).ToList()
            })
            .ToListAsync(cancellationToken);

        foreach (var dish in dishes)
        {
            dish.Allergens = dish.Ingredients
                .SelectMany(i => i.Allergens ?? Enumerable.Empty<string>())
                .Where(a => !string.IsNullOrWhiteSpace(a))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .OrderBy(a => a)
                .ToList();

            dish.IsVegan = dish.Ingredients.Count > 0 && dish.Ingredients.All(i => i.IsVegan);
            dish.IsVegetarian = dish.Ingredients.Count > 0 && dish.Ingredients.All(i => i.IsVegetarian);
        }

        return dishes;
    }
}
