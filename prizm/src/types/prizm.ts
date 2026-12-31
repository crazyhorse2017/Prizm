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
  | 'custom'
  | 'gold'
  | 'coral'
  | 'green';

export type DmRetentionMode = 'never' | '24h' | 'after_viewing';

export interface EncryptedE2eeBackup {
  v: number;
  alg: string;
  iterations: number;
  saltB64: string;
  ivB64: string;
  ciphertextB64: string;
}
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
  | 'color_monthly'
  | 'color_yearly'
  | 'design_monthly'
  | 'design_yearly'
  | 'developer_monthly'
  | 'developer_yearly'
  | 'color_design_monthly'
  | 'color_design_yearly'
  | 'all_monthly'
  | 'all_yearly'
  | 'owner';
/** The three things a plan can include: Prizm Color (/color), Design Studio (/design) and the Developer Portal (/dev). */
export type PrizmProduct = 'color' | 'design' | 'developer';
export type ProductAccess = Record<PrizmProduct, boolean>;
export type BillingInterval = 'none' | 'month' | 'year' | 'one_time';
export type TierGroup = 'free' | 'plus' | 'pro' | 'owner';
export type ExportFormat =
  | 'png' | 'css' | 'svg'
  | 'scss' | 'tailwind' | 'less' | 'stylus' | 'tailwind3' | 'cssinjs' | 'cssmodules'
  | 'ase' | 'aco' | 'sketch' | 'procreate' | 'pdf'
  | 'json' | 'txt' | 'bundle' | 'styledictionary' | 'tokensstudio';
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
  | 'photo-editor'
  | 'photo-editor-pro'
  | 'quick-create'
  | 'palette-maker'
  | 'saved-palettes'
  | 'gradients'
  | 'contrast'
  | 'design-preview'
  | 'color-home'
  | 'design-home'
  | 'palette-grader'
  | 'palette-export'
  | 'css-generator'
  | 'prizm-ai'
  | 'updates'
  | 'messages'
  | 'profile'
  | 'settings'
  | 'developer'
  // Standalone /dev Developer Portal (outside the Studio shell); selectable for Under Construction / Coming Soon
  | 'developer-portal';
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
  customAccentHex?: string;
  dmRetention?: DmRetentionMode | string;
  highContrast?: boolean;
  cvdMode?: CvdMode | string;
  cvdAssist?: boolean;
  cvdSimulateScreen?: boolean;
  /** Formats the saved library's .zip bundle includes, when the person saved a choice. */
  bundleFormats?: string[];
  /** How code exports name colors: by role ('semantic') or 'numbered'. */
  exportNaming?: 'semantic' | 'numbered' | string;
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
  /** Which products this account can use; absent on entitlements cached before the product plans. */
  products?: ProductAccess;
  /** Legacy Plus and Premium kept the Plus code formats (Sass, Less, Stylus, Tailwind, CSS-in-JS, CSS Modules). */
  legacyPlusFormats?: boolean;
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
export type AdminRole = 'owner' | 'co_owner' | 'admin' | 'moderator';

export type CustomBadgeId = 'maggie_rose' | 'custom_shark' | null;

export type AccountModerationStatus = 'active' | 'frozen' | 'suspended' | 'banned';

export type AdminPermissionKey =
  | 'analytics'
  | 'tables'
  | 'moderate_posts'
  | 'moderate_users'
  | 'daily_color'
  | 'announcements'
  | 'manage_badges'
  | 'manage_admins'
  | 'site_controls';

export interface BadgeDefinition {
  id: string;
  slug: string;
  name: string;
  description: string;
  svgMarkup: string;
  iconName: string;
  colorHex: string;
  bgHex: string;
  rank: number;
  isSystem: boolean;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserAssignedBadge {
  badgeId: string;
  slug: string;
  name: string;
  description?: string;
  svgMarkup?: string;
  iconName?: string;
  colorHex: string;
  bgHex: string;
  rank: number;
  customLabel?: string | null;
  assignedBy?: string | null;
  createdAt?: string;
}

export interface ImageCropConfig {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  naturalRatio?: number;
  aspect?: string;
  size?: 'full' | 'large' | 'medium' | 'compact';
  align?: 'left' | 'center' | 'right';
  radius?: 'none' | 'soft' | 'rounded' | 'pill';
  maxHeight?: number;
  caption?: string;
  alt?: string;
}

export interface LayoutBlockItem {
  id: string;
  visible?: boolean;
}

export interface SiteUpdateEntry {
  id: string;
  version: string;
  category: 'release' | 'feature' | 'security' | 'fix' | 'design' | 'announcement' | string;
  title: string;
  summaryWhat: string;
  image?: string;
  imageCrop?: ImageCropConfig;
  layoutOrder?: Array<string | LayoutBlockItem>;
  happenedAt: string;
  authorId?: string | null;
  authorUsername?: string | null;
  authorDisplayName?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PostStyleConfig {
  surfaceBg?: string;
  gradientEnd?: string;
  borderColor?: string;
  accentColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  badgeLabel?: string;
}

export interface PostComment {
  id: string;
  postId: string;
  /** null for a top-level comment; otherwise the id of the comment this replies to. */
  parentId?: string | null;
  body: string;
  mentionedUsernames?: string[];
  createdAt: string;
  updatedAt: string;
  likeCount: number;
  likedByMe: boolean;
  canEdit: boolean;
  canDelete: boolean;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatarDataUrl?: string;
    planTier?: PlanTier;
    isPro?: boolean;
    badge?: string | null;
    isOwner?: boolean;
    isCoOwner?: boolean;
    isAdmin?: boolean;
    isModerator?: boolean;
    customBadge?: CustomBadgeId;
    customBadgeLabel?: string | null;
    effectivePlanLabel?: string;
    assignedBadges?: UserAssignedBadge[];
    watchlisted?: boolean;
  };
}

export type DmAttachment =
  | { type: 'color'; hex: string; name?: string }
  | { type: 'palette'; name?: string; colors: string[] }
  | {
      type: 'gradient';
      name?: string;
      css: string;
      stops?: GradientStop[];
      gradientType?: GradientType | string;
      angle?: number;
    }
  | {
      type: 'image';
      dataUrl: string;
      alt?: string;
      /** The type the image was uploaded as (it is sent compressed); "Save image" restores it. */
      originalType?: string;
    }
  | { type: 'file'; name: string; mimeType: string; size: number; dataUrl: string }
  | {
      type: 'post';
      postId: string;
      title: string;
      caption?: string;
      colors: string[];
      authorUsername: string;
      authorDisplayName?: string;
    }
  | {
      type: 'profile';
      userId: string;
      username: string;
      displayName: string;
      bio?: string;
      avatarDataUrl?: string;
    };

/** Quoted message shown above a reply (lives inside the encrypted payload). */
export interface DmReplyReference {
  messageId: string;
  /** Short plain-text preview of the quoted message. */
  preview: string;
  /** True when the quoted message was sent by the replier themself. */
  fromSelf?: boolean;
  /** Display name of the quoted message's sender (participants only — never forwarded). */
  authorLabel?: string;
}

/**
 * Forwarded-message marker. Deliberately contains ONLY the original timestamp —
 * never the original sender's name, username, avatar, or ids.
 */
export interface DmForwardInfo {
  originalCreatedAt: string;
}

export interface DecryptedDmPayload {
  v: number;
  text: string;
  attachments?: DmAttachment[];
  replyTo?: DmReplyReference | null;
  forwarded?: DmForwardInfo | null;
  decryptError?: 'key_mismatch' | 'corrupted' | null;
}

export interface DmReactionSummary {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface DirectMessageRecord {
  id: string;
  conversationKey: string;
  senderId: string;
  recipientId: string;
  isRequest: boolean;
  requestStatus: 'pending' | 'accepted' | 'declined' | string;
  encryptedPayloadJson: string;
  senderPubJwk: string;
  recipientPubJwk?: string | null;
  iv: string;
  createdAt: string;
  readAt?: string | null;
  editedAt?: string | null;
  deletedAt?: string | null;
  reactions?: DmReactionSummary[];
}

export interface DirectMessageThreadSummary {
  peer: {
    id: string;
    username: string;
    displayName: string;
    avatarDataUrl?: string;
    isOwner?: boolean;
    isCoOwner?: boolean;
    isAdmin?: boolean;
    isModerator?: boolean;
    isPro?: boolean;
    badge?: string | null;
    customBadge?: CustomBadgeId;
    customBadgeLabel?: string | null;
    assignedBadges?: UserAssignedBadge[];
    e2eePublicKey?: JsonWebKey | null;
    watchlisted?: boolean;
  };
  isFriend: boolean;
  isFollowing?: boolean;
  requestStatus: 'accepted' | 'pending' | 'declined' | string;
  isIncomingRequest: boolean;
  unreadCount: number;
  retentionMode?: DmRetentionMode;
  latestMessage: DirectMessageRecord | null;
}

export interface PublicProfileUser {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  bioMentions?: string[];
  avatarDataUrl: string;
  socials?: {
    instagram: string;
    dribbble: string;
    twitter: string;
    website: string;
  } | null;
  createdAt?: string | null;
  planTier?: PlanTier;
  effectivePlanLabel?: string;
  isOwner?: boolean;
  isCoOwner?: boolean;
  isAdmin?: boolean;
  isModerator?: boolean;
  isPro?: boolean;
  badge?: string | null;
  customBadge?: CustomBadgeId;
  customBadgeLabel?: string | null;
  assignedBadges?: UserAssignedBadge[];
  watchlisted?: boolean;
  e2eePublicKey?: JsonWebKey | null;
}

export interface PublicProfileResponse {
  ok: boolean;
  user: PublicProfileUser;
  isSelf: boolean;
  isFriend: boolean;
  isFollowing: boolean;
  followsMe: boolean;
  friendRequestStatus: 'none' | 'incoming_pending' | 'outgoing_pending' | 'accepted';
  friendRequestId?: string | null;
  followersCount: number;
  followingCount: number;
  profileLocked: boolean;
  stats?: {
    postsCount: number;
    friendsCount: number;
    savedColorsCount: number;
    savedPalettesCount: number;
  } | null;
  recentPosts?: FeedPost[];
}

export interface AdminNotificationRecord {
  id: string;
  kind: string;
  actorUserId: string | null;
  actorUsername: string;
  targetType: string;
  targetId: string;
  summary: string;
  details: Record<string, any>;
  isRead: boolean;
  createdAt: string;
}

export interface FlaggedUsernameKeywordRecord {
  id: string;
  keyword: string;
  sourceUsername: string;
  sourceStatus: 'banned' | 'suspended' | string;
  sourceUserId?: string | null;
  extractedBy: 'gemini' | 'heuristic' | string;
  notes?: string;
  createdBy?: string | null;
  createdAt: string;
}

export interface BannedIdentifierRecord {
  id: string;
  kind: 'email' | 'phone' | 'username' | string;
  normalizedValue: string;
  reason: string;
  bannedBy?: string | null;
  createdAt: string;
}

export interface UsernameWarningInfo {
  title: string;
  message: string;
  matchedKeywords: string[];
}

export interface SuspendedAccountNotice {
  suspended: boolean;
  username?: string;
  displayName?: string;
  reason: string;
  suspendedAt?: string | null;
  appealEmail: string;
}

export interface SiteControlsState {
  siteFrozen: boolean;
  /** Title on the full-page freeze screen non-admins see on every page. */
  freezeTitle: string;
  freezeMessage: string;
  /** Optional estimated return shown on the freeze screen. */
  freezeEta: string;
  underConstructionAll: boolean;
  underConstructionPages: RouteId[];
  comingSoonPages: RouteId[];
  comingSoonLockAccess: boolean;
  comingSoonTitle: string;
  comingSoonMessage: string;
  comingSoonEta: string;
  constructionTitle: string;
  constructionMessage: string;
  constructionEta: string;
  /** Per-page construction locks (underConstructionPages) have their own screen text, separate from full-site construction. */
  pageConstructionLockAccess: boolean;
  pageConstructionTitle: string;
  pageConstructionMessage: string;
  pageConstructionEta: string;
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
  mentionedUsernames?: string[];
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
    isCoOwner?: boolean;
    isAdmin?: boolean;
    isModerator?: boolean;
    isPro?: boolean;
    badge?: string | null;
    customBadge?: CustomBadgeId;
    customBadgeLabel?: string | null;
    effectivePlanLabel?: string;
    assignedBadges?: UserAssignedBadge[];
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
  bioMentions?: string[];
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
  /** A lifetime plan kept underneath a newer subscription; it comes back when the subscription ends. */
  lifetimeTier?: string | null;
  preferences: UserPreferences;
  entitlements: TierEntitlements;
  aiQuota?: AiQuotaState;
  savedPaymentMethods?: SavedPaymentMethod[];
  isOwner?: boolean;
  isCoOwner?: boolean;
  isAdmin?: boolean;
  isModerator?: boolean;
  isPro?: boolean;
  badge?: string | null;
  customBadge?: CustomBadgeId;
  customBadgeLabel?: string | null;
  assignedBadges?: UserAssignedBadge[];
  effectivePlanLabel?: string;
  adminAccess?: AdminAccessSummary | null;
  friendRequests?: FriendRequestsBundle;
  accountStatus?: AccountModerationStatus;
  frozenAt?: string | null;
  frozenReason?: string | null;
  suspendedAt?: string | null;
  suspendedReason?: string | null;
  watchlisted?: boolean;
  watchlistedAt?: string | null;
  watchlistedReason?: string | null;
  e2eePublicKey?: JsonWebKey | null;
  e2eeKeyBackup?: EncryptedE2eeBackup | null;
  followersCount?: number;
  followingCount?: number;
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
    isCoOwner?: boolean;
    isAdmin?: boolean;
    isModerator?: boolean;
    customBadge?: CustomBadgeId;
    customBadgeLabel?: string | null;
    assignedBadges?: UserAssignedBadge[];
    watchlisted?: boolean;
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
  mentionedUsernames?: string[];
  colors: string[];
  tags: string[];
  /** First image (legacy single-image field). */
  imageDataUrl?: string | null;
  /** All attached images (up to 5). */
  images?: string[];
  /** Optional non-image file attachment (download only). */
  file?: { name: string; mimeType: string; size: number; dataUrl: string } | null;
  codeSnippet?: string | null;
  codeLanguage?: string | null;
  style?: PostStyleConfig | null;
  createdAt: string;
  likeCount: number;
  saveCount: number;
  commentCount?: number;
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
  isCoOwner?: boolean;
  isAdmin?: boolean;
  isModerator?: boolean;
  customBadge?: CustomBadgeId;
  customBadgeLabel?: string | null;
  assignedBadges?: UserAssignedBadge[];
  watchlisted?: boolean;
  e2eePublicKey?: JsonWebKey | null;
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
  isCoOwner?: boolean;
  isAdmin?: boolean;
  isModerator?: boolean;
  customBadge?: CustomBadgeId;
  customBadgeLabel?: string | null;
  assignedBadges?: UserAssignedBadge[];
  watchlisted?: boolean;
  e2eePublicKey?: JsonWebKey | null;
  effectivePlanLabel?: string;
  adminAccess?: AdminAccessSummary | null;
}

export interface FriendRequestsBundle {
  incoming: FriendRequestRecord[];
  outgoing: FriendRequestRecord[];
}

export interface SupportTakeoverClickEvent {
  id: string;
  xPct: number;
  yPct: number;
  label: string;
  at: string;
}

export interface SupportTakeoverTypingEvent {
  active: boolean;
  label: string;
  preview: string;
  updatedAt: string;
}

export interface SupportTakeoverTelemetry {
  xPct: number;
  yPct: number;
  page: string;
  path: string;
  lastClick?: SupportTakeoverClickEvent | null;
  typing?: SupportTakeoverTypingEvent | null;
  updatedAt: string;
}

export interface SupportSessionInfo {
  id?: string;
  active: boolean;
  status?: 'pending' | 'active' | 'declined' | 'ended';
  adminUserId: string;
  adminUsername: string;
  adminDisplayName: string;
  adminRole?: AdminRole;
  targetUserId: string;
  targetUsername: string;
  targetDisplayName: string;
  startedAt: string;
  approvedAt?: string | null;
  requestExpiresAt?: string | null;
  expiresAt: string;
  endedAt?: string | null;
  endedBy?: 'admin' | 'client' | 'system' | null;
  reason?: string;
  telemetry?: SupportTakeoverTelemetry | null;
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
  usernameWarning?: UsernameWarningInfo | null;
  suspendedAccount?: SuspendedAccountNotice | null;
  unreadMessagesCount?: number;
  pendingMessageRequestsCount?: number;
  supportSession?: SupportSessionInfo | null;
  supportSessionEnded?: boolean;
}

// Cloudflare Worker & D1 Database Types
export interface Env {
  DB: D1Database & any;
  ASSETS?: Fetcher;
  AI?: any;
  GEMINI_API_KEY?: string;
  /** Cloudflare Turnstile sign-up bot check: public site key (variable) + secret (secret). Both needed to switch it on. */
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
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

/** One table in an Owner database export (rows are redacted and spreadsheet-safe). */
export interface DatabaseExportTable {
  name: string;
  columns: string[];
  rows: (string | number | null)[][];
  /** Rows in the table; more than rows.length when the export was capped. */
  totalRows: number;
  truncated: boolean;
}

/** Owner database export snapshot (Excel download and live Google Sheet). */
export interface DatabaseExport {
  generatedAt: string;
  rowLimit: number;
  tables: DatabaseExportTable[];
}

/** Live Google Sheet token status (the token itself is only ever shown once). */
export interface LiveSheetSyncStatus {
  active: boolean;
  /** First characters of the token, so the Owner can tell which one is active. */
  tokenPrefix: string | null;
  createdAt: string | null;
  lastUsedAt: string | null;
  exportPath: string;
}

export type PortalCategory =
  | 'component'
  | 'template'
  | 'snippet'
  | 'cli'
  | 'library'
  | 'design-system'
  | 'extension'
  | 'asset';

export type PortalIdeDraftMode = 'web' | 'stylesheet' | 'code';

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
  /** Semver of the bundle (e.g. "1.2.0"). */
  version?: string;
  /** True when the bundle ships a README.md with usage docs. */
  hasDocs?: boolean;
  techStack: string[];
  tags: string[];
  previewColors: string[];
  fileList: string[];
  /** True when the item can be previewed before it is bought (templates). */
  previewable?: boolean;
  /** Photos shipped with the item, as paths inside its .zip (e.g. images/hero.jpg). */
  assetList?: string[];
  installCommand?: string;
  unlocked: boolean;
  /** Locked, but a Pro member can add it from their monthly allowance. */
  claimable?: boolean;
}

export interface PortalLicence {
  id: string;
  holder: string;
  project: string | null;
  kind: 'pro' | 'purchase' | 'staff';
}

export interface PortalAllowance {
  limit: number;
  used: number;
  remaining: number;
  nextFreeAt: string | null;
}

export interface PortalCatalogItemSource extends PortalCatalogItemSummary {
  files: Record<string, string>;
  licence?: PortalLicence;
  /** Standalone HTML preview, carrying the label and licence (the product download's preview.html). */
  previewHtml?: string;
  /** README.md for the product .zip. */
  bundleReadme?: string;
}

export interface PortalCatalogResponse {
  ok: boolean;
  items: PortalCatalogItemSummary[];
  /** Pro members only (null for staff and free accounts). */
  allowance?: PortalAllowance | null;
  unlimited?: boolean;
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

