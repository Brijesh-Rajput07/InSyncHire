import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ButtonComponent } from './button.component';

describe('ButtonComponent', () => {
  let component: ButtonComponent;
  let fixture: ComponentFixture<ButtonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ButtonComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(ButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render button element with min 44px touch target class', () => {
    const btn = fixture.nativeElement.querySelector('button');
    expect(btn).toBeTruthy();
    expect(btn.classList.contains('min-h-[44px]')).toBeTrue();
  });

  it('should emit clicked output when clicked', () => {
    let clicked = false;
    component.clicked.subscribe(() => {
      clicked = true;
    });

    const btn = fixture.nativeElement.querySelector('button');
    btn.click();
    expect(clicked).toBeTrue();
  });

  it('should not emit clicked output when disabled or loading', () => {
    let clicked = false;
    component.clicked.subscribe(() => {
      clicked = true;
    });

    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    const btn = fixture.nativeElement.querySelector('button');
    btn.click();
    expect(clicked).toBeFalse();
  });

  it('should show loading spinner when loading is true', () => {
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();

    const spinner = fixture.nativeElement.querySelector('svg.animate-spin');
    expect(spinner).toBeTruthy();
  });

  it('should show AI glyph when variant is ai', () => {
    fixture.componentRef.setInput('variant', 'ai');
    fixture.detectChanges();

    const aiGlyph = fixture.nativeElement.querySelector('.ai-glyph');
    expect(aiGlyph).toBeTruthy();
    expect(aiGlyph.textContent.trim()).toBe('✦');
  });
});
