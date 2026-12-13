import type {
  AdminPermissionKey,
  AdminPermissionsMap,
  AdminRole,
  BillingInterval,
  CustomBadgeId,
  ExportFormat,
  PlanTier,
  PrizmProduct,
  ProductAccess,
  TierEntitlements,
  TierGroup,
  UserAssignedBadge,
} from '../types/prizm.ts';

export const PERMANENT_OWNER_USERNAME = 'ghostrider279';
export const DEFAULT_ADMIN_USERNAME = 'genai';

export const ADMIN_PERMISSION_KEYS: readonly AdminPermissionKey[] = [
  'analytics',
  'tables',
  'moderate_posts',
  'moderate_users',
  'daily_color',
  'announcements',
  'manage_badges',
  'manage_admins',
  'site_controls',
];

// Free: the basics plus the social images and wallpapers (Palette Maker's export dialog gives those away too).
const FREE_EXPORT_FORMATS = new Set(['png', 'css', 'svg', 'social', 'story', 'wallpaper', 'desktop']);
// Every other format belongs to one product: print files and design-app palettes to Design, code and tokens to Developer.
const DESIGN_EXPORT_FORMATS = new Set(['pdf', 'eps', 'html', 'ase', 'aco', 'sketch', 'procreate', 'gpl', 'paintnet', 'jascpal', 'soc', 'corel']);
const DEVELOPER_EXPORT_FORMATS = new Set(['scss', 'less', 'stylus', 'tailwind', 'tailwind3', 'cssinjs', 'cssmodules', 'json', 'txt', 'styledictionary', 'tokensstudio', 'plainjson', 'csv', 'android', 'compose', 'swiftui', 'flutter', 'bundle']);
// Old Plus included these code formats; Plus and Premium customers keep them (grandfathered).
const LEGACY_PLUS_EXPORT_FORMATS = new Set(['scss', 'less', 'stylus', 'tailwind', 'tailwind3', 'cssinjs', 'cssmodules']);

/** The product that unlocks an export format, or null when it's free. */
export function exportFormatProduct(format: string): 'design' | 'developer' | null {
  const id = format.trim().toLowerCase();
  if (FREE_EXPORT_FORMATS.has(id)) return null;
  return DESIGN_EXPORT_FORMATS.has(id) ? 'design' : 'developer';
}

export const PRODUCTS: readonly PrizmProduct[] = ['color', 'design', 'developer'];
export const PRODUCT_LABELS: Record<PrizmProduct, string> = { color: 'Color', design: 'Design', developer: 'Developer' };

// Shared limits (owner, 2026-12-12): any one product plan raises them, All of Prizm raises them most.
export const PRODUCT_LIMITS = {
  free: { palettes: 10, colors: 25, aiCredits: 300 },
  some: { palettes: 100, colors: 250, aiCredits: 1500 },
  all: { palettes: 250, colors: 1000, aiCredits: 3000 },
};

const RECURRING_TIERS = new Set<string>([
  'plus_monthly',
  'plus_yearly',
  'pro_monthly',
  'pro_yearly',
  'premium_monthly',
  'color_monthly',
  'color_yearly',
  'design_monthly',
  'design_yearly',
  'developer_monthly',
  'developer_yearly',
  'color_design_monthly',
  'color_design_yearly',
  'all_monthly',
  'all_yearly',
]);

/** The plans sold today: one subscription per account, covering one product, Color + Design, or all three. */
export const PRODUCT_PLAN_IDS: readonly PlanTier[] = [
  'color_monthly',
  'color_yearly',
  'design_monthly',
  'design_yearly',
  'developer_monthly',
  'developer_yearly',
  'color_design_monthly',
  'color_design_yearly',
  'all_monthly',
  'all_yearly',
];

const LIFETIME_TIERS = new Set<string>([
  'plus_lifetime',
  'pro_lifetime',
  'premium_lifetime',
]);

export interface PlanDefinition {
  id: PlanTier;
  tierGroup: TierGroup;
  label: string;
  badge: string;
  stripeProductId: string | null;
  stripePriceId: string | null;
  stripeCouponId: string | null;
  priceCents: number;
  firstMonthPriceCents: number;
  effectiveMonthlyCents: number;
  baselineAnnualCents: number;
  annualSavingsCents: number;
  discountPercent: number;
  breakEvenMonths: number | null;
  billingInterval: BillingInterval;
  maxSavedPalettes: number;
  maxSavedColors: number;
  dailyAiCredits: number;
  dailyFreeMoodUses: number;
  unlimitedMoodUses: boolean;
  allowProExports: boolean;
  allowFullBundleExports: boolean;
  allowVault: boolean;
  allowDeveloperPortal: boolean;
  unlimited: boolean;
  description: string;
  /** Products this plan includes. Legacy Plus maps to Color + Design; Pro and Premium to all three (grandfathered). */
  products: readonly PrizmProduct[];
  legacyPlusFormats?: boolean;
}

// A plan sold today. Stripe prices are made at checkout from priceCents (no Price ids to keep in sync).
function productPlan(id: PlanTier, name: string, products: PrizmProduct[], interval: 'month' | 'year', priceCents: number, monthlyCents: number): PlanDefinition {
  const all = products.length === 3;
  const limits = all ? PRODUCT_LIMITS.all : PRODUCT_LIMITS.some;
  const yearly = interval === 'year';
  return Object.freeze({
    id,
    tierGroup: (all ? 'pro' : 'plus') as TierGroup,
    label: `${name} ${yearly ? 'Yearly' : 'Monthly'}`,
    badge: name,
    stripeProductId: null,
    stripePriceId: null,
    stripeCouponId: null,
    priceCents,
    firstMonthPriceCents: priceCents,
    effectiveMonthlyCents: yearly ? Math.round(priceCents / 12) : priceCents,
    baselineAnnualCents: monthlyCents * 12,
    annualSavingsCents: yearly ? monthlyCents * 12 - priceCents : 0,
    discountPercent: 0,
    breakEvenMonths: null,
    billingInterval: interval as BillingInterval,
    maxSavedPalettes: limits.palettes,
    maxSavedColors: limits.colors,
    dailyAiCredits: limits.aiCredits,
    dailyFreeMoodUses: 3,
    unlimitedMoodUses: all,
    allowProExports: true,
    allowFullBundleExports: products.includes('developer'),
    allowVault: true,
    allowDeveloperPortal: products.includes('developer'),
    unlimited: false,
    description: `${name}: ${products.map((p) => PRODUCT_LABELS[p]).join(', ')}.`,
    products,
  });
}

export const PLAN_CATALOG: Readonly<Record<PlanTier, Readonly<PlanDefinition>>> = Object.freeze({
  free: Object.freeze({
    id: 'free' as PlanTier,
    tierGroup: 'free' as TierGroup,
    label: 'Free',
    badge: 'Free',
    stripeProductId: null,
    stripePriceId: null,
    stripeCouponId: null,
    priceCents: 0,
    firstMonthPriceCents: 0,
    effectiveMonthlyCents: 0,
    baselineAnnualCents: 0,
    annualSavingsCents: 0,
    discountPercent: 0,
    breakEvenMonths: null,
    billingInterval: 'none' as BillingInterval,
    maxSavedPalettes: 10,
    maxSavedColors: 25,
    dailyAiCredits: 300,
    dailyFreeMoodUses: 3,
    unlimitedMoodUses: false,
    allowProExports: false,
    allowFullBundleExports: false,
    allowVault: false,
    allowDeveloperPortal: false,
    unlimited: false,
    description:
      'Free tier with 10 saved palettes, 25 saved colors, 300 daily AI credits, 3 daily mood generations, and PNG/CSS exports.',
    products: [] as PrizmProduct[],
  }),
  plus_monthly: Object.freeze({
    id: 'plus_monthly' as PlanTier,
    tierGroup: 'plus' as TierGroup,
    label: 'Prizm Plus Monthly',
    badge: 'Plus',
    stripeProductId: 'prod_VchN8fyuda4t7M',
    stripePriceId: 'price_1UbRzAPLEC1hgHe1oNmyMP2b',
    stripeCouponId: 'PRIZM_PLUS_FIRST_MONTH_20',
    priceCents: 500,
    firstMonthPriceCents: 400,
    effectiveMonthlyCents: 500,
    baselineAnnualCents: 6000,
    annualSavingsCents: 0,
    discountPercent: 20,
    breakEvenMonths: null,
    billingInterval: 'month' as BillingInterval,
    maxSavedPalettes: 15,
    maxSavedColors: 50,
    dailyAiCredits: 1000,
    dailyFreeMoodUses: 10,
    unlimitedMoodUses: false,
    allowProExports: true,
    allowFullBundleExports: false,
    allowVault: true,
    allowDeveloperPortal: false,
    unlimited: false,
    description:
      '$5.00/mo ($4.00 first month — 20% off) with 15 saved palettes, 50 saved colors, 1,000 daily AI credits, 10 daily moods, Sass, Less, Stylus, Tailwind and CSS-in-JS exports plus Adobe, Sketch, Procreate and PDF swatch files, and Gold Crown badge.',
    products: ['color', 'design'] as PrizmProduct[],
    legacyPlusFormats: true,
  }),
  plus_yearly: Object.freeze({
    id: 'plus_yearly' as PlanTier,
    tierGroup: 'plus' as TierGroup,
    label: 'Prizm Plus Yearly',
    badge: 'Plus',
    stripeProductId: 'prod_VchbcIrqfKw9DY',
    stripePriceId: 'price_1UbVrXPLEC1hgHe1nEYCSVPe',
    stripeCouponId: null,
    priceCents: 4500,
    firstMonthPriceCents: 4500,
    effectiveMonthlyCents: 375,
    baselineAnnualCents: 6000,
    annualSavingsCents: 1500,
    discountPercent: 25,
    breakEvenMonths: null,
    billingInterval: 'year' as BillingInterval,
    maxSavedPalettes: 15,
    maxSavedColors: 50,
    dailyAiCredits: 1000,
    dailyFreeMoodUses: 10,
    unlimitedMoodUses: false,
    allowProExports: true,
    allowFullBundleExports: false,
    allowVault: true,
    allowDeveloperPortal: false,
    unlimited: false,
    description:
      '$45.00/yr ($3.75/mo effective — 25% off, save $15/yr) with 15 saved palettes, 50 saved colors, 1,000 daily AI credits, 10 daily moods, Sass, Less, Stylus, Tailwind and CSS-in-JS exports plus Adobe, Sketch, Procreate and PDF swatch files, and Gold Crown badge.',
    products: ['color', 'design'] as PrizmProduct[],
    legacyPlusFormats: true,
  }),
  plus_lifetime: Object.freeze({
    id: 'plus_lifetime' as PlanTier,
    tierGroup: 'plus' as TierGroup,
    label: 'Prizm Plus Lifetime',
    badge: 'Plus Lifetime',
    stripeProductId: 'prod_VchYzj8El7NVCZ',
    stripePriceId: 'price_1UbS9GPLEC1hgHe1N0OOU91Z',
    stripeCouponId: null,
    priceCents: 7000,
    firstMonthPriceCents: 7000,
    effectiveMonthlyCents: 0,
    baselineAnnualCents: 6000,
    annualSavingsCents: 6000,
    discountPercent: 0,
    breakEvenMonths: 14,
    billingInterval: 'one_time' as BillingInterval,
    maxSavedPalettes: 15,
    maxSavedColors: 50,
    dailyAiCredits: 1000,
    dailyFreeMoodUses: 10,
    unlimitedMoodUses: false,
    allowProExports: true,
    allowFullBundleExports: false,
    allowVault: true,
    allowDeveloperPortal: false,
    unlimited: false,
    description:
      '$70.00 one-time unlock (pays for itself in 14 months) with 15 saved palettes, 50 saved colors, 1,000 daily AI credits, 10 daily moods, Sass, Less, Stylus, Tailwind and CSS-in-JS exports plus Adobe, Sketch, Procreate and PDF swatch files, and Gold Crown badge.',
    products: ['color', 'design'] as PrizmProduct[],
    legacyPlusFormats: true,
  }),
  pro_monthly: Object.freeze({
    id: 'pro_monthly' as PlanTier,
    tierGroup: 'pro' as TierGroup,
    label: 'Prizm Pro Monthly',
    badge: 'Pro',
    stripeProductId: 'prod_VchZYEMGm5aFfO',
    stripePriceId: 'price_1UbS9zPLEC1hgHe15YCNL1Pm',
    stripeCouponId: 'PRIZM_PRO_FIRST_MONTH_40',
    priceCents: 1000,
    firstMonthPriceCents: 600,
    effectiveMonthlyCents: 1000,
    baselineAnnualCents: 12000,
    annualSavingsCents: 0,
    discountPercent: 40,
    breakEvenMonths: null,
    billingInterval: 'month' as BillingInterval,
    maxSavedPalettes: 50,
    maxSavedColors: 200,
    dailyAiCredits: 3000,
    dailyFreeMoodUses: Infinity,
    unlimitedMoodUses: true,
    allowProExports: true,
    allowFullBundleExports: true,
    allowVault: true,
    allowDeveloperPortal: true,
    unlimited: false,
    description:
      '$10.00/mo ($6.00 first month — 40% off) with 50 saved palettes, 200 saved colors, 3,000 daily AI credits, unlimited moods, all exports (every code format, design token JSON, swatch files and the full bundle), Developer Tools, and Gold Crown badge.',
    products: ['color', 'design', 'developer'] as PrizmProduct[],
  }),
  pro_yearly: Object.freeze({
    id: 'pro_yearly' as PlanTier,
    tierGroup: 'pro' as TierGroup,
    label: 'Prizm Pro Yearly',
    badge: 'Pro',
    stripeProductId: 'prod_Vchcv6ORfZu6Ih',
    stripePriceId: 'price_1UbSD8PLEC1hgHe1OQwHEhj8',
    stripeCouponId: null,
    priceCents: 9900,
    firstMonthPriceCents: 9900,
    effectiveMonthlyCents: 825,
    baselineAnnualCents: 12000,
    annualSavingsCents: 2100,
    discountPercent: 17.5,
    breakEvenMonths: null,
    billingInterval: 'year' as BillingInterval,
    maxSavedPalettes: 50,
    maxSavedColors: 200,
    dailyAiCredits: 3000,
    dailyFreeMoodUses: Infinity,
    unlimitedMoodUses: true,
    allowProExports: true,
    allowFullBundleExports: true,
    allowVault: true,
    allowDeveloperPortal: true,
    unlimited: false,
    description:
      '$99.00/yr ($8.25/mo effective — 17.5% off, save $21/yr) with 50 saved palettes, 200 saved colors, 3,000 daily AI credits, unlimited moods, all exports, Developer Tools, and Gold Crown badge.',
    products: ['color', 'design', 'developer'] as PrizmProduct[],
  }),
  pro_lifetime: Object.freeze({
    id: 'pro_lifetime' as PlanTier,
    tierGroup: 'pro' as TierGroup,
    label: 'Prizm Pro Lifetime',
    badge: 'Lifetime Pro',
    stripeProductId: 'prod_VchaJxM3A61Alr',
    stripePriceId: 'price_1UbSBVPLEC1hgHe1tyi7Hb5p',
    stripeCouponId: null,
    priceCents: 14000,
    firstMonthPriceCents: 14000,
    effectiveMonthlyCents: 0,
    baselineAnnualCents: 12000,
    annualSavingsCents: 12000,
    discountPercent: 0,
    breakEvenMonths: 14,
    billingInterval: 'one_time' as BillingInterval,
    maxSavedPalettes: 50,
    maxSavedColors: 200,
    dailyAiCredits: 3000,
    dailyFreeMoodUses: Infinity,
    unlimitedMoodUses: true,
    allowProExports: true,
    allowFullBundleExports: true,
    allowVault: true,
    allowDeveloperPortal: true,
    unlimited: false,
    description:
      '$140.00 one-time unlock (pays for itself in 14 months) with 50 saved palettes, 200 saved colors, 3,000 daily AI credits, unlimited moods, all exports, Developer Tools, and Gold Crown badge.',
    products: ['color', 'design', 'developer'] as PrizmProduct[],
  }),
  premium_monthly: Object.freeze({
    id: 'premium_monthly' as PlanTier,
    tierGroup: 'pro' as TierGroup,
    label: 'Premium Monthly',
    badge: 'Pro Monthly',
    stripeProductId: 'prod_VchN8fyuda4t7M',
    stripePriceId: 'price_1UbRzAPLEC1hgHe1oNmyMP2b',
    stripeCouponId: 'PRIZM_PLUS_FIRST_MONTH_20',
    priceCents: 500,
    firstMonthPriceCents: 400,
    effectiveMonthlyCents: 500,
    baselineAnnualCents: 6000,
    annualSavingsCents: 0,
    discountPercent: 20,
    breakEvenMonths: null,
    billingInterval: 'month' as BillingInterval,
    maxSavedPalettes: 15,
    maxSavedColors: 50,
    dailyAiCredits: 1000,
    dailyFreeMoodUses: Infinity,
    unlimitedMoodUses: true,
    allowProExports: true,
    allowFullBundleExports: true,
    allowVault: true,
    allowDeveloperPortal: true,
    unlimited: false,
    description:
      '$5.00/mo ($4.00 first month — 20% off) with 15 saved palettes, 50 saved colors, 1,000 daily AI credits, unlimited moods, Vault access, and all export formats.',
    products: ['color', 'design', 'developer'] as PrizmProduct[],
  }),
  premium_lifetime: Object.freeze({
    id: 'premium_lifetime' as PlanTier,
    tierGroup: 'pro' as TierGroup,
    label: 'Premium Lifetime',
    badge: 'Lifetime',
    stripeProductId: 'prod_VchYzj8El7NVCZ',
    stripePriceId: 'price_1UbS9GPLEC1hgHe1N0OOU91Z',
    stripeCouponId: null,
    priceCents: 4000,
    firstMonthPriceCents: 4000,
    effectiveMonthlyCents: 0,
    baselineAnnualCents: 6000,
    annualSavingsCents: 6000,
    discountPercent: 0,
    breakEvenMonths: 14,
    billingInterval: 'one_time' as BillingInterval,
    maxSavedPalettes: 15,
    maxSavedColors: 50,
    dailyAiCredits: 1000,
    dailyFreeMoodUses: Infinity,
    unlimitedMoodUses: true,
    allowProExports: true,
    allowFullBundleExports: true,
    allowVault: true,
    allowDeveloperPortal: true,
    unlimited: false,
    description:
      '$40.00 one-time unlock with 15 saved palettes, 50 saved colors, 1,000 daily AI credits, unlimited moods, Vault access, and all export formats.',
    products: ['color', 'design', 'developer'] as PrizmProduct[],
  }),
  color_monthly: productPlan('color_monthly', 'Color', ['color'], 'month', 499, 499),
  color_yearly: productPlan('color_yearly', 'Color', ['color'], 'year', 4999, 499),
  design_monthly: productPlan('design_monthly', 'Design', ['design'], 'month', 799, 799),
  design_yearly: productPlan('design_yearly', 'Design', ['design'], 'year', 7999, 799),
  developer_monthly: productPlan('developer_monthly', 'Developer', ['developer'], 'month', 1399, 1399),
  developer_yearly: productPlan('developer_yearly', 'Developer', ['developer'], 'year', 13999, 1399),
  // Color and Design together cost the same as buying both; it exists so one subscription can hold two products.
  color_design_monthly: productPlan('color_design_monthly', 'Color + Design', ['color', 'design'], 'month', 1298, 1298),
  color_design_yearly: productPlan('color_design_yearly', 'Color + Design', ['color', 'design'], 'year', 12998, 1298),
  all_monthly: productPlan('all_monthly', 'All of Prizm', ['color', 'design', 'developer'], 'month', 1899, 1899),
  all_yearly: productPlan('all_yearly', 'All of Prizm', ['color', 'design', 'developer'], 'year', 18999, 1899),
  owner: Object.freeze({
    id: 'owner' as PlanTier,
    tierGroup: 'owner' as TierGroup,
    label: 'Owner',
    badge: 'Owner',
    stripeProductId: null,
    stripePriceId: null,
    stripeCouponId: null,
    priceCents: 0,
    firstMonthPriceCents: 0,
    effectiveMonthlyCents: 0,
    baselineAnnualCents: 0,
    annualSavingsCents: 0,
    discountPercent: 0,
    breakEvenMonths: null,
    billingInterval: 'none' as BillingInterval,
    maxSavedPalettes: Infinity,
    maxSavedColors: Infinity,
    dailyAiCredits: Infinity,
    dailyFreeMoodUses: Infinity,
    unlimitedMoodUses: true,
    allowProExports: true,
    allowFullBundleExports: true,
    allowVault: true,
    allowDeveloperPortal: true,
    unlimited: true,
    description:
      'Owner access with unlimited palettes, colors, AI credits, moods, Vault access, and all export formats.',
    products: ['color', 'design', 'developer'] as PrizmProduct[],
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
 * Return true if the given username resolves to the permanent platform owner (@ghostrider279).
 * Strips whitespace and leading '@' before case-insensitive matching.
 */
export function isPermanentOwnerUsername(username?: unknown): boolean {
  if (typeof username !== 'string') return false;
  let trimmed = username.trim();
  if (trimmed.startsWith('@')) {
    trimmed = trimmed.slice(1).trim();
  }
  if (!trimmed) return false;
  return trimmed.toLowerCase() === PERMANENT_OWNER_USERNAME;
}

/**
 * Return the default permissions map for an administrative role.
 */
export function getDefaultAdminPermissions(role: AdminRole): AdminPermissionsMap {
  switch (role) {
    case 'owner':
    case 'co_owner':
      return {
        analytics: true,
        tables: true,
        moderate_posts: true,
        moderate_users: true,
        daily_color: true,
        announcements: true,
        manage_badges: true,
        manage_admins: true,
        site_controls: true,
      };
    case 'admin':
      return {
        analytics: true,
        tables: true,
        moderate_posts: true,
        moderate_users: true,
        daily_color: true,
        announcements: true,
        manage_badges: true,
        manage_admins: false,
        site_controls: true,
      };
    case 'moderator':
      return {
        analytics: true,
        tables: false,
        moderate_posts: true,
        moderate_users: true,
        daily_color: true,
        announcements: false,
        manage_badges: false,
        manage_admins: false,
        site_controls: false,
      };
    default:
      return {
        analytics: false,
        tables: false,
        moderate_posts: false,
        moderate_users: false,
        daily_color: false,
        announcements: false,
        manage_badges: false,
        manage_admins: false,
        site_controls: false,
      };
  }
}

/**
 * Return true if the tier is any active paid or owner tier (Plus, Pro, Legacy Premium, or Owner).
 */
export function isPaidTier(tier?: unknown): boolean {
  if (typeof tier !== 'string') return false;
  if (!Object.prototype.hasOwnProperty.call(PLAN_CATALOG, tier)) return false;
  return tier !== 'free';
}

/**
 * Return true if the tier is a recurring monthly or yearly subscription.
 */
export function isRecurringTier(tier?: unknown): boolean {
  if (typeof tier !== 'string') return false;
  return RECURRING_TIERS.has(tier);
}

/**
 * Return the high-level tier group ('free' | 'plus' | 'pro' | 'owner').
 */
export function getTierGroup(tier?: unknown): TierGroup {
  if (typeof tier === 'string' && Object.prototype.hasOwnProperty.call(PLAN_CATALOG, tier)) {
    return (PLAN_CATALOG as Record<string, PlanDefinition>)[tier].tierGroup;
  }
  return 'free';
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

  if (isPermanentOwnerUsername(userRow.username)) return 'owner';

  if (userRow.plan_tier === 'owner') return 'owner';

  const safeEnv = env && typeof env === 'object' ? env : {};
  const ownerEmail = normalizeIdentifier(safeEnv.OWNER_EMAIL);
  const userEmail = normalizeIdentifier(userRow.email);
  if (ownerEmail && userEmail && ownerEmail === userEmail) return 'owner';

  const ownerUsername = normalizeIdentifier(safeEnv.OWNER_USERNAME);
  const userUsername = normalizeIdentifier(userRow.username);
  if (ownerUsername && userUsername && ownerUsername === userUsername) return 'owner';

  const rawTier = typeof userRow.plan_tier === 'string' ? userRow.plan_tier : '';
  if (LIFETIME_TIERS.has(rawTier)) {
    return rawTier as PlanTier;
  }
  if (RECURRING_TIERS.has(rawTier)) {
    if (!isExpired(userRow.premium_expires_at, nowIso)) return rawTier as PlanTier;
    return (lifetimeTierOf(userRow) as PlanTier | null) || 'free';
  }

  return 'free';
}

/**
 * Return exact entitlement quotas for a resolved tier, safely falling back to 'free'.
 */
type BaseEntitlements = {
  tier: PlanTier;
  tierGroup: TierGroup;
  label: string;
  badge: string;
  maxSavedPalettes: number;
  maxSavedColors: number;
  dailyAiCredits: number;
  dailyFreeMoodUses: number;
  unlimitedMoodUses: boolean;
  allowProExports: boolean;
  allowFullBundleExports: boolean;
  allowVault: boolean;
  allowDeveloperPortal: boolean;
  unlimited: boolean;
};

/**
 * Return exact entitlement quotas for a resolved tier, with the products it covers. Staff and
 * moderators hold all three products. Limits never drop below the product table, so the free tier
 * and every grandfathered plan get at least what the new plans give.
 */
export function getTierEntitlements(
  tier?: string | PlanTier,
  options?: { isAdmin?: boolean; adminRole?: string | null; lifetimeTier?: string | null }
): BaseEntitlements & { products: ProductAccess; legacyPlusFormats: boolean } {
  let base = baseTierEntitlements(tier, options);
  const plan = (PLAN_CATALOG as Record<string, PlanDefinition>)[base.tier] || PLAN_CATALOG.free;
  const staff = base.unlimited || base.tierGroup === 'owner' || options?.adminRole === 'moderator';
  const owned = new Set<PrizmProduct>(staff ? PRODUCTS : plan.products);
  let legacyPlusFormats = Boolean(plan.legacyPlusFormats);
  // A lifetime purchase kept underneath a newer subscription still counts (grandfathered).
  const kept = options?.lifetimeTier && LIFETIME_TIERS.has(options.lifetimeTier) && options.lifetimeTier !== base.tier
    ? (PLAN_CATALOG as Record<string, PlanDefinition>)[options.lifetimeTier]
    : null;
  if (kept) {
    kept.products.forEach((p) => owned.add(p));
    legacyPlusFormats = legacyPlusFormats || Boolean(kept.legacyPlusFormats);
    base = {
      ...base,
      maxSavedPalettes: Math.max(base.maxSavedPalettes, kept.maxSavedPalettes),
      maxSavedColors: Math.max(base.maxSavedColors, kept.maxSavedColors),
      dailyAiCredits: Math.max(base.dailyAiCredits, kept.dailyAiCredits),
      dailyFreeMoodUses: Math.max(base.dailyFreeMoodUses, kept.dailyFreeMoodUses),
      unlimitedMoodUses: base.unlimitedMoodUses || kept.unlimitedMoodUses,
      allowVault: base.allowVault || kept.allowVault,
    };
  }
  const products: ProductAccess = { color: owned.has('color'), design: owned.has('design'), developer: owned.has('developer') };
  const all = owned.size === 3;
  const limits = all ? PRODUCT_LIMITS.all : owned.size ? PRODUCT_LIMITS.some : PRODUCT_LIMITS.free;
  return {
    ...base,
    maxSavedPalettes: Math.max(base.maxSavedPalettes, limits.palettes),
    maxSavedColors: Math.max(base.maxSavedColors, limits.colors),
    dailyAiCredits: Math.max(base.dailyAiCredits, limits.aiCredits),
    unlimitedMoodUses: base.unlimitedMoodUses || all,
    dailyFreeMoodUses: base.unlimitedMoodUses || all ? Infinity : base.dailyFreeMoodUses,
    allowFullBundleExports: base.allowFullBundleExports || products.developer,
    allowDeveloperPortal: base.allowDeveloperPortal || products.developer,
    products,
    legacyPlusFormats,
  };
}

/** The lifetime plan an account bought before taking a newer subscription (stored in the internal _billing blob). */
export function lifetimeTierOf(userRow: any): string | null {
  try {
    const prefs = typeof userRow?.preferences_json === 'string' ? JSON.parse(userRow.preferences_json) : null;
    const kept = prefs?._billing?.lifetimeTier;
    return typeof kept === 'string' && LIFETIME_TIERS.has(kept) ? kept : null;
  } catch {
    return null;
  }
}

/**
 * Why an account can't switch to a plan, or null when it can. One subscription per account: a new
 * plan replaces the current one, so it must keep every product the current subscription has. A
 * lifetime purchase is kept underneath, so a plan it already covers is pointless.
 */
export function planChangeProblem(currentTier: string, target: string, lifetimeTier?: string | null): string | null {
  if (!(PRODUCT_PLAN_IDS as readonly string[]).includes(target)) return 'That plan is not sold.';
  if (currentTier === 'owner') return 'The owner account already has everything.';
  if (currentTier === target) return 'You already have this plan.';
  const want = (PLAN_CATALOG as Record<string, PlanDefinition>)[target].products;
  const lifetime = LIFETIME_TIERS.has(currentTier) ? currentTier : lifetimeTier && LIFETIME_TIERS.has(lifetimeTier) ? lifetimeTier : null;
  const forLife = lifetime ? (PLAN_CATALOG as Record<string, PlanDefinition>)[lifetime].products : [];
  if (want.every((p) => forLife.includes(p))) return 'Your lifetime purchase already includes this.';
  if (RECURRING_TIERS.has(currentTier)) {
    const have = (PLAN_CATALOG as Record<string, PlanDefinition>)[currentTier]?.products || [];
    const lost = have.filter((p) => !want.includes(p) && !forLife.includes(p));
    if (lost.length) {
      return `This would replace your current plan and remove ${lost.map((p) => PRODUCT_LABELS[p]).join(' and ')}. Pick a plan that includes it, or cancel first.`;
    }
  }
  return null;
}

/**
 * The next step up for the shared limits, for upgrade prompts: any plan from free, All of Prizm from
 * one or two products, nothing once the account has all three or is unlimited.
 */
export function nextLimitStep(entitlements: Partial<TierEntitlements> | null | undefined): {
  tier: PlanTier;
  name: string;
  palettes: number;
  colors: number;
  aiCredits: number;
} | null {
  if (!entitlements || entitlements.unlimited || entitlements.tierGroup === 'owner') return null;
  const owned = PRODUCTS.filter((p) => hasProduct(entitlements, p)).length;
  if (owned === 3) return null;
  const step = owned === 0 ? PRODUCT_LIMITS.some : PRODUCT_LIMITS.all;
  return {
    tier: owned === 0 ? 'color_monthly' : 'all_monthly',
    name: owned === 0 ? 'any paid plan' : 'All of Prizm',
    palettes: step.palettes,
    colors: step.colors,
    aiCredits: step.aiCredits,
  };
}

/** True when the account can use a product's paid features. */
export function hasProduct(entitlements: Partial<TierEntitlements> | null | undefined, product: PrizmProduct): boolean {
  if (!entitlements) return false;
  if (entitlements.unlimited || entitlements.tierGroup === 'owner') return true;
  if (entitlements.products) return Boolean(entitlements.products[product]);
  // Entitlements cached before the product plans: Pro meant everything.
  return entitlements.tierGroup === 'pro';
}

function baseTierEntitlements(
  tier?: string | PlanTier,
  options?: { isAdmin?: boolean; adminRole?: string | null }
): {
  tier: PlanTier;
  tierGroup: TierGroup;
  label: string;
  badge: string;
  maxSavedPalettes: number;
  maxSavedColors: number;
  dailyAiCredits: number;
  dailyFreeMoodUses: number;
  unlimitedMoodUses: boolean;
  allowProExports: boolean;
  allowFullBundleExports: boolean;
  allowVault: boolean;
  allowDeveloperPortal: boolean;
  unlimited: boolean;
} {
  const plan =
    typeof tier === 'string' && Object.prototype.hasOwnProperty.call(PLAN_CATALOG, tier)
      ? (PLAN_CATALOG as Record<string, PlanDefinition>)[tier]
      : PLAN_CATALOG.free;

  const adminRole = options?.adminRole || null;

  if (adminRole === 'owner' || plan.id === 'owner') {
    const ownerPlan = PLAN_CATALOG.owner;
    return {
      tier: 'owner',
      tierGroup: ownerPlan.tierGroup,
      label: ownerPlan.label,
      badge: ownerPlan.badge,
      maxSavedPalettes: ownerPlan.maxSavedPalettes,
      maxSavedColors: ownerPlan.maxSavedColors,
      dailyAiCredits: ownerPlan.dailyAiCredits,
      dailyFreeMoodUses: ownerPlan.dailyFreeMoodUses,
      unlimitedMoodUses: ownerPlan.unlimitedMoodUses,
      allowProExports: ownerPlan.allowProExports,
      allowFullBundleExports: ownerPlan.allowFullBundleExports,
      allowVault: ownerPlan.allowVault,
      allowDeveloperPortal: ownerPlan.allowDeveloperPortal,
      unlimited: ownerPlan.unlimited,
    };
  }

  // Co-Owner: Admin Unlimited perks plus every owner right (Administrator Tools enforces the rights).
  if (adminRole === 'co_owner') {
    return {
      tier: plan.id,
      tierGroup: plan.tierGroup === 'free' ? 'pro' : plan.tierGroup,
      label: 'Co-Owner Unlimited',
      badge: plan.id === 'free' ? 'Co-Owner' : plan.badge,
      maxSavedPalettes: Infinity,
      maxSavedColors: Infinity,
      dailyAiCredits: Infinity,
      dailyFreeMoodUses: Infinity,
      unlimitedMoodUses: true,
      allowProExports: true,
      allowFullBundleExports: true,
      allowVault: true,
      allowDeveloperPortal: true,
      unlimited: true,
    };
  }

  if (adminRole === 'admin' || (options?.isAdmin === true && adminRole !== 'moderator')) {
    return {
      tier: plan.id,
      tierGroup: plan.tierGroup === 'free' ? 'pro' : plan.tierGroup,
      label: plan.id === 'free' ? 'Admin Unlimited' : `${plan.label} (Admin Unlimited)`,
      badge: plan.id === 'free' ? 'Admin' : plan.badge,
      maxSavedPalettes: Infinity,
      maxSavedColors: Infinity,
      dailyAiCredits: Infinity,
      dailyFreeMoodUses: Infinity,
      unlimitedMoodUses: true,
      allowProExports: true,
      allowFullBundleExports: true,
      allowVault: true,
      allowDeveloperPortal: true,
      unlimited: true,
    };
  }

  if (adminRole === 'moderator') {
    return {
      tier: plan.id,
      tierGroup: 'pro',
      label: plan.id === 'free' ? 'Moderator Pro' : `${plan.label} (Moderator Pro)`,
      badge: plan.id === 'free' ? 'Pro' : plan.badge,
      maxSavedPalettes: Math.max(50, plan.maxSavedPalettes),
      maxSavedColors: Math.max(200, plan.maxSavedColors),
      dailyAiCredits: Math.max(3000, plan.dailyAiCredits),
      dailyFreeMoodUses: Infinity,
      unlimitedMoodUses: true,
      allowProExports: true,
      allowFullBundleExports: true,
      allowVault: true,
      allowDeveloperPortal: true,
      unlimited: plan.unlimited,
    };
  }

  return {
    tier: plan.id,
    tierGroup: plan.tierGroup,
    label: plan.label,
    badge: plan.badge,
    maxSavedPalettes: plan.maxSavedPalettes,
    maxSavedColors: plan.maxSavedColors,
    dailyAiCredits: plan.dailyAiCredits,
    dailyFreeMoodUses: plan.dailyFreeMoodUses,
    unlimitedMoodUses: plan.unlimitedMoodUses,
    allowProExports: plan.allowProExports,
    allowFullBundleExports: plan.allowFullBundleExports,
    allowVault: plan.allowVault,
    allowDeveloperPortal: plan.allowDeveloperPortal,
    unlimited: plan.unlimited,
  };
}

/**
 * Pro-level access: every product (All of Prizm, grandfathered Pro and Premium, moderators, staff).
 * Gates that belong to one product use hasProduct instead.
 */
export function hasProAccess(entitlements?: Partial<TierEntitlements> | null): boolean {
  return PRODUCTS.every((p) => hasProduct(entitlements, p));
}

/**
 * Resolve the canonical short plan/role label displayed in admin and profile surfaces.
 */
export function getEffectivePlanLabel(
  tier?: string | PlanTier,
  options?: { isOwner?: boolean; isAdmin?: boolean; isModerator?: boolean; adminRole?: string | null }
): string {
  const plan =
    typeof tier === 'string' && Object.prototype.hasOwnProperty.call(PLAN_CATALOG, tier)
      ? (PLAN_CATALOG as Record<string, PlanDefinition>)[tier]
      : PLAN_CATALOG.free;
  const role = options?.adminRole || null;
  if (options?.isOwner || role === 'owner' || plan.id === 'owner') return 'Owner';
  if (role === 'co_owner') return 'Co-Owner Unlimited';
  if (role === 'admin' || (options?.isAdmin && role !== 'moderator' && !options?.isModerator)) {
    return 'Admin Unlimited';
  }
  if (role === 'moderator' || options?.isModerator) return 'Moderator Pro';
  if (PRODUCT_PLAN_IDS.includes(plan.id)) return plan.badge;
  if (plan.tierGroup === 'pro') return 'Pro';
  if (plan.tierGroup === 'plus') return 'Plus';
  return 'Free';
}

/**
 * Normalize an optional custom badge identifier and label (e.g., Maggie Rose).
 */
export function normalizeCustomBadge(
  badge?: unknown,
  label?: unknown
): { customBadge: CustomBadgeId; customBadgeLabel: string | null } {
  const trimmed = typeof label === 'string' ? label.trim().slice(0, 24).trim() : '';
  if (badge === 'maggie_rose') {
    return {
      customBadge: 'maggie_rose',
      customBadgeLabel: trimmed || 'Maggie',
    };
  }
  if (badge === 'custom_shark') {
    return {
      customBadge: 'custom_shark',
      customBadgeLabel: trimmed || 'Shark',
    };
  }
  return {
    customBadge: null,
    customBadgeLabel: null,
  };
}

/**
 * Compute consistent role flags, entitlements, badge, and label from a user row + admin metadata.
 */
export function resolveUserIdentitySummary(
  userLike: any,
  env?: any,
  nowIso?: string,
  adminOverrides?: {
    adminRole?: string | null;
    isAdmin?: boolean;
    customBadge?: CustomBadgeId | string | null;
    customBadgeLabel?: string | null;
  }
) {
  const effectiveTier = resolveEffectiveTier(userLike, env, nowIso);
  const rawRole = adminOverrides?.adminRole ?? userLike?.admin_role ?? userLike?.author_admin_role ?? null;
  const isOwner =
    effectiveTier === 'owner' || rawRole === 'owner' || isPermanentOwnerUsername(userLike?.username);
  const adminRole: AdminRole | null = isOwner
    ? 'owner'
    : rawRole === 'co_owner' || rawRole === 'admin' || rawRole === 'moderator'
      ? rawRole
      : adminOverrides?.isAdmin || userLike?.isAdmin
        ? 'admin'
        : null;
  // Co-Owners hold every owner right and Admin Unlimited perks, so they count as admins too.
  const isCoOwner = !isOwner && adminRole === 'co_owner';
  const isAdmin = !isOwner && (adminRole === 'admin' || isCoOwner);
  const isModerator = !isOwner && adminRole === 'moderator';
  const entitlements = getTierEntitlements(effectiveTier, { isAdmin, adminRole, lifetimeTier: lifetimeTierOf(userLike) });
  const effectivePlanLabel = getEffectivePlanLabel(effectiveTier, {
    isOwner,
    isAdmin,
    isModerator,
    adminRole,
  });
  const isPro = isPaidTier(effectiveTier) || isOwner || isAdmin || isModerator;
  const badge = isPro ? entitlements.badge : null;
  const rawBadge =
    adminOverrides?.customBadge !== undefined
      ? adminOverrides.customBadge
      : (userLike?.custom_badge ?? userLike?.author_custom_badge ?? userLike?.customBadge ?? null);
  const rawBadgeLabel =
    adminOverrides?.customBadgeLabel !== undefined
      ? adminOverrides.customBadgeLabel
      : (userLike?.custom_badge_label ??
          userLike?.author_custom_badge_label ??
          userLike?.customBadgeLabel ??
          null);
  const { customBadge, customBadgeLabel } = normalizeCustomBadge(rawBadge, rawBadgeLabel);

  return {
    effectiveTier,
    adminRole,
    isOwner,
    isCoOwner,
    isAdmin,
    isModerator,
    entitlements,
    effectivePlanLabel,
    isPro,
    badge,
    customBadge,
    customBadgeLabel,
  };
}

/**
 * Whether the tier may export a format. Free formats are open to everyone; the rest need the product
 * they belong to (print and design-app files: Design; code, tokens and the bundle: Developer). Legacy
 * Plus and Premium keep the Plus code formats they paid for.
 */
export function canUseExportFormat(
  tier: string | PlanTier,
  format: string | ExportFormat,
  options?: { isAdmin?: boolean; adminRole?: string | null; lifetimeTier?: string | null }
): boolean {
  const normalized = typeof format === 'string' ? format.trim().toLowerCase() : '';
  if (!normalized) return false;
  if (FREE_EXPORT_FORMATS.has(normalized)) return true;
  const ent = getTierEntitlements(tier, options);
  if (DESIGN_EXPORT_FORMATS.has(normalized)) return ent.products.design;
  if (DEVELOPER_EXPORT_FORMATS.has(normalized)) return ent.products.developer || (ent.legacyPlusFormats && LEGACY_PLUS_EXPORT_FORMATS.has(normalized));
  return false;
}

export type IdentityCrestType = 'owner' | 'maggie_rose' | 'custom_shark' | 'moderator' | 'admin' | null;

export interface IdentityBadgesResolution {
  crest: IdentityCrestType;
  crestLabel: string | null;
  showCrown: boolean;
  crownLabel: string | null;
}

/**
 * Resolve the single primary crest and optional Plus/Pro crown for any user-like object
 * according to Prizm's identity badge hierarchy:
 * 1. Owner Gem ("Owner")
 * 2. Maggie Rose Crest (customBadge === 'maggie_rose')
 * 3. Moderator Emerald Shield ("Moderator") + Pro Crown (when showCrown !== false)
 * 4. Admin Crimson Shield ("Admin")
 * 5. Paid Plus/Pro Crown (when showCrown !== false)
 */
export function resolveIdentityBadges(
  userLike: any,
  options?: { showCrown?: boolean }
): IdentityBadgesResolution {
  if (!userLike || typeof userLike !== 'object') {
    return {
      crest: null,
      crestLabel: null,
      showCrown: false,
      crownLabel: null,
    };
  }

  const allowCrown = options?.showCrown !== false;
  const rawRoleCandidate =
    userLike.adminAccess?.role ??
    userLike.adminRole ??
    userLike.admin_role ??
    userLike.author_admin_role ??
    (userLike.role === 'owner' ||
    userLike.role === 'co_owner' ||
    userLike.role === 'admin' ||
    userLike.role === 'moderator'
      ? userLike.role
      : null);

  const planTierRaw = userLike.planTier ?? userLike.plan_tier ?? null;
  const isOwner = Boolean(
    userLike.isOwner ||
      userLike.is_owner ||
      planTierRaw === 'owner' ||
      rawRoleCandidate === 'owner' ||
      isPermanentOwnerUsername(userLike.username)
  );

  if (isOwner) {
    return {
      crest: 'owner',
      crestLabel: 'Owner',
      showCrown: false,
      crownLabel: null,
    };
  }

  const rawBadge =
    userLike.customBadge ?? userLike.custom_badge ?? userLike.author_custom_badge ?? null;
  const rawBadgeLabel =
    userLike.customBadgeLabel ??
    userLike.custom_badge_label ??
    userLike.author_custom_badge_label ??
    null;
  const { customBadge, customBadgeLabel } = normalizeCustomBadge(rawBadge, rawBadgeLabel);

  if (customBadge === 'maggie_rose') {
    return {
      crest: 'maggie_rose',
      crestLabel: customBadgeLabel || 'Maggie',
      showCrown: false,
      crownLabel: null,
    };
  }

  if (customBadge === 'custom_shark') {
    return {
      crest: 'custom_shark',
      crestLabel: customBadgeLabel || 'Shark',
      showCrown: false,
      crownLabel: null,
    };
  }

  const isModerator = Boolean(
    userLike.isModerator || userLike.is_moderator || rawRoleCandidate === 'moderator'
  );
  if (isModerator) {
    return {
      crest: 'moderator',
      crestLabel: 'Moderator',
      showCrown: allowCrown,
      crownLabel: allowCrown ? 'Pro' : null,
    };
  }

  const isCoOwner = Boolean(userLike.isCoOwner || rawRoleCandidate === 'co_owner');
  const isAdmin = Boolean(
    isCoOwner || userLike.isAdmin || userLike.is_admin || rawRoleCandidate === 'admin'
  );
  if (isAdmin) {
    return {
      crest: 'admin',
      crestLabel: isCoOwner ? 'Co-Owner' : 'Admin',
      showCrown: false,
      crownLabel: null,
    };
  }

  const effectiveTier = planTierRaw || 'free';
  const hasAuthorProFlag =
    (planTierRaw === null || planTierRaw === undefined) && Boolean(userLike.isPro);
  const isSubscriber = isPaidTier(effectiveTier) || hasAuthorProFlag;

  if (!isSubscriber || !allowCrown) {
    return {
      crest: null,
      crestLabel: null,
      showCrown: false,
      crownLabel: null,
    };
  }

  const rawCrownLabel =
    typeof userLike.badge === 'string' &&
    userLike.badge.trim() &&
    userLike.badge !== 'Owner' &&
    userLike.badge !== 'Admin' &&
    userLike.badge !== 'Free'
      ? userLike.badge.trim()
      : null;

  const crownLabel = rawCrownLabel || getTierEntitlements(effectiveTier).badge;
  return {
    crest: null,
    crestLabel: null,
    showCrown: true,
    crownLabel,
  };
}

/**
 * Return true when the user-like object resolves to Maggie's custom shark crest.
 */
export function isMaggieCrestUser(userLike: any): boolean {
  const { crest } = resolveIdentityBadges(userLike);
  return crest === 'maggie_rose' || crest === 'custom_shark';
}

/** Badge slots by rank: members 3, Admins 5, Owner & Co-Owner 7. */
export const BADGE_LIMIT_MEMBER = 3;
export const BADGE_LIMIT_ADMIN = 5;
export const BADGE_LIMIT_OWNER = 7;
/** Absolute cap across all roles (used for display sorting and request validation). */
export const MAX_USER_ASSIGNED_BADGES = BADGE_LIMIT_OWNER;

/**
 * Maximum public badges a user may hold, based on their staff role.
 * Accepts user profiles, team rows ({ role }), or raw DB rows (admin_role).
 * Moderators keep the member limit; Admins (including Maggie's admin crest) get 5.
 */
export function getMaxAssignedBadgesForUser(userLike: any): number {
  if (!userLike || typeof userLike !== 'object') return BADGE_LIMIT_MEMBER;
  const role =
    userLike.adminAccess?.role ??
    userLike.adminRole ??
    userLike.admin_role ??
    userLike.role ??
    null;
  if (
    role === 'owner' ||
    role === 'co_owner' ||
    userLike.isOwner === true ||
    userLike.isCoOwner === true ||
    isPermanentOwnerUsername(userLike.username)
  ) {
    return BADGE_LIMIT_OWNER;
  }
  if (role === 'moderator' || userLike.isModerator === true) {
    return BADGE_LIMIT_MEMBER;
  }
  if (role === 'admin' || userLike.isAdmin === true) {
    return BADGE_LIMIT_ADMIN;
  }
  return BADGE_LIMIT_MEMBER;
}

/**
 * Sort assigned custom badges by ascending rank priority (lower rank renders first)
 * and cap at the absolute maximum (per-user limits are enforced when badges are assigned).
 */
export function sortAssignedBadges(
  badges?: UserAssignedBadge[] | null
): UserAssignedBadge[] {
  if (!Array.isArray(badges) || badges.length === 0) {
    return [];
  }
  const seen = new Set<string>();
  const cleaned: UserAssignedBadge[] = [];
  for (const item of badges) {
    if (!item || typeof item !== 'object' || !item.badgeId) continue;
    if (seen.has(item.badgeId)) continue;
    seen.add(item.badgeId);
    cleaned.push({
      ...item,
      rank: Number.isFinite(Number(item.rank)) ? Number(item.rank) : 100,
    });
  }
  cleaned.sort((a, b) => {
    const rankDiff = a.rank - b.rank;
    if (rankDiff !== 0) return rankDiff;
    return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
  });
  return cleaned.slice(0, MAX_USER_ASSIGNED_BADGES);
}
