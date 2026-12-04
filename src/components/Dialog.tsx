import { useEffect, useRef } from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from './ui/alert-dialog';

export interface DialogProps {
  titleId: string;
  descriptionId: string;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Accessible confirmation wrapping the shadcn AlertDialog; no behavior change. */
export function Dialog({
  titleId, descriptionId, title, description,
  confirmLabel, cancelLabel = 'Cancel', onCancel, onConfirm,
}: DialogProps) {
  const previous = useRef<HTMLElement | null>(null);
  useEffect(() => { previous.current = document.activeElement as HTMLElement | null; }, []);
  return <AlertDialog open onOpenChange={open => { if (!open) onCancel(); }}>
    <AlertDialogContent role="dialog" aria-labelledby={titleId} aria-describedby={descriptionId}
      onEscapeKeyDown={event => { event.preventDefault(); onCancel(); }}
      onCloseAutoFocus={event => { event.preventDefault(); previous.current?.focus?.(); }}>
      <AlertDialogHeader>
        <AlertDialogTitle id={titleId}>{title}</AlertDialogTitle>
        <AlertDialogDescription id={descriptionId}>{description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel autoFocus onClick={onCancel}>{cancelLabel}</AlertDialogCancel>
        <AlertDialogAction onClick={onConfirm}>{confirmLabel}</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}

export default Dialog;
