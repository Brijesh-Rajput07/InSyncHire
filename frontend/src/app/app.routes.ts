import { Routes } from '@angular/router';

export const routes: Routes = [
  // Developer Sandboxes (Unwrapped)
  {
    path: 'dev/styleguide',
    loadComponent: () =>
      import('./features/styleguide/styleguide.component').then((m) => m.StyleguideComponent),
  },
  {
    path: 'dev/brand',
    loadComponent: () => import('./features/brand/brand.component').then((m) => m.BrandComponent),
  },
  {
    path: 'dev/app-shell',
    loadComponent: () =>
      import('./features/app-shell/app-shell.component').then((m) => m.AppShellComponent),
  },
  // Public Marketing Site (Wrapped in MarketingLayoutComponent)
  {
    path: '',
    loadComponent: () =>
      import('./features/marketing/layout/marketing-layout.component').then(
        (m) => m.MarketingLayoutComponent,
      ),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/marketing/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'features',
        loadComponent: () =>
          import('./features/marketing/features/features.component').then(
            (m) => m.FeaturesComponent,
          ),
      },
      {
        path: 'how-it-works',
        loadComponent: () =>
          import('./features/marketing/how-it-works/how-it-works.component').then(
            (m) => m.HowItWorksComponent,
          ),
      },
      {
        path: 'security',
        loadComponent: () =>
          import('./features/marketing/security/security.component').then(
            (m) => m.SecurityComponent,
          ),
      },
      {
        path: 'pricing',
        loadComponent: () =>
          import('./features/marketing/pricing/pricing.component').then((m) => m.PricingComponent),
      },
      {
        path: 'about',
        loadComponent: () =>
          import('./features/marketing/about/about.component').then((m) => m.AboutComponent),
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./features/marketing/contact/contact.component').then((m) => m.ContactComponent),
      },
      {
        path: 'privacy',
        loadComponent: () =>
          import('./features/marketing/legal/legal.component').then((m) => m.LegalComponent),
        data: { doc: 'privacy' },
      },
      {
        path: 'terms',
        loadComponent: () =>
          import('./features/marketing/legal/legal.component').then((m) => m.LegalComponent),
        data: { doc: 'terms' },
      },
      {
        path: 'cookie-policy',
        loadComponent: () =>
          import('./features/marketing/legal/legal.component').then((m) => m.LegalComponent),
        data: { doc: 'cookie-policy' },
      },
      {
        path: 'maintenance',
        loadComponent: () =>
          import('./features/marketing/maintenance/maintenance.component').then(
            (m) => m.MaintenanceComponent,
          ),
      },
      {
        path: 'jobs',
        loadComponent: () =>
          import('./features/placeholder/placeholder.component').then(
            (m) => m.PlaceholderComponent,
          ),
      },
      {
        path: '404',
        loadComponent: () =>
          import('./features/marketing/not-found/not-found.component').then(
            (m) => m.NotFoundComponent,
          ),
      },
      {
        path: '**',
        loadComponent: () =>
          import('./features/marketing/not-found/not-found.component').then(
            (m) => m.NotFoundComponent,
          ),
      },
    ],
  },
];
