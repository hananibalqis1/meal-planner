import type { ActivityLevel, Budget, HealthProfile } from './types';

/** TDEE multipliers applied to BMR, keyed by the shared ActivityLevel type. */
const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  veryActive: 1.9,
};

/** Plausible-input limits; failing validation names the offending field. */
function validate(profile: HealthProfile): void {
  const { age, heightCm, weightKg } = profile;
  if (!Number.isFinite(age) || age < 18 || age > 59) {
    throw new Error(`Invalid age: expected 18-59, got ${String(age)}`);
  }
  if (!Number.isFinite(heightCm) || heightCm < 100 || heightCm > 250) {
    throw new Error(`Invalid heightCm: expected 100-250, got ${String(heightCm)}`);
  }
  if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 300) {
    throw new Error(`Invalid weightKg: expected 30-300, got ${String(weightKg)}`);
  }
}

/**
 * Mifflin-St Jeor BMR, activity-adjusted TDEE and the 7-day budget: one cheat
 * day capped at TDEE plus six days sharing the remaining 80% of weekly TDEE.
 * A safety floor prevents a silently unsustainable daily deficit.
 */
export function calculateBudget(profile: HealthProfile): Budget {
  validate(profile);

  const factor: number | undefined = ACTIVITY_FACTORS[profile.activity];
  if (factor === undefined) {
    throw new Error(`Invalid activity: ${String(profile.activity)}`);
  }

  const { sex, age, weightKg, heightCm } = profile;
  const heightM = heightCm / 100;
  const bmrRaw = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
  const tdeeRaw = bmrRaw * factor;
  const weeklyBudgetRaw = 7 * tdeeRaw * 0.8;
  const plannedDayTargetRaw = (weeklyBudgetRaw - tdeeRaw) / 6;

  const targetWeightKg = 22 * heightM * heightM;
  const maintenance = weightKg <= targetWeightKg;
  const floorRaw = Math.max(bmrRaw, sex === 'female' ? 1200 : 1500);
  const weeksToGoal = Math.max(0, Math.round((weightKg - targetWeightKg) / 0.45));
  const plannedDayTarget = Math.round(plannedDayTargetRaw);

  let warning: string | null = null;
  if (maintenance) {
    warning =
      'You are at or below your BMI 22 target weight, so maintenance applies; ' +
      'deficit mode is intended for users above their target BMI.';
  } else if (plannedDayTargetRaw < floorRaw) {
    warning =
      `Your six-day target (${plannedDayTarget} kcal) is below the safety floor ` +
      `(${Math.round(floorRaw)} kcal); choose a gentler deficit instead.`;
  }

  return {
    bmr: Math.round(bmrRaw),
    tdee: Math.round(tdeeRaw),
    bmi: Math.round((weightKg / (heightM * heightM)) * 10) / 10,
    targetWeightKg,
    weeklyBudget: Math.round(weeklyBudgetRaw),
    cheatLimit: Math.round(tdeeRaw),
    plannedDayTarget,
    weeksToGoal,
    floor: Math.round(floorRaw),
    warning,
    maintenance,
  };
}

/** Maintenance week: the surplus comes from the other six days. */
export function balancedBudget(profile: HealthProfile): Budget {
  const base = calculateBudget(profile);
  const weeklyBudget = base.tdee * 7;
  const cheatLimit = Math.round(base.tdee * 1.5);
  return { ...base, maintenance: true, warning: null, weeklyBudget, cheatLimit,
    plannedDayTarget: Math.round((weeklyBudget - cheatLimit) / 6) };
}
