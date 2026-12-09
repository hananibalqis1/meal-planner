import { expect, it } from 'vitest';
import { buttonVariants } from '../src/components/ui/button';

it('defines accessible semantic button treatments', () => {
  const primary = buttonVariants({ variant: 'primary' });
  const secondary = buttonVariants({ variant: 'secondary' });
  const tertiary = buttonVariants({ variant: 'tertiary' });
  const link = buttonVariants({ variant: 'link' });

  expect(primary).toContain('bg-primary');
  expect(primary).toContain('text-primary-foreground');
  expect(secondary).toContain('bg-secondary');
  expect(secondary).toContain('text-secondary-foreground');
  expect(tertiary).toContain('border-0');
  expect(tertiary).toContain('text-primary');
  expect(tertiary).toContain('hover:underline');
  expect(tertiary).not.toContain('hover:bg-secondary');
  expect(link).toContain('text-primary');
  expect(link).toContain('hover:underline');
  expect(primary).toContain('focus-visible:ring-2');
  expect(primary).toContain('min-h-11');
});
