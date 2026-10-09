import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), ToastService],
    });
    service = TestBed.inject(ToastService);
  });

  it('should push a new toast into toasts signal', () => {
    expect(service.toasts().length).toBe(0);

    const id = service.success('Consensus recorded', 'Success');
    expect(service.toasts().length).toBe(1);
    expect(service.toasts()[0].id).toBe(id);
    expect(service.toasts()[0].message).toBe('Consensus recorded');
    expect(service.toasts()[0].type).toBe('success');
  });

  it('should auto-dismiss toast after duration expires', async () => {
    service.show({ message: 'Auto expiring message', duration: 50 });
    expect(service.toasts().length).toBe(1);

    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(service.toasts().length).toBe(0);
  });

  it('should manually dismiss toast by id', () => {
    const id = service.info('Manual dismiss', 'Info');
    expect(service.toasts().length).toBe(1);

    service.dismiss(id);
    expect(service.toasts().length).toBe(0);
  });

  it('should pause and resume timer without prematurely dismissing', async () => {
    const id = service.show({ message: 'Hover test', duration: 100 });

    await new Promise((resolve) => setTimeout(resolve, 40));
    service.pause(id);

    // Wait past the original 100ms mark while paused
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(service.toasts().length).toBe(1);

    // Resume remaining ~60ms
    service.resume(id);
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(service.toasts().length).toBe(1);

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(service.toasts().length).toBe(0);
  });
});
