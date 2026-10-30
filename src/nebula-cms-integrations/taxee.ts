import type { InvoiceDraft, InvoiceResult, TaxeeConfig } from '../core/types';

/**
 * PŘIPRAVENO PRO TAXEE (fakturace). Předpokládaný kontrakt – upravte podle skutečného API:
 *   POST {endpoint}/v1/invoices  InvoiceDraft  ->  InvoiceResult
 *   GET  {endpoint}/v1/invoices                ->  InvoiceResult[]
 */
export function createTaxee(cfg?: TaxeeConfig) {
  const enabled = !!cfg && cfg.enabled !== false;
  const call = async <T>(path: string, init?: RequestInit): Promise<T> => {
    if (!enabled || !cfg) throw new Error('Taxee není zapnuté');
    const r = await fetch(cfg.endpoint + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...((await cfg.headers?.()) ?? {}) },
    });
    if (!r.ok) throw new Error(`Taxee ${r.status}`);
    return r.json();
  };
  return {
    enabled,
    createInvoice: (d: InvoiceDraft) =>
      call<InvoiceResult>('/v1/invoices', { method: 'POST', body: JSON.stringify(d) }),
    listInvoices: () => call<InvoiceResult[]>('/v1/invoices'),
  };
}
export type Taxee = ReturnType<typeof createTaxee>;
