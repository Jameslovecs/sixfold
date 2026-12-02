import { cleanContext } from './context.js';
import { validateLines, TOPICS } from './engine.js';

export const STORAGE_KEY = 'sixfold.journal.v1';
export const MAX_ENTRIES = 1000;
const text = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';

export function cleanEntry(entry) {
  if (!entry || typeof entry !== 'object') throw new Error('Invalid journal entry.');
  validateLines(entry.lines);
  if (typeof entry.id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(entry.id)) throw new Error('Invalid entry identifier.');
  if (typeof entry.createdAt !== 'string' || !Number.isFinite(Date.parse(entry.createdAt))) throw new Error('Invalid entry date.');
  const context = cleanContext(entry.context);
  const reviewDate = text(entry.reviewDate, 10);
  if (reviewDate && (!/^\d{4}-\d{2}-\d{2}$/.test(reviewDate) || !Number.isFinite(Date.parse(reviewDate)))) throw new Error('Invalid review date.');
  return {
    id: entry.id, createdAt: new Date(entry.createdAt).toISOString(),
    question: text(entry.question, 600), topic: Object.hasOwn(TOPICS, entry.topic) ? entry.topic : 'general',
    lines: [...entry.lines], method: ['digital', 'manual', 'shared', 'sample'].includes(entry.method) ? entry.method : 'manual',
    notes: text(entry.notes, 10000), action: text(entry.action, 2000),
    outcome: text(entry.outcome, 10000), reviewed: entry.reviewed === true, reviewDate,
    ...(context ? { context } : {})
  };
}

export function loadJournal(storage = globalThis.localStorage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed) || parsed.length > MAX_ENTRIES) throw new Error('Journal data is not valid. Export a backup before resetting it.');
  return parsed.map(cleanEntry);
}

export function writeJournal(entries, storage = globalThis.localStorage) {
  if (!Array.isArray(entries) || entries.length > MAX_ENTRIES) throw new Error('Your journal is full. Export a backup before removing older readings.');
  const clean = entries.map(cleanEntry);
  storage.setItem(STORAGE_KEY, JSON.stringify(clean));
  return clean;
}

export function mergeBackup(existing, raw) {
  if (raw.length > 10_000_000) throw new Error('Please choose a backup smaller than 10 MB.');
  const parsed = JSON.parse(raw);
  if (parsed?.format !== 'sixfold-journal' || parsed.version !== 1 || !Array.isArray(parsed.entries)) throw new Error('This is not a Sixfold journal backup.');
  const incoming = parsed.entries.map(cleanEntry);
  const merged = new Map(existing.map(e => [e.id, cleanEntry(e)]));
  // Preserve existing notes when the same reading is imported twice.
  for (const entry of incoming) if (!merged.has(entry.id)) merged.set(entry.id, entry);
  if (merged.size > MAX_ENTRIES) throw new Error('This backup would exceed the 1,000-reading limit.');
  return [...merged.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function backupJSON(entries) {
  return JSON.stringify({ format: 'sixfold-journal', version: 1, exportedAt: new Date().toISOString(), entries: entries.map(cleanEntry) }, null, 2);
}
