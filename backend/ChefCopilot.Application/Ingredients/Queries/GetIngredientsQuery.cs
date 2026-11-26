using ChefCopilot.Application.Common.Interfaces;
using ChefCopilot.Application.Ingredients.Common;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace ChefCopilot.Application.Ingredients.Queries;

public class GetIngredientsQuery : IRequest<List<IngredientDto>>
{
}

public class GetIngredientsQueryHandler : IRequestHandler<GetIngredientsQuery, List<IngredientDto>>
{
    private readonly IApplicationDbContext _context;

    public GetIngredientsQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<IngredientDto>> Handle(GetIngredientsQuery request, CancellationToken cancellationToken)
    {
        return await _context.Ingredients
            .AsNoTracking()
            .OrderBy(i => i.Name)
            .Select(i => new IngredientDto
            {
                Id = i.Id,
                Name = i.Name,
                UnitOfMeasure = i.UnitOfMeasure,
                WastePercentage = i.WastePercentage,
                ReusableWastePercentage = i.ReusableWastePercentage,
                CurrentStock = i.CurrentStock,
                MinimumStock = i.MinimumStock,
                IsPurchasedByPiece = i.IsPurchasedByPiece,
                MinPortionsPerPiece = i.MinPortionsPerPiece,
                MaxPortionsPerPiece = i.MaxPortionsPerPiece,
                DefaultProvider = i.DefaultProvider,
                Allergens = i.Allergens,
                IsVegetarian = i.IsVegetarian,
                IsVegan = i.IsVegan
            })
            .ToListAsync(cancellationToken);
    }
}
