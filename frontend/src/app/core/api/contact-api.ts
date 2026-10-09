import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { delay } from 'rxjs/operators';

export interface ContactMessage {
  name: string;
  workEmail: string;
  company: string;
  message: string;
  honeypot?: string;
}

export interface ContactApiResponse {
  success: boolean;
  ticketId: string;
  message: string;
  timestamp: string;
}

export interface ContactApi {
  submitContact(payload: ContactMessage): Observable<ContactApiResponse>;
}

@Injectable({
  providedIn: 'root',
})
export class MockContactApi implements ContactApi {
  submitContact(payload: ContactMessage): Observable<ContactApiResponse> {
    // Honeypot detection: bots filling the hidden honeypot field receive a silent mock success
    if (payload.honeypot && payload.honeypot.trim().length > 0) {
      return of({
        success: true,
        ticketId: 'INQ-BOT-FILTERED',
        message: 'Your inquiry has been received.',
        timestamp: new Date().toISOString(),
      }).pipe(delay(200));
    }

    // Force error simulation trigger for testing error boundary
    if (payload.message === 'FORCE_ERROR') {
      return throwError(() => new Error('Simulated gateway timeout during contact dispatch.'));
    }

    // Work email format validation
    const workEmailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!payload.workEmail || !workEmailRegex.test(payload.workEmail)) {
      return throwError(() => new Error('Please provide a valid corporate or work email address.'));
    }

    const randomSuffix = Math.floor(10000 + Math.random() * 90000);
    const response: ContactApiResponse = {
      success: true,
      ticketId: `INQ-${randomSuffix}`,
      message:
        'Thank you for reaching out. Our engineering solutions team will respond within 1 business day.',
      timestamp: new Date().toISOString(),
    };

    return of(response).pipe(delay(600));
  }
}
