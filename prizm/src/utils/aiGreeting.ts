/**
 * Prizm AI's greeting: one unread message on the chat launcher when someone arrives on the site.
 * Opening the chat reads it for the rest of the visit, across reloads and pages. A visit ends once
 * no Prizm tab has been open for GREETING_VISIT_GAP_MS, and the next one gets the greeting again.
 */
export const AI_GREETING_KEY = 'prizm_ai_greeting';
export const GREETING_VISIT_GAP_MS = 5 * 60 * 1000;
/** How often an open tab marks the visit as still going. */
export const GREETING_HEARTBEAT_MS = 60 * 1000;

export const GREETING_TEXT = "Hey, I'm Prizm. Let me know if you need anything.";

/** The stored state: whether this visit's greeting was read, and when a Prizm tab was last open. */
export function readGreetingState(raw: string | null): { read: boolean; seen: number } {
  try {
    const v = raw ? JSON.parse(raw) : null;
    return { read: v?.read === true, seen: Number.isFinite(v?.seen) ? Number(v.seen) : 0 };
  } catch {
    return { read: false, seen: 0 };
  }
}

/** True when the badge should show: this visit hasn't opened the chat yet, or the last visit has ended. */
export function greetingUnread(raw: string | null, now: number): boolean {
  const s = readGreetingState(raw);
  return !s.read || now - s.seen > GREETING_VISIT_GAP_MS;
}

export function writeGreetingState(read: boolean, now: number): string {
  return JSON.stringify({ read, seen: now });
}

const COLOR_PAGES = new Set([
  'color-home', 'explorer', 'harmony', 'pairing', 'catalog', 'daily-color', 'daily-palette', 'quick-create', 'palette-maker', 'eyedropper',
]);

/** Three replies that fit the page the visitor is on. */
export function greetingSuggestions(page: string, activeColor: string): string[] {
  const hex = String(activeColor || '').toUpperCase();
  if (COLOR_PAGES.has(page)) {
    return [`What pairs well with ${hex}?`, `Is ${hex} readable on white and on black?`, 'Make me a palette for a coffee shop'];
  }
  switch (page) {
    case 'contrast':
      return ['What contrast does WCAG AA need?', `Which text color reads best on ${hex}?`, 'Why does my gray text fail?'];
    case 'photo-editor':
    case 'photo-editor-pro':
      return ['How do I warm up a cold photo?', 'Give me settings for a faded film look', 'What does the tone curve do?'];
    case 'gradient-generator':
      return ['Make me a sunset gradient', 'Why do some gradients look muddy in the middle?', `Build a gradient from ${hex}`];
    case 'palette-grader':
    case 'design-preview':
    case 'palette-export':
      return ['How do I grade a palette?', 'Which colour should be my accent?', 'Give me this palette as CSS variables'];
    case 'css-generator':
    case 'developer':
      return ['Give me a dark mode color set in CSS', 'How do I name color tokens?', `Turn ${hex} into a tint scale`];
    case 'pricing':
    case 'credits':
      return ['Which plan is right for me?', 'What do AI credits pay for?', 'What can I do for free?'];
    case 'settings':
      return ['How do I turn on high contrast?', 'What do the color-blind modes do?', 'How do I change my accent color?'];
    case 'saved':
      return ['Make my last palette more accessible', 'How do I share a palette?', 'Make me a palette for a coffee shop'];
    default:
      return ['What can Prizm do?', 'Make me a palette for a coffee shop', 'Which tool should I start with?'];
  }
}
