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

export type AreaKind = 'postcode' | 'town' | 'district';

/** The exact area a user chose, with the location context derived from the index. */
export interface SelectedArea {
  kind: AreaKind;
  /** Verbatim index key: 5-char postcode, normalizedTown|state|district, or state|district. */
  key: string;
  /** Address-derived label preserved for display. */
  label: string;
  /** State and district derived from the chosen area at selection time. */
  state: string;
  district: string;
}

/** One ranked row returned by offline area search. */
export interface AreaSearchResult extends SelectedArea {
  premiseCodes: number[];
}

export interface Profile {
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  activity: ActivityLevel;
  cheatDay: Weekday;
  state: string;
  district: string;
  /** The chosen grocery area; state and district above are derived from it. */
  area: SelectedArea;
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

export type HealthProfile = Omit<Profile, 'area' | 'state' | 'district'>;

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

export interface AreaIndexMeta {
  /** Fixed schema version; area keys must stay stable across rebuilds. */
  schemaVersion: number;
  license: string;
  counts: {
    premises: number;
    postcodes: number;
    towns: number;
    districts: number;
  };
}

export interface PostcodeArea {
  premiseCodes: number[];
}

export interface TownArea {
  /** Canonical key part: normalizedTown|state|district (D-07). */
  normalized: string;
  /** Address-derived token preserved for display (D-08). */
  raw: string;
  state: string;
  district: string;
  premiseCodes: number[];
}

export interface DistrictArea {
  state: string;
  district: string;
  premiseCodes: number[];
}

/** Contract for the committed areas.json artifact consumed in Phase 2. */
export interface AreaIndex {
  meta: AreaIndexMeta;
  /** Key = 5-character postcode string, including leading zeros (D-04). */
  postcodes: Record<string, PostcodeArea>;
  /** Key = normalizedTown|state|district (D-07). */
  towns: Record<string, TownArea>;
  /** Key = state|district; covers every shop even without a postcode. */
  districts: Record<string, DistrictArea>;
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

/** Where a labelled estimate's average price came from (D-02 selected, D-03 area). */
export type EstimateSource = 'selected' | 'area';

export interface BasketLine {
  itemCode: number;
  item: string;
  unit: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  ingredient: string;
  /** Additive optional: true only for a labelled estimate (D-04). */
  estimated?: boolean;
  /** Additive optional: source of an estimated average, null for confirmed lines. */
  estimateSource?: EstimateSource | null;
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
  /** Additive optional: round2 sum of confirmed lines (D-04). */
  confirmedTotal?: number;
  /** Additive optional: round2 sum of estimated lines (D-04). */
  estimatedTotal?: number;
}
