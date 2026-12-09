import type { PlannedMeal } from '../lib/types';
import { formatIngredientMeasure } from '../lib/measurements';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';

const sentenceCase = (value: string): string =>
  value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : value;

interface IngredientPanelProps {
  meal: PlannedMeal;
  trigger: HTMLButtonElement;
  onClose: () => void;
}

export default function IngredientPanel({ meal, trigger, onClose }: IngredientPanelProps) {
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent
        aria-describedby="ingredient-panel-description"
        onCloseAutoFocus={event => {
          event.preventDefault();
          trigger.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{sentenceCase(meal.name)}</DialogTitle>
          <DialogDescription id="ingredient-panel-description">
            Ingredients and nutrition for this meal.
          </DialogDescription>
        </DialogHeader>
        <section className="mt-6 space-y-1" aria-labelledby="ingredient-panel-calories">
          <h3 id="ingredient-panel-calories" className="text-sm font-medium text-muted-foreground">Total calories</h3>
          <p className="text-lg font-semibold">{meal.kcal} kcal</p>
        </section>
        <section className="mt-6" aria-labelledby="ingredient-panel-ingredients">
          <h3 id="ingredient-panel-ingredients" className="text-sm font-medium text-muted-foreground">Ingredients</h3>
          <ul className="mt-2 divide-y rounded-md border">
            {meal.ingredients.map(ingredient => (
              <li key={`${ingredient.name}-${ingredient.grams}`} className="flex justify-between gap-4 p-3">
                <span>{sentenceCase(ingredient.name)}</span>
                <span className="font-medium">{formatIngredientMeasure(ingredient.name, ingredient.grams)}</span>
              </li>
            ))}
          </ul>
        </section>
        <DialogClose asChild>
          <Button type="button" variant="outline" className="mt-6" onClick={onClose}>
            Close ingredients
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
