import type { ActivityLevel } from './types';

export const FLEXIBLE_DAY_LABEL = 'Flexible day';

export const FLEXIBLE_DAY_COPY =
  'One flexible day. Six days follow your meal plan.';

export const ACTIVITY_HELP: Record<ActivityLevel, string> = {
  sedentary: 'Mostly sitting during the day, with little planned exercise.',
  light: 'Some walking or light exercise during the week.',
  moderate: 'Regular exercise or an active routine several days a week.',
  active: 'Hard exercise or a physically active routine most days.',
  veryActive: 'Very hard exercise or physically demanding work most days.',
};

export const PRICE_STATUS_COPY = {
  confirmed: 'Confirmed shop price.',
  estimated: 'Estimated nearby price; not included in confirmed totals.',
  unavailable: 'No price at selected shops.',
} as const;
