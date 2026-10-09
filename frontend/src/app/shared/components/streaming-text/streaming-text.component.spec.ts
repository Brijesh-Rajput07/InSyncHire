import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { StreamingTextComponent } from './streaming-text.component';

describe('StreamingTextComponent', () => {
  let component: StreamingTextComponent;
  let fixture: ComponentFixture<StreamingTextComponent>;

  beforeEach(async () => {
    jasmine.clock().install();

    await TestBed.configureTestingModule({
      imports: [StreamingTextComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(StreamingTextComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    jasmine.clock().uninstall();
  });

  it('should create streaming text component', () => {
    expect(component).toBeTruthy();
    expect(component.cadenceMs()).toBe(115);
  });

  it('should stream characters incrementally using fake timers', () => {
    fixture.componentRef.setInput('text', 'Hello World');
    fixture.componentRef.setInput('cadenceMs', 100);
    fixture.componentRef.setInput('autoStart', false);
    fixture.detectChanges();

    let completed = false;
    component.streamComplete.subscribe(() => {
      completed = true;
    });

    component.startStream('Hello World');
    expect(component.isStreaming()).toBeTrue();
    // First character reveals on stream initiation
    expect(component.displayedText()).toBe('H');

    // Next character reveals after cadence delay
    jasmine.clock().tick(100);
    expect(component.displayedText()).toBe('He');

    // Remaining 9 characters reveal after 900ms
    jasmine.clock().tick(1000);
    expect(component.displayedText()).toBe('Hello World');
    expect(component.isStreaming()).toBeFalse();
    expect(completed).toBeTrue();
  });

  it('should display cursor caret while active stream is running', () => {
    fixture.componentRef.setInput('text', 'Testing');
    fixture.componentRef.setInput('cadenceMs', 50);
    fixture.componentRef.setInput('showCursor', true);
    fixture.componentRef.setInput('autoStart', false);
    fixture.detectChanges();

    component.startStream('Testing');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.cursor-caret')).toBeTruthy();

    jasmine.clock().tick(50 * 8);
    fixture.detectChanges();

    expect(component.isStreaming()).toBeFalse();
    expect(el.querySelector('.cursor-caret')).toBeFalsy();
  });

  it('should render instantly and emit complete when reduced motion is preferred', () => {
    spyOn(window, 'matchMedia').and.returnValue({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    } as any);

    let completed = false;
    component.streamComplete.subscribe(() => {
      completed = true;
    });

    fixture.componentRef.setInput('text', 'Instant text without motion');
    fixture.detectChanges();

    expect(component.displayedText()).toBe('Instant text without motion');
    expect(component.isStreaming()).toBeFalse();
    expect(completed).toBeTrue();
  });
});
