import { Injectable, inject } from '@angular/core';
import { Title, Meta } from '@angular/platform-browser';
import { DOCUMENT } from '@angular/common';

export interface SeoConfig {
  title: string;
  description: string;
  canonicalPath?: string;
  ogImage?: string;
  robots?: string;
  jsonLd?: Record<string, any>;
}

@Injectable({
  providedIn: 'root',
})
export class SeoService {
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly document = inject(DOCUMENT);

  private readonly siteBaseUrl = 'https://insynchire.com';
  private readonly defaultOgImage = 'https://insynchire.com/brand/og-image.png';

  setMeta(config: SeoConfig): void {
    const fullTitle = `${config.title} | InSyncHire`;
    this.titleService.setTitle(fullTitle);

    const canonicalUrl = `${this.siteBaseUrl}${config.canonicalPath || ''}`;
    const ogImageUrl = config.ogImage || this.defaultOgImage;

    // Standard SEO Meta Tags
    this.metaService.updateTag({ name: 'description', content: config.description });
    this.metaService.updateTag({ name: 'robots', content: config.robots || 'index, follow' });

    // Open Graph Tags
    this.metaService.updateTag({ property: 'og:site_name', content: 'InSyncHire' });
    this.metaService.updateTag({ property: 'og:title', content: fullTitle });
    this.metaService.updateTag({ property: 'og:description', content: config.description });
    this.metaService.updateTag({ property: 'og:url', content: canonicalUrl });
    this.metaService.updateTag({ property: 'og:type', content: 'website' });
    this.metaService.updateTag({ property: 'og:image', content: ogImageUrl });
    this.metaService.updateTag({ property: 'og:image:width', content: '1200' });
    this.metaService.updateTag({ property: 'og:image:height', content: '630' });

    // Twitter Card Tags
    this.metaService.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.metaService.updateTag({ name: 'twitter:title', content: fullTitle });
    this.metaService.updateTag({ name: 'twitter:description', content: config.description });
    this.metaService.updateTag({ name: 'twitter:image', content: ogImageUrl });

    // Canonical link tag in <head>
    let link: HTMLLinkElement | null = this.document.querySelector("link[rel='canonical']");
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', canonicalUrl);

    // JSON-LD Structured Data script
    if (config.jsonLd) {
      let script: HTMLScriptElement | null = this.document.querySelector(
        "script[type='application/ld+json']",
      );
      if (!script) {
        script = this.document.createElement('script');
        script.setAttribute('type', 'application/ld+json');
        this.document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(config.jsonLd);
    }
  }
}
