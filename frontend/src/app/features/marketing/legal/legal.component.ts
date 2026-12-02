import { Component, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';

type LegalDocType = 'privacy' | 'terms' | 'cookie-policy';

interface LegalDocConfig {
  type: LegalDocType;
  title: string;
  subtitle: string;
  cookieNotice?: string;
  sections: { title: string; text: string }[];
}

@Component({
  selector: 'app-legal',
  standalone: true,
  imports: [CommonModule],
  host: {
    class: 'flex-1 flex flex-col w-full',
  },
  template: `
    <div class="site-container page-shell space-y-6">
      <!-- SECTION 1: DRAFT NOTICE -->
      <section
        class="p-4 sm:p-5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-secondary)]"
      >
        <span>Draft notice: Pending formal legal counsel review.</span>
        <span>Effective 2026</span>
      </section>

      <!-- SECTION 2: DOCUMENT CONTENT (starts at shared container left edge; inner prose max 72ch) -->
      <section class="site-card p-7 sm:p-10 bg-[var(--surface-card)] space-y-6">
        <div class="max-w-[72ch]">
          <h1 class="page-headline text-[var(--text-primary)] m-0">
            {{ currentDoc().title }}
          </h1>
          <p class="mt-2 text-base text-[var(--text-secondary)] m-0">
            {{ currentDoc().subtitle }}
          </p>
        </div>

        @if (currentDoc().cookieNotice) {
          <div
            class="max-w-[72ch] p-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-sm font-medium text-[var(--text-primary)]"
          >
            {{ currentDoc().cookieNotice }}
          </div>
        }

        <div class="max-w-[72ch] space-y-5 pt-2">
          @for (sec of currentDoc().sections; track sec.title) {
            <div class="space-y-1.5">
              <h2 class="text-base font-semibold text-[var(--text-primary)] m-0">
                {{ sec.title }}
              </h2>
              <p class="text-[14px] leading-relaxed text-[var(--text-secondary)] m-0">
                {{ sec.text }}
              </p>
            </div>
          }
        </div>
      </section>
    </div>
  `,
})
export class LegalComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);

  private readonly DOCS: Record<LegalDocType, LegalDocConfig> = {
    privacy: {
      type: 'privacy',
      title: 'Privacy Policy',
      subtitle: 'Draft guidelines for our public preview platform.',
      sections: [
        {
          title: '1. Overview',
          text: 'We process account information needed to provide the service.',
        },
        {
          title: '2. Account Data',
          text: 'We collect contact details and login identifiers you provide.',
        },
        {
          title: '3. Data Security',
          text: 'We implement standard industry controls to protect your data.',
        },
        {
          title: '4. Policy Updates',
          text: 'This draft document will be updated as our policies evolve.',
        },
      ],
    },
    terms: {
      type: 'terms',
      title: 'Terms of Service',
      subtitle: 'Draft guidelines for our public preview platform.',
      sections: [
        {
          title: '1. Service Access',
          text: 'By using our service, you agree to these preliminary terms.',
        },
        {
          title: '2. Acceptable Use',
          text: 'You agree to use our platform in compliance with applicable law.',
        },
        {
          title: '3. Modifications',
          text: 'We may update features and documentation during our preview period.',
        },
        {
          title: '4. Inquiries',
          text: 'Reach out to our team if you have questions about these terms.',
        },
      ],
    },
    'cookie-policy': {
      type: 'cookie-policy',
      title: 'Cookie Policy',
      subtitle: 'Draft guidelines for our public preview platform.',
      cookieNotice: 'We use only essential cookies. No tracking.',
      sections: [
        {
          title: '1. Essential Cookies',
          text: 'We use only essential session cookies needed for site operation.',
        },
        {
          title: '2. User Preferences',
          text: 'We store basic preferences like your chosen color theme.',
        },
        {
          title: '3. No Trackers',
          text: 'We do not use advertising or third-party tracking cookies.',
        },
        {
          title: '4. Settings',
          text: 'You can clear essential cookies through your browser settings.',
        },
      ],
    },
  };

  readonly currentDoc = computed<LegalDocConfig>(() => {
    const docKey = (this.route.snapshot.data['doc'] as LegalDocType) || 'privacy';
    return this.DOCS[docKey] || this.DOCS.privacy;
  });

  ngOnInit(): void {
    const doc = this.currentDoc();
    this.seo.setMeta({
      title: doc.title,
      description: doc.subtitle,
      canonicalPath: `/${doc.type}`,
    });
  }
}
