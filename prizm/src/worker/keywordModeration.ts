/**
 * Gemini AI + Deterministic Fallback Username Keyword Moderation Engine
 *
 * Extracts distinctive handle tokens & compound patterns from suspended/banned usernames
 * (e.g., `ghostrider279` flags `ghostrider` and `combo:ghost+rider`, matching `ghostrider278`
 * and `riderghost279`), while explicitly ignoring common personal names (such as `Maggie`)
 * and generic everyday words so unrelated users are not falsely flagged.
 */

import type { Env } from '../types/prizm.ts';

export const COMMON_NAMES_AND_GENERIC_WORDS: ReadonlySet<string> = new Set([
  // Common given names (explicitly including Maggie and other everyday names)
  'maggie', 'margaret', 'megan', 'alex', 'alexander', 'alexandra', 'sam', 'samuel', 'samantha',
  'chris', 'christopher', 'jordan', 'taylor', 'casey', 'morgan', 'riley', 'jamie', 'sarah',
  'sara', 'emily', 'emma', 'olivia', 'noah', 'liam', 'jacob', 'david', 'john', 'michael',
  'daniel', 'jessica', 'ashley', 'kevin', 'brian', 'rachel', 'hannah', 'chloe', 'grace',
  'sophia', 'ella', 'mia', 'lucas', 'ethan', 'logan', 'mason', 'ryan', 'tyler', 'ben',
  'benjamin', 'max', 'leo', 'kai', 'jack', 'luke', 'kate', 'katie', 'anna', 'lily', 'zoe',
  'maya', 'jake', 'josh', 'joshua', 'matt', 'matthew', 'andrew', 'nick', 'nicholas', 'jason',
  'justin', 'brandon', 'adam', 'eric', 'kyle', 'nathan', 'dylan', 'caleb', 'evan', 'connor',
  'aaron', 'sean', 'ian', 'mark', 'paul', 'peter', 'james', 'robert', 'william', 'thomas',
  'joseph', 'charles', 'george', 'henry', 'edward', 'richard', 'steven', 'scott', 'patrick',
  'eddie', 'billy', 'bobby', 'tommy', 'jenny', 'amy', 'kelly', 'lauren', 'nicole', 'stephanie',
  'rebecca', 'amanda', 'laura', 'maria', 'elena', 'claire', 'alice', 'ruby', 'rose', 'violet',
  'hazel', 'ivy', 'willow', 'sophie', 'charlie', 'owen', 'elijah', 'isaac', 'julia', 'natalie',
  'abigail', 'ava', 'isabella', 'charlotte', 'harper', 'evelyn', 'aria', 'nora', 'layla',
  // Generic everyday / design platform words that must not trigger global false positives
  'the', 'and', 'for', 'with', 'user', 'member', 'guest', 'account', 'official', 'real',
  'its', 'just', 'color', 'colors', 'colour', 'palette', 'palettes', 'design', 'designer',
  'studio', 'art', 'artist', 'creative', 'prizm', 'pixel', 'rgb', 'hex', 'hsl', 'pro', 'plus',
  'free', 'new', 'one', 'two', 'dev', 'code', 'web', 'app', 'mod', 'admin', 'owner', 'test',
  'hello', 'world', 'love', 'star', 'blue', 'red', 'green', 'pink', 'gold', 'teal', 'dark',
  'light', 'neon', 'pastel', 'bright', 'soft',
]);

// Lexicon of frequent compound-handle morphemes to segment glued handles like "ghostrider" -> ["ghost", "rider"]
const HANDLE_MORPHEMES: readonly string[] = [
  'ghost', 'rider', 'shadow', 'hunter', 'phantom', 'venom', 'viper', 'dragon', 'knight',
  'blade', 'storm', 'flame', 'blaze', 'frost', 'cyber', 'glitch', 'rogue', 'ninja',
  'titan', 'wolf', 'hawk', 'raven', 'cobra', 'reaper', 'striker', 'wanderer', 'slayer',
  'king', 'queen', 'lord', 'master', 'craft', 'maker', 'forge', 'spark', 'nova', 'pulse',
  'drift', 'sprint', 'racer', 'sniper', 'ranger', 'scout', 'void', 'echo', 'abyss', 'vortex',
  'crimson', 'scarlet', 'obsidian', 'emerald', 'sapphire', 'amber', 'cobalt', 'violet',
  'silver', 'golden', 'night', 'moon', 'sun', 'star', 'sky', 'ocean', 'shark', 'whale',
  'tiger', 'lion', 'bear', 'fox', 'lynx', 'panther', 'eagle', 'falcon', 'crow', 'snake',
  'gamer', 'player', 'hacker', 'coder', 'pixel', 'glitch', 'turbo', 'hyper', 'ultra', 'mega',
  'alpha', 'omega', 'delta', 'sigma', 'zero', 'null', 'dark', 'black', 'white', 'blood',
  'steel', 'iron', 'thunder', 'lightning', 'flash', 'speed', 'crash', 'burn', 'ice', 'fire',
];

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

function segmentGluedSegment(lowerSegment: string): string[] {
  if (!lowerSegment) return [];
  const results: string[] = [];
  let cursor = 0;

  while (cursor < lowerSegment.length) {
    let matchedWord = '';
    const remaining = lowerSegment.slice(cursor);
    for (const morph of HANDLE_MORPHEMES) {
      if (remaining.startsWith(morph) && morph.length > matchedWord.length) {
        matchedWord = morph;
      }
    }
    if (matchedWord) {
      results.push(matchedWord);
      cursor += matchedWord.length;
      continue;
    }

    // Consume until the next known morpheme boundary or end
    let nextBoundary = lowerSegment.length;
    for (let offset = cursor + 1; offset < lowerSegment.length; offset++) {
      const slice = lowerSegment.slice(offset);
      if (HANDLE_MORPHEMES.some((m) => slice.startsWith(m) && (offset + m.length === lowerSegment.length || slice.length >= 6))) {
        nextBoundary = offset;
        break;
      }
    }
    results.push(lowerSegment.slice(cursor, nextBoundary));
    cursor = nextBoundary;
  }

  return results.filter(Boolean);
}

/**
 * Split a username into lowercase semantic word tokens while stripping digits & separators.
 */
export function tokenizeUsernameHandle(username: string): {
  rawLower: string;
  alphaStem: string;
  tokens: string[];
  filteredTokens: string[];
} {
  const clean = String(username || '').trim().replace(/^@+/, '');
  const rawLower = clean.toLowerCase();
  const alphaStem = rawLower.replace(/[^a-z]/g, '');

  // Split camelCase, underscores, hyphens, digits
  const camelSplit = clean
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_\-0-9]+/g, ' ')
    .trim()
    .toLowerCase();

  const coarseParts = camelSplit.split(/\s+/).filter(Boolean);
  const tokens: string[] = [];
  for (const part of coarseParts) {
    if (COMMON_NAMES_AND_GENERIC_WORDS.has(part)) {
      tokens.push(part);
      continue;
    }
    const subParts = segmentGluedSegment(part);
    if (subParts.length > 1) {
      tokens.push(...subParts);
    } else {
      tokens.push(part);
    }
  }

  const dedupedTokens = Array.from(new Set(tokens));
  const filteredTokens = dedupedTokens.filter(
    (t) => t.length >= 3 && !COMMON_NAMES_AND_GENERIC_WORDS.has(t)
  );

  return {
    rawLower,
    alphaStem,
    tokens: dedupedTokens,
    filteredTokens,
  };
}

/**
 * Deterministically extract safe moderation keywords from a banned/suspended username.
 */
export function extractDeterministicUsernameKeywords(username: string): string[] {
  const { rawLower, filteredTokens } = tokenizeUsernameHandle(username);
  if (!rawLower || COMMON_NAMES_AND_GENERIC_WORDS.has(rawLower.replace(/[0-9_]+/g, ''))) {
    return [];
  }
  if (filteredTokens.length === 0) {
    return [];
  }

  const keywords = new Set<string>();

  // 1. Joined distinctive alpha stem (e.g. "ghostrider" from "ghostrider279" or "maggie_ghostrider279")
  const joinedFiltered = filteredTokens.join('');
  if (joinedFiltered.length >= 5 && !COMMON_NAMES_AND_GENERIC_WORDS.has(joinedFiltered)) {
    keywords.add(joinedFiltered);
  }

  // 2. Order-independent compound pair signatures so "riderghost279" matches "ghostrider279"
  if (filteredTokens.length >= 2) {
    for (let i = 0; i < filteredTokens.length; i++) {
      for (let j = i + 1; j < filteredTokens.length; j++) {
        const pair = [filteredTokens[i], filteredTokens[j]].sort();
        keywords.add(`combo:${pair[0]}+${pair[1]}`);
      }
    }
  } else if (filteredTokens.length === 1 && filteredTokens[0].length >= 6) {
    keywords.add(filteredTokens[0]);
  }

  // 3. Preserve long non-name contiguous coarse parts (e.g. "xshadowwolf" or "darkrider")
  const alphaWithoutTrailingDigits = rawLower.replace(/[0-9]+$/g, '').replace(/[^a-z]/g, '');
  if (
    alphaWithoutTrailingDigits.length >= 6 &&
    !COMMON_NAMES_AND_GENERIC_WORDS.has(alphaWithoutTrailingDigits) &&
    !filteredTokens.every((t) => COMMON_NAMES_AND_GENERIC_WORDS.has(t))
  ) {
    // Strip leading/trailing common first names if combined (e.g. "maggiecolors" -> nothing left)
    let stripped = alphaWithoutTrailingDigits;
    for (const commonWord of COMMON_NAMES_AND_GENERIC_WORDS) {
      if (commonWord.length >= 4 && stripped.startsWith(commonWord)) {
        stripped = stripped.slice(commonWord.length);
      } else if (commonWord.length >= 4 && stripped.endsWith(commonWord)) {
        stripped = stripped.slice(0, stripped.length - commonWord.length);
      }
    }
    if (stripped.length >= 6 && !COMMON_NAMES_AND_GENERIC_WORDS.has(stripped)) {
      keywords.add(stripped);
    }
  }

  return Array.from(keywords).slice(0, 8);
}

/**
 * Filter any AI-proposed keywords against strict name & generic-word exclusions.
 */
export function sanitizeFlaggedKeywordCandidate(rawKeyword: string): string | null {
  const kw = String(rawKeyword || '').trim().toLowerCase();
  if (!kw) return null;
  if (kw.startsWith('combo:')) {
    const parts = kw
      .slice(6)
      .split('+')
      .map((p) => p.replace(/[^a-z]/g, ''))
      .filter((p) => p.length >= 3 && !COMMON_NAMES_AND_GENERIC_WORDS.has(p));
    if (parts.length < 2) return null;
    parts.sort();
    return `combo:${parts[0]}+${parts[1]}`;
  }

  const alpha = kw.replace(/[^a-z0-9]/g, '');
  const alphaOnly = kw.replace(/[^a-z]/g, '');
  if (alphaOnly.length < 5) return null;
  if (COMMON_NAMES_AND_GENERIC_WORDS.has(alphaOnly) || COMMON_NAMES_AND_GENERIC_WORDS.has(alpha)) {
    return null;
  }
  return alphaOnly;
}

/**
 * Use Gemini 3.8 Flash (when GEMINI_API_KEY is configured) + deterministic fallback
 * to extract distinctive non-name moderation keywords from a banned/suspended username.
 */
export async function extractUsernameModerationKeywords(
  username: string,
  env?: Env
): Promise<{
  keywords: string[];
  extractedBy: 'gemini' | 'heuristic';
}> {
  const deterministic = extractDeterministicUsernameKeywords(username);
  const geminiKey = typeof env?.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : '';

  if (!geminiKey || geminiKey === 'placeholder') {
    return { keywords: deterministic, extractedBy: 'heuristic' };
  }

  const prompt = [
    `Analyze the banned/suspended Prizm username "@${username}".`,
    'Extract distinctive non-name handle keywords, word-compound tokens, or base handles that would catch ban evasion variants (for example, if "ghostrider279" is banned, extract "ghostrider" and compound token pairs like "ghost+rider" so "ghostrider278" or "riderghost279" get flagged).',
    'CRITICAL RULE: NEVER extract common real human names (like "Maggie", "Alex", "Sam", "Chris", "Sarah", "David", etc.) or generic single words (like "color", "palette", "studio", "user", "art", "design").',
    'If the username is ONLY a common personal name (and optional numbers/generic words), return an empty keywords array.',
  ].join('\n');

  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiKey,
      },
      body: JSON.stringify({
        model: 'models/gemini-3.8-flash',
        store: false,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              keywords: {
                type: 'array',
                items: { type: 'string' },
              },
              tokenPairs: {
                type: 'array',
                items: {
                  type: 'array',
                  items: { type: 'string' },
                },
              },
            },
            required: ['keywords'],
          },
        },
      }),
    });

    if (res.ok) {
      const payload: any = await res.json();
      const rawText =
        (typeof payload?.output_text === 'string' && payload.output_text) ||
        (Array.isArray(payload?.outputs) &&
          payload.outputs
            .map((o: any) => o?.text || '')
            .filter(Boolean)
            .join('\n')) ||
        '';
      const parsed = JSON.parse(rawText || '{}');
      const collected = new Set<string>(deterministic);

      if (Array.isArray(parsed?.keywords)) {
        for (const k of parsed.keywords) {
          const clean = sanitizeFlaggedKeywordCandidate(String(k));
          if (clean) collected.add(clean);
        }
      }
      if (Array.isArray(parsed?.tokenPairs)) {
        for (const pair of parsed.tokenPairs) {
          if (Array.isArray(pair) && pair.length >= 2) {
            const combo = sanitizeFlaggedKeywordCandidate(`combo:${pair[0]}+${pair[1]}`);
            if (combo) collected.add(combo);
          }
        }
      }

      // If deterministic analysis determined the username was strictly a common name (empty) AND Gemini returned nothing safe, respect empty
      const { filteredTokens } = tokenizeUsernameHandle(username);
      if (filteredTokens.length === 0) {
        return { keywords: [], extractedBy: 'gemini' };
      }

      return {
        keywords: Array.from(collected).slice(0, 10),
        extractedBy: 'gemini',
      };
    }
  } catch {
    // Fall back safely to deterministic keyword extractor
  }

  return { keywords: deterministic, extractedBy: 'heuristic' };
}

/**
 * Check a candidate registration username against stored flagged keywords.
 * Catches exact stem variations (`ghostrider278`), reordered compound tokens (`riderghost279`),
 * substring matches of distinctive non-name stems, and near-edit evasion typos,
 * without ever flagging common names like `Maggie`.
 */
export function matchCandidateUsernameAgainstKeywords(
  candidateUsername: string,
  flaggedRows: Array<{ keyword: string; source_username?: string }>
): string[] {
  const { rawLower, alphaStem, filteredTokens } = tokenizeUsernameHandle(candidateUsername);
  if (!rawLower || !Array.isArray(flaggedRows) || flaggedRows.length === 0) {
    return [];
  }

  // If the candidate handle is purely a common name + numbers, never falsely flag it on its name alone
  if (filteredTokens.length === 0 && COMMON_NAMES_AND_GENERIC_WORDS.has(alphaStem)) {
    return [];
  }

  const candidatePairs = new Set<string>();
  for (let i = 0; i < filteredTokens.length; i++) {
    for (let j = i + 1; j < filteredTokens.length; j++) {
      const sorted = [filteredTokens[i], filteredTokens[j]].sort();
      candidatePairs.add(`combo:${sorted[0]}+${sorted[1]}`);
    }
  }

  const matched = new Set<string>();
  const joinedFiltered = filteredTokens.join('');

  for (const row of flaggedRows) {
    const kw = String(row?.keyword || '').trim().toLowerCase();
    if (!kw) continue;

    if (kw.startsWith('combo:')) {
      if (candidatePairs.has(kw)) {
        matched.add(kw.slice(6));
        continue;
      }
      // Also check if both component words appear anywhere in alphaStem (even reversed, e.g. riderghost279)
      const [partA, partB] = kw.slice(6).split('+');
      if (
        partA &&
        partB &&
        !COMMON_NAMES_AND_GENERIC_WORDS.has(partA) &&
        !COMMON_NAMES_AND_GENERIC_WORDS.has(partB) &&
        alphaStem.includes(partA) &&
        alphaStem.includes(partB)
      ) {
        matched.add(`${partA}+${partB}`);
      }
      continue;
    }

    if (COMMON_NAMES_AND_GENERIC_WORDS.has(kw)) {
      continue;
    }

    if (
      alphaStem === kw ||
      joinedFiltered === kw ||
      (kw.length >= 6 && alphaStem.includes(kw))
    ) {
      matched.add(kw);
      continue;
    }

    // Near-match edit distance check for evasion variations like ghostridr279 / ghostrider278
    if (kw.length >= 7 && Math.abs(joinedFiltered.length - kw.length) <= 2) {
      if (levenshtein(joinedFiltered, kw) <= 2) {
        matched.add(kw);
      }
    }
  }

  return Array.from(matched);
}
