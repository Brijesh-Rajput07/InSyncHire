import { Component, inject, signal, viewChild, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../shared/components/toast/toast.service';
import {
  ButtonComponent,
  IconButtonComponent,
  InputComponent,
  TextareaComponent,
  SelectComponent,
  CheckboxComponent,
  RadioComponent,
  SwitchComponent,
  TabsComponent,
  TabItem,
  TooltipComponent,
  DropdownMenuComponent,
  DropdownMenuItem,
  DrawerComponent,
  ModalComponent,
  BadgeComponent,
  AiBadgeComponent,
  AvatarComponent,
  CardComponent,
  PaginationComponent,
  EmptyStateComponent,
  ErrorStateComponent,
  StepperComponent,
  StepItem,
  ProgressComponent,
  KbdComponent,
  OfflineBannerComponent,
  SkeletonComponent,
  DataTableComponent,
  DataTableColumn,
  DataTableDensity,
  RoundProgressComponent,
  InterviewRoundItem,
  StreamingTextComponent,
  ThinkingIndicatorComponent,
  ConnectionStatusComponent,
  ConnectionState,
  ChartComponent,
} from '../../shared/components';

@Component({
  selector: 'app-styleguide',
  standalone: true,
  imports: [
    CommonModule,
    ButtonComponent,
    IconButtonComponent,
    InputComponent,
    TextareaComponent,
    SelectComponent,
    CheckboxComponent,
    RadioComponent,
    SwitchComponent,
    TabsComponent,
    TooltipComponent,
    DropdownMenuComponent,
    DrawerComponent,
    ModalComponent,
    BadgeComponent,
    AiBadgeComponent,
    AvatarComponent,
    CardComponent,
    PaginationComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    StepperComponent,
    ProgressComponent,
    KbdComponent,
    OfflineBannerComponent,
    SkeletonComponent,
    DataTableComponent,
    RoundProgressComponent,
    StreamingTextComponent,
    ThinkingIndicatorComponent,
    ConnectionStatusComponent,
    ChartComponent,
  ],
  template: `
    <div
      class="w-full max-w-[1680px] 2xl:max-w-[90vw] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12"
    >
      <!-- Offline Banner Demo -->
      <app-offline-banner [offline]="isOfflineDemo()"></app-offline-banner>

      <!-- Executive Header / Palette Hero -->
      <header id="styleguide-header" class="border-b border-[var(--border)] pb-8">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div
              class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-medium bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--ai)] mb-3"
            >
              <span class="ai-glyph">✦</span> Design System Foundation
            </div>
            <h1
              class="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[var(--text-primary)]"
            >
              Modern Digital Editorial & Terminal
            </h1>
            <p
              class="mt-2 text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl leading-relaxed"
            >
              Design foundations, fluid typography, WCAG AA audited palettes, and interactive
              components.
            </p>
          </div>

          <div class="flex items-center gap-2">
            <app-button variant="outline" size="sm" (clicked)="toggleOfflineDemo()">
              {{ isOfflineDemo() ? 'Hide Offline Banner' : 'Simulate Offline Banner' }}
            </app-button>
          </div>
        </div>

        <!-- 6 Themes Quick Preview Grid (Each wrapped in own data-theme scope) -->
        <div id="section-theme-tiles" class="mt-8">
          <div class="flex items-center justify-between mb-3">
            <span
              class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Color Themes (Select to Apply System-Wide)
            </span>
            <span class="text-xs font-mono text-[var(--text-muted)]">
              Active: <strong class="text-[var(--text-primary)]">{{ activeThemeName() }}</strong>
            </span>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            @for (th of themeService.themes; track th.id) {
              <button
                type="button"
                [attr.data-theme]="th.id"
                class="flex flex-col items-start p-3.5 rounded-xl border text-left transition-all min-h-[72px] bg-[var(--surface-card)] text-[var(--text-primary)] border-[var(--border)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] group"
                [class.ring-2]="themeService.currentTheme() === th.id"
                [class.ring-[var(--primary)]]="themeService.currentTheme() === th.id"
                (click)="themeService.setTheme(th.id)"
              >
                <div class="flex items-center justify-between w-full mb-1.5">
                  <span class="text-xs font-semibold text-[var(--text-primary)]">
                    {{ th.name }}
                  </span>
                  <span class="w-3.5 h-3.5 rounded-full bg-[var(--primary)] shadow-sm"></span>
                </div>
                <span
                  class="text-[11px] text-[var(--text-muted)] leading-tight whitespace-normal break-words"
                >
                  {{ th.tagline }}
                </span>
              </button>
            }
          </div>
        </div>
      </header>

      <!-- Section 1: Typography Hierarchy -->
      <section id="section-typography" class="space-y-4 scroll-mt-20">
        <div class="flex items-center justify-between border-b border-[var(--border)] pb-2">
          <h2 class="font-serif text-2xl font-semibold text-[var(--text-primary)]">
            1. Typography Hierarchy
          </h2>
          <span class="text-xs font-mono text-[var(--text-muted)]"
            >Newsreader • Inter • JetBrains Mono</span
          >
        </div>

        <div
          class="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[var(--surface-card)] p-6 rounded-xl border border-[var(--border)]"
        >
          <div class="space-y-4">
            <div>
              <span class="text-[11px] font-mono uppercase text-[var(--text-muted)]"
                >Heading 1 — Editorial Display</span
              >
              <h1 class="text-4xl font-serif text-[var(--text-primary)]">
                Staff Distributed Systems Architect
              </h1>
            </div>
            <div>
              <span class="text-[11px] font-mono uppercase text-[var(--text-muted)]"
                >Heading 2 — Section Title</span
              >
              <h2 class="text-3xl font-serif text-[var(--text-primary)]">
                Evaluation Synthesis & Consensus
              </h2>
            </div>
            <div>
              <span class="text-[11px] font-mono uppercase text-[var(--text-muted)]"
                >Heading 3 — Subsection Title</span
              >
              <h3 class="text-2xl font-serif text-[var(--text-primary)]">
                Technical Interview Live Transcript
              </h3>
            </div>
          </div>

          <div class="space-y-4">
            <div>
              <span class="text-[11px] font-mono uppercase text-[var(--text-muted)]"
                >Body Text — Reading Flow</span
              >
              <p class="text-base text-[var(--text-secondary)] leading-relaxed">
                Candidate demonstrated exemplary understanding of Raft distributed consensus
                protocols, log compaction, and partition tolerance. Verification of concurrency
                boundaries passed all automated test suites.
              </p>
            </div>
            <div>
              <span class="text-[11px] font-mono uppercase text-[var(--text-muted)]"
                >Code & Monospace (JetBrains Mono)</span
              >
              <pre
                tabindex="0"
                aria-label="Distributed consensus code sample"
                class="bg-[var(--surface-elevated)] p-3 rounded border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)] overflow-x-auto focus:outline-none focus:ring-1 focus:ring-[var(--focus-ring)]"
              ><code>async def apply_entry(self, term: int, command: bytes) -> bool:
    if term < self.current_term:
        return False
    self.log.append(LogEntry(term=term, data=command))
    return True</code></pre>
            </div>
            <div>
              <span class="text-[11px] font-mono uppercase text-[var(--text-muted)]"
                >Uppercase Meta Label</span
              >
              <div
                class="text-xs font-mono font-medium uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Dimensional Rubric Specification
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 2: AI Co-Pilot & Streaming Indicators -->
      <section id="section-ai" class="space-y-4 scroll-mt-20">
        <div class="flex items-center justify-between border-b border-[var(--border)] pb-2">
          <h2 class="font-serif text-2xl font-semibold text-[var(--text-primary)]">
            2. AI Co-Pilot & Streaming Synthesis
          </h2>
          <div class="flex items-center gap-2">
            <span class="text-xs font-mono text-[var(--text-muted)]"
              >Cadence: {{ streamCadence() }}ms</span
            >
            <app-button size="sm" variant="ai" (clicked)="replayStreamingText()">
              Replay Stream
            </app-button>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <!-- Streaming Text Card -->
          <div
            class="bg-[var(--surface-card)] p-6 rounded-xl border border-[var(--ai)] shadow-[0_0_16px_var(--ai-glow)] flex flex-col justify-between"
          >
            <div>
              <div class="flex items-center justify-between mb-4">
                <span
                  class="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ai)] uppercase tracking-wider"
                >
                  <span class="ai-glyph">✦</span> Live Question Suggestion
                </span>
                <span class="text-xs font-mono text-[var(--text-muted)]">Slow & Calm (115ms)</span>
              </div>
              <app-streaming-text
                #streamingTextComp
                [text]="sampleAiFeedback"
                [speed]="streamCadence()"
                [autoStart]="true"
              ></app-streaming-text>
            </div>

            <div
              class="mt-6 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between"
            >
              <span class="text-xs text-[var(--text-secondary)]">Speed Control:</span>
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  class="px-2 py-1 text-xs font-mono rounded border transition-colors min-h-[36px]"
                  [class.bg-[var(--primary)]]="streamCadence() === 35"
                  [class.text-[var(--primary-contrast)]]="streamCadence() === 35"
                  [class.border-[var(--border)]]="streamCadence() !== 35"
                  (click)="setCadence(35)"
                >
                  35ms
                </button>
                <button
                  type="button"
                  class="px-2 py-1 text-xs font-mono rounded border transition-colors min-h-[36px]"
                  [class.bg-[var(--primary)]]="streamCadence() === 75"
                  [class.text-[var(--primary-contrast)]]="streamCadence() === 75"
                  [class.border-[var(--border)]]="streamCadence() !== 75"
                  (click)="setCadence(75)"
                >
                  75ms
                </button>
                <button
                  type="button"
                  class="px-2 py-1 text-xs font-mono rounded border transition-colors min-h-[36px]"
                  [class.bg-[var(--primary)]]="streamCadence() === 115"
                  [class.text-[var(--primary-contrast)]]="streamCadence() === 115"
                  [class.border-[var(--border)]]="streamCadence() !== 115"
                  (click)="setCadence(115)"
                >
                  115ms
                </button>
              </div>
            </div>
          </div>

          <!-- Thinking Indicator Card -->
          <div
            class="bg-[var(--surface-card)] p-6 rounded-xl border border-[var(--border)] flex flex-col justify-between space-y-4"
          >
            <app-thinking-indicator
              [active]="isAiThinking()"
              label="Synthesizing candidate code architecture..."
              [thoughts]="sampleThoughts"
            >
              <div class="pt-2 text-[11px] text-[var(--text-muted)]">
                Guardrail checks: Advisory integrity analysis • Strict rubric alignment • 5-layer
                safety check
              </div>
            </app-thinking-indicator>

            <div
              class="bg-[var(--surface-elevated)] p-4 rounded-lg border border-[var(--border)] flex items-center justify-between"
            >
              <span class="text-xs text-[var(--text-secondary)]">Simulate reasoning status:</span>
              <app-button size="sm" variant="outline" (clicked)="toggleAiThinking()">
                {{ isAiThinking() ? 'Set Idle' : 'Set Reasoning Active' }}
              </app-button>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 3: Buttons, IconButtons, Badges, Chips -->
      <section id="section-buttons" class="space-y-6 scroll-mt-20">
        <div class="border-b border-[var(--border)] pb-2">
          <h2 class="font-serif text-2xl font-semibold text-[var(--text-primary)]">
            3. Buttons, Icons & Badges
          </h2>
        </div>

        <div
          class="bg-[var(--surface-card)] p-6 rounded-xl border border-[var(--border)] space-y-6"
        >
          <div>
            <h3
              class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3"
            >
              Button Variants
            </h3>
            <div class="flex flex-wrap items-center gap-3">
              <app-button variant="primary" (clicked)="triggerToast('success')"
                >Primary Action</app-button
              >
              <app-button variant="secondary" (clicked)="triggerToast('info')"
                >Secondary Action</app-button
              >
              <app-button variant="outline" (clicked)="triggerToast('warning')"
                >Outline Action</app-button
              >
              <app-button variant="ghost">Ghost Action</app-button>
              <app-button variant="danger" (clicked)="triggerToast('danger')"
                >Destructive</app-button
              >
              <app-button variant="ai" (clicked)="triggerToast('ai')">AI Advisory</app-button>
            </div>
          </div>

          <div>
            <h3
              class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3"
            >
              Button Sizes & States
            </h3>
            <div class="flex flex-wrap items-center gap-3">
              <app-button size="sm">Small Action</app-button>
              <app-button size="md">Primary Action</app-button>
              <app-button size="lg">Executive Action</app-button>
              <app-button [loading]="true">Loading State</app-button>
              <app-button [disabled]="true">Disabled State</app-button>
            </div>
          </div>

          <div>
            <h3
              class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3"
            >
              Tooltips, Skeletons & Status
            </h3>
            <div class="flex flex-wrap items-center gap-6">
              <app-tooltip text="WCAG AA 4.5:1 text and 3:1 graphical component verified">
                <span
                  class="inline-flex items-center gap-1 text-xs text-[var(--primary)] border-b border-dashed border-[var(--primary)] cursor-help min-h-[36px]"
                >
                  <span>Hover / Focus for Tooltip</span>
                  <span class="text-[10px]">ℹ</span>
                </span>
              </app-tooltip>

              <div class="flex items-center gap-3 w-48">
                <app-skeleton shape="circle" width="32px" height="32px"></app-skeleton>
                <div class="flex-1 space-y-1">
                  <app-skeleton shape="text" width="90%" height="10px"></app-skeleton>
                  <app-skeleton shape="text" width="60%" height="8px"></app-skeleton>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3
              class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3"
            >
              Icon Buttons & Badges
            </h3>
            <div class="flex flex-wrap items-center gap-4">
              <app-icon-button ariaLabel="Search requisitions" variant="primary">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  ></path>
                </svg>
              </app-icon-button>

              <app-icon-button ariaLabel="Configure workspace" variant="secondary">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                  ></path>
                </svg>
              </app-icon-button>

              <app-icon-button ariaLabel="AI suggestions" variant="ai">
                <span class="ai-glyph">✦</span>
              </app-icon-button>

              <div class="h-6 w-px bg-[var(--border)]"></div>

              <app-badge variant="neutral">Neutral</app-badge>
              <app-badge variant="primary">Primary</app-badge>
              <app-badge variant="success">Passed</app-badge>
              <app-badge variant="warning">Review</app-badge>
              <app-badge variant="danger">Blocked</app-badge>
              <app-ai-badge>AI Assessed</app-ai-badge>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 4: Form Controls & Custom Themed Inputs -->
      <section id="section-forms" class="space-y-6 scroll-mt-20">
        <div class="border-b border-[var(--border)] pb-2">
          <h2 class="font-serif text-2xl font-semibold text-[var(--text-primary)]">
            4. Form Controls & Custom Inputs
          </h2>
          <p class="text-xs text-[var(--text-secondary)]">
            Custom-styled controls meeting 44x44px touch requirements across all 6 themes.
          </p>
        </div>

        <div
          class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-[var(--surface-card)] p-6 rounded-xl border border-[var(--border)]"
        >
          <app-input
            label="Corporate Email"
            type="email"
            placeholder="interviewer@enterprise.io"
            hint="Workspace credentials required"
          ></app-input>

          <app-input
            label="Security Password"
            type="password"
            placeholder="••••••••••••"
            hint="At least 10 characters"
          ></app-input>

          <app-input
            label="Subdomain (Validation Error)"
            type="text"
            [value]="'invalid subdomain!'"
            error="Subdomain may only contain lowercase alphanumeric and dashes"
          ></app-input>

          <app-select
            label="Target Engineering Role"
            [options]="roleOptions"
            value="backend"
            hint="Determines evaluation rubric"
          ></app-select>

          <div class="space-y-3">
            <span
              class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] block"
              >Selection Controls</span
            >
            <div class="flex flex-col gap-2">
              <app-checkbox
                [checked]="checkboxVal1()"
                (checkedChange)="checkboxVal1.set($event)"
                label="Record live coding session audio"
              ></app-checkbox>
              <app-checkbox
                [indeterminate]="true"
                label="Partial consensus pending (Indeterminate)"
              ></app-checkbox>
              <app-checkbox
                [disabled]="true"
                [checked]="true"
                label="Immutable audit trail (Disabled)"
              ></app-checkbox>
            </div>
          </div>

          <div class="space-y-3">
            <span
              class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] block"
              >Radios & Switches</span
            >
            <div class="flex flex-col gap-2">
              <app-radio
                name="eval-mode"
                value="blind"
                [selectedValue]="evalMode()"
                (valueChange)="evalMode.set($event)"
                label="Blind review mode (Recommended)"
              ></app-radio>
              <app-radio
                name="eval-mode"
                value="standard"
                [selectedValue]="evalMode()"
                (valueChange)="evalMode.set($event)"
                label="Standard review mode"
              ></app-radio>
              <app-switch
                [checked]="switchVal()"
                (checkedChange)="switchVal.set($event)"
                label="AI suggestion co-pilot active"
              ></app-switch>
            </div>
          </div>

          <div class="md:col-span-2 lg:col-span-3">
            <app-textarea
              label="Interviewer Synthesis Notes"
              placeholder="Record dimensional observations regarding system design, error boundaries, and edge cases..."
              [rows]="3"
              hint="Sample content (illustrative)"
            ></app-textarea>
          </div>
        </div>
      </section>

      <!-- Section 5: Data Display & Navigation (Tabs, Stepper, Progress, Kbd, Avatars) -->
      <section id="section-navigation" class="space-y-6 scroll-mt-20">
        <div class="border-b border-[var(--border)] pb-2">
          <h2 class="font-serif text-2xl font-semibold text-[var(--text-primary)]">
            5. Navigation, Steps & Progress
          </h2>
        </div>

        <div
          class="bg-[var(--surface-card)] p-6 rounded-xl border border-[var(--border)] space-y-6"
        >
          <div>
            <app-tabs
              [tabs]="sampleTabs"
              [activeTab]="activeTabId()"
              (tabChange)="activeTabId.set($event)"
            ></app-tabs>
          </div>

          <div class="pt-4">
            <h3
              class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-4"
            >
              Hiring Workflow Stepper
            </h3>
            <app-stepper [steps]="interviewSteps" [currentStep]="1"></app-stepper>
          </div>

          <div
            class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[var(--border-subtle)]"
          >
            <div class="space-y-4">
              <h3
                class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Progress Meters
              </h3>
              <app-progress [value]="78" label="Rubric Completion" variant="primary"></app-progress>
              <app-progress [value]="92" label="AI Confidence Index" variant="ai"></app-progress>
            </div>

            <div class="space-y-4">
              <h3
                class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Avatars & Keyboard Shortcuts
              </h3>
              <div class="flex items-center gap-4">
                <app-avatar name="Alex Rivera" size="md" status="online"></app-avatar>
                <app-avatar name="Elena Rostova" size="md" status="busy"></app-avatar>
                <app-avatar name="InSync Bot" size="md" status="online"></app-avatar>

                <div class="ml-auto flex items-center gap-2">
                  <app-kbd>⌘</app-kbd>
                  <app-kbd>K</app-kbd>
                  <span class="text-xs text-[var(--text-muted)]">Search</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 6: High-Density Table with Blind-Review Mode & Evidence Drawer -->
      <section id="section-table" class="space-y-4 scroll-mt-20">
        <div
          class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[var(--border)] pb-3"
        >
          <div>
            <h2 class="font-serif text-2xl font-semibold text-[var(--text-primary)]">
              6. High-Density Applicant Table
            </h2>
            <p class="text-xs text-[var(--text-secondary)]">
              Density-aware, blind-review mode, sortable headers, mobile card stacking, and
              dimensional evidence.
            </p>
          </div>
          <div class="flex items-center flex-wrap gap-3">
            <!-- Density Selector -->
            <div
              class="inline-flex rounded-lg border border-[var(--border)] p-0.5 bg-[var(--surface-elevated)] text-xs"
            >
              <button
                type="button"
                (click)="selectedTableDensity.set('compact')"
                class="px-2.5 py-1 rounded-md transition-colors"
                [class.bg-[var(--surface-card)]]="selectedTableDensity() === 'compact'"
                [class.text-[var(--text-primary)]]="selectedTableDensity() === 'compact'"
                [class.text-[var(--text-muted)]]="selectedTableDensity() !== 'compact'"
              >
                Compact
              </button>
              <button
                type="button"
                (click)="selectedTableDensity.set('comfortable')"
                class="px-2.5 py-1 rounded-md transition-colors"
                [class.bg-[var(--surface-card)]]="selectedTableDensity() === 'comfortable'"
                [class.text-[var(--text-primary)]]="selectedTableDensity() === 'comfortable'"
                [class.text-[var(--text-muted)]]="selectedTableDensity() !== 'comfortable'"
              >
                Comfortable
              </button>
              <button
                type="button"
                (click)="selectedTableDensity.set('spacious')"
                class="px-2.5 py-1 rounded-md transition-colors"
                [class.bg-[var(--surface-card)]]="selectedTableDensity() === 'spacious'"
                [class.text-[var(--text-primary)]]="selectedTableDensity() === 'spacious'"
                [class.text-[var(--text-muted)]]="selectedTableDensity() !== 'spacious'"
              >
                Spacious
              </button>
            </div>

            <!-- Blind Review Toggle -->
            <label
              class="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer select-none"
            >
              <input
                type="checkbox"
                [checked]="blindReviewActive()"
                (change)="blindReviewActive.set(!blindReviewActive())"
                class="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--focus-ring)] min-h-[20px] min-w-[20px]"
              />
              <span>Blind-Review</span>
            </label>
            <app-button size="sm" variant="outline" (clicked)="toggleTableLoading()">
              {{ isTableLoading() ? 'Stop Loading' : 'Simulate Loading' }}
            </app-button>
          </div>
        </div>

        <app-data-table
          [columns]="dataTableColumns"
          [data]="rawCandidates"
          [loading]="isTableLoading()"
          [density]="selectedTableDensity()"
          [blindReview]="blindReviewActive()"
          [selectable]="true"
          (evidenceClicked)="openEvidenceDrawer($event)"
          emptyTitle="No Applicants Found"
          emptyDescription="No applicants match the current filter criteria."
        >
          <div pagination>
            <app-pagination [currentPage]="1" [totalPages]="4" [totalItems]="16"></app-pagination>
          </div>
        </app-data-table>
      </section>

      <!-- Section 7: Tree-Shaken ECharts Visualizations (Line, Funnel, Radar) -->
      <section id="section-charts" class="space-y-6 scroll-mt-20">
        <div class="border-b border-[var(--border)] pb-2">
          <h2 class="font-serif text-2xl font-semibold text-[var(--text-primary)]">
            7. Multi-Dimensional Charts
          </h2>
          <p class="text-xs text-[var(--text-secondary)]">
            Tree-shaken ECharts (Line, Funnel, Radar) with token-driven palettes, non-overlapping
            labels, and accessible screen reader tables.
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Line Chart: Progression -->
          <div
            class="bg-[var(--surface-card)] p-5 rounded-xl border border-[var(--border)] flex flex-col justify-between"
          >
            <div>
              <app-chart
                chartId="chart-rubric-progression"
                title="Rubric Progression Timeline"
                [options]="lineChartOptions()"
                [tableData]="lineTableData"
                height="clamp(220px, 30vh, 280px)"
              ></app-chart>
            </div>
            <span class="text-xs font-mono text-[var(--text-secondary)] mt-2 block">
              Sample content · Axis starts at 50
            </span>
          </div>

          <!-- Funnel Chart: Hiring Pipeline Stages -->
          <div
            class="bg-[var(--surface-card)] p-5 rounded-xl border border-[var(--border)] flex flex-col justify-between"
          >
            <app-chart
              chartId="chart-hiring-funnel"
              title="Applicant Pipeline Funnel"
              [options]="funnelChartOptions()"
              [tableData]="funnelTableData"
              height="clamp(220px, 30vh, 280px)"
            ></app-chart>
          </div>

          <!-- Radar Chart: Multi-Dimensional Candidate Rubric -->
          <div
            class="bg-[var(--surface-card)] p-5 rounded-xl border border-[var(--border)] flex flex-col justify-between"
          >
            <app-chart
              chartId="chart-radar-rubric"
              title="Dimensional Rubric Comparison"
              [options]="radarChartOptions()"
              [tableData]="radarTableData"
              height="clamp(220px, 30vh, 280px)"
            ></app-chart>
          </div>
        </div>
      </section>

      <!-- Section 8: Interview Round Progress Tracker (<app-round-progress>) -->
      <section id="section-round-tracker" class="space-y-6 scroll-mt-20">
        <div class="border-b border-[var(--border)] pb-2">
          <h2 class="font-serif text-2xl font-semibold text-[var(--text-primary)]">
            8. Interview Round Progress Tracker
          </h2>
          <p class="text-xs text-[var(--text-secondary)]">
            Scalable multi-round pipeline tracker (1 to 10 rounds). Responsive horizontal stepper,
            compact segmented bar, and vertical timeline with accessible ordered list.
          </p>
        </div>

        <div class="grid grid-cols-1 gap-6">
          <!-- 1 Round Demo & 3 Rounds Demo (Small trackers 2-up at >= 1024px) -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <app-card
              title="Single Round Pipeline (1 Round)"
              subtitle="Sample content · Candidate in screening stage"
            >
              <app-round-progress
                [rounds]="singleRound"
                [currentRound]="1"
                status="IN_PROGRESS"
              ></app-round-progress>
            </app-card>

            <app-card
              title="Standard 3-Round Pipeline"
              subtitle="Sample content · Round 2 (Live Coding) in progress"
            >
              <app-round-progress
                [rounds]="threeRounds"
                [currentRound]="2"
                status="IN_PROGRESS"
              ></app-round-progress>
            </app-card>
          </div>

          <!-- 5 Rounds Demo (Current: Round 3) -->
          <app-card
            title="5-Round Distributed Systems Pipeline"
            subtitle="Sample content · Round 3 (System Design) active"
          >
            <app-round-progress
              [rounds]="fiveRounds"
              [currentRound]="3"
              status="IN_PROGRESS"
            ></app-round-progress>
          </app-card>

          <!-- 10 Rounds Enterprise Pipeline (Demonstrating container scrolling) -->
          <app-card
            title="Enterprise 10-Round Scalable Pipeline"
            subtitle="Sample content · Snap to node boundaries, edge fade, 44px buttons"
          >
            <app-round-progress
              [rounds]="tenRounds"
              [currentRound]="4"
              status="IN_PROGRESS"
            ></app-round-progress>
          </app-card>

          <!-- Status Variations: Rejected at Round 3 & Hired Terminal State (2-up at >= 1024px) -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <app-card
              title="Terminal State: Rejected at Stage"
              subtitle="Sample content · Candidate not selected at Round 3"
            >
              <app-round-progress
                [rounds]="fiveRounds"
                [currentRound]="3"
                status="REJECTED"
              ></app-round-progress>
            </app-card>

            <app-card
              title="Terminal State: Hired"
              subtitle="Sample content · Candidate completed all rounds and hired"
            >
              <app-round-progress
                [rounds]="fiveRounds"
                [currentRound]="5"
                status="HIRED"
              ></app-round-progress>
            </app-card>
          </div>

          <!-- Orientations: Compact Segmented Bar & Vertical Timeline (2-up at >= 1024px) -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <app-card
              title="Compact Segmented Bar"
              subtitle="Sample content · High-density table format"
            >
              <div class="space-y-4">
                <app-round-progress
                  [rounds]="fiveRounds"
                  [currentRound]="3"
                  status="IN_PROGRESS"
                  orientation="compact"
                ></app-round-progress>
                <app-round-progress
                  [rounds]="fiveRounds"
                  [currentRound]="2"
                  status="REJECTED"
                  orientation="compact"
                ></app-round-progress>
                <app-round-progress
                  [rounds]="fiveRounds"
                  [currentRound]="5"
                  status="HIRED"
                  orientation="compact"
                ></app-round-progress>
              </div>
            </app-card>

            <app-card
              title="Vertical Timeline Orientation"
              subtitle="Sample content · Mobile collapsible disclosure"
            >
              <app-round-progress
                [rounds]="fiveRounds"
                [currentRound]="3"
                status="IN_PROGRESS"
                orientation="vertical"
                [collapseCompleted]="true"
              ></app-round-progress>
            </app-card>
          </div>
        </div>
      </section>

      <!-- Section 9: Overlays & Modals (Modal, Drawer, Dropdown, Empty/Error) -->
      <section id="section-overlays" class="space-y-6 scroll-mt-20">
        <div class="border-b border-[var(--border)] pb-2">
          <h2 class="font-serif text-2xl font-semibold text-[var(--text-primary)]">
            9. Overlays & System States
          </h2>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <app-card title="Modal Dialog" subtitle="Focus trapped & accessible">
            <p class="text-xs text-[var(--text-secondary)] mb-4 leading-relaxed">
              Accessible dialog for confirming scorecards and finalizing consensus.
            </p>
            <app-button variant="outline" (clicked)="isModalOpen.set(true)"
              >Open Consensus Modal</app-button
            >
          </app-card>

          <app-card title="Action Menus" subtitle="Accessible dropdown">
            <p class="text-xs text-[var(--text-secondary)] mb-4 leading-relaxed">
              Standard interactive options menu for candidate table rows.
            </p>
            <app-dropdown-menu
              [items]="sampleMenuItems"
              (itemSelected)="handleMenuSelect($event)"
            ></app-dropdown-menu>
          </app-card>

          <app-card title="System Status" subtitle="WebSocket relay">
            <div class="flex items-center gap-3 mb-4">
              <app-connection-status [state]="currentConnectionState()"></app-connection-status>
            </div>
            <div class="flex gap-2">
              <button
                type="button"
                class="px-2 py-1 text-xs rounded border border-[var(--border)] hover:bg-[var(--surface-subtle)] min-h-[36px]"
                (click)="setConnection('connected')"
              >
                Connected
              </button>
              <button
                type="button"
                class="px-2 py-1 text-xs rounded border border-[var(--border)] hover:bg-[var(--surface-subtle)] min-h-[36px]"
                (click)="setConnection('reconnecting')"
              >
                Reconnecting
              </button>
              <button
                type="button"
                class="px-2 py-1 text-xs rounded border border-[var(--border)] hover:bg-[var(--surface-subtle)] min-h-[36px]"
                (click)="setConnection('disconnected')"
              >
                Offline
              </button>
            </div>
          </app-card>
        </div>

        <!-- Empty & Error States Showcase -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4">
          <app-empty-state
            title="No Active Invitations"
            description="Team members invited to this hiring team will appear here once invitation tokens are generated."
            icon="✉"
          >
            <app-button size="sm" variant="primary">Invite Team Member</app-button>
          </app-empty-state>

          <app-error-state
            title="Relay Gateway Timeout"
            message="Unable to reach websocket gateway. Reconnection attempt 2 of 5 scheduled."
            code="504"
            (retry)="triggerToast('info')"
          ></app-error-state>
        </div>
      </section>

      <!-- Modal Dialog Instance -->
      <app-modal
        [isOpen]="isModalOpen()"
        title="Approve Scorecard Consensus"
        size="md"
        (closed)="isModalOpen.set(false)"
      >
        <p class="text-sm text-[var(--text-secondary)] leading-relaxed">
          Are you sure you want to finalize the interview scorecard for
          <strong class="text-[var(--text-primary)]">Candidate #A7F3</strong>? This action locks the
          dimensional rubric and notifies the talent acquisition team.
        </p>

        <div modal-footer class="flex items-center gap-2">
          <app-button variant="outline" (clicked)="isModalOpen.set(false)">Cancel</app-button>
          <app-button variant="primary" (clicked)="confirmModalAction()"
            >Confirm & Finalize</app-button
          >
        </div>
      </app-modal>

      <!-- Evidence Drawer Instance (Item G) -->
      <app-drawer
        [open]="isEvidenceDrawerOpen()"
        [title]="'Dimensional Evidence: ' + (activeEvidenceCandidate()?.candidate || 'Applicant')"
        position="right"
        (closed)="isEvidenceDrawerOpen.set(false)"
      >
        @if (activeEvidenceCandidate()) {
          <div class="space-y-6 text-sm">
            <div>
              <span class="text-xs font-mono uppercase text-[var(--text-muted)] block mb-1"
                >Rank & Rubric Consensus</span
              >
              <div class="flex items-center gap-2">
                <app-ai-badge>Rank #{{ activeEvidenceCandidate()?.rank || 1 }}</app-ai-badge>
                <span class="font-mono text-xs text-[var(--text-secondary)]"
                  >Score: {{ activeEvidenceCandidate()?.scoreNum || 94 }}/100</span
                >
              </div>
            </div>

            <div>
              <span class="text-xs font-mono uppercase text-[var(--text-muted)] block mb-2"
                >Matched Competencies</span
              >
              <div class="flex flex-wrap gap-1.5">
                <span
                  class="px-2 py-0.5 rounded bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-mono"
                  >Distributed Raft Consensus</span
                >
                <span
                  class="px-2 py-0.5 rounded bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-mono"
                  >Go Concurrency Safety</span
                >
                <span
                  class="px-2 py-0.5 rounded bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-mono"
                  >TCP Flow Control</span
                >
              </div>
            </div>

            <div>
              <span class="text-xs font-mono uppercase text-[var(--text-muted)] block mb-2"
                >Identified Growth Areas</span
              >
              <div class="flex flex-wrap gap-1.5">
                <span
                  class="px-2 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--text-muted)] text-xs font-mono"
                  >Memory Arena Compaction</span
                >
              </div>
            </div>

            <div
              class="p-3.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)]"
            >
              <span class="text-xs font-semibold text-[var(--text-primary)] block mb-1"
                >Interviewer Code Observation:</span
              >
              <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                Candidate implemented asynchronous heartbeat timers cleanly. Handled network
                partition simulated by the interviewer in under 3 minutes.
              </p>
            </div>
          </div>
        }
      </app-drawer>
    </div>
  `,
})
export class StyleguideComponent {
  readonly themeService = inject(ThemeService);
  readonly toastService = inject(ToastService);

  streamingTextComp = viewChild<StreamingTextComponent>('streamingTextComp');

  // UI state signals
  isModalOpen = signal<boolean>(false);
  isEvidenceDrawerOpen = signal<boolean>(false);
  activeEvidenceCandidate = signal<any>(null);
  isAiThinking = signal<boolean>(true);
  isTableLoading = signal<boolean>(false);
  blindReviewActive = signal<boolean>(true);
  isOfflineDemo = signal<boolean>(false);
  currentConnectionState = signal<ConnectionState>('connected');
  streamCadence = signal<number>(115); // Slow & Calm default

  // Form controls state
  checkboxVal1 = signal<boolean>(true);
  evalMode = signal<string>('blind');
  switchVal = signal<boolean>(true);
  activeTabId = signal<string>('applicants');

  activeThemeName = computed(() => {
    const current = this.themeService.currentTheme();
    const found = this.themeService.themes.find((t) => t.id === current);
    return found?.name || current;
  });

  // Truthful sample copy (Item D)
  readonly sampleAiFeedback =
    '✦ Code observation: Candidate structured lock-free concurrent queue using atomic compare-and-swap primitives. Recommended follow-up probe: memory reordering semantics on ARM64 architectures.';

  readonly sampleThoughts = [
    'Analyzing submitted code structure for race condition hazards',
    'Generating targeted question prompt tailored to distributed consensus',
    'Verifying guardrail checks across integrity and rubric safety rules',
  ];

  readonly roleOptions = [
    { value: 'backend', label: 'Staff Backend Systems Engineer' },
    { value: 'platform', label: 'Senior Cloud Platform Architect' },
    { value: 'frontend', label: 'Lead Frontend UI/UX Architect' },
  ];

  readonly sampleTabs: TabItem[] = [
    { id: 'applicants', label: 'Active Candidates', badge: '16' },
    { id: 'rubrics', label: 'Dimensional Rubrics' },
    { id: 'scorecards', label: 'Final Scorecards', badge: '4' },
  ];

  readonly interviewSteps: StepItem[] = [
    { title: 'Resume Review', subtitle: 'Blind parsed' },
    { title: 'Live Coding', subtitle: 'Collaborative IDE' },
    { title: 'System Architecture', subtitle: 'Rubric rubric' },
    { title: 'Consensus Decision', subtitle: 'Human consensus' },
  ];

  readonly sampleMenuItems: DropdownMenuItem[] = [
    { id: 'evidence', label: 'View Dimensional Evidence' },
    { id: 'schedule', label: 'Schedule Consensus Meeting' },
    { id: 'reject', label: 'Reject Applicant', danger: true },
  ];

  // Table Configuration (Item C)
  selectedTableDensity = signal<DataTableDensity>('comfortable');

  readonly dataTableColumns: DataTableColumn[] = [
    { key: 'candidate', header: 'Candidate Profile', sortable: true, type: 'candidate' },
    { key: 'role', header: 'Requisition', sortable: true },
    { key: 'evidence', header: 'Dimensional Evidence', sortable: false, type: 'evidence' },
    { key: 'status', header: 'Status', sortable: true, type: 'status' },
    { key: 'date', header: 'Applied', sortable: true, align: 'right' },
  ];

  readonly rawCandidates = [
    {
      id: 'A7F3',
      name: 'Alex Rivera',
      pseudonym: 'Candidate #A7F3',
      candidate: {
        name: 'Alex Rivera',
        pseudonym: 'Candidate #A7F3',
        role: 'Staff Backend Engineer',
      },
      role: 'Staff Backend Engineer',
      rank: 1,
      scoreNum: 96,
      evidence: { rank: 1, score: 96, matched: 'Raft, Concurrency' },
      status: 'ADVANCED',
      date: '2026-10-04',
    },
    {
      id: 'B9C2',
      name: 'Elena Rostova',
      pseudonym: 'Candidate #B9C2',
      candidate: {
        name: 'Elena Rostova',
        pseudonym: 'Candidate #B9C2',
        role: 'Distributed Systems Lead',
      },
      role: 'Distributed Systems Lead',
      rank: 2,
      scoreNum: 93,
      evidence: { rank: 2, score: 93, matched: 'gRPC, Memory Model' },
      status: 'ADVANCED',
      date: '2026-10-05',
    },
    {
      id: 'D4E1',
      name: 'David Chen',
      pseudonym: 'Candidate #D4E1',
      candidate: {
        name: 'David Chen',
        pseudonym: 'Candidate #D4E1',
        role: 'Senior Platform Engineer',
      },
      role: 'Senior Platform Engineer',
      rank: 3,
      scoreNum: 89,
      evidence: { rank: 3, score: 89, matched: 'Kubernetes, Go' },
      status: 'APPLIED',
      date: '2026-10-05',
    },
    {
      id: 'F6A8',
      name: 'Maya Lin',
      pseudonym: 'Candidate #F6A8',
      candidate: { name: 'Maya Lin', pseudonym: 'Candidate #F6A8', role: 'Full Stack Architect' },
      role: 'Full Stack Architect',
      rank: 4,
      scoreNum: 84,
      evidence: { rank: 4, score: 84, matched: 'TypeScript, GraphQL' },
      status: 'REJECTED',
      date: '2026-10-06',
    },
  ];

  displayedTableData = computed(() => {
    const isBlind = this.blindReviewActive();
    return this.rawCandidates.map((c) => ({
      ...c,
      candidate: isBlind ? `Candidate #${c.id}` : c.name,
    }));
  });

  // Round Tracker Mock Pipelines (Item D)
  readonly singleRound: InterviewRoundItem[] = [
    {
      number: 1,
      name: 'Initial Recruiter Screen',
      type: 'SCREENING',
      durationMinutes: 30,
      description: 'Resume walkthrough, timeline alignment, and baseline expectations.',
    },
  ];

  readonly threeRounds: InterviewRoundItem[] = [
    {
      number: 1,
      name: 'Technical Screening',
      type: 'SCREENING',
      durationMinutes: 45,
      description: 'Core computer science fundamentals, concurrency, and distributed protocols.',
    },
    {
      number: 2,
      name: 'Distributed Systems & Live Coding',
      type: 'LIVE_CODING',
      durationMinutes: 60,
      description: 'Implement live consensus log replication and leader lease heartbeat in Go.',
    },
    {
      number: 3,
      name: 'Hiring Manager Leadership',
      type: 'HIRING_MANAGER',
      durationMinutes: 45,
      description: 'Engineering leadership, architecture mentoring, and cross-team alignment.',
    },
  ];

  readonly fiveRounds: InterviewRoundItem[] = [
    { number: 1, name: 'Screening', type: 'SCREENING', durationMinutes: 30 },
    { number: 2, name: 'Live Coding & Concurrency', type: 'LIVE_CODING', durationMinutes: 60 },
    {
      number: 3,
      name: 'System Design: Quorum Replication',
      type: 'SYSTEM_DESIGN',
      durationMinutes: 60,
    },
    { number: 4, name: 'Architecture Deep Dive', type: 'TECHNICAL_DEEP_DIVE', durationMinutes: 60 },
    { number: 5, name: 'Executive Consensus', type: 'HIRING_MANAGER', durationMinutes: 45 },
  ];

  readonly tenRounds: InterviewRoundItem[] = [
    { number: 1, name: 'Recruiter Screening', type: 'SCREENING', durationMinutes: 30 },
    {
      number: 2,
      name: 'Coding: Algorithms & Data Structures',
      type: 'LIVE_CODING',
      durationMinutes: 60,
    },
    {
      number: 3,
      name: 'System Design: Quorum Storage Engine',
      type: 'SYSTEM_DESIGN',
      durationMinutes: 60,
    },
    {
      number: 4,
      name: 'Distributed Protocols: Raft & Paxos',
      type: 'TECHNICAL_DEEP_DIVE',
      durationMinutes: 60,
    },
    {
      number: 5,
      name: 'Take-Home Project Architecture Review',
      type: 'TAKE_HOME',
      durationMinutes: 45,
    },
    {
      number: 6,
      name: 'High-Scale Storage & Database Internals',
      type: 'SYSTEM_DESIGN',
      durationMinutes: 60,
    },
    {
      number: 7,
      name: 'Production Reliability & Incident Postmortem',
      type: 'TECHNICAL_DEEP_DIVE',
      durationMinutes: 45,
    },
    {
      number: 8,
      name: 'Behavioral & Cross-Functional Teamwork',
      type: 'BEHAVIORAL',
      durationMinutes: 45,
    },
    { number: 9, name: 'VP Engineering Strategy', type: 'HIRING_MANAGER', durationMinutes: 45 },
    {
      number: 10,
      name: 'Founder & Executive Committee Final',
      type: 'CUSTOM',
      durationMinutes: 30,
    },
  ];

  // Chart data and options (Item H)
  readonly lineTableData = {
    headers: ['Interview Stage', 'Human Evaluator', 'AI Rubric Score'],
    rows: [
      ['Warm-up', 85, 88],
      ['Data Structures', 90, 94],
      ['Concurrency', 88, 92],
      ['System Design', 92, 95],
      ['Consensus', 95, 96],
    ],
  };

  readonly funnelTableData = {
    headers: ['Pipeline Phase', 'Candidate Count'],
    rows: [
      ['Applied', 240],
      ['Round 1', 120],
      ['Round 2', 45],
      ['Round 3', 18],
      ['Hired', 8],
    ],
  };

  readonly radarTableData = {
    headers: ['Competency Dimension', 'Human Score', 'AI Rubric Score'],
    rows: [
      ['Concurrency & Parallelism', 90, 94],
      ['System Boundary Resilience', 85, 90],
      ['Algorithmic Correctness', 92, 95],
      ['Code Cleanliness', 88, 89],
      ['Communication Clarity', 95, 91],
    ],
  };

  lineChartOptions = computed(() => {
    return {
      animation: true,
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      legend: {
        data: ['Human Score', '✦ AI Rubric Score'],
        top: 4,
        textStyle: { color: 'var(--text-secondary)' },
      },
      grid: { top: 48, left: '3%', right: '4%', bottom: '5%', containLabel: true },
      xAxis: {
        type: 'category',
        data: ['Warm-up', 'Data Structures', 'Concurrency', 'System Design', 'Consensus'],
        axisLine: { lineStyle: { color: 'var(--border)' } },
        axisLabel: {
          color: 'var(--text-secondary)',
          interval: 0,
          formatter: (value: string) => value.replace(' ', '\n'),
        },
      },
      yAxis: {
        type: 'value',
        min: 50,
        max: 100,
        name: 'Score (axis starts at 50)',
        nameTextStyle: {
          color: 'var(--text-secondary)',
          fontSize: 10,
          padding: [0, 0, 4, 0],
        },
        axisLine: { lineStyle: { color: 'var(--border)' } },
        axisLabel: { color: 'var(--text-secondary)' },
        splitLine: { lineStyle: { color: 'var(--border-subtle)' } },
      },
      series: [
        {
          name: 'Human Score',
          type: 'line',
          data: [85, 90, 88, 92, 95],
          itemStyle: { color: 'var(--primary)' },
          lineStyle: { width: 2 },
        },
        {
          name: '✦ AI Rubric Score',
          type: 'line',
          data: [88, 94, 92, 95, 96],
          itemStyle: { color: 'var(--ai)' },
          lineStyle: { width: 2, type: 'dashed' },
        },
      ],
    };
  });

  funnelChartOptions = computed(() => {
    return {
      animation: true,
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item' },
      legend: { show: false }, // stray empty rounded boxes removed; labels positioned clearly on the right
      series: [
        {
          name: 'Hiring Funnel',
          type: 'funnel',
          left: '8%',
          top: 24,
          bottom: 24,
          width: '58%',
          min: 0,
          max: 240,
          minSize: '12%',
          maxSize: '100%',
          sort: 'descending',
          gap: 3,
          label: {
            show: true,
            position: 'right',
            color: 'var(--text-primary)',
            formatter: '{b}: {c}',
            fontSize: 11,
          },
          labelLine: {
            show: true,
            length: 16,
            lineStyle: {
              color: 'var(--border)',
              width: 1,
            },
          },
          data: [
            { value: 240, name: 'Applied' },
            { value: 120, name: 'Round 1' },
            { value: 45, name: 'Round 2' },
            { value: 18, name: 'Round 3' },
            { value: 8, name: 'Hired' },
          ],
        },
      ],
    };
  });

  radarChartOptions = computed(() => {
    return {
      animation: true,
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item' },
      legend: {
        data: ['Human Evaluator', '✦ AI Rubric'],
        top: 4,
        textStyle: { color: 'var(--text-secondary)' },
      },
      radar: {
        center: ['50%', '55%'],
        radius: '62%',
        indicator: [
          { name: 'Concurrency', max: 100 },
          { name: 'Architecture', max: 100 },
          { name: 'Algorithms', max: 100 },
          { name: 'Cleanliness', max: 100 },
          { name: 'Clarity', max: 100 },
        ],
        axisName: { color: 'var(--text-secondary)' },
        axisLine: { lineStyle: { color: 'var(--border)' } },
        splitLine: { lineStyle: { color: 'var(--border-subtle)' } },
        splitArea: { show: false },
      },
      series: [
        {
          name: 'Dimensional Comparison',
          type: 'radar',
          data: [
            {
              value: [90, 85, 92, 88, 95],
              name: 'Human Evaluator',
              itemStyle: { color: 'var(--primary)' },
              areaStyle: { opacity: 0.2 },
            },
            {
              value: [94, 90, 95, 89, 91],
              name: '✦ AI Rubric',
              itemStyle: { color: 'var(--ai)' },
              areaStyle: { opacity: 0.2 },
            },
          ],
        },
      ],
    };
  });

  setCadence(ms: number): void {
    this.streamCadence.set(ms);
    this.replayStreamingText();
  }

  replayStreamingText(): void {
    this.streamingTextComp()?.replay();
  }

  toggleAiThinking(): void {
    this.isAiThinking.update((v) => !v);
  }

  setConnection(state: ConnectionState): void {
    this.currentConnectionState.set(state);
  }

  toggleTableLoading(): void {
    this.isTableLoading.update((v) => !v);
  }

  toggleOfflineDemo(): void {
    this.isOfflineDemo.update((v) => !v);
  }

  openEvidenceDrawer(row: any): void {
    this.activeEvidenceCandidate.set(row);
    this.isEvidenceDrawerOpen.set(true);
  }

  handleMenuSelect(actionId: string): void {
    if (actionId === 'evidence') {
      this.openEvidenceDrawer(this.rawCandidates[0]);
    } else {
      this.toastService.info(`Action triggered: ${actionId}`, 'Menu Selection');
    }
  }

  triggerToast(type: 'success' | 'info' | 'warning' | 'danger' | 'ai'): void {
    switch (type) {
      case 'success':
        this.toastService.success(
          'Scorecard consensus successfully locked and submitted.',
          'Consensus Finalized',
        );
        break;
      case 'info':
        this.toastService.info('WebSocket heartbeat connected with relay node.', 'Relay Connected');
        break;
      case 'warning':
        this.toastService.warning(
          'Candidate submission pending human interviewer sign-off.',
          'Advisory Warning',
        );
        break;
      case 'danger':
        this.toastService.error('Requisition authorization token revoked.', 'Permission Error');
        break;
      case 'ai':
        this.toastService.ai(
          'Generated 3 architectural follow-up probes for Raft consensus.',
          'AI Advisory',
        );
        break;
    }
  }

  confirmModalAction(): void {
    this.isModalOpen.set(false);
    this.toastService.success('Scorecard consensus approved.', 'Finalized');
  }
}
