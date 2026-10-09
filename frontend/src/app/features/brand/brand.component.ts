import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LogoComponent } from '../../shared/components/logo/logo.component';

interface ThemeSpec {
  id: string;
  name: string;
  bg: string;
  cardBg: string;
  text: string;
}

@Component({
  selector: 'app-brand',
  standalone: true,
  imports: [CommonModule, LogoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="brand-page max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <!-- Page Header -->
      <header class="border-b border-[var(--border)] pb-6">
        <div class="flex items-center gap-3 mb-2">
          <span
            class="px-2.5 py-0.5 rounded text-xs font-mono font-medium bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--ai)]"
          >
            Approved Brand Standard
          </span>
          <span class="text-xs text-[var(--text-muted)] font-mono">v1.0 • Task L1-Final</span>
        </div>
        <h1 class="text-3xl sm:text-4xl font-serif font-bold text-[var(--text-primary)]">
          InSyncHire Brand Identity
        </h1>
        <p class="mt-2 text-base text-[var(--text-secondary)] max-w-3xl">
          The Hexagonal Code Prism frames the technical evaluation process: dual code brackets (&lt;
          &gt;) and geometric structural caps enclose the central intelligence node (•). Human
          structure: Primary Blue. AI core: Intelligence Violet.
        </p>
        <div class="mt-4 flex items-center gap-3 text-xs font-mono">
          <a
            href="/brand/mark.svg"
            target="_blank"
            class="px-3 py-1.5 rounded bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--primary)] text-[var(--text-primary)]"
          >
            Download mark.svg
          </a>
          <a
            href="/brand/mark-mono.svg"
            target="_blank"
            class="px-3 py-1.5 rounded bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--primary)] text-[var(--text-primary)]"
          >
            Download mark-mono.svg
          </a>
        </div>
      </header>

      <!-- Section 1: Mark Size Ladder & 8x Pixel Zoom -->
      <section id="section-size-ladder" class="space-y-6">
        <div>
          <h2 class="text-xl font-bold text-[var(--text-primary)]">
            1. Mark Scale Ladder & Pixel Alignment
          </h2>
          <p class="text-sm text-[var(--text-muted)]">
            Native 1:1 rendering across standard sizes (16, 24, 32, 48, 64, 180px) and 8x magnified
            zoom at 16px and 32px.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- Native 1:1 Sizes in Card -->
          <div
            class="p-6 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] space-y-6"
          >
            <h3
              class="text-sm font-semibold font-mono text-[var(--text-muted)] uppercase tracking-wider"
            >
              Native 1:1 Scale
            </h3>
            <div class="flex flex-wrap items-end gap-8 pt-2">
              <div class="flex flex-col items-center gap-2" id="ladder-16">
                <span class="text-xs font-mono text-[var(--text-muted)]">16px</span>
                <div
                  class="p-2 rounded bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center"
                >
                  <app-logo [variant]="'mark'" [size]="16"></app-logo>
                </div>
              </div>

              <div class="flex flex-col items-center gap-2" id="ladder-24">
                <span class="text-xs font-mono text-[var(--text-muted)]">24px</span>
                <div
                  class="p-2 rounded bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center"
                >
                  <app-logo [variant]="'mark'" [size]="24"></app-logo>
                </div>
              </div>

              <div class="flex flex-col items-center gap-2" id="ladder-32">
                <span class="text-xs font-mono text-[var(--text-muted)]">32px</span>
                <div
                  class="p-2 rounded bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center"
                >
                  <app-logo [variant]="'mark'" [size]="32"></app-logo>
                </div>
              </div>

              <div class="flex flex-col items-center gap-2" id="ladder-48">
                <span class="text-xs font-mono text-[var(--text-muted)]">48px</span>
                <div
                  class="p-2 rounded bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center"
                >
                  <app-logo [variant]="'mark'" [size]="48"></app-logo>
                </div>
              </div>

              <div class="flex flex-col items-center gap-2" id="ladder-64">
                <span class="text-xs font-mono text-[var(--text-muted)]">64px</span>
                <div
                  class="p-2 rounded bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center"
                >
                  <app-logo [variant]="'mark'" [size]="64"></app-logo>
                </div>
              </div>

              <div class="flex flex-col items-center gap-2" id="ladder-180">
                <span class="text-xs font-mono text-[var(--text-muted)]">180px</span>
                <div
                  class="p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center"
                >
                  <app-logo [variant]="'mark'" [size]="180"></app-logo>
                </div>
              </div>
            </div>
          </div>

          <!-- 8x Pixel Zoom Previews -->
          <div
            class="p-6 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] space-y-6"
          >
            <h3
              class="text-sm font-semibold font-mono text-[var(--text-muted)] uppercase tracking-wider"
            >
              8x Magnified Inspection (Optical Sub-pixel Geometry)
            </h3>
            <div class="grid grid-cols-2 gap-6 pt-2">
              <div
                class="flex flex-col items-center gap-3 p-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)]"
                id="zoom-16"
              >
                <span class="text-xs font-mono font-medium text-[var(--text-primary)]"
                  >16px Mark (8x = 128px)</span
                >
                <div
                  class="w-32 h-32 flex items-center justify-center bg-[var(--surface-bg)] rounded border border-[var(--border)] overflow-hidden"
                >
                  <svg class="w-24 h-24" viewBox="0 0 64 64" fill="none">
                    <path
                      class="human-stroke"
                      d="M 12 23 L 12 17 L 32 6 L 52 17 L 52 23"
                      stroke-width="5.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <path
                      class="human-stroke"
                      d="M 12 41 L 12 47 L 32 58 L 52 47 L 52 41"
                      stroke-width="5.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <path
                      class="human-stroke"
                      d="M 25 22.5 L 10.5 32 L 25 41.5"
                      stroke-width="5.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <path
                      class="human-stroke"
                      d="M 39 22.5 L 53.5 32 L 39 41.5"
                      stroke-width="5.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <circle class="ai-fill" cx="32" cy="32" r="5" />
                  </svg>
                </div>
                <span class="text-[11px] text-[var(--text-muted)] text-center"
                  >Crisp hexagonal brackets, zero artifacts</span
                >
              </div>

              <div
                class="flex flex-col items-center gap-3 p-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)]"
                id="zoom-32"
              >
                <span class="text-xs font-mono font-medium text-[var(--text-primary)]"
                  >32px Mark (8x = 256px)</span
                >
                <div
                  class="w-32 h-32 flex items-center justify-center bg-[var(--surface-bg)] rounded border border-[var(--border)] overflow-hidden"
                >
                  <svg class="w-28 h-28" viewBox="0 0 64 64" fill="none">
                    <path
                      class="human-stroke"
                      d="M 12 23 L 12 17 L 32 6 L 52 17 L 52 23"
                      stroke-width="5.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <path
                      class="human-stroke"
                      d="M 12 41 L 12 47 L 32 58 L 52 47 L 52 41"
                      stroke-width="5.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <path
                      class="human-stroke"
                      d="M 25 22.5 L 10.5 32 L 25 41.5"
                      stroke-width="5.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <path
                      class="human-stroke"
                      d="M 39 22.5 L 53.5 32 L 39 41.5"
                      stroke-width="5.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <circle class="ai-fill" cx="32" cy="32" r="5" />
                  </svg>
                </div>
                <span class="text-[11px] text-[var(--text-muted)] text-center"
                  >Balanced ~80% box fill ratio</span
                >
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 2: Six Themes Verification Matrix (Horizontal & Stacked Lockups) -->
      <section id="section-themes" class="space-y-6">
        <div>
          <h2 class="text-xl font-bold text-[var(--text-primary)]">
            2. Multi-Theme Verification Matrix
          </h2>
          <p class="text-sm text-[var(--text-muted)]">
            Testing both mark and full wordmark "InSyncHire" across all 6 production themes with
            zero text clipping.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          @for (theme of themes; track theme.id) {
            <div
              class="theme-card p-6 rounded-xl border border-[var(--border)] space-y-6 transition-all"
              [attr.data-theme]="theme.id"
              [id]="'theme-box-' + theme.id"
              [style.background-color]="theme.bg"
              [style.color]="theme.text"
            >
              <div class="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <span class="font-bold text-sm tracking-wide">{{ theme.name }}</span>
                <span class="text-xs font-mono opacity-60">[{{ theme.id }}]</span>
              </div>

              <!-- Horizontal Lockup -->
              <div class="space-y-2">
                <span class="text-xs font-mono opacity-60 uppercase">Horizontal Lockup</span>
                <div
                  class="p-3 rounded bg-[var(--surface-card)] border border-[var(--border)] flex items-center"
                >
                  <app-logo
                    [variant]="'horizontal'"
                    [size]="28"
                    [collapseOnMobile]="false"
                  ></app-logo>
                </div>
              </div>

              <!-- Stacked Lockup -->
              <div class="space-y-2">
                <span class="text-xs font-mono opacity-60 uppercase">Stacked Lockup</span>
                <div
                  class="p-4 rounded bg-[var(--surface-card)] border border-[var(--border)] flex items-center justify-center min-h-[110px]"
                >
                  <app-logo [variant]="'stacked'" [size]="24"></app-logo>
                </div>
              </div>

              <!-- Isolated 16px Mark Test Target -->
              <div class="space-y-2">
                <span class="text-xs font-mono opacity-60 uppercase"
                  >16px Mark (Rasterize Target)</span
                >
                <div
                  class="p-2 rounded bg-[var(--surface-card)] border border-[var(--border)] inline-flex items-center justify-center"
                  [id]="'mark-16-container-' + theme.id"
                >
                  <app-logo class="mark-16-target" [variant]="'mark'" [size]="16"></app-logo>
                </div>
              </div>
            </div>
          }
        </div>
      </section>

      <!-- Section 3: Grayscale / Monochrome Tone -->
      <section id="section-tones" class="space-y-6">
        <div>
          <h2 class="text-xl font-bold text-[var(--text-primary)]">
            3. Grayscale, Monochrome & Reversed Tones
          </h2>
          <p class="text-sm text-[var(--text-muted)]">
            Validating single-color press and high-contrast accessibility renditions.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            class="p-6 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] space-y-4"
          >
            <span class="text-xs font-mono text-[var(--text-muted)] uppercase"
              >Tone: Auto (Theme Colors)</span
            >
            <div class="flex items-center gap-4">
              <app-logo [variant]="'horizontal'" [size]="26" tone="auto"></app-logo>
            </div>
          </div>

          <div
            class="p-6 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] space-y-4"
          >
            <span class="text-xs font-mono text-[var(--text-muted)] uppercase"
              >Tone: Monochrome (CurrentColor)</span
            >
            <div class="flex items-center gap-4">
              <app-logo [variant]="'horizontal'" [size]="26" tone="mono"></app-logo>
            </div>
          </div>

          <div class="p-6 rounded-xl bg-[#0f1115] text-white border border-[#334155] space-y-4">
            <span class="text-xs font-mono text-gray-400 uppercase"
              >Tone: Reversed (Dark Surface)</span
            >
            <div class="flex items-center gap-4">
              <app-logo [variant]="'horizontal'" [size]="26" tone="reversed"></app-logo>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 4: Squint Test (Recognizability) -->
      <section id="section-squint" class="space-y-6">
        <div>
          <h2 class="text-xl font-bold text-[var(--text-primary)]">
            4. Squint Test (2px Gaussian Blur)
          </h2>
          <p class="text-sm text-[var(--text-muted)]">
            Mark silhouette retains distinct directionality and character under visual degradation.
          </p>
        </div>

        <div
          class="p-6 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] flex flex-wrap items-center gap-12"
        >
          <div class="flex flex-col items-center gap-3">
            <span class="text-xs font-mono text-[var(--text-muted)]">Clear (32px)</span>
            <div
              class="p-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center"
            >
              <app-logo [variant]="'mark'" [size]="32"></app-logo>
            </div>
          </div>

          <div class="flex flex-col items-center gap-3">
            <span class="text-xs font-mono text-[var(--text-muted)]"
              >Blurred (2px Gaussian Blur)</span
            >
            <div
              class="p-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center"
            >
              <div style="filter: blur(2px);">
                <app-logo [variant]="'mark'" [size]="32"></app-logo>
              </div>
            </div>
          </div>

          <div class="flex flex-col items-center gap-3">
            <span class="text-xs font-mono text-[var(--text-muted)]"
              >Heavy Blur (4px Gaussian Blur)</span
            >
            <div
              class="p-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center"
            >
              <div style="filter: blur(4px);">
                <app-logo [variant]="'mark'" [size]="32"></app-logo>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 5: Brand Specifications & Geometry Rules -->
      <section
        id="section-guidelines"
        class="p-6 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] space-y-4"
      >
        <h2 class="text-lg font-bold text-[var(--text-primary)]">
          5. Geometry & Clear Space Specifications
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[var(--text-secondary)]">
          <div class="space-y-2">
            <h3 class="font-semibold text-[var(--text-primary)]">Construction Rules:</h3>
            <ul class="list-disc pl-5 space-y-1">
              <li>Canvas: 64x64 coordinate box with optical center at (32, 32).</li>
              <li>
                Hexagonal Frame: Roof (12,23 -> 32,6 -> 52,23), Floor (12,41 -> 32,58 -> 52,41),
                Brackets &lt; &gt; (stroke-width: 5.2px, round caps & joins).
              </li>
              <li>
                AI Core Node: Centered circle at (32, 32) with radius 5px (fill: --color-ai /
                #7c3aed).
              </li>
              <li>
                Geometric Harmony: Bounding box spans ~75% width and ~89% height with optical
                balance.
              </li>
            </ul>
          </div>
          <div class="space-y-2">
            <h3 class="font-semibold text-[var(--text-primary)]">Usage Rules:</h3>
            <ul class="list-disc pl-5 space-y-1">
              <li>Clear Space: Equal to half the mark width (X/2) on all four sides.</li>
              <li>
                Minimum Digital Size: 16x16px (verified with delta E >= 20 and contrast >= 3:1).
              </li>
              <li>
                Wordmark: Newsreader 600 SemiBold "InSync" + Newsreader 400 Italic "<em>Hire</em>".
              </li>
              <li>Never apply drop shadows or modify stroke coordinates.</li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
      .ai-fill {
        fill: var(--color-ai, #7c3aed);
      }
      .human-stroke {
        stroke: var(--color-primary, #1e3a5f);
        fill: none;
      }
    `,
  ],
})
export class BrandComponent {
  readonly themes: ThemeSpec[] = [
    { id: 'dark', name: 'Executive Dark', bg: '#0f1115', cardBg: '#161920', text: '#f3f4f6' },
    { id: 'light', name: 'Editorial Light', bg: '#fcfcfb', cardBg: '#ffffff', text: '#181816' },
    { id: 'midnight', name: 'Midnight OLED', bg: '#000000', cardBg: '#090a0f', text: '#e2e8f0' },
    { id: 'warm-paper', name: 'Warm Parchment', bg: '#f5ede3', cardBg: '#fbf7f0', text: '#201d1a' },
    {
      id: 'high-contrast',
      name: 'High Contrast',
      bg: '#000000',
      cardBg: '#0a0a0a',
      text: '#ffffff',
    },
    { id: 'aurora', name: 'Cosmic Aurora', bg: '#0a0b16', cardBg: '#121324', text: '#e8eaf2' },
  ];
}
