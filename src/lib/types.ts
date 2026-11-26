export type Sex = 'male' | 'female';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'veryActive';

export type Weekday =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'supper';

export type ProteinFamily =
  | 'chicken'
  | 'fish'
  | 'seafood'
  | 'egg'
  | 'legume'
  | 'redMeat';

export interface Profile {
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  activity: ActivityLevel;
  cheatDay: Weekday;
  state: string;
  district: string;
}

export interface Budget {
  bmr: number;
  tdee: number;
  bmi: number;
  targetWeightKg: number;
  weeklyBudget: number;
  cheatLimit: number;
  plannedDayTarget: number;
  weeksToGoal: number;
  floor: number;
  warning: string | null;
  maintenance: boolean;
}

export interface IngredientAmount {
  name: string;
  grams: number;
}

export interface Recipe {
  id: string;
  name: string;
  slots: MealSlot[];
  proteinFamily: ProteinFamily;
  ingredients: IngredientAmount[];
  note: string;
  tags: string[];
  kcalPerServing: number;
}

export interface PlannedMeal {
  slot: MealSlot;
  recipeId: string;
  name: string;
  kcal: number;
  ingredients: IngredientAmount[];
}

export interface PlannedDay {
  day: Weekday;
  isCheat: boolean;
  targetKcal: number;
  meals: PlannedMeal[];
  totalKcal: number;
}

export type WeekPlanStatus = 'met' | 'over' | 'under';

export interface WeekPlan {
  days: PlannedDay[];
  budget: Budget;
  cheatLogKcal: number;
  weeklyActualKcal: number;
  status: WeekPlanStatus;
  targetMiss: string | null;
  /** Non-calorie planning limitations (e.g. rotation or supper-cap relaxation). */
  warnings: string[];
}

export interface PriceRecord {
  itemCode: number;
  item: string;
  unit: string;
  price: number;
}

export interface PremisePrice {
  premiseCode: number;
  premise: string;
  address: string;
  premiseType: string;
  asOf: string;
  items: PriceRecord[];
}

export interface PriceData {
  meta: {
    generatedAt: string;
    sourceDates: string[];
    sourceUrls: string[];
    license: string;
  };
  states: Record<string, Record<string, PremisePrice[]>>;
}

export interface DistrictCatalog {
  state: string;
  district: string;
  sourceState: string;
  sourceDistrict: string;
  premises: PremisePrice[];
  availableIngredients: Set<string>;
  note: string;
}

export interface BasketLine {
  itemCode: number;
  item: string;
  unit: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  ingredient: string;
}

export interface StoreBasket {
  premiseCode: number;
  premise: string;
  address: string;
  premiseType: string;
  asOf: string;
  lines: BasketLine[];
  subtotal: number;
}

export interface Basket {
  stores: StoreBasket[];
  grandTotal: number;
  unpriced: string[];
  sourceNote: string;
}
