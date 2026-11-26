export interface DishIngredient {
  ingredientId: string
  ingredientName: string
  unitOfMeasure: string
  quantity: number
  wastePercentage: number
  reusableWastePercentage: number
  allergens: string[]
  isVegetarian: boolean
  isVegan: boolean
}

export interface Dish {
  id: string
  name: string
  description: string
  category: string
  allergens: string[]
  isVegetarian: boolean
  isVegan: boolean
  ingredients: DishIngredient[]
}

export interface CreateDishIngredientDto {
  ingredientId: string
  quantity: number
}

export interface CreateDishRequest {
  name: string
  description: string
  category: string
  ingredients: CreateDishIngredientDto[]
}

export interface UpdateDishRequest {
  id: string
  name: string
  description: string
  category: string
  ingredients: CreateDishIngredientDto[]
}
