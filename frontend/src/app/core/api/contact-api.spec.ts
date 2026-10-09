import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { MockContactApi, ContactMessage } from './contact-api';

describe('MockContactApi (Gap G10)', () => {
  let api: MockContactApi;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), MockContactApi],
    });
    api = TestBed.inject(MockContactApi);
  });

  it('should be created', () => {
    expect(api).toBeTruthy();
  });

  it('should successfully submit valid contact inquiry and return ticket id', (done) => {
    const validMessage: ContactMessage = {
      name: 'Elena Rostova',
      workEmail: 'elena@enterprise-tech.io',
      company: 'Enterprise Tech Systems',
      message: 'Interested in per-tenant database isolation and live coding co-pilot.',
    };

    api.submitContact(validMessage).subscribe({
      next: (res) => {
        expect(res.success).toBeTrue();
        expect(res.ticketId).toMatch(/^INQ-\d{5}$/);
        expect(res.message).toContain('engineering solutions team');
        done();
      },
      error: () => {
        fail('Should not throw on valid payload');
        done();
      },
    });
  });

  it('should silently handle honeypot bot trap submissions', (done) => {
    const botMessage: ContactMessage = {
      name: 'Spam Bot',
      workEmail: 'spammer@automated-crawl.xyz',
      company: 'SEO Link Builders',
      message: 'Buy backlinks now',
      honeypot: 'hidden-trap-value',
    };

    api.submitContact(botMessage).subscribe({
      next: (res) => {
        expect(res.success).toBeTrue();
        expect(res.ticketId).toBe('INQ-BOT-FILTERED');
        done();
      },
      error: () => {
        fail('Bot trap should be gracefully absorbed');
        done();
      },
    });
  });

  it('should reject invalid work email syntax', (done) => {
    const invalidEmailMessage: ContactMessage = {
      name: 'John Doe',
      workEmail: 'not-an-email',
      company: 'Acme Corp',
      message: 'Testing email validator',
    };

    api.submitContact(invalidEmailMessage).subscribe({
      next: () => {
        fail('Should not succeed with invalid email');
        done();
      },
      error: (err) => {
        expect(err.message).toContain('valid corporate or work email');
        done();
      },
    });
  });

  it('should handle simulated error trigger for error state testing', (done) => {
    const errorMessage: ContactMessage = {
      name: 'QA Tester',
      workEmail: 'qa@insynchire.com',
      company: 'InSyncHire QA',
      message: 'FORCE_ERROR',
    };

    api.submitContact(errorMessage).subscribe({
      next: () => {
        fail('Should reject on FORCE_ERROR');
        done();
      },
      error: (err) => {
        expect(err.message).toContain('gateway timeout');
        done();
      },
    });
  });
});
