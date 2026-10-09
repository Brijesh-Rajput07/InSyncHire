import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ModalComponent } from './modal.component';

describe('ModalComponent', () => {
  let component: ModalComponent;
  let fixture: ComponentFixture<ModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(ModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should not render dialog in DOM when isOpen is false', () => {
    const dialog = fixture.nativeElement.querySelector('[role="dialog"]');
    expect(dialog).toBeNull();
  });

  it('should render dialog with aria-modal and title when isOpen is true', () => {
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('title', 'Finalize Scorecard');
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('[role="dialog"]');
    expect(dialog).toBeTruthy();
    expect(dialog.getAttribute('aria-modal')).toBe('true');

    const titleEl = fixture.nativeElement.querySelector('h3');
    expect(titleEl.textContent.trim()).toBe('Finalize Scorecard');
  });

  it('should emit closed output when close button is clicked', () => {
    let closed = false;
    component.closed.subscribe(() => {
      closed = true;
    });

    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();

    const closeBtn = fixture.nativeElement.querySelector('button[aria-label="Close dialog"]');
    expect(closeBtn).toBeTruthy();

    closeBtn.click();
    expect(closed).toBeTrue();
  });

  it('should emit closed output on Escape key press', () => {
    let closed = false;
    component.closed.subscribe(() => {
      closed = true;
    });

    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();

    component.onEscapeKey();
    expect(closed).toBeTrue();
  });
});
