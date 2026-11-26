using FluentValidation;

namespace ChefCopilot.Application.Ingredients.Commands;

public class DeleteIngredientCommandValidator : AbstractValidator<DeleteIngredientCommand>
{
    public DeleteIngredientCommandValidator()
    {
        RuleFor(v => v.Id)
            .NotEmpty().WithMessage("El ID del ingrediente es obligatorio.");
    }
}
