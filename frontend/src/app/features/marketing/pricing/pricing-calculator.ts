export type CurrencyCode = 'USD' | 'EUR';
export type BillingInterval = 'monthly' | 'annual';
export type PricingTierId = 'seed' | 'growth' | 'enterprise';

export interface TierConfig {
  id: PricingTierId;
  name: string;
  tagline: string;
  basePriceUsd: number;
  includedSeats: number;
  includedInterviews: number;
  extraSeatUsd: number;
  extraInterviewUsd: number;
  features: string[];
  popular?: boolean;
}

export const PRICING_TIERS: TierConfig[] = [
  {
    id: 'seed',
    name: 'Seed',
    tagline: 'Precision hiring infrastructure for early-stage engineering teams',
    basePriceUsd: 199,
    includedSeats: 5,
    includedInterviews: 25,
    extraSeatUsd: 25,
    extraInterviewUsd: 6,
    features: [
      'Up to 5 active interviewers & hiring managers',
      '25 structured technical interviews / month',
      'Configurable 1 to 5 round interview pipelines',
      'Standard fairness guardrails & PII redaction',
      'Pre-interview rubric calibration wizard',
      'Community & email engineering support',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    tagline: 'Advanced multi-stage assessment for scaling technology organizations',
    basePriceUsd: 499,
    includedSeats: 20,
    includedInterviews: 100,
    extraSeatUsd: 20,
    extraInterviewUsd: 4.5,
    popular: true,
    features: [
      'Up to 20 active interviewers & hiring managers',
      '100 structured technical interviews / month',
      'Full 10-round configurable pipeline workflows',
      'Live code co-pilot with human question approval',
      'Blind candidate review with evidence citations',
      'Per-tenant PostgreSQL database isolation (RLS)',
      'Priority 4-hour engineering response SLA',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'Custom tenant clusters, strict isolation, and high-stakes compliance',
    basePriceUsd: 1299,
    includedSeats: 50,
    includedInterviews: 300,
    extraSeatUsd: 15,
    extraInterviewUsd: 3,
    features: [
      'Unlimited interviewer seats & scalable capacity',
      'Dedicated tenant database partition with custom RLS',
      'Enterprise audit log export & tampering verification',
      'Custom LLM profile routing via Central Gateway',
      'Session fingerprint binding & corporate-domain OTP',
      'Dedicated Technical Account Manager & custom onboarding',
      'Roadmap priority (SSO/SAML 2.0 & SOC 2 Type II)',
    ],
  },
];

export interface PriceEstimate {
  recommendedTierId: PricingTierId;
  totalMonthly: number;
  totalAnnualEquivalentMonthly: number;
  costPerInterview: number;
  formattedMonthly: string;
  formattedAnnual: string;
  currencySymbol: string;
  currency: CurrencyCode;
}

export const USD_TO_EUR_RATE = 0.92;

export function calculatePriceEstimate(
  seats: number,
  interviews: number,
  currency: CurrencyCode = 'USD',
  _interval: BillingInterval = 'monthly',
): PriceEstimate {
  const safeSeats = Math.max(1, Math.round(seats));
  const safeInterviews = Math.max(1, Math.round(interviews));

  // Determine recommended tier
  let recommendedTierId: PricingTierId = 'seed';
  if (safeSeats > 20 || safeInterviews > 100) {
    recommendedTierId = 'enterprise';
  } else if (safeSeats > 5 || safeInterviews > 25) {
    recommendedTierId = 'growth';
  }

  const tier = PRICING_TIERS.find((t) => t.id === recommendedTierId)!;

  const extraSeats = Math.max(0, safeSeats - tier.includedSeats);
  const extraInterviews = Math.max(0, safeInterviews - tier.includedInterviews);

  const baseUsd = tier.basePriceUsd;
  const extraSeatsCost = extraSeats * tier.extraSeatUsd;
  const extraInterviewsCost = extraInterviews * tier.extraInterviewUsd;
  const totalUsdMonthly = baseUsd + extraSeatsCost + extraInterviewsCost;

  // Currency multiplier
  const multiplier = currency === 'EUR' ? USD_TO_EUR_RATE : 1.0;
  const totalMonthlyConverted = Math.round(totalUsdMonthly * multiplier);

  // Annual discount: 20% savings (equivalent monthly is 0.8x)
  const annualMonthlyConverted = Math.round(totalMonthlyConverted * 0.8);

  const costPerInterview = +(totalMonthlyConverted / safeInterviews).toFixed(2);
  const currencySymbol = currency === 'EUR' ? '€' : '$';

  return {
    recommendedTierId,
    totalMonthly: totalMonthlyConverted,
    totalAnnualEquivalentMonthly: annualMonthlyConverted,
    costPerInterview,
    formattedMonthly: `${currencySymbol}${totalMonthlyConverted.toLocaleString()}`,
    formattedAnnual: `${currencySymbol}${annualMonthlyConverted.toLocaleString()}`,
    currencySymbol,
    currency,
  };
}
