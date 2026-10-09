import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { InputComponent } from './input.component';

describe('InputComponent', () => {
  let component: InputComponent;
  let fixture: ComponentFixture<InputComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InputComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(InputComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render standard input element and emit valueChange on user input', () => {
    let emitted = '';
    component.valueChange.subscribe((val) => {
      emitted = val;
    });

    const inputEl = fixture.nativeElement.querySelector('input');
    expect(inputEl).toBeTruthy();

    inputEl.value = 'distributed-systems';
    inputEl.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(component.value()).toBe('distributed-systems');
    expect(emitted).toBe('distributed-systems');
  });

  it('should toggle password visibility when type is password', () => {
    fixture.componentRef.setInput('type', 'password');
    fixture.detectChanges();

    const inputEl = fixture.nativeElement.querySelector('input');
    expect(inputEl.type).toBe('password');

    const toggleBtn = fixture.nativeElement.querySelector('button[aria-label="Show password"]');
    expect(toggleBtn).toBeTruthy();

    toggleBtn.click();
    fixture.detectChanges();

    expect(inputEl.type).toBe('text');
  });

  it('should render textarea element when type is textarea', () => {
    fixture.componentRef.setInput('type', 'textarea');
    fixture.detectChanges();

    const textarea = fixture.nativeElement.querySelector('textarea');
    expect(textarea).toBeTruthy();
  });

  it('should render accessible error message with role="alert"', () => {
    fixture.componentRef.setInput('error', 'Invalid email format');
    fixture.detectChanges();

    const errorEl = fixture.nativeElement.querySelector('[role="alert"]');
    expect(errorEl).toBeTruthy();
    expect(errorEl.textContent).toContain('Invalid email format');
  });
});
