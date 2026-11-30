import React from 'react';
import { render, screen } from '@testing-library/react';
import { Badge } from '@/components/ui/badge';

describe('Badge Component', () => {
  it('renders children text correctly', () => {
    render(<Badge>High Yield</Badge>);
    expect(screen.getByText('High Yield')).toBeInTheDocument();
  });

  it('applies default badge styling', () => {
    const { container } = render(<Badge>Optimal pH</Badge>);
    const badgeElement = container.firstChild as HTMLElement;
    expect(badgeElement).toHaveClass('inline-flex');
    expect(badgeElement).toHaveClass('rounded-full');
  });

  it('renders with secondary variant classes', () => {
    const { container } = render(<Badge variant="secondary">Monsoon</Badge>);
    const badgeElement = container.firstChild as HTMLElement;
    expect(badgeElement).toHaveClass('bg-secondary');
  });

  it('supports custom class names', () => {
    const { container } = render(<Badge className="custom-test-class">Eco Friendly</Badge>);
    const badgeElement = container.firstChild as HTMLElement;
    expect(badgeElement).toHaveClass('custom-test-class');
  });
});

