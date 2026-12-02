import { ZH_MESSAGES } from './messages-zh.js';
import { HEXAGRAMS } from './data.js';
import { TOPICS, LINE_TYPES, LINE_LENSES } from './engine.js';
import { HEXAGRAMS_ZH, TRIGRAM_NAMES_ZH, TOPICS_ZH, LINE_TYPES_ZH, LINE_LENSES_ZH } from './data-zh.js';

export const LANGUAGE_KEY = 'sixfold.language.v1';
export const SUPPORTED_LANGUAGES = ['en', 'zh-CN'];
export function readLanguage(storage) {
  try { return storage.getItem(LANGUAGE_KEY) === 'zh-CN' ? 'zh-CN' : 'en'; } catch { return 'en'; }
}
let language = 'en';
if (typeof window !== 'undefined') {
  try { language = readLanguage(globalThis.localStorage); } catch { /* Default to English if storage is blocked. */ }
}
export const getLanguage = () => language;
export function setLanguage(value, storage) {
  if (!SUPPORTED_LANGUAGES.includes(value)) throw new Error('Unsupported language.');
  language = value;
  try { (storage ?? globalThis.localStorage).setItem(LANGUAGE_KEY, value); return true; } catch { return false; }
}
export function tr(message, params = {}, locale = language) {
  const template = locale === 'zh-CN' && Object.hasOwn(ZH_MESSAGES, message) ? ZH_MESSAGES[message] : message;
  return template.replace(/\{(\w+)\}/g, (match, key) => Object.hasOwn(params, key) ? String(params[key]) : match);
}
export function localizeHexagram(hexagram, locale = language) {
  if (!hexagram || locale !== 'zh-CN') return hexagram;
  return {
    ...hexagram, ...HEXAGRAMS_ZH[hexagram.number - 1],
    ...(hexagram.upper ? { upper: { ...hexagram.upper, name: TRIGRAM_NAMES_ZH[hexagram.upper.index] } } : {}),
    ...(hexagram.lower ? { lower: { ...hexagram.lower, name: TRIGRAM_NAMES_ZH[hexagram.lower.index] } } : {})
  };
}
export function localizeReading(reading, locale = language) {
  return { ...reading, primary: localizeHexagram(reading.primary, locale), relating: localizeHexagram(reading.relating, locale), nuclear: localizeHexagram(reading.nuclear, locale) };
}
export function localeData(locale = language) {
  return {
    hexagrams: HEXAGRAMS.map(h => localizeHexagram(h, locale)),
    topics: locale === 'zh-CN' ? Object.fromEntries(Object.entries(TOPICS).map(([key, topic]) => [key, { ...topic, ...TOPICS_ZH[key] }])) : TOPICS,
    lineTypes: locale === 'zh-CN' ? Object.fromEntries(Object.entries(LINE_TYPES).map(([key, line]) => [key, { ...line, ...LINE_TYPES_ZH[key] }])) : LINE_TYPES,
    lineLenses: locale === 'zh-CN' ? LINE_LENSES_ZH : LINE_LENSES
  };
}
export function hexagramSearchText(number) {
  const en = HEXAGRAMS[number - 1], zh = HEXAGRAMS_ZH[number - 1];
  if (!en || !zh) return '';
  return `${number} ${en.name} ${en.pinyin} ${en.pinyin.replaceAll(' ', '')} ${en.theme} ${zh.name} ${zh.theme}`.toLowerCase();
}
