import { HEXAGRAMS, TRIGRAMS, KING_WEN } from './data.js';

export function validateLines(lines) {
  if (!Array.isArray(lines) || lines.length !== 6 || !lines.every(n => Number.isInteger(n) && n >= 6 && n <= 9)) {
    throw new Error('A reading needs exactly six values: 6, 7, 8, or 9, from bottom to top.');
  }
  return lines;
}

export function castCoins(random = globalThis.crypto) {
  if (!random?.getRandomValues) throw new Error('Secure randomness is unavailable. Please use your own coins.');
  const bytes = random.getRandomValues(new Uint8Array(3));
  const coins = Array.from(bytes, b => b % 2 === 1 ? 3 : 2);
  return { coins, value: coins.reduce((a, b) => a + b, 0) };
}

export function hexagramFromBits(bits) {
  if (!Array.isArray(bits) || bits.length !== 6 || !bits.every(b => b === 0 || b === 1)) throw new Error('Invalid hexagram bits.');
  const lower = TRIGRAMS.find(t => t.bits === bits.slice(0, 3).join(''));
  const upper = TRIGRAMS.find(t => t.bits === bits.slice(3).join(''));
  const number = KING_WEN[lower.index][upper.index];
  return { ...HEXAGRAMS[number - 1], bits: [...bits], lower, upper };
}

export function readLines(lines) {
  validateLines(lines);
  const bits = lines.map(n => n % 2);
  const changing = lines.flatMap((n, i) => n === 6 || n === 9 ? [i + 1] : []);
  const changedBits = lines.map((n, i) => n === 6 || n === 9 ? 1 - bits[i] : bits[i]);
  return {
    primary: hexagramFromBits(bits),
    relating: changing.length ? hexagramFromBits(changedBits) : null,
    changing,
    nuclear: hexagramFromBits([bits[1], bits[2], bits[3], bits[2], bits[3], bits[4]])
  };
}

export function linesForNumber(number) {
  for (const lower of TRIGRAMS) for (const upper of TRIGRAMS) {
    if (KING_WEN[lower.index][upper.index] === number) return [...lower.bits, ...upper.bits].map(b => b === '1' ? 7 : 8);
  }
  throw new Error('Hexagram number must be between 1 and 64.');
}

export function parseSharedCast(hash) {
  const match = /^#cast=([6-9]{6})$/.exec(hash);
  return match ? match[1].split('').map(Number) : null;
}

export function sharedPath(lines) {
  validateLines(lines);
  return '#cast=' + lines.join('');
}

export const LINE_TYPES = {
  6: { name: 'Changing yin', detail: 'Broken, becoming solid', changing: true },
  7: { name: 'Steady yang', detail: 'Solid, staying solid', changing: false },
  8: { name: 'Steady yin', detail: 'Broken, staying broken', changing: false },
  9: { name: 'Changing yang', detail: 'Solid, becoming broken', changing: true }
};

// These are original reflective prompts about line positions, not translations
// of the six classical line texts belonging to each hexagram.
export const LINE_LENSES = [
  { title: 'The beginning', text: 'Look at your starting conditions. What small, reversible step would let you learn before you commit?' },
  { title: 'Your immediate world', text: 'Notice the people and routines closest to you. Which source of support have you not asked for?' },
  { title: 'The threshold', text: 'Check the point where effort becomes strain. What would tell you to pause, adjust, or ask for help?' },
  { title: 'Meeting the outside world', text: 'Consider the transition from intention to action. What needs a conversation or a trial before it goes further?' },
  { title: 'Taking responsibility', text: 'Look at where you have influence. What would a fair and clear decision look like for everyone affected?' },
  { title: 'The wider view', text: 'Step back from the immediate outcome. What has run its course, and what is worth carrying into the next chapter?' }
];

export const TOPICS = {
  general: { name: 'Life & direction', icon: 'compass', question: 'How should I choose between two cities to live in?', prompt: 'What is within your control here, and what are you trying to control that is not?', action: 'Choose one reversible step you can take in the next seven days.' },
  work: { name: 'Work & purpose', icon: 'briefcase', question: 'I want an engineering job and have not applied yet. What should I prepare first?', prompt: 'Which assumption about this opportunity could you test through a conversation or a small experiment?', action: 'Write down one fact you still need, then name the person or source that could help you find it.' },
  relationships: { name: 'Relationships', icon: 'heart', question: 'My partner and I disagreed about our plans. How can I start a conversation?', prompt: 'What do you know from direct conversation, and what are you assuming about the other person?', action: 'Prepare one honest, respectful question you can ask without demanding a particular answer.' },
  projects: { name: 'Ideas & projects', icon: 'sparkles', question: 'I have a product idea and no users yet. What should I validate first?', prompt: 'What is the smallest version of this idea that would teach you something useful?', action: 'Define a small experiment, a time limit, and the signal that would make you continue or adjust.' },
  growth: { name: 'Personal growth', icon: 'sprout', question: 'I have an exam next month and keep forgetting what I study. What should I change?', prompt: 'Which repeated habit is helping you, and which one no longer fits the life you want?', action: 'Choose a manageable practice and a time to check in with yourself, without judging the outcome.' }
};
