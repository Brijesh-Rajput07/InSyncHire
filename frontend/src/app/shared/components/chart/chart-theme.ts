import * as echarts from 'echarts/core';

export interface ChartThemeTokens {
  surfaceBg: string;
  surfaceCard: string;
  surfaceElevated: string;
  surfaceSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryHover: string;
  ai: string;
  aiGlow: string;
  success: string;
  warning: string;
  danger: string;
  border: string;
  borderSubtle: string;
  focusRing: string;
}

/**
 * Fallback palettes for SSR or unmounted DOM environments.
 */
const DEFAULT_DARK_TOKENS: ChartThemeTokens = {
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

export class ChartTheme {
  /**
   * Resolves current design tokens from computed CSS variables on documentElement or parent element.
   */
  static resolveTokens(element?: HTMLElement): ChartThemeTokens {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return DEFAULT_DARK_TOKENS;
    }

    const target = element || document.documentElement;
    const style = getComputedStyle(target);

    const getVar = (name: string, fallback: string): string => {
      const val = style.getPropertyValue(name).trim();
      return val || fallback;
    };

    return {
      surfaceBg: getVar('--surface-bg', DEFAULT_DARK_TOKENS.surfaceBg),
      surfaceCard: getVar('--surface-card', DEFAULT_DARK_TOKENS.surfaceCard),
      surfaceElevated: getVar('--surface-elevated', DEFAULT_DARK_TOKENS.surfaceElevated),
      surfaceSubtle: getVar('--surface-subtle', DEFAULT_DARK_TOKENS.surfaceSubtle),
      textPrimary: getVar('--text-primary', DEFAULT_DARK_TOKENS.textPrimary),
      textSecondary: getVar('--text-secondary', DEFAULT_DARK_TOKENS.textSecondary),
      textMuted: getVar('--text-muted', DEFAULT_DARK_TOKENS.textMuted),
      primary: getVar('--primary', DEFAULT_DARK_TOKENS.primary),
      primaryHover: getVar('--primary-hover', DEFAULT_DARK_TOKENS.primaryHover),
      ai: getVar('--ai', DEFAULT_DARK_TOKENS.ai),
      aiGlow: getVar('--ai-glow', DEFAULT_DARK_TOKENS.aiGlow),
      success: getVar('--success', DEFAULT_DARK_TOKENS.success),
      warning: getVar('--warning', DEFAULT_DARK_TOKENS.warning),
      danger: getVar('--danger', DEFAULT_DARK_TOKENS.danger),
      border: getVar('--border', DEFAULT_DARK_TOKENS.border),
      borderSubtle: getVar('--border-subtle', DEFAULT_DARK_TOKENS.borderSubtle),
      focusRing: getVar('--focus-ring', DEFAULT_DARK_TOKENS.focusRing),
    };
  }

  /**
   * Checks whether the user has requested prefers-reduced-motion.
   */
  static isReducedMotion(): boolean {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /**
   * Converts a hex or rgb color string to rgba with a specified alpha.
   */
  static hexOrRgbToRgba(color: string, alpha: number): string {
    const trimmed = (color || '').trim();
    if (trimmed.startsWith('#')) {
      const hex = trimmed.slice(1);
      const r = parseInt(hex.length === 3 ? hex[0] + hex[0] : hex.slice(0, 2), 16);
      const g = parseInt(hex.length === 3 ? hex[1] + hex[1] : hex.slice(2, 4), 16);
      const b = parseInt(hex.length === 3 ? hex[2] + hex[2] : hex.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    if (trimmed.startsWith('rgb')) {
      const nums = trimmed.match(/\d+/g);
      if (nums && nums.length >= 3) {
        return `rgba(${nums[0]}, ${nums[1]}, ${nums[2]}, ${alpha})`;
      }
    }
    return color;
  }

  /**
   * Deeply replaces CSS var(--...) placeholders with resolved token colors.
   */
  static replaceCssVariables(obj: any, tokens: ChartThemeTokens): any {
    if (!obj || typeof obj !== 'object') {
      if (typeof obj === 'string' && obj.startsWith('var(')) {
        return this.mapVarNameToToken(obj, tokens);
      }
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => this.replaceCssVariables(item, tokens));
    }

    const result: Record<string, any> = {};
    for (const [key, val] of Object.entries(obj)) {
      if (typeof val === 'string' && val.startsWith('var(')) {
        result[key] = this.mapVarNameToToken(val, tokens);
      } else if (typeof val === 'object' && val !== null) {
        result[key] = this.replaceCssVariables(val, tokens);
      } else {
        result[key] = val;
      }
    }
    return result;
  }

  private static mapVarNameToToken(varExpr: string, tokens: ChartThemeTokens): string {
    const match = varExpr.match(/var\(\s*--([a-zA-Z0-9_-]+)\s*(?:,\s*([^)]+))?\)/);
    if (!match) return varExpr;
    const varName = match[1];
    switch (varName) {
      case 'surface-bg':
        return tokens.surfaceBg;
      case 'surface-card':
        return tokens.surfaceCard;
      case 'surface-elevated':
        return tokens.surfaceElevated;
      case 'surface-subtle':
        return tokens.surfaceSubtle;
      case 'text-primary':
        return tokens.textPrimary;
      case 'text-secondary':
        return tokens.textSecondary;
      case 'text-muted':
        return tokens.textMuted;
      case 'primary':
        return tokens.primary;
      case 'primary-hover':
        return tokens.primaryHover;
      case 'ai':
        return tokens.ai;
      case 'ai-glow':
        return tokens.aiGlow;
      case 'success':
        return tokens.success;
      case 'warning':
        return tokens.warning;
      case 'danger':
        return tokens.danger;
      case 'border':
        return tokens.border;
      case 'border-subtle':
        return tokens.borderSubtle;
      case 'focus-ring':
        return tokens.focusRing;
      default:
        return match[2] ? match[2].trim() : varExpr;
    }
  }

  /**
   * Applies the full design system palette, WCAG AA compliant text/contrast,
   * reduced-motion rules, and layout optimizations to an ECharts options object.
   */
  static applyTheme(
    rawOptions: echarts.EChartsCoreOption,
    tokens: ChartThemeTokens,
    reducedMotion?: boolean,
  ): echarts.EChartsCoreOption {
    const isReduced = reducedMotion !== undefined ? reducedMotion : this.isReducedMotion();
    // 1. Deep clone and replace CSS variables
    const options: any = this.replaceCssVariables(JSON.parse(JSON.stringify(rawOptions)), tokens);

    // 2. Global settings
    options.backgroundColor = 'transparent';
    if (isReduced) {
      options.animation = false;
      options.animationDuration = 0;
    }

    // 3. Tooltip palette
    if (options.tooltip) {
      options.tooltip = {
        ...options.tooltip,
        backgroundColor: tokens.surfaceElevated,
        borderColor: tokens.border,
        borderWidth: 1,
        textStyle: {
          color: tokens.textPrimary,
          fontSize: 12,
          fontFamily: 'Inter, sans-serif',
          ...(options.tooltip.textStyle || {}),
        },
        extraCssText:
          options.tooltip.extraCssText ||
          'box-shadow: 0 4px 14px rgba(0,0,0,0.3); border-radius: 8px;',
      };
    }

    // 4. Legend palette & AI series notation
    if (options.legend) {
      options.legend = {
        ...options.legend,
        textStyle: {
          color: tokens.textSecondary,
          fontSize: 12,
          fontFamily: 'Inter, sans-serif',
          ...(options.legend.textStyle || {}),
        },
      };
      if (Array.isArray(options.legend.data)) {
        options.legend.data = options.legend.data.map((item: any) => {
          if (typeof item === 'string') {
            if (item.toLowerCase().includes('ai') && !item.includes('✦')) {
              return `✦ ${item}`;
            }
            return item;
          } else if (item && typeof item === 'object') {
            if (item.name?.toLowerCase().includes('ai') && !item.name.includes('✦')) {
              return { ...item, name: `✦ ${item.name}` };
            }
          }
          return item;
        });
      }
    }

    // 5. Cartesian X/Y Axis palette & grid line contrast
    if (options.xAxis) {
      const axes = Array.isArray(options.xAxis) ? options.xAxis : [options.xAxis];
      axes.forEach((axis: any) => {
        axis.axisLine = {
          lineStyle: { color: tokens.border, width: 1 },
          ...(axis.axisLine || {}),
        };
        axis.axisLabel = {
          color: tokens.textSecondary,
          fontSize: 11,
          fontFamily: 'Inter, sans-serif',
          interval: 0, // Show all X labels
          ...(axis.axisLabel || {}),
        };
        axis.axisTick = {
          lineStyle: { color: tokens.border },
          ...(axis.axisTick || {}),
        };
      });
    }

    if (options.yAxis) {
      const axes = Array.isArray(options.yAxis) ? options.yAxis : [options.yAxis];
      axes.forEach((axis: any) => {
        axis.axisLine = {
          lineStyle: { color: tokens.border, width: 1 },
          ...(axis.axisLine || {}),
        };
        axis.axisLabel = {
          color: tokens.textSecondary,
          fontSize: 11,
          fontFamily: 'Inter, sans-serif',
          ...(axis.axisLabel || {}),
        };
        axis.splitLine = {
          lineStyle: { color: tokens.borderSubtle, type: 'dashed' },
          ...(axis.splitLine || {}),
        };
        if (axis.type === 'value' && axis.min === undefined) {
          axis.min = 50;
        }
        if (axis.min === 50 && !axis.name) {
          axis.name = 'Score (axis starts at 50)';
          axis.nameTextStyle = {
            color: tokens.textSecondary,
            fontSize: 10,
            fontFamily: 'Inter, sans-serif',
            padding: [0, 0, 4, 0],
          };
        }
      });
    }

    // 6. Radar palette & split areas
    if (options.radar) {
      options.radar = {
        ...options.radar,
        axisName: {
          color: tokens.textSecondary,
          fontSize: 11,
          fontFamily: 'Inter, sans-serif',
          ...(options.radar.axisName || {}),
        },
        axisLine: {
          lineStyle: { color: tokens.border },
          ...(options.radar.axisLine || {}),
        },
        splitLine: {
          lineStyle: { color: tokens.borderSubtle },
          ...(options.radar.splitLine || {}),
        },
        splitArea: {
          show: false,
          ...(options.radar.splitArea || {}),
        },
      };
    }

    // 7. Series palette & rules (Human = primary, AI = ai color with ✦, Funnel = primary ramp + success)
    if (Array.isArray(options.series)) {
      options.series.forEach((s: any) => {
        const isHuman =
          s.name?.toLowerCase().includes('human') || s.name?.toLowerCase().includes('evaluator');
        const isAi =
          s.name?.toLowerCase().includes('ai') ||
          s.name?.includes('✦') ||
          s.name?.toLowerCase().includes('copilot');

        if (isHuman) {
          // Ensure human series does NOT carry ✦
          if (s.name?.includes('✦')) {
            s.name = s.name.replace(/✦\s*/g, '').trim();
          }
          s.itemStyle = { color: tokens.primary, ...(s.itemStyle || {}) };
          if (s.lineStyle) {
            s.lineStyle = { color: tokens.primary, width: 2, ...(s.lineStyle || {}) };
          }
        } else if (isAi) {
          if (!s.name.includes('✦')) {
            s.name = `✦ ${s.name}`;
          }
          s.itemStyle = { color: tokens.ai, ...(s.itemStyle || {}) };
          if (s.lineStyle) {
            s.lineStyle = { color: tokens.ai, width: 2, ...(s.lineStyle || {}) };
          }
        }

        // Funnel chart fixes:
        // - Primary tint ramp for stages, final stage uses success
        // - Violet is for AI-derived data only (NEVER in funnel)
        // - minSize so the last slice is never a needle
        // - labels on the right with leader lines so narrow tip stages never truncate/overlap
        if (s.type === 'funnel') {
          s.minSize = s.minSize && s.minSize !== '0%' ? s.minSize : '12%';

          if (Array.isArray(s.data)) {
            const count = s.data.length;
            const primaryRamp = [1.0, 0.82, 0.65, 0.48];
            s.data.forEach((item: any, idx: number) => {
              const isFinal = idx === count - 1 || item.name?.toLowerCase() === 'hired';
              if (isFinal) {
                item.itemStyle = { color: tokens.success, ...(item.itemStyle || {}) };
              } else {
                const alpha = primaryRamp[idx] || Math.max(0.35, 1.0 - idx * 0.16);
                const rampColor = ChartTheme.hexOrRgbToRgba(tokens.primary, alpha);
                item.itemStyle = { color: rampColor, ...(item.itemStyle || {}) };
              }
            });
          }

          s.label = {
            show: true,
            position: 'right',
            color: tokens.textPrimary,
            formatter: '{b}: {c}',
            fontSize: 11,
            fontFamily: 'Inter, sans-serif',
            ...(s.label || {}),
          };
          s.labelLine = {
            show: true,
            length: 16,
            lineStyle: {
              color: tokens.border,
              width: 1,
            },
            ...(s.labelLine || {}),
          };
        }
      });
    }

    return options;
  }
}
