import {
  formatIndianNumber,
  formatINR,
  formatINRWithUnits,
} from '@/lib/utils/currencyFormatter';

describe('Currency Formatter Utilities (Frontend Unit Tests)', () => {
  describe('formatIndianNumber', () => {
    it('formats numbers below 1000', () => {
      expect(formatIndianNumber(500)).toBe('500');
    });

    it('formats thousands correctly using Indian comma system', () => {
      expect(formatIndianNumber(50000)).toBe('50,000');
    });

    it('formats lakhs correctly', () => {
      expect(formatIndianNumber(100000)).toBe('1,00,000');
    });

    it('formats crores correctly', () => {
      expect(formatIndianNumber(10000000)).toBe('1,00,00,000');
    });
  });

  describe('formatINR', () => {
    it('formats positive currency amounts with rupee symbol', () => {
      expect(formatINR(50000)).toBe('₹50,000.00');
    });

    it('formats amounts without decimals when requested', () => {
      expect(formatINR(50000, false)).toBe('₹50,000');
    });

    it('handles negative currency values with minus prefix', () => {
      expect(formatINR(-2500)).toBe('-₹2,500.00');
    });

    it('handles zero or NaN gracefully', () => {
      expect(formatINR(NaN)).toBe('₹0.00');
    });
  });

  describe('formatINRWithUnits', () => {
    it('formats amounts under thousand', () => {
      expect(formatINRWithUnits(850)).toBe('₹850.00');
    });

    it('formats thousands with K unit', () => {
      expect(formatINRWithUnits(45000)).toBe('₹45.00 K');
    });

    it('formats lakhs with L unit', () => {
      expect(formatINRWithUnits(350000)).toBe('₹3.50 L');
    });

    it('formats crores with Cr unit', () => {
      expect(formatINRWithUnits(25000000)).toBe('₹2.50 Cr');
    });
  });
});
