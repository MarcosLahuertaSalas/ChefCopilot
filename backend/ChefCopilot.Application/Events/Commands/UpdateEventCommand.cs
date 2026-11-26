using ChefCopilot.Application.Common.Exceptions;
using ChefCopilot.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace ChefCopilot.Application.Events.Commands;

public class UpdateEventCommand : IRequest
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public DateTime EventDate { get; set; }
    public int StandardGuests { get; set; }
    public List<Guid> DishIds { get; set; } = new();
    public List<Common.CreateEventDietaryRequirementDto> DietaryRequirements { get; set; } = new();
}

public class UpdateEventCommandHandler : IRequestHandler<UpdateEventCommand>
{
    private readonly IApplicationDbContext _context;

    public UpdateEventCommandHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task Handle(UpdateEventCommand request, CancellationToken cancellationToken)
    {
        var entity = await _context.Events
            .Include(e => e.MenuDishes)
            .Include(e => e.DietaryRequirements)
            .FirstOrDefaultAsync(e => e.Id == request.Id, cancellationToken);

        if (entity == null)
        {
            throw new NotFoundException($"El evento con ID {request.Id} no existe.");
        }

        entity.Name = request.Name;
        entity.EventDate = request.EventDate;
        entity.StandardGuests = request.StandardGuests;

        // 1. Actualizamos los platos asignados al menú
        var dishes = await _context.Dishes
            .Where(d => request.DishIds.Contains(d.Id))
            .ToListAsync(cancellationToken);

        entity.MenuDishes.Clear();
        foreach (var dish in dishes)
        {
            entity.MenuDishes.Add(dish);
        }

        // 2. Actualizamos las excepciones dietéticas de forma segura en EF Core
        _context.EventDietaryRequirements.RemoveRange(entity.DietaryRequirements);

        foreach (var dr in request.DietaryRequirements)
        {
            var reqEntity = new Domain.Entities.EventDietaryRequirement
            {
                Id = Guid.NewGuid(),
                EventId = entity.Id,
                RequirementName = dr.RequirementName.Trim(),
                GuestCount = dr.GuestCount,
                ReplacedDishId = dr.ReplacedDishId,
                SubstituteDishId = dr.SubstituteDishId,
                Notes = dr.Notes?.Trim()
            };
            _context.EventDietaryRequirements.Add(reqEntity);
        }

        await _context.SaveChangesAsync(cancellationToken);
    }
}
