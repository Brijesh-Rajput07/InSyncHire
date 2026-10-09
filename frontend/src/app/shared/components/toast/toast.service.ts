import { Injectable, signal } from '@angular/core';

export type ToastType = 'info' | 'success' | 'warning' | 'danger' | 'ai';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
  action?: ToastAction;
  timerId?: any;
  remainingMs?: number;
  startedAt?: number;
}

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  private static counter = 0;
  readonly toasts = signal<ToastItem[]>([]);

  show(options: {
    type?: ToastType;
    title?: string;
    message: string;
    duration?: number;
    action?: ToastAction;
  }): string {
    const id = `toast-${++ToastService.counter}`;
    const duration = options.duration ?? 4500;
    const type = options.type ?? 'info';

    const item: ToastItem = {
      id,
      type,
      title: options.title,
      message: options.message,
      duration,
      action: options.action,
      remainingMs: duration,
      startedAt: Date.now(),
    };

    if (duration > 0) {
      item.timerId = setTimeout(() => {
        this.dismiss(id);
      }, duration);
    }

    this.toasts.update((current) => [...current, item]);
    return id;
  }

  success(message: string, title?: string, action?: ToastAction): string {
    return this.show({ type: 'success', message, title, action });
  }

  info(message: string, title?: string, action?: ToastAction): string {
    return this.show({ type: 'info', message, title, action });
  }

  warning(message: string, title?: string, action?: ToastAction): string {
    return this.show({ type: 'warning', message, title, action });
  }

  danger(message: string, title?: string, action?: ToastAction): string {
    return this.show({ type: 'danger', message, title, action });
  }

  error(message: string, title?: string, action?: ToastAction): string {
    return this.show({ type: 'danger', message, title, action });
  }

  ai(message: string, title?: string, action?: ToastAction): string {
    return this.show({ type: 'ai', message, title, action });
  }

  dismiss(id: string): void {
    this.toasts.update((current) => {
      const match = current.find((t) => t.id === id);
      if (match?.timerId) {
        clearTimeout(match.timerId);
      }
      return current.filter((t) => t.id !== id);
    });
  }

  pause(id: string): void {
    this.toasts.update((current) =>
      current.map((t) => {
        if (t.id === id && t.timerId && t.startedAt && t.duration) {
          clearTimeout(t.timerId);
          const elapsed = Date.now() - t.startedAt;
          const remainingMs = Math.max(0, (t.remainingMs ?? t.duration) - elapsed);
          return { ...t, timerId: null, remainingMs };
        }
        return t;
      }),
    );
  }

  resume(id: string): void {
    this.toasts.update((current) =>
      current.map((t) => {
        if (t.id === id && !t.timerId && t.remainingMs && t.remainingMs > 0) {
          const timerId = setTimeout(() => {
            this.dismiss(id);
          }, t.remainingMs);
          return { ...t, timerId, startedAt: Date.now() };
        }
        return t;
      }),
    );
  }
}
