import { ChartTheme, ChartThemeTokens } from './chart-theme';

describe('ChartTheme Helper', () => {
  const mockTokens: ChartThemeTokens = {
    surfaceBg: '#0f1115',
    surfaceCard: '#161920',
    surfaceElevated: '#1e222b',
    surfaceSubtle: '#262b36',
    textPrimary: '#f3f4f6',
    textSecondary: '#b5bcc9',
    textMuted: '#9ca3af',
    primary: '#4f9cf9',
    primaryHover: '#3b82f6',
    ai: '#c084fc',
    aiGlow: 'rgba(192, 132, 252, 0.2)',
    success: '#4ade80',
    warning: '#fbbf24',
    danger: '#f87171',
    border: '#64748b',
    borderSubtle: '#475569',
    focusRing: '#60a5fa',
  };

  it('replaces CSS variable placeholders deeply with resolved colors', () => {
    const rawOption = {
      color: ['var(--primary)', 'var(--ai)'],
      textStyle: { color: 'var(--text-secondary)' },
      series: [{ itemStyle: { color: 'var(--border)' } }],
    };

    const resolved = ChartTheme.replaceCssVariables(rawOption, mockTokens);

    expect(resolved.color[0]).toBe('#4f9cf9');
    expect(resolved.color[1]).toBe('#c084fc');
    expect(resolved.textStyle.color).toBe('#b5bcc9');
    expect(resolved.series[0].itemStyle.color).toBe('#64748b');
  });

  it('applies theme defaults: transparent background, tooltip, and axes', () => {
    const rawOption: any = {
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: ['A', 'B'] },
      yAxis: { type: 'value' },
      series: [{ name: 'Test', type: 'line', data: [1, 2] }],
    };

    const themed = ChartTheme.applyTheme(rawOption, mockTokens, false) as any;

    expect(themed.backgroundColor).toBe('transparent');
    expect(themed.tooltip.backgroundColor).toBe('#1e222b');
    expect(themed.tooltip.borderColor).toBe('#64748b');
    expect(themed.tooltip.textStyle.color).toBe('#f3f4f6');
    expect(themed.xAxis.axisLine.lineStyle.color).toBe('#64748b');
    expect(themed.xAxis.axisLabel.color).toBe('#b5bcc9');
    expect(themed.yAxis.splitLine.lineStyle.color).toBe('#475569');
  });

  it('enforces Human = primary color and AI = ai color with ✦ glyph in legend', () => {
    const rawOption: any = {
      legend: { data: ['Human Evaluator', 'AI Rubric Score'] },
      series: [
        { name: 'Human Evaluator', type: 'line', data: [80, 90] },
        { name: 'AI Rubric Score', type: 'line', data: [85, 95] },
      ],
    };

    const themed = ChartTheme.applyTheme(rawOption, mockTokens, false) as any;

    expect(themed.legend.data[1]).toBe('✦ AI Rubric Score');
    expect(themed.series[0].itemStyle.color).toBe('#4f9cf9');
    expect(themed.series[1].itemStyle.color).toBe('#c084fc');
    expect(themed.series[1].name).toBe('✦ AI Rubric Score');
  });

  it('disables animation when reducedMotion is active', () => {
    const rawOption: any = {
      animation: true,
      series: [{ type: 'line', data: [1, 2] }],
    };

    const themed = ChartTheme.applyTheme(rawOption, mockTokens, true) as any;

    expect(themed.animation).toBe(false);
    expect(themed.animationDuration).toBe(0);
  });

  it('formats funnel chart labels on the right with leader lines', () => {
    const rawOption: any = {
      series: [
        {
          name: 'Funnel',
          type: 'funnel',
          data: [{ value: 10, name: 'Stage' }],
        },
      ],
    };

    const themed = ChartTheme.applyTheme(rawOption, mockTokens, false) as any;
    const funnelSeries = themed.series[0];

    expect(funnelSeries.label.position).toBe('right');
    expect(funnelSeries.label.color).toBe('#f3f4f6');
    expect(funnelSeries.labelLine.show).toBe(true);
    expect(funnelSeries.labelLine.lineStyle.color).toBe('#64748b');
  });
});
