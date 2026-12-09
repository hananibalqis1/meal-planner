interface HouseholdMeasure {
  grams: number;
  unit: string;
  plural?: string;
}

const HOUSEHOLD_MEASURES: Record<string, HouseholdMeasure[]> = {
  egg: [{ grams: 65, unit: 'egg', plural: 'eggs' }],
  rice: [{ grams: 160, unit: 'cup cooked', plural: 'cups cooked' }],
  'cooking oil': [
    { grams: 5, unit: 'tsp' },
    { grams: 15, unit: 'tbsp' },
  ],
  milk: [{ grams: 240, unit: 'cup', plural: 'cups' }],
  oats: [{ grams: 80, unit: 'cup', plural: 'cups' }],
  sugar: [{ grams: 4, unit: 'tsp' }],
  salt: [{ grams: 5, unit: 'tsp' }],
  'peanut butter': [{ grams: 16, unit: 'tbsp' }],
  'wholemeal bread': [{ grams: 28, unit: 'slice', plural: 'slices' }],
  'sardine canned': [{ grams: 240, unit: 'tin', plural: 'tins' }],
  'low-fat yogurt': [{ grams: 240, unit: 'cup', plural: 'cups' }],
  potato: [{ grams: 150, unit: 'cup diced', plural: 'cups diced' }],
  onion: [{ grams: 160, unit: 'cup', plural: 'cups' }],
  shallots: [{ grams: 160, unit: 'cup', plural: 'cups' }],
  tomato: [{ grams: 180, unit: 'cup chopped', plural: 'cups chopped' }],
  cabbage: [{ grams: 90, unit: 'cup shredded', plural: 'cups shredded' }],
  carrot: [{ grams: 128, unit: 'cup chopped', plural: 'cups chopped' }],
  brokoli: [{ grams: 90, unit: 'cup chopped', plural: 'cups chopped' }],
  cauliflower: [{ grams: 100, unit: 'cup chopped', plural: 'cups chopped' }],
  'green beans': [{ grams: 100, unit: 'cup', plural: 'cups' }],
  'long beans': [{ grams: 100, unit: 'cup', plural: 'cups' }],
  okra: [{ grams: 100, unit: 'cup', plural: 'cups' }],
  kangkung: [{ grams: 30, unit: 'cup chopped', plural: 'cups chopped' }],
  bayam: [{ grams: 30, unit: 'cup chopped', plural: 'cups chopped' }],
  banana: [{ grams: 118, unit: 'banana', plural: 'bananas' }],
  papaya: [{ grams: 145, unit: 'cup', plural: 'cups' }],
  watermelon: [{ grams: 150, unit: 'cup', plural: 'cups' }],
  pineapple: [{ grams: 165, unit: 'cup', plural: 'cups' }],
  grapes: [{ grams: 150, unit: 'cup', plural: 'cups' }],
  guava: [{ grams: 165, unit: 'cup', plural: 'cups' }],
  'dragon fruit': [{ grams: 150, unit: 'cup', plural: 'cups' }],
};

const FRACTIONS: Array<{ value: number; label: string }> = [
  { value: 0.25, label: '¼' },
  { value: 1 / 3, label: '⅓' },
  { value: 0.5, label: '½' },
  { value: 2 / 3, label: '⅔' },
  { value: 0.75, label: '¾' },
  { value: 1, label: '1' },
  { value: 1.25, label: '1¼' },
  { value: 1 + 1 / 3, label: '1⅓' },
  { value: 1.5, label: '1½' },
  { value: 1 + 2 / 3, label: '1⅔' },
  { value: 1.75, label: '1¾' },
  { value: 2, label: '2' },
  { value: 2.5, label: '2½' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
];

function closestFraction(value: number): { value: number; label: string } | null {
  const closest = FRACTIONS.reduce((best, fraction) =>
    Math.abs(fraction.value - value) < Math.abs(best.value - value) ? fraction : best,
  );
  return Math.abs(closest.value - value) <= 0.08 ? closest : null;
}

export function formatIngredientMeasure(name: string, grams: number): string {
  const measures = HOUSEHOLD_MEASURES[name];
  if (!measures || grams <= 0) return `${grams} g`;

  const candidates = measures
    .map(measure => ({ measure, quantity: grams / measure.grams }))
    .filter(candidate => candidate.quantity >= 0.25 && candidate.quantity <= 4)
    .map(candidate => ({ ...candidate, fraction: closestFraction(candidate.quantity) }))
    .filter((candidate): candidate is typeof candidate & {
      fraction: { value: number; label: string };
    } => candidate.fraction !== null)
    .sort((a, b) =>
      Math.abs(a.quantity - a.fraction.value) - Math.abs(b.quantity - b.fraction.value),
    );

  const best = candidates[0];
  if (!best) return `${grams} g`;

  const unit = best.fraction.value <= 1
    ? best.measure.unit
    : best.measure.plural ?? best.measure.unit;
  return `${best.fraction.label} ${unit} (${grams} g)`;
}
