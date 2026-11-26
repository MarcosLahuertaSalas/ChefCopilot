namespace ChefCopilot.Application.Ingredients.Common;

public class IngredientDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string UnitOfMeasure { get; set; } = string.Empty;
    public decimal WastePercentage { get; set; }
    public decimal ReusableWastePercentage { get; set; }
    public decimal CurrentStock { get; set; }
    public decimal MinimumStock { get; set; }
    public bool IsPurchasedByPiece { get; set; }
    public int? MinPortionsPerPiece { get; set; }
    public int? MaxPortionsPerPiece { get; set; }
    public string DefaultProvider { get; set; } = string.Empty;
    public List<string> Allergens { get; set; } = new();
    public bool IsVegetarian { get; set; }
    public bool IsVegan { get; set; }
}
