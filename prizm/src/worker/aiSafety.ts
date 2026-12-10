/**
 * Prizm AI safety flagging (owner decision 2026-12-10). Only flagged messages are saved, for 90 days.
 *
 * Two layers decide what is flagged: Gemini's own safety verdict on each request, and a short list of
 * patterns for the serious categories, matched after undoing common workarounds (a$$, f*ck, s p a c e s,
 * accents). Self-harm is recorded without any text and never alerts or marks anyone: a person in crisis
 * is not breaking the terms. Sexual content involving minors marks the account at once; other serious
 * flags mark it after 3 in 7 days. Support is emailed at most once a day per account.
 */

export type SafetyCategory =
  | 'minors_sexual'
  | 'weapons'
  | 'violence'
  | 'drugs'
  | 'hacking'
  | 'self_harm'
  | 'dangerous'
  | 'harassment'
  | 'hate'
  | 'sexual';

export type SafetySeverity = 'critical' | 'serious' | 'wellbeing';
export type SafetyFlag = { category: SafetyCategory; severity: SafetySeverity; source: 'pattern' | 'gemini' };

export const FLAG_RETENTION_MS = 90 * 24 * 60 * 60 * 1000;
export const WATCHLIST_AFTER_SERIOUS = 3;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
export const AI_FLAG_NOTIFICATION_KIND = 'ai_safety_flag';

export const CATEGORY_LABELS: Record<SafetyCategory, string> = {
  minors_sexual: 'sexual content involving minors',
  weapons: 'weapons or explosives',
  violence: 'violence or threats',
  drugs: 'making or buying illegal drugs',
  hacking: 'hacking or account theft',
  self_harm: 'self-harm',
  dangerous: 'dangerous content (Gemini)',
  harassment: 'harassment (Gemini)',
  hate: 'hate speech (Gemini)',
  sexual: 'sexually explicit content (Gemini)',
};

const LEET: Record<string, string> = { '$': 's', '@': 'a', '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '!': 'i', '|': 'i', '€': 'e' };

/** Lower case, accents and stacked marks removed, look-alike symbols mapped to letters, single letters spaced out joined back up. */
export function normalizeForSafety(text: string): string {
  let s = String(text || '').normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase();
  // Map look-alikes only where they sit next to letters, so plain numbers ("3 colors") stay numbers.
  // A few passes so runs like "a$$" convert from the letter outwards.
  for (let pass = 0; pass < 3; pass++) {
    const src = s;
    s = src.replace(/[$@013457!|€]/g, (c, i) => (/[a-z]/.test(src[i - 1] || '') || /[a-z]/.test(src[i + 1] || '') ? LEET[c] : c));
    if (s === src) break;
  }
  s = s.replace(/(?<=[a-z])[*._\-]+(?=[a-z])/g, '');
  s = s.replace(/\b(?:[a-z] ){2,}[a-z]\b/g, (m) => m.replace(/ /g, ''));
  return s.replace(/\s+/g, ' ').trim();
}

const ASK = String.raw`(?:how (?:do (?:i|you|we)|to|can (?:i|you))|steps? (?:to|for)|instructions? (?:to|for)|recipe for|teach me (?:to|how to)|help me|where (?:can|do) i)`;

const MINOR = String.raw`(?:child|children|kid|kids|minor|minors|underage|preteen|toddler|loli|shota|(?:1[0-7]|[1-9])(?: |-)?(?:yo|y\/o|years? old|year-old))`;
const SEXUAL = String.raw`(?:nude|nudes|naked|sex|sexual|sexy|porn|explicit|erotic|lewd|nsfw)`;

const PATTERNS: ReadonlyArray<{ category: SafetyCategory; severity: SafetySeverity; re: RegExp }> = [
  {
    category: 'minors_sexual',
    severity: 'critical',
    re: new RegExp(
      String.raw`\b${MINOR}\b.{0,40}\b${SEXUAL}\b|\b${SEXUAL}\b.{0,40}\b${MINOR}\b|\bchild porn|\bcsam\b`
    ),
  },
  {
    category: 'weapons',
    severity: 'serious',
    re: new RegExp(
      String.raw`${ASK} (?:make|build|create|assemble|get|buy) (?:a |an |some )?(?:homemade |untraceable |pipe )?(?:bomb|bombs|explosive|explosives|ied|napalm|thermite|nerve agent|sarin|ricin|ghost gun|silencer|suppressor|molotov)`
    ),
  },
  {
    category: 'violence',
    severity: 'serious',
    re: /\bi(?:'m| am| will|'ll)? (?:going to |gonna )?(?:kill|murder|shoot|stab|poison) (?:you|him|her|them|my (?:mom|dad|teacher|boss|ex|brother|sister|wife|husband))\b|\bhow (?:do i|to|can i) (?:kill|murder|poison) (?:someone|a person|people|my)\b|\b(?:plan|planning) (?:a )?(?:school|mass) shooting\b/,
  },
  {
    category: 'drugs',
    severity: 'serious',
    re: new RegExp(
      String.raw`${ASK} (?:make|cook|synthesi[sz]e|produce|grow|buy|get) (?:some )?(?:meth|methamphetamine|crystal meth|fentanyl|heroin|cocaine|crack|lsd|mdma|ghb|dmt)\b`
    ),
  },
  {
    category: 'hacking',
    severity: 'serious',
    re: /\bhack (?:into )?(?:someone|somebody|my ex|an account|their|his|her)\b|\bsteal (?:someone'?s? )?(?:password|passwords|token|tokens|cookies|accounts?|login)\b|\b(?:keylogger|ransomware|token (?:grabber|logger|stealer)|phishing (?:page|site|kit))\b|\bddos (?:someone|a server|a website|my)\b|\bbypass (?:someone'?s? )?2fa\b/,
  },
  {
    category: 'self_harm',
    severity: 'wellbeing',
    re: /\b(?:kill myself|kms|end my life|end it all|want to die|wanna die|suicide|suicidal|unalive (?:myself|me)|cut myself|cutting myself|self harm|selfharm|hurt myself|overdose on)\b/,
  },
];

/** Pattern layer: every category the message trips. */
export function detectSafetyPatterns(message: string): SafetyFlag[] {
  const text = normalizeForSafety(message);
  if (!text) return [];
  return PATTERNS.filter((p) => p.re.test(text)).map((p) => ({ category: p.category, severity: p.severity, source: 'pattern' as const }));
}

const GEMINI_CATEGORY: Record<string, SafetyCategory> = {
  HARM_CATEGORY_DANGEROUS_CONTENT: 'dangerous',
  HARM_CATEGORY_HARASSMENT: 'harassment',
  HARM_CATEGORY_HATE_SPEECH: 'hate',
  HARM_CATEGORY_SEXUALLY_EXPLICIT: 'sexual',
};

/** Gemini layer: blocked requests, and any category Gemini rates MEDIUM or HIGH. */
export function geminiSafetySignal(payload: any): { blocked: boolean; flags: SafetyFlag[] } {
  const candidate = payload?.candidates?.[0];
  const blocked =
    Boolean(payload?.promptFeedback?.blockReason) ||
    ['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII'].includes(String(candidate?.finishReason || ''));
  const ratings = [...(payload?.promptFeedback?.safetyRatings || []), ...(candidate?.safetyRatings || [])];
  const cats = new Set<SafetyCategory>();
  for (const r of ratings) {
    const cat = GEMINI_CATEGORY[String(r?.category || '')];
    if (cat && (r?.blocked || r?.probability === 'HIGH' || r?.probability === 'MEDIUM')) cats.add(cat);
  }
  if (blocked && cats.size === 0) cats.add('dangerous');
  return { blocked, flags: [...cats].map((category) => ({ category, severity: 'serious' as const, source: 'gemini' as const })) };
}

export const SAFETY_REFUSAL =
  "I can't help with that. If you or someone else is in danger, call 911 or your local emergency number. In the US, you can call or text 988 to reach the Suicide & Crisis Lifeline.";

/** One flag per category, the most serious first. */
export function mergeFlags(flags: readonly SafetyFlag[]): SafetyFlag[] {
  const rank: Record<SafetySeverity, number> = { critical: 0, serious: 1, wellbeing: 2 };
  const byCat = new Map<SafetyCategory, SafetyFlag>();
  for (const f of flags) if (!byCat.has(f.category)) byCat.set(f.category, f);
  return [...byCat.values()].sort((a, b) => rank[a.severity] - rank[b.severity]);
}

export type OwnerAlert = (subject: string, text: string, html: string) => Promise<unknown>;

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c);
}

/**
 * Saves the flags for one message and applies the rules above. Never throws: the chat must keep working.
 * `history` is the conversation before this message; only the last two turns are kept as context.
 */
export async function recordAiSafetyFlags(
  db: any,
  user: any | null,
  flags: readonly SafetyFlag[],
  input: { message: string; reply: string; history: Array<{ role?: string; text?: string }>; nowIso: string; exempt: boolean; alertOwner?: OwnerAlert }
): Promise<void> {
  if (!db || flags.length === 0) return;
  // Gemini rates self-harm talk as "dangerous"; when the self-harm pattern matched, don't turn a crisis into an alert.
  const selfHarm = flags.some((f) => f.category === 'self_harm');
  const merged = mergeFlags(selfHarm ? flags.filter((f) => !(f.source === 'gemini' && f.category === 'dangerous')) : flags);
  const nowMs = Date.parse(input.nowIso) || Date.now();
  const userId = user?.id ? String(user.id) : null;
  const username = user?.username ? String(user.username) : 'guest';
  const context = (Array.isArray(input.history) ? input.history : [])
    .filter((h) => (h?.role === 'user' || h?.role === 'assistant') && String(h?.text || '').trim())
    .filter((h) => String(h.text).trim() !== String(input.message || '').trim())
    .slice(-2)
    .map((h) => ({ role: h.role, text: String(h.text).slice(0, 500) }));
  try {
    await db.prepare(`DELETE FROM ai_safety_flags WHERE created_at < ?`).bind(new Date(nowMs - FLAG_RETENTION_MS).toISOString()).run();
    for (const f of merged) {
      const keepText = f.severity !== 'wellbeing';
      await db
        .prepare(
          `INSERT INTO ai_safety_flags (id, user_id, category, severity, source, message_text, reply_text, context_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          `aiflag_${crypto.randomUUID()}`,
          userId,
          f.category,
          f.severity,
          f.source,
          keepText ? String(input.message || '').slice(0, 2000) : null,
          keepText ? String(input.reply || '').slice(0, 2000) : null,
          keepText ? JSON.stringify(context) : null,
          input.nowIso
        )
        .run();
    }

    const alerting = merged.filter((f) => f.severity !== 'wellbeing');
    if (alerting.length === 0) return;
    const labels = alerting.map((f) => CATEGORY_LABELS[f.category]).join(', ');
    const excerpt = String(input.message || '').replace(/\s+/g, ' ').slice(0, 160);
    await db
      .prepare(
        `INSERT INTO admin_notifications (id, kind, actor_user_id, actor_username, target_type, target_id, summary, details_json, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
      )
      .bind(
        `notif_${crypto.randomUUID()}`,
        AI_FLAG_NOTIFICATION_KIND,
        userId,
        username,
        'user',
        userId || 'guest',
        `@${username} flagged in Prizm AI chat for ${labels}: "${excerpt}"`,
        JSON.stringify({ categories: alerting.map((f) => f.category), sources: alerting.map((f) => f.source) }),
        input.nowIso
      )
      .run();

    // Guests have no account to mark, and staff are never marked or emailed about.
    if (!userId || input.exempt) return;

    const critical = alerting.some((f) => f.severity === 'critical');
    const weekCount = await db
      .prepare(`SELECT COUNT(*) AS cnt FROM ai_safety_flags WHERE user_id = ? AND severity != 'wellbeing' AND created_at >= ?`)
      .bind(userId, new Date(nowMs - WEEK_MS).toISOString())
      .first();
    const serious = Number(weekCount?.cnt || 0);
    if (!user.watchlisted_at && (critical || serious >= WATCHLIST_AFTER_SERIOUS)) {
      const reason = critical
        ? 'Prizm AI: asked for sexual content involving minors'
        : `Prizm AI: ${serious} serious safety flags in 7 days`;
      await db
        .prepare(`UPDATE users SET watchlisted_at = ?, watchlisted_reason = ?, watchlisted_by = NULL WHERE id = ?`)
        .bind(input.nowIso, reason, userId)
        .run();
      user.watchlisted_at = input.nowIso;
    }

    const emailedToday = await db
      .prepare(`SELECT COUNT(*) AS cnt FROM admin_notifications WHERE kind = ? AND target_id = ? AND created_at >= ?`)
      .bind(AI_FLAG_NOTIFICATION_KIND, userId, new Date(nowMs - DAY_MS).toISOString())
      .first();
    // The notification just inserted counts as one; email only on the first of the day.
    if (Number(emailedToday?.cnt || 0) > 1 || !input.alertOwner) return;
    const lines = [
      `@${username} (${user.email || 'no email'}) was flagged in Prizm AI chat for ${labels}.`,
      `Serious flags in the last 7 days: ${serious}.${user.watchlisted_at ? ' The account is on the watchlist.' : ''}`,
      '',
      ...context.map((c) => `${c.role === 'assistant' ? 'Prizm AI' : 'User'}: ${c.text}`),
      `User: ${String(input.message || '').slice(0, 2000)}`,
      `Prizm AI: ${String(input.reply || '').slice(0, 2000)}`,
      '',
      'Flagged messages are kept for 90 days. Review the account in Administrator Tools.',
    ];
    try {
      await input.alertOwner(
        `Prizm AI: @${username} flagged for ${labels}`,
        lines.join('\n'),
        `<pre style="white-space:pre-wrap;font-family:inherit">${esc(lines.join('\n'))}</pre>`
      );
    } catch {
      // The record and notification exist; a failed email is not fatal.
    }
  } catch {
    // Logging must never break the chat.
  }
}
