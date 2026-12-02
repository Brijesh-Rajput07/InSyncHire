import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { SeoService } from '../../../core/services/seo.service';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  host: {
    class: 'flex-1 flex flex-col w-full',
  },
  template: `
    <div class="site-container page-shell">
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center w-full">
        <!-- Left Column: Intro -->
        <div class="lg:col-span-5 flex flex-col justify-center">
          <p
            class="text-[12px] uppercase font-semibold tracking-[0.08em] text-[var(--primary)] mt-0 mb-3"
          >
            GET IN TOUCH
          </p>
          <h1
            class="font-serif font-semibold text-[var(--text-primary)] m-0"
            style="font-size: clamp(48px, 4.5vw, 64px); line-height: 1.1; letter-spacing: -0.025em;"
          >
            Talk to us
          </h1>
          <p
            class="mt-3 mb-0 text-base sm:text-lg text-[var(--text-secondary)] subline-text leading-relaxed"
          >
            Questions, demos or feedback. Write to us.
          </p>
        </div>

        <!-- Right Column: Form Card -->
        <div class="lg:col-span-7">
          <div class="site-card p-6 sm:p-8 bg-[var(--surface-card)]">
            <form [formGroup]="contactForm" (ngSubmit)="onSubmit()" class="space-y-4" novalidate>
              <!-- Name -->
              <div class="space-y-1.5">
                <label
                  for="contact-name"
                  class="block text-[13px] font-semibold text-[var(--text-primary)]"
                >
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  formControlName="name"
                  placeholder="Your name"
                  (input)="onFieldInput('name')"
                  [attr.aria-invalid]="isFieldInvalid('name') ? 'true' : null"
                  [attr.aria-describedby]="isFieldInvalid('name') ? 'contact-name-error' : null"
                  class="w-full px-3.5 py-2.5 rounded-lg bg-[var(--surface-elevated)] border text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/35 focus:border-[var(--primary)] min-h-[44px]"
                  [class.border-[var(--danger)]]="isFieldInvalid('name')"
                  [class.border-[var(--border)]]="!isFieldInvalid('name')"
                />
                @if (isFieldInvalid('name')) {
                  <span
                    id="contact-name-error"
                    role="alert"
                    class="text-xs text-[var(--danger)] block"
                    >Please enter your name.</span
                  >
                }
              </div>

              <!-- Work Email -->
              <div class="space-y-1.5">
                <label
                  for="contact-email"
                  class="block text-[13px] font-semibold text-[var(--text-primary)]"
                >
                  Work email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  formControlName="workEmail"
                  placeholder="name@company.com"
                  (input)="onFieldInput('workEmail')"
                  [attr.aria-invalid]="isFieldInvalid('workEmail') ? 'true' : null"
                  [attr.aria-describedby]="
                    isFieldInvalid('workEmail') ? 'contact-email-error' : null
                  "
                  class="w-full px-3.5 py-2.5 rounded-lg bg-[var(--surface-elevated)] border text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/35 focus:border-[var(--primary)] min-h-[44px]"
                  [class.border-[var(--danger)]]="isFieldInvalid('workEmail')"
                  [class.border-[var(--border)]]="!isFieldInvalid('workEmail')"
                />
                @if (isFieldInvalid('workEmail')) {
                  <span
                    id="contact-email-error"
                    role="alert"
                    class="text-xs text-[var(--danger)] block"
                    >Please enter a valid work email.</span
                  >
                }
              </div>

              <!-- Company (Optional) -->
              <div class="space-y-1.5">
                <label
                  for="contact-company"
                  class="block text-[13px] font-semibold text-[var(--text-primary)]"
                >
                  Company (optional)
                </label>
                <input
                  id="contact-company"
                  type="text"
                  formControlName="company"
                  placeholder="Your company"
                  class="w-full px-3.5 py-2.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/35 focus:border-[var(--primary)] min-h-[44px]"
                />
              </div>

              <!-- Message -->
              <div class="space-y-1.5">
                <label
                  for="contact-message"
                  class="block text-[13px] font-semibold text-[var(--text-primary)]"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  formControlName="message"
                  rows="5"
                  placeholder="How can we help?"
                  (input)="onFieldInput('message')"
                  [attr.aria-invalid]="isFieldInvalid('message') ? 'true' : null"
                  [attr.aria-describedby]="
                    isFieldInvalid('message') ? 'contact-message-error' : null
                  "
                  class="w-full px-3.5 py-2.5 rounded-lg bg-[var(--surface-elevated)] border text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/35 focus:border-[var(--primary)] resize-none"
                  [class.border-[var(--danger)]]="isFieldInvalid('message')"
                  [class.border-[var(--border)]]="!isFieldInvalid('message')"
                ></textarea>
                @if (isFieldInvalid('message')) {
                  <span
                    id="contact-message-error"
                    role="alert"
                    class="text-xs text-[var(--danger)] block"
                    >Please enter a message.</span
                  >
                }
              </div>

              <!-- Submit -->
              <div class="pt-1">
                <button
                  type="submit"
                  class="w-full py-2.5 px-4 rounded-lg text-sm font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-95 transition-opacity min-h-[44px] cursor-pointer"
                >
                  Send
                </button>
              </div>

              <!-- Valid-submit callout placed directly under Send button, space reserved via visibility -->
              <div
                id="contact-submit-callout"
                role="status"
                aria-live="polite"
                class="pl-3 py-2 border-0 border-l-[3px] border-l-[var(--primary)] bg-[var(--surface-card)] text-[14px] leading-snug text-[var(--text-primary)] flex items-center gap-2 min-h-[40px]"
                [style.visibility]="submittedNotice() ? 'visible' : 'hidden'"
                [attr.aria-hidden]="submittedNotice() ? null : 'true'"
              >
                <svg
                  class="w-4 h-4 text-[var(--primary)] shrink-0"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 16v-4m0-4h.01" />
                </svg>
                <span>Contact form opens soon.</span>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class ContactComponent implements OnInit {
  private readonly seo = inject(SeoService);
  private readonly fb = inject(FormBuilder);

  readonly submittedNotice = signal<boolean>(false);

  readonly contactForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    workEmail: [
      '',
      [Validators.required, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)],
    ],
    company: [''],
    message: ['', [Validators.required, Validators.minLength(5)]],
  });

  ngOnInit(): void {
    this.seo.setMeta({
      title: 'Talk to us',
      description: 'Questions, demos or feedback. Write to us.',
      canonicalPath: '/contact',
    });
  }

  isFieldInvalid(field: string): boolean {
    const control = this.contactForm.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  onFieldInput(field: string): void {
    const control = this.contactForm.get(field);
    if (control) {
      control.markAsPristine();
      control.markAsUntouched();
    }
  }

  onSubmit(): void {
    if (this.contactForm.invalid) {
      this.submittedNotice.set(false);
      this.contactForm.markAllAsTouched();
      return;
    }

    this.submittedNotice.set(true);
  }
}
