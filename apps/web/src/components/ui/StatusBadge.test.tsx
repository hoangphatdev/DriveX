import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from './StatusBadge';

describe('StatusBadge', () => {
  it('renders its label with the requested lifecycle tone', () => {
    render(<StatusBadge tone="available">Online</StatusBadge>);

    const badge = screen.getByText('Online');
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain('bg-status-available-bg');
  });
});
