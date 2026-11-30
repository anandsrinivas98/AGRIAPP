import { cn } from '@/lib/utils';

describe('cn utility (Tailwind merge + clsx)', () => {
  it('merges single and multiple class names', () => {
    expect(cn('px-4', 'py-2')).toBe('px-4 py-2');
  });

  it('handles conditional class names properly', () => {
    const isPrimary = true;
    const isSecondary = false;
    expect(cn('btn', isPrimary && 'btn-primary', isSecondary && 'btn-secondary')).toBe('btn btn-primary');
  });

  it('resolves conflicting Tailwind classes by giving precedence to later ones', () => {
    expect(cn('p-4', 'p-8')).toBe('p-8');
    expect(cn('bg-red-500', 'bg-blue-500')).toBe('bg-blue-500');
  });
});

