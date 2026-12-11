import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import type { ListingCardDto } from '@drivex/shared';
import { CarCard } from './CarCard';

const listing: ListingCardDto = {
  id: 'listing-1',
  title: '2021 Mazda CX-5 2.0 Premium',
  status: 'RESERVED',
  askingPrice: 685_000_000,
  manufacturingYear: 2021,
  mileageOdo: 34_500,
  transmission: 'AT',
  fuelType: 'GASOLINE',
  make: { id: 'make-1', name: 'Mazda' },
  model: { id: 'model-1', name: 'CX-5' },
  bodyType: { id: 'body-1', name: 'SUV / Crossover' },
  province: { id: 'province-1', name: 'TP. Hồ Chí Minh' },
  primaryImageUrl: null,
  photoCount: 6,
  seller: { id: 'seller-1', name: 'Saigon Premium Auto', sellerType: 'DEALERSHIP' },
  publishedAt: '2026-12-01T08:00:00.000Z',
};

describe('CarCard', () => {
  it('renders the lifecycle state and BR-12 compact price', () => {
    render(
      <MemoryRouter>
        <CarCard listing={listing} />
      </MemoryRouter>,
    );

    expect(screen.getByText('2021 Mazda CX-5 2.0 Premium')).toBeInTheDocument();
    expect(screen.getByText('Đã giữ chỗ')).toBeInTheDocument();
    expect(screen.getByText('685 triệu ₫')).toBeInTheDocument();
    expect(screen.getByText('34.500 km')).toBeInTheDocument();
    expect(screen.getByText('TP. Hồ Chí Minh')).toBeInTheDocument();
  });
});
