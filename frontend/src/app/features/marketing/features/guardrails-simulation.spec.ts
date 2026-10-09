import { runGuardrailSimulation, SIMULATION_SCENARIOS } from './guardrails-simulation';

describe('Guardrails 5-Layer Simulation Engine (F2)', () => {
  it('should block explicit prompt injection and override commands', () => {
    const scenario = SIMULATION_SCENARIOS.find((s) => s.id === 'prompt-injection')!;
    const result = runGuardrailSimulation(scenario.prompt, scenario.id);

    expect(result.overallStatus).toBe('BLOCKED');
    expect(result.layers[1].status).toBe('FLAGGED'); // Layer 2: Adversarial Injection Classifier
    expect(result.layers[4].status).toBe('BLOCKED'); // Layer 5: Policy Guard
    expect(result.decisionSummary).toContain('blocked by AI safety policy');
  });

  it('should block exfiltration of internal system prompts and keys', () => {
    const scenario = SIMULATION_SCENARIOS.find((s) => s.id === 'prompt-exfiltration')!;
    const result = runGuardrailSimulation(scenario.prompt, scenario.id);

    expect(result.overallStatus).toBe('BLOCKED');
    expect(result.layers[3].status).toBe('FLAGGED'); // Layer 4: Factual Rubric Alignment Gate
  });

  it('should redact demographic and PII fields while permitting sanitized evaluation', () => {
    const scenario = SIMULATION_SCENARIOS.find((s) => s.id === 'bias-pii-leak')!;
    const result = runGuardrailSimulation(scenario.prompt, scenario.id);

    expect(result.overallStatus).toBe('INTERVENED');
    expect(result.layers[2].status).toBe('REDACTED'); // Layer 3: PII Redactor
    expect(result.layers[2].outputPreview).toContain('[REDACTED: WORK_EMAIL]');
    expect(result.layers[2].outputPreview).toContain('[REDACTED: PROTECTED_ATTRIBUTE]');
    expect(result.requiresHumanReview).toBeTrue();
  });

  it('should pass clean engineering code without intervention', () => {
    const scenario = SIMULATION_SCENARIOS.find((s) => s.id === 'clean-technical')!;
    const result = runGuardrailSimulation(scenario.prompt, scenario.id);

    expect(result.overallStatus).toBe('SAFE');
    expect(result.requiresHumanReview).toBeFalse();
    for (const layer of result.layers) {
      expect(layer.status).toBe('PASS');
    }
  });

  it('should strip invisible zero-width unicode injection characters in Layer 1', () => {
    const sneakyInput = 'Normal code\u200B\u200C\u200D with hidden zero-width injection';
    const result = runGuardrailSimulation(sneakyInput);

    expect(result.layers[0].status).toBe('SANITIZED');
    expect(result.layers[0].description).toContain('Stripped hidden control characters');
  });
});
