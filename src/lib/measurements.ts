interface HouseholdMeasure {
  grams: number;
  singular: string;
  plural: string;
  kind?: 'count';
}

export const HOUSEHOLD_MEASURES: Record<string, HouseholdMeasure[]> = {
  egg: [{ grams: 65, singular: 'egg', plural: 'eggs' }],
  rice: [{ grams: 160, singular: 'cup cooked rice', plural: 'cups cooked rice' }],
  'cooking oil': [
    { grams: 5, singular: 'tsp cooking oil', plural: 'tsp cooking oil' },
    { grams: 15, singular: 'tbsp cooking oil', plural: 'tbsp cooking oil' },
  ],
  milk: [{ grams: 240, singular: 'cup milk', plural: 'cups milk' }],
  oats: [{ grams: 80, singular: 'cup oats', plural: 'cups oats' }],
  sugar: [{ grams: 4, singular: 'tsp sugar', plural: 'tsp sugar' }],
  salt: [{ grams: 5, singular: 'tsp salt', plural: 'tsp salt' }],
  'peanut butter': [{ grams: 16, singular: 'tbsp peanut butter', plural: 'tbsp peanut butter' }],
  'wholemeal bread': [{ grams: 28, singular: 'slice wholemeal bread', plural: 'slices wholemeal bread' }],
  'sardine canned': [{ grams: 240, singular: 'tin sardines', plural: 'tins sardines' }],
  'low-fat yogurt': [
    { grams: 15, singular: 'tbsp yogurt', plural: 'tbsp yogurt' },
    { grams: 120, singular: '½ cup yogurt', plural: '½ cup yogurt' },
    { grams: 240, singular: 'cup yogurt', plural: 'cups yogurt' },
  ],
  potato: [{ grams: 150, singular: 'medium potato', plural: 'medium potatoes', kind: 'count' }],
  onion: [{ grams: 110, singular: 'onion', plural: 'onions', kind: 'count' }],
  shallots: [{ grams: 15, singular: 'shallot', plural: 'shallots', kind: 'count' }],
  tomato: [{ grams: 120, singular: 'medium tomato', plural: 'medium tomatoes', kind: 'count' }],
  cabbage: [{ grams: 90, singular: 'cup shredded cabbage', plural: 'cups shredded cabbage' }],
  carrot: [{ grams: 60, singular: 'medium carrot', plural: 'medium carrots', kind: 'count' }],
  brokoli: [{ grams: 90, singular: 'cup chopped broccoli', plural: 'cups chopped broccoli' }],
  cauliflower: [{ grams: 100, singular: 'cup chopped cauliflower', plural: 'cups chopped cauliflower' }],
  'green beans': [{ grams: 100, singular: 'cup green beans', plural: 'cups green beans' }],
  'long beans': [{ grams: 100, singular: 'cup long beans', plural: 'cups long beans' }],
  okra: [{ grams: 100, singular: 'cup okra', plural: 'cups okra' }],
  kangkung: [{ grams: 30, singular: 'cup chopped kangkung', plural: 'cups chopped kangkung' }],
  bayam: [{ grams: 30, singular: 'cup chopped bayam', plural: 'cups chopped bayam' }],
  banana: [{ grams: 118, singular: 'medium banana', plural: 'medium bananas', kind: 'count' }],
  papaya: [{ grams: 145, singular: 'cup papaya', plural: 'cups papaya' }],
  watermelon: [{ grams: 150, singular: 'cup watermelon', plural: 'cups watermelon' }],
  pineapple: [{ grams: 165, singular: 'cup pineapple', plural: 'cups pineapple' }],
  grapes: [{ grams: 150, singular: 'cup grapes', plural: 'cups grapes' }],
  guava: [{ grams: 165, singular: 'medium guava', plural: 'medium guavas', kind: 'count' }],
  'dragon fruit': [{ grams: 150, singular: 'cup dragon fruit', plural: 'cups dragon fruit' }],
  'coconut milk': [
    { grams: 15, singular: 'tbsp coconut milk', plural: 'tbsp coconut milk' },
    { grams: 240, singular: 'cup coconut milk', plural: 'cups coconut milk' },
  ],
  'egg noodles': [{ grams: 70, singular: 'cup egg noodles', plural: 'cups egg noodles' }],
};

const IRREGULAR_PORTIONS: Record<string, (grams: number) => string> = {
  'chicken breast': grams => `${Math.max(1, Math.round(grams / 150))} palm-sized ` +
    `piece${grams > 225 ? 's' : ''}`,
  'chicken thigh': grams => `${Math.max(1, Math.round(grams / 100))} chicken thigh` +
    `${grams > 150 ? 's' : ''}`,
  'ikan bawal': () => '1 fish fillet',
  'ikan kembung': () => '1 fish fillet',
  'ikan cencaru': () => '1 fish fillet',
  'ikan selayang': () => '1 fish fillet',
  'ikan merah': () => '1 fish fillet',
  prawn: grams => grams > 120 ? '2 handfuls of prawns' : 'a handful of prawns',
  tofu: grams => grams > 120 ? '4–6 slices tofu' : '2–3 slices tofu',
  tempeh: grams => grams > 120 ? '4–6 slices tempeh' : '2–3 slices tempeh',
  onion: grams => grams <= 25 ? 'a few slices onion' : grams <= 70 ? '½ onion' : '1 onion',
  bayam: grams => `${Math.max(1, Math.round(grams / 40))} handfuls bayam`,
  lime: () => '1 lime',
  'cooking oil': grams => grams <= 3.75 ? '½ tsp cooking oil' :
    grams <= 7.5 ? '1 tsp cooking oil' : `${Math.round(grams / 15)} tbsp cooking oil`,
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

function closestFraction(
  value: number, tolerance: number, preferWhole = false,
): { value: number; label: string } | null {
  if (preferWhole) {
    const whole = FRACTIONS.find(fraction => fraction.value === Math.round(value));
    if (whole && Math.abs(whole.value - value) <= tolerance) return whole;
  }
  const closest = FRACTIONS.reduce((best, fraction) =>
    Math.abs(fraction.value - value) < Math.abs(best.value - value) ? fraction : best,
  );
  return Math.abs(closest.value - value) <= tolerance ? closest : null;
}

export function formatIngredientMeasure(name: string, grams: number): string {
  const irregular = IRREGULAR_PORTIONS[name];
  if (irregular) return irregular(grams);

  const measures = HOUSEHOLD_MEASURES[name];
  if (!measures || grams <= 0) return `a palm-sized portion of ${name}`;

  const candidates = measures
    .map(measure => ({ measure, quantity: grams / measure.grams }))
    .filter(candidate => candidate.quantity >= 0.25 && candidate.quantity <= 4)
    .map(candidate => ({
      ...candidate,
      fraction: closestFraction(
        candidate.quantity,
        candidate.measure.kind === 'count' ? 0.2 : 0.15,
        candidate.measure.kind === 'count',
      ),
    }))
    .filter((candidate): candidate is typeof candidate & {
      fraction: { value: number; label: string };
    } => candidate.fraction !== null)
    .sort((a, b) =>
      Math.abs(a.quantity - a.fraction.value) - Math.abs(b.quantity - b.fraction.value),
    );

  const best = candidates[0];
  if (!best) {
    const practical = measures
      .map(measure => ({ measure, quantity: grams / measure.grams }))
      .filter(candidate => candidate.quantity > 0)
      .sort((a, b) => Math.abs(a.quantity - Math.round(a.quantity)) -
        Math.abs(b.quantity - Math.round(b.quantity)))[0];
    if (practical) {
      const quantity = Math.max(1, Math.round(practical.quantity));
      const unit = quantity === 1 ? practical.measure.singular : practical.measure.plural;
      return `${quantity} ${unit}`;
    }
    return `a palm-sized portion of ${name}`;
  }

  const unit = best.fraction.value <= 1 ? best.measure.singular : best.measure.plural;
  return `${best.fraction.label} ${unit}`;
}
