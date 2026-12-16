import { CustomerInfo } from '../types';

export type QuoteSystemType = 'pvc' | 'wpc' | 'armored';

const SYSTEM_PREFIX: Record<QuoteSystemType, string> = {
  pvc: 'PVC',
  wpc: 'WPC',
  armored: 'ARM',
};

const SEQ_STORAGE_KEY: Record<QuoteSystemType, string> = {
  pvc: 'tbw_quote_seq_pvc',
  wpc: 'tbw_quote_seq_wpc',
  armored: 'tbw_quote_seq_armored',
};

const ACTIVE_NUM_STORAGE_KEY: Record<QuoteSystemType, string> = {
  pvc: 'tbw_active_quote_number_pvc',
  wpc: 'tbw_active_quote_number_wpc',
  armored: 'tbw_active_quote_number_armored',
};

export function createEmptyCustomer(dateStr?: string): CustomerInfo {
  return {
    name: '',
    phone: '',
    address: '',
    date: dateStr || new Date().toISOString().split('T')[0],
    deliveryDate: '',
    discountType: 'cash',
    discountValue: 0,
    notes: '',
    notesAmount: 0,
    additionalNotes: [],
  };
}

export function hasCustomerEnteredData(customer: CustomerInfo | null | undefined): boolean {
  if (!customer) return false;
  if (customer.name && customer.name.trim().length > 0) return true;
  if (customer.phone && customer.phone.trim().length > 0) return true;
  if (customer.address && customer.address.trim().length > 0) return true;
  if (customer.deliveryDate && customer.deliveryDate.trim().length > 0) return true;
  if (customer.notes && customer.notes.trim().length > 0) return true;
  if (typeof customer.discountValue === 'number' && customer.discountValue > 0) return true;
  if (typeof customer.notesAmount === 'number' && customer.notesAmount !== 0) return true;
  if (Array.isArray(customer.additionalNotes) && customer.additionalNotes.length > 0) return true;
  return false;
}

export function shouldConfirmBeforeNewQuote(params: {
  hasEnteredData: boolean;
  loadedQuoteId: string | null;
  isDirty: boolean;
}): boolean {
  if (!params.hasEnteredData) {
    return false;
  }
  // If an existing saved quote was opened only for review and was not modified,
  // allow opening a fresh new quote directly without resaving/duplicating it.
  if (params.loadedQuoteId !== null && !params.isDirty) {
    return false;
  }
  return true;
}

export function createUniqueQuoteId(prefix = ''): string {
  const ts = Date.now();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return prefix ? `${prefix}_${ts}_${rand}` : `${ts}_${rand}`;
}

export function formatQuoteDateSegment(dateStr?: string): string {
  const clean = (dateStr || new Date().toISOString().split('T')[0]).replace(/-/g, '');
  if (/^\d{8}$/.test(clean)) {
    return clean.slice(2, 8);
  }
  if (/^\d{6}$/.test(clean)) {
    return clean;
  }
  const nowClean = new Date().toISOString().split('T')[0].replace(/-/g, '');
  return nowClean.slice(2, 8);
}

/**
 * Extracts sequential suffix from standardized quote numbers (e.g., PVC-261216-0001 -> 1).
 * Ignores legacy 3-digit hash codes (100..999) so sequences start cleanly at 0001+.
 */
export function extractSequenceFromQuoteNumber(
  system: QuoteSystemType,
  quoteNumber?: string | null
): number {
  if (!quoteNumber || typeof quoteNumber !== 'string') return 0;
  const prefix = SYSTEM_PREFIX[system];
  const match = quoteNumber.trim().match(new RegExp(`^${prefix}-\\d{6}-(\\d{4,})$`));
  if (!match) return 0;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function computeNextQuoteSequence(
  system: QuoteSystemType,
  existingQuoteNumbers: (string | undefined | null)[],
  storedSeq = 0
): number {
  let maxSeq = Number.isFinite(storedSeq) && storedSeq > 0 ? Math.floor(storedSeq) : 0;
  for (const num of existingQuoteNumbers) {
    const parsed = extractSequenceFromQuoteNumber(system, num);
    if (parsed > maxSeq) {
      maxSeq = parsed;
    }
  }
  return maxSeq + 1;
}

export function buildSequentialQuoteNumber(
  system: QuoteSystemType,
  sequence: number,
  dateStr?: string
): string {
  const prefix = SYSTEM_PREFIX[system];
  const datePart = formatQuoteDateSegment(dateStr);
  const seqPart = String(Math.max(1, Math.floor(sequence))).padStart(4, '0');
  return `${prefix}-${datePart}-${seqPart}`;
}

function readStoredSequence(system: QuoteSystemType): number {
  try {
    if (typeof localStorage === 'undefined') return 0;
    const raw = localStorage.getItem(SEQ_STORAGE_KEY[system]);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeStoredSequence(system: QuoteSystemType, seq: number): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SEQ_STORAGE_KEY[system], String(seq));
  } catch {
    // Ignore storage quota errors
  }
}

export function readActiveDraftQuoteNumber(system: QuoteSystemType): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(ACTIVE_NUM_STORAGE_KEY[system]);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function writeActiveDraftQuoteNumber(system: QuoteSystemType, quoteNumber: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(ACTIVE_NUM_STORAGE_KEY[system], quoteNumber);
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Generates a strictly sequential, non-repeating quote number isolated to the target system.
 * Checks both persistent monotonic counter and all known saved quote numbers in that system.
 */
export function allocateNextQuoteNumber(
  system: QuoteSystemType,
  existingQuoteNumbers: (string | undefined | null)[],
  dateStr?: string
): string {
  const existingSet = new Set(
    existingQuoteNumbers.filter((n): n is string => Boolean(n && n.trim())).map((n) => n.trim())
  );

  let nextSeq = computeNextQuoteSequence(
    system,
    existingQuoteNumbers,
    readStoredSequence(system)
  );
  let candidate = buildSequentialQuoteNumber(system, nextSeq, dateStr);

  while (existingSet.has(candidate)) {
    nextSeq += 1;
    candidate = buildSequentialQuoteNumber(system, nextSeq, dateStr);
  }

  writeStoredSequence(system, nextSeq);
  writeActiveDraftQuoteNumber(system, candidate);
  return candidate;
}

/**
 * Returns the current active draft quote number if present, otherwise initializes one sequentially.
 */
export function getOrInitActiveQuoteNumber(
  system: QuoteSystemType,
  existingQuoteNumbers: (string | undefined | null)[],
  dateStr?: string
): string {
  const existingActive = readActiveDraftQuoteNumber(system);
  if (existingActive) {
    const seq = extractSequenceFromQuoteNumber(system, existingActive);
    if (seq > readStoredSequence(system)) {
      writeStoredSequence(system, seq);
    }
    return existingActive;
  }
  return allocateNextQuoteNumber(system, existingQuoteNumbers, dateStr);
}
