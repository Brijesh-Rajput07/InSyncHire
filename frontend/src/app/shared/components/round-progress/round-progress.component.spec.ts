import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { RoundProgressComponent } from './round-progress.component';
import { InterviewRoundItem, humanizeRoundType } from './round-progress.types';

describe('RoundProgressComponent', () => {
  let component: RoundProgressComponent;
  let fixture: ComponentFixture<RoundProgressComponent>;

  const mockRounds: InterviewRoundItem[] = [
    { number: 1, name: 'Technical Screening', type: 'SCREENING', durationMinutes: 45 },
    { number: 2, name: 'Live Coding', type: 'LIVE_CODING', durationMinutes: 60 },
    { number: 3, name: 'System Design', type: 'SYSTEM_DESIGN', durationMinutes: 60 },
  ];

  const fullEnumRounds: InterviewRoundItem[] = [
    { number: 1, name: 'Recruiter Screen', type: 'SCREENING', durationMinutes: 30 },
    { number: 2, name: 'Pair Coding', type: 'LIVE_CODING', durationMinutes: 60 },
    { number: 3, name: 'Architecture', type: 'SYSTEM_DESIGN', durationMinutes: 60 },
    { number: 4, name: 'Deep Dive', type: 'TECHNICAL_DEEP_DIVE', durationMinutes: 60 },
    { number: 5, name: 'Team Values', type: 'BEHAVIORAL', durationMinutes: 45 },
    { number: 6, name: 'Exec Alignment', type: 'HIRING_MANAGER', durationMinutes: 45 },
    { number: 7, name: 'Offline Project', type: 'TAKE_HOME', durationMinutes: 60 },
    { number: 8, name: 'Special Assessment', type: 'CUSTOM', durationMinutes: 45 },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoundProgressComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(RoundProgressComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('rounds', mockRounds);
    fixture.componentRef.setInput('currentRound', 1);
    fixture.componentRef.setInput('status', 'IN_PROGRESS');
    fixture.detectChanges();
  });

  it('constructs pipeline including Node 0 (Review) and Final Node (Decision)', () => {
    const nodes = component.pipelineNodes();
    expect(nodes.length).toBe(5);
    expect(nodes[0].name).toBe('Application Review');
    expect(nodes[0].number).toBe(0);
    expect(nodes[nodes.length - 1].name).toBe('Decision');
    expect(nodes[nodes.length - 1].number).toBe(4);
  });

  it('marks completed, current, and upcoming stages correctly in progress', () => {
    fixture.componentRef.setInput('currentRound', 2);
    fixture.detectChanges();

    const nodes = component.pipelineNodes();
    expect(nodes[0].computedState).toBe('COMPLETED');
    expect(nodes[1].computedState).toBe('COMPLETED');
    expect(nodes[2].computedState).toBe('CURRENT');
    expect(nodes[2].isCurrent).toBe(true);
    expect(nodes[3].computedState).toBe('UPCOMING');
  });

  it('marks current round as REJECTED_HERE when status is REJECTED', () => {
    fixture.componentRef.setInput('currentRound', 2);
    fixture.componentRef.setInput('status', 'REJECTED');
    fixture.detectChanges();

    const nodes = component.pipelineNodes();
    expect(nodes[0].computedState).toBe('COMPLETED');
    expect(nodes[1].computedState).toBe('COMPLETED');
    expect(nodes[2].computedState).toBe('REJECTED_HERE');
    expect(nodes[3].computedState).toBe('UPCOMING');

    expect(component.accessibleSummary()).toContain('Not selected at this stage');
  });

  it('marks all nodes as COMPLETED when status is HIRED and shows Hired only (no Offer)', () => {
    fixture.componentRef.setInput('currentRound', 3);
    fixture.componentRef.setInput('status', 'HIRED');
    fixture.detectChanges();

    const nodes = component.pipelineNodes();
    nodes.forEach((n) => {
      expect(n.computedState).toBe('COMPLETED');
    });

    expect(component.accessibleSummary()).toContain('Candidate Hired');
    expect(component.compactTextPrimary()).toBe('Hired');
    expect(fixture.nativeElement.textContent).not.toContain('Offer');
  });

  it('provides compact summary text for tables and cards', () => {
    fixture.componentRef.setInput('currentRound', 2);
    fixture.componentRef.setInput('status', 'IN_PROGRESS');
    fixture.detectChanges();

    expect(component.compactTextPrimary()).toBe('Round 2 of 3 · Live Coding');
    expect(component.compactTextSecondary()).toBe('In Progress');
  });

  // ITEM D: Never render raw enums anywhere in the app
  it('never renders raw uppercase enum strings in DOM output and displays humanized titles', () => {
    fixture.componentRef.setInput('rounds', fullEnumRounds);
    fixture.componentRef.setInput('orientation', 'vertical');
    fixture.componentRef.setInput('currentRound', 2);
    fixture.detectChanges();

    const renderedText = fixture.nativeElement.textContent || '';

    // Raw enums must never appear in rendered output
    const rawEnums = [
      'LIVE_CODING',
      'SYSTEM_DESIGN',
      'TECHNICAL_DEEP_DIVE',
      'HIRING_MANAGER',
      'TAKE_HOME',
    ];

    rawEnums.forEach((enumVal) => {
      expect(renderedText).not.toContain(enumVal);
    });

    // Humanized forms must appear
    expect(renderedText).toContain('Screening');
    expect(renderedText).toContain('Live coding');
    expect(renderedText).toContain('System design');
    expect(renderedText).toContain('Technical deep dive');
    expect(renderedText).toContain('Behavioral');
    expect(renderedText).toContain('Hiring manager');
    expect(renderedText).toContain('Take-home');
    expect(renderedText).toContain('Custom');
  });

  it('humanizeRoundType helper correctly maps all known enums', () => {
    expect(humanizeRoundType('SCREENING')).toBe('Screening');
    expect(humanizeRoundType('LIVE_CODING')).toBe('Live coding');
    expect(humanizeRoundType('SYSTEM_DESIGN')).toBe('System design');
    expect(humanizeRoundType('TECHNICAL_DEEP_DIVE')).toBe('Technical deep dive');
    expect(humanizeRoundType('BEHAVIORAL')).toBe('Behavioral');
    expect(humanizeRoundType('HIRING_MANAGER')).toBe('Hiring manager');
    expect(humanizeRoundType('TAKE_HOME')).toBe('Take-home');
    expect(humanizeRoundType('CUSTOM')).toBe('Custom');
    expect(humanizeRoundType('REVIEW')).toBe('Application review');
    expect(humanizeRoundType('DECISION')).toBe('Final decision');
  });

  // ITEM C: Mobile collapseCompleted functionality
  it('collapses completed rounds into disclosure on mobile when collapseCompleted is true', () => {
    fixture.componentRef.setInput('rounds', fullEnumRounds);
    fixture.componentRef.setInput('orientation', 'vertical');
    fixture.componentRef.setInput('currentRound', 4);
    fixture.componentRef.setInput('collapseCompleted', true);
    fixture.detectChanges();

    const renderedText = fixture.nativeElement.textContent || '';
    // Completed rounds count (0, 1, 2, 3) = 4 completed
    expect(renderedText).toContain('4 rounds completed');

    // Disclosure button should exist
    const disclosureBtn = fixture.nativeElement.querySelector('button[aria-expanded]');
    expect(disclosureBtn).toBeTruthy();
    expect(disclosureBtn.getAttribute('aria-expanded')).toBe('false');

    // Toggle disclosure to expand
    disclosureBtn.click();
    fixture.detectChanges();
    expect(disclosureBtn.getAttribute('aria-expanded')).toBe('true');
  });
});
