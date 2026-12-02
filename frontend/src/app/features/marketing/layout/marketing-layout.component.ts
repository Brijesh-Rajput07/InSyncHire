import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { MarketingHeaderComponent } from './marketing-header.component';
import { MarketingFooterComponent } from './marketing-footer.component';
import { CookiePreferencesModalComponent } from './cookie-preferences-modal.component';

@Component({
  selector: 'app-marketing-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    MarketingHeaderComponent,
    MarketingFooterComponent,
    CookiePreferencesModalComponent,
  ],
  template: `
    <div
      class="marketing-shell min-h-[100dvh] grid grid-rows-[auto_1fr_auto] bg-[var(--surface-bg)] text-[var(--text-primary)] transition-colors"
    >
      <app-marketing-header></app-marketing-header>
      <main class="w-full flex flex-col" id="main-content">
        <router-outlet></router-outlet>
      </main>
      <app-marketing-footer></app-marketing-footer>
      <app-cookie-preferences-modal></app-cookie-preferences-modal>
    </div>
  `,
})
export class MarketingLayoutComponent {}
