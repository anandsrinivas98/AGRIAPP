import React from 'react';
import { render, screen } from '@testing-library/react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

describe('Card Component Suite', () => {
  it('renders card header, title, and content structure', () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Crop Suitability Score</CardTitle>
        </CardHeader>
        <CardContent>
          <p>94% match for Kharif season</p>
        </CardContent>
      </Card>
    );

    expect(screen.getByText('Crop Suitability Score')).toBeInTheDocument();
    expect(screen.getByText('94% match for Kharif season')).toBeInTheDocument();
  });

  it('applies rounded border and card background classes', () => {
    const { container } = render(<Card className="shadow-lg">Content</Card>);
    const cardElement = container.firstChild as HTMLElement;
    expect(cardElement).toHaveClass('rounded-lg');
    expect(cardElement).toHaveClass('border');
    expect(cardElement).toHaveClass('shadow-lg');
  });
});
