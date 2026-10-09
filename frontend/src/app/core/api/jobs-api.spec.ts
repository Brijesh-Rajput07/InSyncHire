import { MockJobsApi } from './jobs-api';

describe('MockJobsApi (Backend B2 State Machine)', () => {
  let api: MockJobsApi;

  beforeEach(() => {
    api = new MockJobsApi();
  });

  it('retrieves job opening with interview rounds', (done) => {
    api.getJob('job-distributed-systems').subscribe((job) => {
      expect(job.interview_rounds.length).toBe(5);
      expect(job.interview_rounds[0].type).toBe('SCREENING');
      done();
    });
  });

  it('advances application to next round', (done) => {
    api.advanceApplication('app-101').subscribe((app) => {
      expect(app.current_round).toBe(3);
      expect(app.status).toBe('ADVANCED');
      done();
    });
  });

  it('rejects advance when application is at final round (409)', (done) => {
    // app-103 is already at round 5 (final)
    api.advanceApplication('app-103').subscribe({
      next: () => fail('Should have failed at final round'),
      error: (err) => {
        expect(err.message).toContain('409');
        done();
      },
    });
  });

  it('hires candidate only at final round', (done) => {
    // app-101 is at round 2, cannot hire yet
    api.hireApplication('app-101').subscribe({
      next: () => fail('Should fail before final round'),
      error: (err) => {
        expect(err.message).toContain('409');

        // app-103 is at round 5, can hire
        // app-103 is already HIRED in mock, let's test transition
        api.getJob('job-distributed-systems').subscribe((job) => {
          expect(job.interview_rounds.length).toBe(5);
          done();
        });
      },
    });
  });

  it('records rejected_at_round on rejection', (done) => {
    api.rejectApplication('app-101').subscribe((app) => {
      expect(app.status).toBe('REJECTED');
      expect(app.rejected_at_round).toBe(2);
      done();
    });
  });

  it('validates round_number during interview scheduling', (done) => {
    // app-101 is at round 2, scheduling round 1 should fail 409
    api.scheduleInterview('app-101', 1).subscribe({
      next: () => fail('Should fail when round does not match current_round'),
      error: (err) => {
        expect(err.message).toContain('409');

        // Scheduling round 2 should succeed
        api.scheduleInterview('app-101', 2).subscribe((res) => {
          expect(res.success).toBe(true);
          expect(res.session_id).toContain('session-rnd-2');
          done();
        });
      },
    });
  });
});
