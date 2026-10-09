import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type LogoVariant = 'mark' | 'horizontal' | 'stacked';
export type LogoTone = 'auto' | 'mono' | 'reversed';

@Component({
  selector: 'app-logo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="logo"
      [class.stacked]="variant() === 'stacked'"
      [class.mono]="tone() === 'mono'"
      [class.reversed]="tone() === 'reversed'"
      [class.animated]="animated()"
      [class.collapse]="collapseOnMobile()"
      [style.font-size.px]="size()"
      [attr.role]="variant() === 'mark' ? 'img' : null"
      [attr.aria-label]="variant() === 'mark' ? 'InSyncHire' : null"
    >
      <svg class="mark" viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">
        <!-- Hexagonal Code Prism (Human / Primary Frame) -->
        <path class="human" d="M 12 23 L 12 17 L 32 6 L 52 17 L 52 23" pathLength="1" />
        <path class="human" d="M 12 41 L 12 47 L 32 58 L 52 47 L 52 41" pathLength="1" />
        <path class="human" d="M 25 22.5 L 10.5 32 L 25 41.5" pathLength="1" />
        <path class="human" d="M 39 22.5 L 53.5 32 L 39 41.5" pathLength="1" />
        <!-- Central Evaluation Node (AI Core) -->
        <circle class="ai" cx="32" cy="32" r="5" />
      </svg>
      @if (variant() !== 'mark') {
        <span class="wm">InSync<em>Hire</em></span>
      }
    </span>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        line-height: 1;
      }
      .logo {
        display: inline-flex;
        align-items: center;
        gap: 0.4em;
        color: var(--text-primary, currentColor);
        visibility: visible;
      }
      .logo.collapse {
        visibility: visible;
      }
      .logo.stacked {
        flex-direction: column;
        gap: 0.3em;
      }
      .mark {
        width: 1.35em;
        height: 1.35em;
        flex: none;
        overflow: visible;
      }
      .stacked .mark {
        width: 1.9em;
        height: 1.9em;
      }
      .mark path {
        stroke-width: 5.2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .mark .human {
        stroke: var(--color-primary, var(--primary, #1e3a5f));
      }
      .mark .ai {
        fill: var(--color-ai, var(--ai, #10b981));
        stroke: var(--color-ai, var(--ai, #10b981));
        stroke-width: 0.5;
      }
      .mono .mark .human {
        stroke: currentColor;
      }
      .mono .mark .ai {
        fill: currentColor;
        stroke: currentColor;
        opacity: 0.75;
      }
      .reversed {
        color: #fff;
      }
      .reversed .mark .human {
        stroke: #fff;
      }
      .reversed .mark .ai {
        fill: #fff;
        stroke: #fff;
        opacity: 0.85;
      }
      .wm {
        font-family: var(--font-heading, 'Newsreader', Georgia, serif);
        font-weight: 600;
        font-size: 1em;
        letter-spacing: -0.01em;
        white-space: nowrap;
      }
      .wm em {
        font-style: italic;
        font-weight: 400;
        margin-left: 0.04em;
      }
      @media (max-width: 479.98px) {
        .collapse:not(.stacked) .wm {
          display: none;
        }
      }
      .animated .mark path {
        stroke-dasharray: 1;
        stroke-dashoffset: 1;
        animation: draw 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      .animated .mark .ai {
        animation: pulse 0.4s cubic-bezier(0.16, 1, 0.3, 1) 0.3s both;
      }
      @keyframes draw {
        to {
          stroke-dashoffset: 0;
        }
      }
      @keyframes pulse {
        from {
          opacity: 0;
          transform: scale(0.3);
          transform-origin: 32px 32px;
        }
        to {
          opacity: 1;
          transform: scale(1);
          transform-origin: 32px 32px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .animated .mark path,
        .animated .mark .ai {
          animation: none !important;
          stroke-dashoffset: 0;
          opacity: 1;
        }
      }
    `,
  ],
})
export class LogoComponent {
  readonly variant = input<LogoVariant>('horizontal');
  readonly size = input<number>(24);
  readonly tone = input<LogoTone>('auto');
  readonly animated = input<boolean>(false);
  readonly collapseOnMobile = input<boolean>(true);
}
