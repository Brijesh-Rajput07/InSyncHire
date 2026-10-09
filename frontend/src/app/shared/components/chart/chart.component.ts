import {
  Component,
  input,
  effect,
  viewChild,
  ElementRef,
  inject,
  PLATFORM_ID,
  OnDestroy,
  afterNextRender,
  signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ThemeService } from '../../../core/services/theme.service';
import { ChartTheme } from './chart-theme';

// Tree-shaken ECharts imports
import * as echarts from 'echarts/core';
import { LineChart, BarChart, FunnelChart, RadarChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  RadarComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

// Register tree-shaken modules
echarts.use([
  CanvasRenderer,
  LineChart,
  BarChart,
  FunnelChart,
  RadarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  RadarComponent,
]);

export interface ChartTableData {
  headers: string[];
  rows: (string | number)[][];
}

@Component({
  selector: 'app-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative w-full flex flex-col gap-2">
      <div class="flex items-center justify-between">
        @if (title()) {
          <span class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {{ title() }}
          </span>
        }
        <button
          type="button"
          (click)="toggleViewMode()"
          class="inline-flex items-center gap-1.5 text-xs text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded px-2 py-1 min-h-[36px]"
          [attr.aria-expanded]="showTable()"
        >
          <span>{{ showTable() ? 'View as Chart' : 'View as Accessible Table' }}</span>
        </button>
      </div>

      @if (!showTable()) {
        <div
          class="relative w-full overflow-hidden rounded-lg flex items-center justify-center"
          [style.height]="height()"
          [style.min-height]="minHeight()"
          [style.aspect-ratio]="aspectRatio() || 'auto'"
        >
          <div
            #chartContainer
            class="w-full h-full"
            role="img"
            [attr.id]="chartId()"
            [attr.aria-label]="title() || 'Data visualization chart'"
          ></div>
        </div>
      } @else {
        <div
          class="w-full overflow-x-auto border border-[var(--border)] rounded-lg bg-[var(--surface-elevated)] p-3"
        >
          @if (tableData()) {
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="border-b border-[var(--border)]">
                  @for (h of tableData()?.headers; track h) {
                    <th class="py-2 px-3 font-semibold text-[var(--text-secondary)] uppercase">
                      {{ h }}
                    </th>
                  }
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border-subtle)] text-[var(--text-primary)]">
                @for (row of tableData()?.rows; track $index) {
                  <tr>
                    @for (cell of row; track $index) {
                      <td class="py-2 px-3 font-mono">{{ cell }}</td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <p class="text-xs text-[var(--text-secondary)] p-2">
              Chart data table representation available.
            </p>
          }
        </div>
      }
    </div>
  `,
})
export class ChartComponent implements OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  readonly themeService = inject(ThemeService);

  options = input.required<echarts.EChartsCoreOption>();
  height = input<string>('clamp(220px, 32vh, 300px)');
  minHeight = input<string>('200px');
  aspectRatio = input<string | null>(null);
  title = input<string>('');
  chartId = input<string>('');
  tableData = input<ChartTableData | null>(null);

  chartContainer = viewChild<ElementRef<HTMLDivElement>>('chartContainer');

  showTable = signal<boolean>(false);
  private chartInstance: echarts.ECharts | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    afterNextRender(() => {
      if (isPlatformBrowser(this.platformId) && !this.showTable()) {
        this.initChart();
      }
    });

    // Reactively watch options AND theme changes
    effect(() => {
      // Access signal to register dependency
      this.themeService.currentTheme();
      const opts = this.options();
      if (this.chartInstance && opts && !this.showTable()) {
        this.applyThemedOptions(opts);
      }
    });
  }

  toggleViewMode(): void {
    this.showTable.update((v) => !v);
    if (!this.showTable()) {
      setTimeout(() => {
        this.initChart();
      }, 0);
    }
  }

  getChartInstance(): echarts.ECharts | null {
    return this.chartInstance;
  }

  private initChart(): void {
    const el = this.chartContainer()?.nativeElement;
    if (!el) return;

    if (!this.chartInstance) {
      this.chartInstance = echarts.init(el, null, { renderer: 'canvas' });
      // Expose instance on DOM element for automated E2E canvas inspection
      (el as any).__echarts_instance__ = this.chartInstance;
    }

    if (this.options()) {
      this.applyThemedOptions(this.options());
    }

    if (typeof ResizeObserver !== 'undefined' && !this.resizeObserver) {
      this.resizeObserver = new ResizeObserver(() => {
        if (this.chartInstance) {
          this.chartInstance.resize();
        }
      });
      this.resizeObserver.observe(el);
    }
  }

  private applyThemedOptions(rawOpts: echarts.EChartsCoreOption): void {
    if (!this.chartInstance) return;
    const el = this.chartContainer()?.nativeElement;
    const tokens = ChartTheme.resolveTokens(el);
    const themed = ChartTheme.applyTheme(rawOpts, tokens);
    this.chartInstance.setOption(themed, { notMerge: true, lazyUpdate: true });
    this.chartInstance.resize();
  }

  ngOnDestroy(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.chartInstance) {
      this.chartInstance.dispose();
      this.chartInstance = null;
    }
  }
}
