import { calculatePriceEstimate, USD_TO_EUR_RATE } from './pricing-calculator';

describe('Pricing Calculator Engine (F2)', () => {
  it('should recommend Seed tier for small teams (<= 5 seats, <= 25 interviews)', () => {
    const estimate = calculatePriceEstimate(5, 25, 'USD', 'monthly');
    expect(estimate.recommendedTierId).toBe('seed');
    expect(estimate.totalMonthly).toBe(199);
    expect(estimate.currencySymbol).toBe('$');
    expect(estimate.formattedMonthly).toBe('$199');
  });

  it('should recommend Growth tier when seats exceed 5 or interviews exceed 25 up to 20/100', () => {
    const estimate = calculatePriceEstimate(10, 50, 'USD', 'monthly');
    expect(estimate.recommendedTierId).toBe('growth');
    expect(estimate.totalMonthly).toBe(499);
  });

  it('should recommend Enterprise tier when exceeding 20 seats or 100 interviews', () => {
    const estimate = calculatePriceEstimate(25, 120, 'USD', 'monthly');
    expect(estimate.recommendedTierId).toBe('enterprise');
    expect(estimate.totalMonthly).toBe(1299);
  });

  it('should accurately compute overage costs for extra seats and interviews', () => {
    // Seed tier with 7 seats (2 extra @ $25 = $50) and 30 interviews (5 extra @ $6 = $30)
    // Base $199 + $50 + $30 = $279
    // Wait: seats = 7 triggers growth recommendation because seats > 5!
    // Let's test on Growth tier: included 20 seats, 100 interviews.
    // Growth with 25 seats (5 extra @ $20 = $100) and 150 interviews (50 extra @ $4.50 = $225)
    // Wait: seats > 20 triggers enterprise!
    // Let's test Enterprise: included 50 seats, 300 interviews.
    // 60 seats (10 extra @ $15 = $150) + 350 interviews (50 extra @ $3 = $150). Total = $1299 + $300 = $1599.
    const estimate = calculatePriceEstimate(60, 350, 'USD', 'monthly');
    expect(estimate.recommendedTierId).toBe('enterprise');
    expect(estimate.totalMonthly).toBe(1599);
  });

  it('should correctly convert to EUR using the fixed exchange rate', () => {
    const usdEstimate = calculatePriceEstimate(5, 25, 'USD');
    const eurEstimate = calculatePriceEstimate(5, 25, 'EUR');

    expect(eurEstimate.currencySymbol).toBe('€');
    expect(eurEstimate.currency).toBe('EUR');
    expect(eurEstimate.totalMonthly).toBe(Math.round(usdEstimate.totalMonthly * USD_TO_EUR_RATE));
  });

  it('should apply 20% savings on annual equivalent monthly price', () => {
    const estimate = calculatePriceEstimate(5, 25, 'USD');
    const expectedAnnual = Math.round(199 * 0.8);
    expect(estimate.totalAnnualEquivalentMonthly).toBe(expectedAnnual);
  });

  it('should safely clamp negative or zero numbers to 1', () => {
    const estimate = calculatePriceEstimate(0, -5, 'USD');
    expect(estimate.recommendedTierId).toBe('seed');
    expect(estimate.totalMonthly).toBe(199);
  });
});
