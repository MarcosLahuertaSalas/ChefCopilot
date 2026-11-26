using FluentValidation;

namespace ChefCopilot.Application.Events.Commands;

public class ReopenEventCommandValidator : AbstractValidator<ReopenEventCommand>
{
    public ReopenEventCommandValidator()
    {
        RuleFor(v => v.EventId)
            .NotEmpty().WithMessage("El ID del evento es obligatorio.");
    }
}
