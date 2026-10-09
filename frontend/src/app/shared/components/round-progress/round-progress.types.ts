export type RoundType =
  | 'SCREENING'
  | 'LIVE_CODING'
  | 'SYSTEM_DESIGN'
  | 'TECHNICAL_DEEP_DIVE'
  | 'BEHAVIORAL'
  | 'HIRING_MANAGER'
  | 'TAKE_HOME'
  | 'CUSTOM'
  | 'REVIEW'
  | 'DECISION';

export type RoundProgressStatus = 'IN_PROGRESS' | 'REJECTED' | 'HIRED';

export type RoundItemState = 'COMPLETED' | 'CURRENT' | 'UPCOMING' | 'REJECTED_HERE';

export interface InterviewRoundItem {
  number: number;
  name: string;
  type: RoundType | string;
  state?: RoundItemState;
  durationMinutes?: number;
  description?: string;
}

export type RoundTrackerOrientation = 'auto' | 'horizontal' | 'vertical' | 'compact';
export type RoundTrackerSize = 'sm' | 'md' | 'lg';

export const ROUND_TYPE_LABELS: Record<string, string> = {
  SCREENING: 'Screening',
  LIVE_CODING: 'Live coding',
  SYSTEM_DESIGN: 'System design',
  TECHNICAL_DEEP_DIVE: 'Technical deep dive',
  BEHAVIORAL: 'Behavioral',
  HIRING_MANAGER: 'Hiring manager',
  TAKE_HOME: 'Take-home',
  CUSTOM: 'Custom',
  REVIEW: 'Application review',
  DECISION: 'Final decision',
};

export function humanizeRoundType(type: string | null | undefined): string {
  if (!type) return '';
  const key = type.toUpperCase().trim();
  return ROUND_TYPE_LABELS[key] || type;
}
