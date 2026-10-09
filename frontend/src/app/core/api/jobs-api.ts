import { Observable, of, throwError } from 'rxjs';
import { Injectable } from '@angular/core';

export type InterviewRoundType =
  | 'SCREENING'
  | 'LIVE_CODING'
  | 'SYSTEM_DESIGN'
  | 'TECHNICAL_DEEP_DIVE'
  | 'BEHAVIORAL'
  | 'HIRING_MANAGER'
  | 'TAKE_HOME'
  | 'CUSTOM';

export interface InterviewRound {
  round_number: number;
  name: string;
  type: InterviewRoundType;
  duration_minutes: number;
  description?: string;
}

export type ApplicationStatus = 'APPLIED' | 'ADVANCED' | 'REJECTED' | 'HIRED';

export interface JobOpening {
  id: string;
  title: string;
  department: string;
  location: string;
  interview_rounds: InterviewRound[];
  status: 'ACTIVE' | 'ARCHIVED' | 'DRAFT';
}

export interface JobApplication {
  id: string;
  job_id: string;
  candidate_id: string;
  current_round: number; // 0 = review, 1..N = round N
  rejected_at_round: number | null;
  status: ApplicationStatus;
  candidate_name?: string;
  pseudonym?: string;
}

export interface JobsApi {
  getJob(jobId: string): Observable<JobOpening>;
  getApplications(jobId: string): Observable<JobApplication[]>;
  advanceApplication(appId: string): Observable<JobApplication>;
  hireApplication(appId: string): Observable<JobApplication>;
  rejectApplication(appId: string): Observable<JobApplication>;
  scheduleInterview(
    appId: string,
    roundNumber: number,
  ): Observable<{ success: boolean; session_id: string }>;
}

@Injectable({
  providedIn: 'root',
})
export class MockJobsApi implements JobsApi {
  private mockJob: JobOpening = {
    id: 'job-distributed-systems',
    title: 'Staff Distributed Systems Architect',
    department: 'Core Infrastructure',
    location: 'Remote, US',
    status: 'ACTIVE',
    interview_rounds: [
      {
        round_number: 1,
        name: 'Technical Screening',
        type: 'SCREENING',
        duration_minutes: 45,
        description: 'Initial architectural and coding alignment screen.',
      },
      {
        round_number: 2,
        name: 'Distributed Systems & Raft',
        type: 'LIVE_CODING',
        duration_minutes: 60,
        description: 'Live coding on consensus state machine and log replication.',
      },
      {
        round_number: 3,
        name: 'High-Throughput Storage Design',
        type: 'SYSTEM_DESIGN',
        duration_minutes: 60,
        description: 'Large-scale distributed database partitioning and quorum design.',
      },
      {
        round_number: 4,
        name: 'Architecture & Trade-offs',
        type: 'TECHNICAL_DEEP_DIVE',
        duration_minutes: 60,
        description: 'Deep dive into past production outages and recovery patterns.',
      },
      {
        round_number: 5,
        name: 'Leadership & Executive Consensus',
        type: 'HIRING_MANAGER',
        duration_minutes: 45,
        description: 'Final alignment on architectural philosophy and team mentorship.',
      },
    ],
  };

  private mockApplications: JobApplication[] = [
    {
      id: 'app-101',
      job_id: 'job-distributed-systems',
      candidate_id: 'cand-001',
      candidate_name: 'Elena Rostova',
      pseudonym: 'Candidate #A924',
      current_round: 2,
      rejected_at_round: null,
      status: 'ADVANCED',
    },
    {
      id: 'app-102',
      job_id: 'job-distributed-systems',
      candidate_id: 'cand-002',
      candidate_name: 'Marcus Chen',
      pseudonym: 'Candidate #B188',
      current_round: 3,
      rejected_at_round: 3,
      status: 'REJECTED',
    },
    {
      id: 'app-103',
      job_id: 'job-distributed-systems',
      candidate_id: 'cand-003',
      candidate_name: 'Aisha Al-Mansoor',
      pseudonym: 'Candidate #C412',
      current_round: 5,
      rejected_at_round: null,
      status: 'HIRED',
    },
  ];

  getJob(_jobId: string): Observable<JobOpening> {
    return of({ ...this.mockJob });
  }

  getApplications(_jobId: string): Observable<JobApplication[]> {
    return of([...this.mockApplications]);
  }

  advanceApplication(appId: string): Observable<JobApplication> {
    const app = this.mockApplications.find((a) => a.id === appId);
    if (!app) {
      return throwError(() => new Error('Application not found'));
    }

    if (app.status === 'HIRED' || app.status === 'REJECTED') {
      return throwError(() => new Error('Cannot advance application in terminal state (409)'));
    }

    const lastRound = this.mockJob.interview_rounds.length;
    if (app.current_round >= lastRound) {
      return throwError(() => new Error('Final round reached; use /hire or /reject (409)'));
    }

    app.current_round += 1;
    app.status = 'ADVANCED';
    return of({ ...app });
  }

  hireApplication(appId: string): Observable<JobApplication> {
    const app = this.mockApplications.find((a) => a.id === appId);
    if (!app) {
      return throwError(() => new Error('Application not found'));
    }

    const lastRound = this.mockJob.interview_rounds.length;
    if (app.current_round !== lastRound) {
      return throwError(
        () => new Error(`Hiring requires candidate to reach final round ${lastRound} (409)`),
      );
    }

    app.status = 'HIRED';
    return of({ ...app });
  }

  rejectApplication(appId: string): Observable<JobApplication> {
    const app = this.mockApplications.find((a) => a.id === appId);
    if (!app) {
      return throwError(() => new Error('Application not found'));
    }

    if (app.status === 'HIRED' || app.status === 'REJECTED') {
      return throwError(
        () => new Error('Cannot reject application already in terminal state (409)'),
      );
    }

    app.rejected_at_round = app.current_round;
    app.status = 'REJECTED';
    return of({ ...app });
  }

  scheduleInterview(
    appId: string,
    roundNumber: number,
  ): Observable<{ success: boolean; session_id: string }> {
    const app = this.mockApplications.find((a) => a.id === appId);
    if (!app) {
      return throwError(() => new Error('Application not found'));
    }

    const maxRounds = this.mockJob.interview_rounds.length;
    if (roundNumber < 1 || roundNumber > maxRounds) {
      return throwError(
        () => new Error(`round_number ${roundNumber} out of range [1..${maxRounds}] (409)`),
      );
    }

    if (roundNumber !== app.current_round) {
      return throwError(
        () =>
          new Error(
            `round_number ${roundNumber} must equal application current_round ${app.current_round} (409)`,
          ),
      );
    }

    return of({ success: true, session_id: `session-rnd-${roundNumber}-${Date.now()}` });
  }
}
