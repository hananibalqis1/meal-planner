import { useState } from 'react';
import Dialog from './components/Dialog';
import { Button } from './components/ui/button';
import Onboarding from './components/Onboarding';
import MealPlanner from './components/MealPlanner';
import ShoppingScreen from './components/ShoppingScreen';
import { RECIPES } from './data/recipes';
import { balancedBudget } from './lib/profile';
import { generateBalancedWeek } from './lib/plan';
import { loadPlannerState, saveState } from './lib/storage';
import type { PlannerState } from './lib/storage';
import type { HealthProfile } from './lib/types';

export default function App() {
  const [state, setState] = useState(loadPlannerState);
  const [screen, setScreen] = useState<'planner' | 'shopping' | 'profile'>('planner');
  const [pending, setPending] = useState<HealthProfile | null>(null);
  const [error, setError] = useState('');
  const persist = (next: PlannerState) => {
    setState(next);
    try { saveState(next); setError(''); }
    catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
  };
  const generate = (profile: HealthProfile) => {
    try {
      const seed = (state?.seed ?? -1) + 1;
      const plan = generateBalancedWeek(profile, balancedBudget(profile), RECIPES, seed);
      persist({ version: 3, model: 'balanced', profile, plan, seed, cheatLog: {},
        shopping: state?.shopping ?? { area: null, selectedCodes: [] } });
      setScreen('planner');
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
    setPending(null);
  };
  const updateLog = (kcal: number) => {
    if (!state || state.model !== 'legacy') return;
    const { plan } = state;
    const cheatDay = plan.days.find(d => d.isCheat)?.day ?? state.profile.cheatDay;
    const weeklyActualKcal = plan.days.reduce((n, d) => n + (d.isCheat ? 0 : d.totalKcal), kcal);
    const delta = weeklyActualKcal - plan.budget.weeklyBudget;
    persist({ ...state, cheatLog: { ...state.cheatLog, [cheatDay]: kcal },
      plan: { ...plan, cheatLogKcal: kcal, weeklyActualKcal,
        status: Math.abs(delta) <= plan.budget.weeklyBudget * 0.01 ? 'met' : delta > 0 ? 'over' : 'under' } });
  };
  return <>
    {state && <header className="app-header">
      <strong className="app-header__brand">Healthy Meal Planner</strong>
      <nav aria-label="Main navigation">
        <Button
          variant="outline"
          size="sm"
          aria-current={screen === 'planner' ? 'page' : undefined}
          onClick={() => setScreen('planner')}
        >{screen === 'planner' ? 'Meal plan' : 'Back to planner'}</Button>
        <Button
          variant="ghost"
          size="sm"
          aria-current={screen === 'profile' ? 'page' : undefined}
          onClick={() => setScreen('profile')}
        >Health profile</Button>
        {state.shopping.area && <Button
          variant="outline"
          size="sm"
          aria-label="Shopping cart — Shopping list"
          title="Shopping list"
          aria-current={screen === 'shopping' ? 'page' : undefined}
          onClick={() => setScreen('shopping')}
        ><span aria-hidden="true">🛒</span><span>Shopping list</span></Button>}
      </nav>
    </header>}
    {error && <p role="alert" className="storage-error">{error}</p>}
    <main className="app-content">
    {!state || screen === 'profile' ? <Onboarding initial={state?.profile} onComplete={profile => {
      if (!state) generate(profile);
      else if (JSON.stringify(profile) === JSON.stringify(state.profile)) setScreen('planner');
      else setPending(profile);
    }}/> : screen === 'shopping' ? <ShoppingScreen plan={state.plan} shopping={state.shopping}
       onChange={shopping => persist({ ...state, shopping })}/> : <>
       <MealPlanner plan={state.plan} legacy={state.model === 'legacy'} onLog={updateLog}/>
       <div className="plan-actions"><Button onClick={() => setScreen('shopping')}>Build shopping list</Button>
         <Button data-replace-trigger variant="outline" onClick={() => setPending(state.profile)}>Generate a new week</Button></div>
    </>}
    </main>
    {pending && <Dialog titleId="replace-title" descriptionId="replace-description" title="Replace this week?"
       description="Your saved meals and any manual flexible-day log will be replaced. Your grocery preferences stay the same."
      confirmLabel="Replace week" onConfirm={() => generate(pending)} onCancel={() => setPending(null)}/>}
  </>;
}
