import type { PlannedMeal } from '../lib/types';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';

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
          <DialogTitle>{meal.name}</DialogTitle>
          <DialogDescription id="ingredient-panel-description">
            Ingredients and nutrition for this meal.
          </DialogDescription>
        </DialogHeader>
        <p className="mt-6 text-lg font-semibold">{meal.kcal} kcal</p>
        <ul className="mt-4 divide-y rounded-md border">
          {meal.ingredients.map(ingredient => (
            <li key={`${ingredient.name}-${ingredient.grams}`} className="flex justify-between gap-4 p-3">
              <span>{ingredient.name}</span>
              <span className="font-medium">{ingredient.grams} g</span>
            </li>
          ))}
        </ul>
        <DialogClose asChild>
          <Button type="button" variant="outline" className="mt-6" onClick={onClose}>
            Close ingredients
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
