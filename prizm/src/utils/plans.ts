import type { PlanTier, TierEntitlements, ExportFormat } from '../types/prizm.ts';

const FREE_EXPORT_FORMATS = new Set(['png', 'css']);
const PRO_EXPORT_FORMATS = new Set(['scss', 'tailwind', 'json', 'txt', 'bundle']);

export const PLAN_CATALOG = Object.freeze({
  free: Object.freeze({
    id: 'free',
    label: 'Free',
    badge: 'Free',
    priceCents: 0,
    firstMonthPriceCents: 0,
    billingInterval: 'none',
    maxSavedPalettes: 3,
    maxSavedColors: 7,
    dailyAiCredits: 300,
    dailyFreeMoodUses: 3,
    unlimitedMoodUses: false,
    allowProExports: false,
    allowVault: false,
    unlimited: false,
    description: 'Free tier with 3 saved palettes, 7 saved colors, 300 daily AI credits, 3 daily mood generations, and PNG/CSS exports.',
  }),
  premium_monthly: Object.freeze({
    id: 'premium_monthly',
    label: 'Premium Monthly',
    badge: 'Pro Monthly',
    priceCents: 500,
    firstMonthPriceCents: 400,
    billingInterval: 'month',
    maxSavedPalettes: 15,
    maxSavedColors: 50,
    dailyAiCredits: 1000,
    dailyFreeMoodUses: Infinity,
    unlimitedMoodUses: true,
    allowProExports: true,
    allowVault: true,
    unlimited: false,
    description: '$5.00/mo ($4.00 first month — 20% off) with 15 saved palettes, 50 saved colors, 1,000 daily AI credits, unlimited moods, Vault access, and all export formats.',
  }),
  premium_lifetime: Object.freeze({
    id: 'premium_lifetime',
    label: 'Premium Lifetime',
    badge: 'Lifetime',
    priceCents: 4000,
    firstMonthPriceCents: 4000,
    billingInterval: 'one_time',
    maxSavedPalettes: 15,
    maxSavedColors: 50,
    dailyAiCredits: 1000,
    dailyFreeMoodUses: Infinity,
    unlimitedMoodUses: true,
    allowProExports: true,
    allowVault: true,
    unlimited: false,
    description: '$40.00 one-time unlock with 15 saved palettes, 50 saved colors, 1,000 daily AI credits, unlimited moods, Vault access, and all export formats.',
  }),
  owner: Object.freeze({
    id: 'owner',
    label: 'Owner',
    badge: 'Owner',
    priceCents: 0,
    firstMonthPriceCents: 0,
    billingInterval: 'none',
    maxSavedPalettes: Infinity,
    maxSavedColors: Infinity,
    dailyAiCredits: Infinity,
    dailyFreeMoodUses: Infinity,
    unlimitedMoodUses: true,
    allowProExports: true,
    allowVault: true,
    unlimited: true,
    description: 'Owner access with unlimited palettes, colors, AI credits, moods, Vault access, and all export formats.',
  }),
});

function normalizeIdentifier(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function isExpired(expiresAt: string | null | undefined, nowIso: string): boolean {
  if (expiresAt === null || expiresAt === undefined) return false;
  if (typeof expiresAt !== 'string') return true;
  const trimmed = expiresAt.trim();
  if (!trimmed) return false;
  const expiresMs = Date.parse(trimmed);
  if (!Number.isFinite(expiresMs)) return true;
  const parsedNow = Date.parse(nowIso);
  const nowMs = Number.isFinite(parsedNow) ? parsedNow : Date.now();
  return expiresMs <= nowMs;
}

/**
 * Resolve the effective subscription tier for a user row and Worker environment.
 * Owner credentials override stored plan tiers and expiration dates.
 */
export function resolveEffectiveTier(
  userRow: any,
  env: any = {},
  nowIso: string = new Date().toISOString()
): PlanTier {
  if (!userRow || typeof userRow !== 'object' || Array.isArray(userRow)) return 'free';

  if (userRow.plan_tier === 'owner') return 'owner';

  const safeEnv = env && typeof env === 'object' ? env : {};
  const ownerEmail = normalizeIdentifier(safeEnv.OWNER_EMAIL);
  const userEmail = normalizeIdentifier(userRow.email);
  if (ownerEmail && userEmail && ownerEmail === userEmail) return 'owner';

  const ownerUsername = normalizeIdentifier(safeEnv.OWNER_USERNAME);
  const userUsername = normalizeIdentifier(userRow.username);
  if (ownerUsername && userUsername && ownerUsername === userUsername) return 'owner';

  if (userRow.plan_tier === 'premium_lifetime') return 'premium_lifetime';
  if (userRow.plan_tier === 'premium_monthly') {
    return isExpired(userRow.premium_expires_at, nowIso) ? 'free' : 'premium_monthly';
  }

  return 'free';
}

/**
 * Return exact entitlement quotas for a resolved tier, safely falling back to 'free'.
 */
export function getTierEntitlements(tier?: string | PlanTier): {
  tier: PlanTier;
  label: string;
  maxSavedPalettes: number;
  maxSavedColors: number;
  dailyAiCredits: number;
  dailyFreeMoodUses: number;
  unlimitedMoodUses: boolean;
  allowProExports: boolean;
  allowVault: boolean;
  unlimited: boolean;
} {
  const plan =
    typeof tier === 'string' && Object.prototype.hasOwnProperty.call(PLAN_CATALOG, tier)
      ? (PLAN_CATALOG as Record<string, any>)[tier]
      : PLAN_CATALOG.free;

  return {
    tier: plan.id as PlanTier,
    label: plan.label,
    maxSavedPalettes: plan.maxSavedPalettes,
    maxSavedColors: plan.maxSavedColors,
    dailyAiCredits: plan.dailyAiCredits,
    dailyFreeMoodUses: plan.dailyFreeMoodUses,
    unlimitedMoodUses: plan.unlimitedMoodUses,
    allowProExports: plan.allowProExports,
    allowVault: plan.allowVault,
    unlimited: plan.unlimited,
  };
}

/**
 * Determine whether the given tier permits exporting in the requested format.
 */
export function canUseExportFormat(tier: string | PlanTier, format: string | ExportFormat): boolean {
  const normalized = typeof format === 'string' ? format.trim().toLowerCase() : '';
  if (!normalized) return false;
  if (FREE_EXPORT_FORMATS.has(normalized)) return true;
  if (PRO_EXPORT_FORMATS.has(normalized)) {
    return Boolean(getTierEntitlements(tier).allowProExports);
  }
  return false;
}
