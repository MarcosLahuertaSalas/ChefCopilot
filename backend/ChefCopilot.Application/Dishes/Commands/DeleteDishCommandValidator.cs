using FluentValidation;

namespace ChefCopilot.Application.Dishes.Commands;

public class DeleteDishCommandValidator : AbstractValidator<DeleteDishCommand>
{
    public DeleteDishCommandValidator()
    {
        RuleFor(v => v.Id)
            .NotEmpty().WithMessage("El ID del plato es obligatorio.");
    }
}
