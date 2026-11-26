using FluentValidation;

namespace ChefCopilot.Application.Events.Commands;

public class DeleteEventCommandValidator : AbstractValidator<DeleteEventCommand>
{
    public DeleteEventCommandValidator()
    {
        RuleFor(v => v.Id)
            .NotEmpty().WithMessage("El ID del evento es obligatorio.");
    }
}
