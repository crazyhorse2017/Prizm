/**
 * Prizm V2 Shared TypeScript Type & Interface Definitions
 * Pure erasable TypeScript declarations across domain, Worker, and React modules.
 */

// UI & Theme Enums / Union Types
export type ThemeMode = 'dark' | 'light' | 'system';
export type AccentPreset =
  | 'purple'
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'active'
  | 'gold'
  | 'coral'
  | 'green';
export type CvdMode = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';
export type PlanTier =
  | 'free'
  | 'plus_monthly'
  | 'plus_yearly'
  | 'plus_lifetime'
  | 'pro_monthly'
  | 'pro_yearly'
  | 'pro_lifetime'
  | 'premium_monthly'
  | 'premium_lifetime'
  | 'owner';
export type BillingInterval = 'none' | 'month' | 'year' | 'one_time';
export type TierGroup = 'free' | 'plus' | 'pro' | 'owner';
export type ExportFormat = 'png' | 'css' | 'scss' | 'tailwind' | 'json' | 'txt' | 'bundle';
export type PaymentMethodType = 'card' | 'paypal' | 'apple_pay' | 'google_pay' | 'link' | 'cashapp' | 'cash_app';
export type GradientSpace = 'oklch' | 'lab' | 'srgb';
export type GradientType = 'linear' | 'radial' | 'conic';
export type RouteId =
  | 'home'
  | 'feed'
  | 'explorer'
  | 'harmony'
  | 'pairing'
  | 'catalog'
  | 'cotd'
  | 'daily-palette'
  | 'eyedropper'
  | 'quick-create'
  | 'palette-maker'
  | 'saved-palettes'
  | 'gradients'
  | 'contrast'
  | 'design-preview'
  | 'css-generator'
  | 'prizm-ai'
  | 'profile'
  | 'settings'
  | 'developer';
export type HarmonyType =
  | 'complementary'
  | 'analogous'
  | 'triadic'
  | 'tetradic'
  | 'split-complementary'
  | 'monochromatic'
  | 'square';

// Color & Gradient Domain Types
export interface ColorEntry {
  hex: string;
  name: string;
  family?: string;
  tags?: string[];
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HslColor {
  h: number;
  s: number;
  l: number;
}

export interface HwbColor {
  h: number;
  w: number;
  b: number;
}

export interface OklchColor {
  l: number;
  c: number;
  h: number;
}

export interface LabColor {
  l: number;
  a: number;
  b: number;
}

export interface GradientStop {
  color: string;
  position: number;
}

export interface GradientConfig {
  type: GradientType;
  angle: number;
  space: GradientSpace;
  stops: GradientStop[];
}

export interface PaletteEntry {
  id: string;
  name: string;
  colors: string[];
  createdAt?: string;
  updatedAt?: string;
  author?: string;
  tags?: string[];
}

export interface WebpagePaletteRoles {
  background: string;
  surface: string;
  primary: string;
  secondary: string;
  accent: string;
  text: string;
}

export interface SavedColorEntry {
  id: string;
  hex: string;
  name: string;
  meta?: Record<string, any>;
  createdAt: string;
}

export type SavedColor = SavedColorEntry;
export type SavedPalette = PaletteEntry;

// User & Preferences Types
export interface UserPreferences {
  theme?: ThemeMode | string;
  accent?: AccentPreset | string;
  highContrast?: boolean;
  cvdMode?: CvdMode | string;
  cvdAssist?: boolean;
  cvdSimulateScreen?: boolean;
}

export type WorkspaceSettings = UserPreferences;

export interface TierEntitlements {
  id?: PlanTier;
  tier?: PlanTier;
  tierGroup: TierGroup;
  label: string;
  badge: string;
  priceCents?: number;
  firstMonthPriceCents?: number;
  billingInterval?: BillingInterval;
  maxSavedPalettes: number;
  maxSavedColors: number;
  dailyAiCredits: number;
  dailyFreeMoodUses: number;
  unlimitedMoodUses: boolean;
  allowProExports: boolean;
  allowFullBundleExports: boolean;
  allowVault: boolean;
  allowDeveloperPortal?: boolean;
  unlimited: boolean;
  description?: string;
}

export interface AiQuotaState {
  usageDate: string;
  creditsUsed: number;
  creditsRemaining: number;
  dailyLimit: number;
  freeMoodUsesRemaining: number;
  moodUses: number;
  unlimited: boolean;
}

export interface SavedPaymentMethod {
  id: string;
  type?: PaymentMethodType;
  methodType?: string;
  label?: string;
  brand: string;
  last4: string | null;
  expMonth: number | string | null;
  expYear: number | string | null;
  billingEmail?: string | null;
  isDefault?: boolean;
  createdAt?: string;
}

// Admin & Administrator Tools Types
export type AdminRole = 'owner' | 'admin' | 'moderator';

export type CustomBadgeId = 'maggie_rose' | 'custom_shark' | null;

export type AdminPermissionKey =
  | 'analytics'
  | 'tables'
  | 'moderate_posts'
  | 'moderate_users'
  | 'daily_color'
  | 'announcements'
  | 'manage_admins'
  | 'site_controls';

export interface SiteControlsState {
  siteFrozen: boolean;
  freezeMessage: string;
  underConstructionAll: boolean;
  underConstructionPages: RouteId[];
  constructionTitle: string;
  constructionMessage: string;
  constructionEta: string;
  allowAdminBypass: boolean;
  disableRegistrations: boolean;
  disablePosting: boolean;
  disableAiStudio: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
}

export type AdminPermissionsMap = Record<AdminPermissionKey, boolean>;

export interface AdminAccessSummary {
  role: AdminRole;
  permissions: AdminPermissionsMap;
  isPermanentOwner: boolean;
  customBadge?: CustomBadgeId;
  customBadgeLabel?: string | null;
}

export type AnnouncementLayout = 'hero_banner' | 'accent_card' | 'alert_strip' | 'changelog';

export interface AnnouncementStyleConfig {
  layout: AnnouncementLayout;
  surfaceBg?: string;
  gradientEnd?: string;
  borderColor?: string;
  accentColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  titleScale?: 'sm' | 'md' | 'lg';
  showAuthor?: boolean;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  badgeLabel: string;
  ctaLabel: string;
  ctaUrl: string;
  colors: string[];
  style: AnnouncementStyleConfig;
  priority: number;
  dismissible: boolean;
  active: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  author?: {
    id: string;
    username: string;
    displayName: string;
    avatarDataUrl?: string;
    isOwner?: boolean;
    isAdmin?: boolean;
    isModerator?: boolean;
    isPro?: boolean;
    badge?: string | null;
    customBadge?: CustomBadgeId;
    customBadgeLabel?: string | null;
    effectivePlanLabel?: string;
    planTier?: PlanTier;
  } | null;
}

export interface AdminAuditLogRecord {
  id: string;
  actorUserId: string;
  actorUsername: string;
  action: string;
  targetType: string;
  targetId: string;
  details: Record<string, any>;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  email: string;
  phone: string;
  authProvider: string;
  verifiedEmail: boolean;
  verifiedPhone: boolean;
  bio: string;
  avatarDataUrl: string;
  socials: {
    instagram: string;
    dribbble: string;
    twitter: string;
    website: string;
  };
  createdAt: string;
  planTier: PlanTier;
  storedPlanTier?: PlanTier;
  premiumExpiresAt: string | null;
  preferences: UserPreferences;
  entitlements: TierEntitlements;
  aiQuota?: AiQuotaState;
  savedPaymentMethods?: SavedPaymentMethod[];
  isOwner?: boolean;
  isAdmin?: boolean;
  isModerator?: boolean;
  isPro?: boolean;
  badge?: string | null;
  customBadge?: CustomBadgeId;
  customBadgeLabel?: string | null;
  effectivePlanLabel?: string;
  adminAccess?: AdminAccessSummary | null;
  friendRequests?: FriendRequestsBundle;
}

export interface CookieConsentState {
  decided: boolean;
  preferences: boolean;
  analytics: boolean;
}

export interface DailyColorResponse {
  date: string;
  hex: string;
  name: string;
  story: string;
  formats: Record<string, any>;
  contrastOnWhite: number;
  contrastOnBlack: number;
  recommendedTextColor: string;
  cooldownDays: number;
  deterministicPreview?: boolean;
  resetAt?: string | null;
  resetCount?: number;
  isManualOverride?: boolean;
}

export interface StudioAiReply {
  text: string;
  suggestedColors?: string[];
  suggestedPalettes?: string[][];
  suggestedGradients?: any[];
  codeSnippets?: Record<string, string>;
  proGated?: boolean;
  aiEngine?: 'gemini' | 'workers-ai' | 'prizm-core';
  imageDataUrl?: string | null;
  extractedImageColors?: string[];
}

export interface ExtractedColorSwatch {
  hex: string;
  name: string;
  population: number;
  percentage: number;
  r: number;
  g: number;
  b: number;
}

export interface FeedPost {
  id: string;
  author?: {
    id: string;
    username: string;
    displayName: string;
    avatarDataUrl?: string;
    bio?: string;
    planTier?: PlanTier;
    isPro?: boolean;
    badge?: string | null;
    isOwner?: boolean;
    isAdmin?: boolean;
    isModerator?: boolean;
    customBadge?: CustomBadgeId;
    customBadgeLabel?: string | null;
    effectivePlanLabel?: string;
    adminAccess?: AdminAccessSummary | null;
  };
  authorId?: string;
  authorUsername?: string;
  authorDisplayName?: string;
  authorAvatarDataUrl?: string;
  kind: 'palette' | 'color' | 'note' | string;
  title: string;
  caption: string;
  colors: string[];
  tags: string[];
  imageDataUrl?: string | null;
  codeSnippet?: string | null;
  codeLanguage?: string | null;
  createdAt: string;
  likeCount: number;
  saveCount: number;
  likedByMe?: boolean;
  savedByMe?: boolean;
}

export interface FriendRecord {
  id: string;
  username: string;
  displayName: string;
  avatarDataUrl?: string;
  bio?: string;
  planTier?: PlanTier;
  isPro?: boolean;
  badge?: string | null;
  createdAt?: string;
  isOwner?: boolean;
  isAdmin?: boolean;
  isModerator?: boolean;
  customBadge?: CustomBadgeId;
  customBadgeLabel?: string | null;
  effectivePlanLabel?: string;
  adminAccess?: AdminAccessSummary | null;
}

export interface FriendRequestRecord {
  id: string;
  senderId: string;
  recipientId: string;
  status: 'pending' | 'accepted' | 'declined' | string;
  createdAt: string;
  respondedAt?: string | null;
  peerId?: string;
  username: string;
  displayName: string;
  avatarDataUrl?: string;
  bio?: string;
  planTier?: PlanTier;
  isPro?: boolean;
  badge?: string | null;
  isOwner?: boolean;
  isAdmin?: boolean;
  isModerator?: boolean;
  customBadge?: CustomBadgeId;
  customBadgeLabel?: string | null;
  effectivePlanLabel?: string;
  adminAccess?: AdminAccessSummary | null;
}

export interface FriendRequestsBundle {
  incoming: FriendRequestRecord[];
  outgoing: FriendRequestRecord[];
}

export interface AuthSessionBundle {
  ok?: boolean;
  authenticated?: boolean;
  user: UserProfile | null;
  savedColors: SavedColorEntry[];
  savedPalettes: PaletteEntry[];
  friends: FriendRecord[];
  friendRequests?: FriendRequestsBundle;
  savedPaymentMethods: SavedPaymentMethod[];
  aiQuota: AiQuotaState;
  siteStatus?: SiteControlsState;
}

// Cloudflare Worker & D1 Database Types
export interface Env {
  DB: D1Database & any;
  ASSETS?: Fetcher;
  AI?: any;
  GEMINI_API_KEY?: string;
  SESSION_SECRET?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  BREVO_API_KEY?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  OWNER_EMAIL?: string;
  OWNER_USERNAME?: string;
  __PRIZM_TEST_NOW_ISO?: string;
}

export interface UserRow {
  id: string;
  username: string;
  display_name: string;
  email: string | null;
  phone: string | null;
  password_hash: string;
  password_salt: string;
  auth_provider: string;
  verified_email: number;
  verified_phone: number;
  pending_code: string | null;
  pending_channel: string | null;
  bio: string;
  avatar_data_url: string;
  socials_json: string;
  created_at: string;
  plan_tier?: string;
  preferences_json?: string;
  premium_expires_at?: string | null;
}

export interface DailyColorHistoryRow {
  id: string;
  date: string;
  hex: string;
  name: string;
  story: string;
  created_at: string;
}

export interface AiDailyUsageRow {
  user_id: string;
  usage_date: string;
  credits_used: number;
  mood_uses: number;
  updated_at: string;
}

export interface SavedPaymentMethodRow {
  id: string;
  user_id: string;
  type: string;
  brand: string;
  last4: string | null;
  exp_month: number | null;
  exp_year: number | null;
  billing_email: string | null;
  is_default: number;
  created_at: string;
}

export interface SessionRow {
  token_hash: string;
  user_id: string;
  expires_at: string;
  created_at: string;
}

export interface SavedColorRow {
  id: string;
  user_id: string;
  hex: string;
  name: string;
  meta_json: string;
  created_at: string;
}

export interface SavedPaletteRow {
  id: string;
  user_id: string;
  name: string;
  colors_json: string;
  created_at: string;
  updated_at: string;
}

export interface PostRow {
  id: string;
  author_id: string;
  kind: 'palette' | 'color' | 'note';
  title: string;
  caption: string;
  colors_json: string;
  tags_json: string;
  image_data_url?: string | null;
  code_snippet?: string | null;
  code_language?: string | null;
  created_at: string;
}

export type PortalCategory = 'component' | 'template' | 'snippet' | 'cli';

export type PortalIdeDraftMode = 'web' | 'stylesheet';

export interface PortalCatalogItemSummary {
  id: string;
  title: string;
  category: PortalCategory;
  description: string;
  tagline: string;
  badge: string;
  priceCents: number;
  priceDisplay: string;
  freeWithPro: boolean;
  runnableInIde: boolean;
  techStack: string[];
  tags: string[];
  previewColors: string[];
  fileList: string[];
  installCommand?: string;
  unlocked: boolean;
}

export interface PortalCatalogItemSource extends PortalCatalogItemSummary {
  files: Record<string, string>;
}

export interface PortalCatalogResponse {
  ok: boolean;
  items: PortalCatalogItemSummary[];
  hasProAccess: boolean;
  purchasedItemIds: string[];
  effectivePlanLabel: string;
  entitlements: {
    hasProAccess: boolean;
    effectiveTier: PlanTier;
    effectivePlanLabel: string;
    unlockedCount: number;
    totalCount: number;
    purchasedItemIds: string[];
  };
}

export interface PortalItemSourceResponse {
  ok: boolean;
  item: PortalCatalogItemSource;
  files: Record<string, string>;
}

export interface PortalCheckoutResponse {
  ok: boolean;
  mode: 'stripe_redirect' | 'sandbox';
  checkoutUrl?: string;
  url?: string;
  sessionId?: string;
  unlocked?: boolean;
  itemId: string;
}

export interface PortalVerifySessionResponse {
  ok: boolean;
  unlocked: boolean;
  itemId: string;
  purchasedItemIds: string[];
}

export interface PortalDraftResponse {
  ok: boolean;
  draft: PortalIdeDraft | null;
}

export interface PortalIdeDraft {
  id?: string;
  itemId: string;
  mode: PortalIdeDraftMode;
  files: Record<string, string>;
  updatedAt: string;
}

