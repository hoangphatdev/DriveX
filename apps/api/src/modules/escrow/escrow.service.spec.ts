import { computeDepositAmount } from './escrow.service';

describe('computeDepositAmount (BR-18)', () => {
  it('takes 5% of the asking price', () => {
    expect(computeDepositAmount(100_000_000n)).toBe(5_000_000n);
  });

  it('clamps to the 1M VND minimum', () => {
    expect(computeDepositAmount(10_000_000n)).toBe(1_000_000n);
  });

  it('clamps to the 20M VND maximum', () => {
    expect(computeDepositAmount(985_000_000n)).toBe(20_000_000n);
  });
});
