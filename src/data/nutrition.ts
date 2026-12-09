/**
 * Curated energy values only — PriceCatcher has no nutrition column and is
 * never used as a source of calories. Values are approximate edible-portion
 * kcal per 100 g, rounded to whole numbers.
 */
export interface NutritionEntry {
  kcalPer100g: number;
  gramsPerUnit?: Record<string, number>;
  /** Raw/purchased grams needed per gram of edible prepared food (default 1). */
  purchaseGramsPerGram?: number;
  source: string;
}

const MALAYSIAN = 'Malaysian food composition tables (standard reference values)';
const STANDARD = 'Standard food composition reference values (edible portion)';
const PACK = 'Standard food composition reference; drained edible weight for the stated pack unit';

export const nutrition: Record<string, NutritionEntry> = {
  // Protein foods
  'chicken breast': { kcalPer100g: 120, source: `${MALAYSIAN}; skinless chicken breast, cooked` },
  'chicken thigh': { kcalPer100g: 180, source: `${MALAYSIAN}; chicken thigh, skinless` },
  'egg': {
    kcalPer100g: 155,
    gramsPerUnit: { '1 biji': 65 },
    source: `${STANDARD}; whole chicken egg, ~65 g per biji`,
  },
  'egg yolk': { kcalPer100g: 322, source: STANDARD },
  'egg white': { kcalPer100g: 52, source: STANDARD },
  'ikan bawal': { kcalPer100g: 130, source: `${MALAYSIAN}; pomfret, grilled/steamed` },
  'ikan kembung': { kcalPer100g: 140, source: `${MALAYSIAN}; mackerel, grilled` },
  'ikan cencaru': { kcalPer100g: 130, source: `${MALAYSIAN}; hardtail scad, grilled` },
  'ikan selayang': { kcalPer100g: 135, source: `${MALAYSIAN}; sardine-like scad, grilled` },
  'ikan merah': { kcalPer100g: 130, source: `${MALAYSIAN}; red snapper, grilled` },
  'tuna canned': { kcalPer100g: 116, source: `${STANDARD}; canned tuna, drained` },
  'sardine canned': {
    kcalPer100g: 208,
    gramsPerUnit: { '1 tin': 240 },
    source: `${PACK}; sardines in tomato sauce, ~240 g drained from a 425 g tin`,
  },
  'prawn': { kcalPer100g: 99, source: `${MALAYSIAN}; shrimp, peeled` },
  'mutton': { kcalPer100g: 250, source: `${STANDARD}; lean lamb/mutton, raw` },
  'milk': {
    kcalPer100g: 60,
    gramsPerUnit: { '1 liter': 1000 },
    source: `${STANDARD}; fresh full-cream milk, ~1 kg per litre`,
  },
  'low-fat yogurt': { kcalPer100g: 60, source: `${STANDARD}; low-fat flavoured yogurt` },
  'tofu': { kcalPer100g: 80, source: `${STANDARD}; plain tofu (no priced item code in snapshot)` },
  'tempeh': { kcalPer100g: 193, source: `${STANDARD}; tempeh (no priced item code in snapshot)` },
  'wholemeal bread': { kcalPer100g: 247, source: `${STANDARD}; wholemeal sandwich bread` },
  'peanut butter': { kcalPer100g: 588, source: `${STANDARD}; smooth peanut butter` },
  'capati': { kcalPer100g: 300, source: `${STANDARD}; plain chapati/capati` },

  // Carbohydrates and fats
  'rice': {
    kcalPer100g: 130,
    purchaseGramsPerGram: 0.4,
    source: `${MALAYSIAN}; white rice, cooked (grams are cooked weight); ~2.5x yield from raw grain`,
  },
  'rice vermicelli': { kcalPer100g: 360, source: `${MALAYSIAN}; bihun, dry weight` },
  'egg noodles': { kcalPer100g: 350, source: `${MALAYSIAN}; mee kuning, dry weight` },
  'potato': { kcalPer100g: 77, source: `${STANDARD}; potato, raw` },
  'oats': { kcalPer100g: 389, source: `${STANDARD}; rolled/instant oats, dry` },
  'sugar': { kcalPer100g: 400, source: STANDARD },
  'cooking oil': { kcalPer100g: 884, source: `${STANDARD}; corn/vegetable cooking oil` },
  'coconut milk': { kcalPer100g: 230, source: `${MALAYSIAN}; santan kelapa` },
  'grated coconut': { kcalPer100g: 320, source: `${MALAYSIAN}; kelapa parut` },

  // Vegetables and aromatics
  'kangkung': { kcalPer100g: 30, source: MALAYSIAN },
  'bayam': { kcalPer100g: 23, source: MALAYSIAN },
  'brokoli': { kcalPer100g: 34, source: STANDARD },
  'cabbage': { kcalPer100g: 25, source: STANDARD },
  'cauliflower': { kcalPer100g: 25, source: STANDARD },
  'carrot': { kcalPer100g: 41, source: STANDARD },
  'white radish': { kcalPer100g: 17, source: MALAYSIAN },
  'green beans': { kcalPer100g: 31, source: `${STANDARD}; kacang buncis` },
  'long beans': { kcalPer100g: 30, source: `${MALAYSIAN}; kacang panjang` },
  'okra': { kcalPer100g: 33, source: `${STANDARD}; kacang bendi` },
  'tomato': { kcalPer100g: 18, source: STANDARD },
  'green chili': { kcalPer100g: 40, source: MALAYSIAN },
  'red chili': { kcalPer100g: 40, source: MALAYSIAN },
  'onion': { kcalPer100g: 40, source: STANDARD },
  'shallots': { kcalPer100g: 40, source: MALAYSIAN },
  'lime': { kcalPer100g: 30, source: `${STANDARD}; limau nipis, juice/edible portion` },
  'garlic': { kcalPer100g: 149, source: STANDARD },
  'ginger': { kcalPer100g: 80, source: STANDARD },
  'salt': { kcalPer100g: 0, source: `${STANDARD}; no energy` },

  // Fruit
  'banana': { kcalPer100g: 89, source: MALAYSIAN },
  'papaya': { kcalPer100g: 43, source: MALAYSIAN },
  'watermelon': { kcalPer100g: 30, source: MALAYSIAN },
  'pineapple': {
    kcalPer100g: 50,
    gramsPerUnit: { '1 biji': 1000 },
    source: `${MALAYSIAN}; edible flesh, ~1 kg per whole biji`,
  },
  'grapes': { kcalPer100g: 69, source: STANDARD },
  'guava': { kcalPer100g: 68, source: MALAYSIAN },
  'dragon fruit': { kcalPer100g: 60, source: MALAYSIAN },
};
