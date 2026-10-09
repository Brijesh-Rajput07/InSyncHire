import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-dev-nav',
  standalone: true,
  template: '',
})
export class DevNavComponent {
  readonly mode = input<'desktop' | 'mobile'>('desktop');
  readonly closeDrawer = output<void>();
}
