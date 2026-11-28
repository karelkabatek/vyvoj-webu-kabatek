export type FieldType = 'text' | 'textarea' | 'richtext' | 'number' | 'boolean' | 'date' | 'image' | 'select';

export interface Field {
  name: string;
  label?: string;
  type: FieldType;
  required?: boolean;
  /** Tlačítko Edith u textových polí. Výchozí: zapnuto pro text/textarea. */
  ai?: boolean;
  /** Pro typ "select". */
  options?: string[];
}

export interface Collection {
  name: string;
  label?: string;
  fields: Field[];
  /** Pokud je zadáno, záznam lze převést na fakturu přes Taxee. */
  toInvoice?: (data: Record<string, unknown>) => InvoiceDraft;
}

export type EntryStatus = 'draft' | 'published';

export interface Entry {
  id: string;
  collection: string;
  data: Record<string, unknown>;
  updatedAt: string;
  status?: EntryStatus;
  slug?: string;
  position?: number;
}

export interface StorageAdapter {
  list(collection: string): Promise<Entry[]>;
  get(collection: string, id: string): Promise<Entry | null>;
  save(entry: Entry): Promise<Entry>;
  remove(collection: string, id: string): Promise<void>;
}

/* ---------- Přihlášení ---------- */
export interface AuthUser { id: string; email: string; isAdmin: boolean }
export interface AuthAdapter {
  getUser(): Promise<AuthUser | null>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  onChange(cb: (u: AuthUser | null) => void): () => void;
}

/* ---------- Edith (AI) ---------- */
export type EdithAction = 'improve' | 'generate' | 'translate' | 'summarize';
export interface EdithConfig {
  endpoint: string;
  enabled?: boolean;
  headers?: () => HeadersInit | Promise<HeadersInit>;
}
export interface EdithRequest {
  action: EdithAction;
  input: string;
  instruction?: string;
  context?: { collection?: string; field?: string; locale?: string };
}

/* ---------- Taxee (fakturace) ---------- */
export interface InvoiceItem { name: string; quantity: number; unitPrice: number; vatRate?: number }
export interface InvoiceDraft {
  customer: { name: string; email?: string; ico?: string; dic?: string; address?: string };
  items: InvoiceItem[];
  currency?: string;
  dueInDays?: number;
  note?: string;
  /** Vazba na záznam v Nebule (doplní admin). */
  entryId?: string;
}
export interface InvoiceResult { id: string; number?: string; status: string; url?: string }
export interface TaxeeConfig {
  endpoint: string;
  enabled?: boolean;
  headers?: () => HeadersInit | Promise<HeadersInit>;
}

/* ---------- Nebula ---------- */
export interface NebulaConfig {
  collections: Collection[];
  storage?: StorageAdapter;
  auth?: AuthAdapter;
  edith?: EdithConfig;
  taxee?: TaxeeConfig;
  /** Nahrání fotky do úložiště. Vrací veřejnou URL. Bez něj se fotka uloží zmenšená přímo do záznamu. */
  upload?: (file: File) => Promise<string>;
}

export type NebulaEvent = 'entry:saved' | 'entry:removed' | 'ai:applied' | 'invoice:created';
