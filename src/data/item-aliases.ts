/**
 * Canonical recipe ingredient -> priced item codes. Every code below is taken
 * verbatim from src/data/generated/prices.json; no
 * unpriced catalogue item is referenced. One ingredient has several codes
 * because each item code carries exactly one pack size.
 */
export const ITEM_ALIASES: Record<string, number[]> = {
  'chicken breast': [1, 2],
  'chicken thigh': [1, 2],
  'egg': [1109, 1110, 1111],
  'ikan bawal': [43, 1475],
  'ikan kembung': [55, 1476],
  'ikan cencaru': [47],
  'ikan selayang': [2045],
  'ikan merah': [1554],
  'sardine canned': [191, 193, 1142],
  'prawn': [849, 850, 1391, 1555, 1919],
  'mutton': [9, 10, 11, 1367, 1369],
  'milk': [224, 1960],
  'low-fat yogurt': [1955, 2020],
  'peanut butter': [1144, 1606],

  'rice': [904, 992, 1445, 1491, 1492, 1582, 1583, 1825, 1826, 1832, 2068],
  'rice vermicelli': [1584, 1585, 2003],
  'egg noodles': [1483],
  'potato': [861, 1131, 2107],
  'oats': [1964],
  'sugar': [1588, 1589, 1590],
  'cooking oil': [
    246, 254, 260, 263, 266, 267, 918, 1086, 1087, 1088, 1089, 1090, 1091,
    1093, 1094, 1095, 1100, 1101, 1595, 1596, 1597, 1598, 1600, 1601, 1602,
    1937, 1938, 1939, 1940, 1941, 1942,
  ],
  'coconut milk': [103, 1151, 1610, 1611, 1612, 1929],
  'grated coconut': [102],

  'kangkung': [1559],
  'bayam': [1556],
  'brokoli': [1479],
  'cabbage': [104, 105, 1396, 1412, 1458, 1482],
  'cauliflower': [1481],
  'carrot': [109],
  'white radish': [2087],
  'green beans': [97],
  'long beans': [98],
  'okra': [96],
  'tomato': [114],
  'green chili': [92, 716],
  'red chili': [93, 94],
  'onion': [129, 1440, 1441, 1931],
  'shallots': [131, 132, 1442, 1443, 1444],
  'lime': [1132],

  'banana': [18, 19],
  'papaya': [16],
  'watermelon': [20, 21, 24],
  'pineapple': [25],
  'grapes': [26, 27],
  'guava': [38, 39],
  'dragon fruit': [22],
};

/**
 * Edible grams for pack units that do not contain a plain numeric weight.
 * Used by gramsForUnit() when aggregating recipe grams into purchasable packs;
 * units without an override are reported as unpriced, never guessed.
 */
export const ALIAS_GRAMS_PER_UNIT: Record<string, Record<string, number>> = {
  'egg': { '1 biji': 65, '30 biji': 1950 }, // a tray of 30 eggs
  'pineapple': { '1 biji': 1000 }, // edible flesh of one whole pineapple
  'milk': { '1 liter': 1000 },
  'sardine canned': { '1 tin': 240 }, // drained weight of a 425 g tin
  // Santan is sold by volume in most districts; ~1 g per ml is close enough
  // for pack selection (calories still come from the nutrition table).
  'coconut milk': { '1 liter': 1000, '500 ml': 500, '200 ml': 200 },
};
