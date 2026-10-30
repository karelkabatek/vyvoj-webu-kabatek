import type { EdithConfig, EdithRequest } from '../core/types';

/**
 * PŘIPRAVENO PRO EDITH (AI). Předpokládaný kontrakt – upravte podle skutečného API:
 *   POST {endpoint}/v1/assist   { action, input, instruction?, context? }  ->  { output: string }
 */
export function createEdith(cfg?: EdithConfig) {
  const enabled = !!cfg && cfg.enabled !== false;
  async function run(req: EdithRequest): Promise<string> {
    if (!enabled || !cfg) throw new Error('Edith není zapnutá');
    const r = await fetch(`${cfg.endpoint}/v1/assist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...((await cfg.headers?.()) ?? {}) },
      body: JSON.stringify(req),
    });
    if (!r.ok) throw new Error(`Edith ${r.status}`);
    return (await r.json()).output as string;
  }
  return {
    enabled,
    run,
    improve: (input: string, instruction?: string, context?: EdithRequest['context']) =>
      run({ action: 'improve', input, instruction, context }),
    generate: (instruction: string, context?: EdithRequest['context']) =>
      run({ action: 'generate', input: '', instruction, context }),
  };
}
export type Edith = ReturnType<typeof createEdith>;
