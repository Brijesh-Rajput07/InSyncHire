import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { SeoService } from '../../../core/services/seo.service';
import { MockContactApi, ContactApiResponse } from '../../../core/api/contact-api';

type FormSubmissionState = 'idle' | 'submitting' | 'success' | 'error';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="contact-page max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-12">
      <!-- Page Header -->
      <div class="text-center max-w-2xl mx-auto space-y-3">
        <span
          class="px-2.5 py-0.5 rounded text-xs font-mono font-semibold uppercase bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--primary)]"
        >
          Engineering Solutions
        </span>
        <h1
          class="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[var(--text-primary)] tracking-tight"
        >
          Contact Our Solutions Architecture Team
        </h1>
        <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          Discuss technical pilot integration, per-tenant PostgreSQL RLS requirements, or customized
          multi-round evaluation rubrics.
        </p>
      </div>

      <!-- Main Form Container -->
      <div
        class="max-w-2xl mx-auto p-6 sm:p-10 rounded-2xl bg-[var(--surface-card)] border border-[var(--border)] shadow-md"
      >
        <!-- SUCCESS STATE -->
        @if (submissionState() === 'success') {
          <div class="p-8 text-center space-y-4 animate-scale-in" role="status" aria-live="polite">
            <div
              class="w-12 h-12 mx-auto rounded-full bg-[var(--success)]/20 text-[var(--success)] flex items-center justify-center font-bold text-xl"
            >
              ✓
            </div>
            <h2 class="text-2xl font-serif font-bold text-[var(--text-primary)]">
              Inquiry Dispatched Successfully
            </h2>
            <p
              class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed max-w-md mx-auto"
            >
              {{ successResponse()?.message }}
            </p>
            <div
              class="p-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] font-mono text-xs text-[var(--text-muted)] w-fit mx-auto"
            >
              Ticket Reference:
              <strong class="text-[var(--primary)]">{{ successResponse()?.ticketId }}</strong>
            </div>
            <div class="pt-4">
              <button
                type="button"
                class="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--primary)] text-[var(--text-primary)] transition-colors min-h-[44px]"
                (click)="resetForm()"
              >
                Send Another Inquiry
              </button>
            </div>
          </div>
        }

        <!-- FORM STATE (IDLE / SUBMITTING / ERROR) -->
        @if (submissionState() !== 'success') {
          <form [formGroup]="contactForm" (ngSubmit)="onSubmit()" class="space-y-6" novalidate>
            <!-- Error Banner -->
            @if (submissionState() === 'error') {
              <div
                class="p-4 rounded-xl bg-[#ef4444]/10 border border-[#ef4444]/30 text-xs text-[#ef4444] flex items-center justify-between gap-3 animate-fade-in"
                role="alert"
              >
                <span>{{ errorMessage() }}</span>
                <button
                  type="button"
                  class="font-mono font-bold underline cursor-pointer"
                  (click)="onSubmit()"
                >
                  Retry
                </button>
              </div>
            }

            <!-- Honeypot Field (Hidden from humans, traps bots) -->
            <div class="hidden" aria-hidden="true">
              <label for="honeypot-input">Leave this field blank</label>
              <input
                id="honeypot-input"
                type="text"
                formControlName="honeypot"
                tabindex="-1"
                autocomplete="off"
              />
            </div>

            <!-- Full Name Input -->
            <div class="space-y-1.5">
              <label
                for="contact-name"
                class="block text-xs font-bold font-mono text-[var(--text-primary)]"
              >
                Full Name <span class="text-[var(--danger)]">*</span>
              </label>
              <input
                id="contact-name"
                type="text"
                formControlName="name"
                placeholder="Elena Rostova"
                class="w-full p-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)] min-h-[44px] transition-colors"
                [class.border-[var(--danger)]]="isFieldInvalid('name')"
                aria-required="true"
              />
              @if (isFieldInvalid('name')) {
                <span class="text-[11px] text-[var(--danger)] block">
                  Please enter your full name (at least 2 characters).
                </span>
              }
            </div>

            <!-- Work Email & Company Grid -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <!-- Work Email -->
              <div class="space-y-1.5">
                <label
                  for="contact-email"
                  class="block text-xs font-bold font-mono text-[var(--text-primary)]"
                >
                  Corporate Work Email <span class="text-[var(--danger)]">*</span>
                </label>
                <input
                  id="contact-email"
                  type="email"
                  formControlName="workEmail"
                  placeholder="elena@company.com"
                  class="w-full p-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)] min-h-[44px] transition-colors"
                  [class.border-[var(--danger)]]="isFieldInvalid('workEmail')"
                  aria-required="true"
                />
                @if (isFieldInvalid('workEmail')) {
                  <span class="text-[11px] text-[var(--danger)] block">
                    Please provide a valid corporate email.
                  </span>
                }
              </div>

              <!-- Company Name -->
              <div class="space-y-1.5">
                <label
                  for="contact-company"
                  class="block text-xs font-bold font-mono text-[var(--text-primary)]"
                >
                  Company / Organization <span class="text-[var(--danger)]">*</span>
                </label>
                <input
                  id="contact-company"
                  type="text"
                  formControlName="company"
                  placeholder="Acme Engineering Corp"
                  class="w-full p-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)] min-h-[44px] transition-colors"
                  [class.border-[var(--danger)]]="isFieldInvalid('company')"
                  aria-required="true"
                />
                @if (isFieldInvalid('company')) {
                  <span class="text-[11px] text-[var(--danger)] block">
                    Company name is required.
                  </span>
                }
              </div>
            </div>

            <!-- Message Textarea -->
            <div class="space-y-1.5">
              <label
                for="contact-message"
                class="block text-xs font-bold font-mono text-[var(--text-primary)]"
              >
                Inquiry &amp; Evaluation Requirements <span class="text-[var(--danger)]">*</span>
              </label>
              <textarea
                id="contact-message"
                formControlName="message"
                rows="5"
                placeholder="Tell us about your engineering hiring volume, evaluation stack, and security isolation requirements..."
                class="w-full p-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)] resize-none transition-colors"
                [class.border-[var(--danger)]]="isFieldInvalid('message')"
                aria-required="true"
              ></textarea>
              @if (isFieldInvalid('message')) {
                <span class="text-[11px] text-[var(--danger)] block">
                  Please provide a message with at least 10 characters.
                </span>
              }
            </div>

            <!-- Submit Button -->
            <div class="pt-2">
              <button
                type="submit"
                [disabled]="submissionState() === 'submitting'"
                class="w-full py-3 px-6 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-95 shadow-md transition-all flex items-center justify-center gap-2 min-h-[48px] cursor-pointer disabled:opacity-50"
              >
                @if (submissionState() === 'submitting') {
                  <span
                    class="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
                  ></span>
                  <span>Dispatching to Solutions Architecture...</span>
                } @else {
                  <span>Submit Inquiry to Engineering Team &rarr;</span>
                }
              </button>
            </div>

            <p class="text-[11px] font-mono text-[var(--text-muted)] text-center">
              Response SLA: Within 1 business day &bull; MockContactApi (Gap G10 Active)
            </p>
          </form>
        }
      </div>
    </div>
  `,
})
export class ContactComponent implements OnInit {
  private readonly seo = inject(SeoService);
  private readonly fb = inject(FormBuilder);
  private readonly contactApi = inject(MockContactApi);

  readonly submissionState = signal<FormSubmissionState>('idle');
  readonly errorMessage = signal<string>('');
  readonly successResponse = signal<ContactApiResponse | null>(null);

  readonly contactForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    workEmail: [
      '',
      [Validators.required, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)],
    ],
    company: ['', [Validators.required]],
    message: ['', [Validators.required, Validators.minLength(10)]],
    honeypot: [''],
  });

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'Contact Engineering Solutions Team',
      description:
        'Connect with InSyncHire solutions architects to discuss enterprise pilot deployments, per-tenant PostgreSQL RLS isolation, and customized technical rubrics.',
      canonicalPath: '/contact',
    });
  }

  isFieldInvalid(field: string): boolean {
    const control = this.contactForm.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  onSubmit(): void {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }

    this.submissionState.set('submitting');
    this.errorMessage.set('');

    this.contactApi.submitContact(this.contactForm.value).subscribe({
      next: (res) => {
        this.successResponse.set(res);
        this.submissionState.set('success');
      },
      error: (err) => {
        this.errorMessage.set(
          err.message || 'Unable to submit inquiry. Please check network connection and retry.',
        );
        this.submissionState.set('error');
      },
    });
  }

  resetForm(): void {
    this.contactForm.reset();
    this.submissionState.set('idle');
    this.successResponse.set(null);
    this.errorMessage.set('');
  }
}
