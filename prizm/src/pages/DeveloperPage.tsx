import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AuditLogCalendar, formatDayHeading } from '../components/admin/AuditLogCalendar.tsx';
import { groupByLocalDay } from '../utils/auditLogDates.ts';
import {
  Activity,
  AlertTriangle,
  Award,
  Ban,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  Download,
  Edit3,
  Eye,
  FileText,
  KeyRound,
  Lock,
  Megaphone,
  Palette,
  Pipette,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Terminal,
  Trash2,
  Unlock,
  UserCheck,
  UserX,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { AnnouncementBanner } from '../components/AnnouncementBanner.tsx';
import { CustomSelect } from '../components/ui/CustomSelect.tsx';
import { MaggieSharkBadge } from '../components/ui/MaggieSharkBadge.tsx';
import { UserIdentityBadges } from '../components/ui/UserIdentityBadges.tsx';
import { ToggleSwitch } from '../components/ui/ToggleSwitch.tsx';
import { AdminBadgesTab } from '../components/admin/AdminBadgesTab.tsx';
import { OwnerDataExportPanel } from '../components/admin/OwnerDataExportPanel.tsx';
import {
  AdminSafetyAlertsPanel,
  UserDossierModerationPanel,
} from '../components/admin/AdminSafetyPanels.tsx';
import { SafetyReviewPanel } from '../components/admin/SafetyReviewPanel.tsx';
import { apiClient } from '../utils/apiClient.ts';
import { COLOR_CATALOG } from '../data/colorCatalog.ts';
import { normalizeHex } from '../utils/colorMath.ts';
import {
  generateUniquePaletteTitle,
  pickUniformRandomPalette,
} from '../utils/dailyColor.ts';
import { downloadTextFile } from '../utils/exportHelpers.ts';
import {
  ADMIN_PERMISSION_KEYS,
  getDefaultAdminPermissions,
  getEffectivePlanLabel,
  isPaidTier,
} from '../utils/plans.ts';
import {
  ANNOUNCEMENT_STYLE_PRESETS,
  CONSTRUCTION_ROUTE_OPTIONS,
  DEFAULT_FREEZE_MESSAGE,
  DEFAULT_FREEZE_TITLE,
  DEFAULT_SITE_STATUS,
  isSafeAnnouncementUrl,
} from '../utils/siteStateHelpers.ts';
import type {
  AdminAuditLogRecord,
  AdminPermissionKey,
  AnnouncementLayout,
  AnnouncementRecord,
  AnnouncementStyleConfig,
  PlanTier,
  RouteId,
  SiteControlsState,
  UserProfile,
} from '../types/prizm.ts';
import { PageLink } from '../components/ui/PageLink.tsx';

type DevTabId =
  | 'overview'
  | 'tables'
  | 'posts'
  | 'users'
  | 'daily_color'
  | 'announcements'
  | 'badges'
  | 'team'
  | 'site_controls'
  | 'audit_logs';

interface TabDefinition {
  id: DevTabId;
  label: string;
  icon: any;
  allowed: (user: UserProfile | null) => boolean;
}

function hasPerm(user: UserProfile | null, key: AdminPermissionKey): boolean {
  if (!user?.adminAccess) return false;
  if (
    user.isOwner ||
    user.adminAccess.isPermanentOwner ||
    user.adminAccess.role === 'owner' ||
    user.adminAccess.role === 'co_owner'
  ) {
    return true;
  }
  return Boolean(user.adminAccess.permissions?.[key]);
}

const DEV_TABS: TabDefinition[] = [
  { id: 'overview', label: 'Overview', icon: Activity, allowed: (u) => hasPerm(u, 'analytics') },
  {
    id: 'tables',
    label: 'Database',
    icon: Database,
    allowed: (u) => u?.adminAccess?.role !== 'moderator' && hasPerm(u, 'tables'),
  },
  { id: 'posts', label: 'Posts', icon: FileText, allowed: (u) => hasPerm(u, 'moderate_posts') },
  { id: 'users', label: 'Users', icon: Users, allowed: (u) => hasPerm(u, 'moderate_users') },
  { id: 'daily_color', label: 'Daily Color', icon: Sun, allowed: (u) => hasPerm(u, 'daily_color') },
  {
    id: 'announcements',
    label: 'Announcements',
    icon: Megaphone,
    allowed: (u) => u?.adminAccess?.role !== 'moderator' && hasPerm(u, 'announcements'),
  },
  {
    id: 'badges',
    label: 'Badges',
    icon: Award,
    allowed: (u) => hasPerm(u, 'manage_badges'),
  },
  {
    id: 'team',
    label: 'Team',
    icon: ShieldCheck,
    allowed: (u) => u?.adminAccess?.role !== 'moderator' && hasPerm(u, 'manage_admins'),
  },
  {
    id: 'site_controls',
    label: 'Site Controls',
    icon: Wrench,
    allowed: (u) => u?.adminAccess?.role !== 'moderator' && hasPerm(u, 'site_controls'),
  },
  {
    id: 'audit_logs',
    label: 'Audit Logs',
    icon: ShieldAlert,
    allowed: (u) => hasPerm(u, 'analytics') || hasPerm(u, 'manage_admins'),
  },
];

const PERMISSION_LABELS: Record<AdminPermissionKey, string> = {
  analytics: 'Analytics & Overview',
  tables: 'Database Tables & Export',
  moderate_posts: 'Moderate Feed Posts',
  moderate_users: 'Moderate Users & Sessions',
  daily_color: 'Daily Color Control',
  announcements: 'Announcements Studio',
  manage_badges: 'Manage Custom Badges',
  manage_admins: 'Manage Admin Team',
  site_controls: 'Site Controls & Freeze',
};

function getInitials(name: string): string {
  const parts = String(name || 'PZ').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'PZ').toUpperCase();
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString();
}

function formatCellValue(value: any): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

interface AnnouncementDraft {
  id: string | null;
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
  startsAt: string;
  expiresAt: string;
}

function createEmptyAnnouncementDraft(isOwner: boolean = false): AnnouncementDraft {
  // The Owner's signature theme (Prizmarine) is the default for their new announcements.
  const defaultPreset =
    (isOwner && ANNOUNCEMENT_STYLE_PRESETS.find((p) => p.ownerOnly && p.name === 'Prizmarine')) ||
    ANNOUNCEMENT_STYLE_PRESETS[0];
  return {
    id: null,
    title: 'New Studio Announcement',
    body: 'Share platform updates, curated color highlights, or maintenance notices with Prizm members.',
    badgeLabel: 'UPDATE',
    ctaLabel: 'Explore Studio',
    ctaUrl: '/color/explorer',
    colors: [...defaultPreset.colors],
    style: { ...defaultPreset.style },
    priority: 100,
    dismissible: true,
    active: true,
    startsAt: '',
    expiresAt: '',
  };
}

interface ColorTokenInputProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  onOpenPicker: (initial: string, onApply: (hex: string) => void) => void;
}

function ColorTokenInput({ label, value, onChange, onOpenPicker }: ColorTokenInputProps) {
  const safeSwatch = normalizeHex(value) || '#8B75C9';
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-[var(--text-secondary)]">{label}</div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onOpenPicker(safeSwatch, onChange)}
          aria-label={`Pick color for ${label}`}
          title={`Pick ${label} color`}
          className="w-8 h-8 rounded-md border border-[var(--border)] shrink-0 cursor-pointer hover:border-[var(--accent)] flex items-center justify-center"
          style={{ backgroundColor: safeSwatch }}
        >
          <Pipette size={12} className="text-white drop-shadow" />
        </button>
        <input
            aria-label="#HEX"
          type="text"
          value={value}
          onChange={(e) => {
            const raw = e.target.value;
            const norm = normalizeHex(raw);
            onChange(norm || raw);
          }}
          placeholder="#HEX"
          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs font-mono text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
        />
      </div>
    </div>
  );
}

export function DeveloperPage() {
  const {
    user,
    backendStatus,
    navigate,
    setAuthModal,
    siteStatus,
    setSiteStatus,
    refreshSiteStatus,
    refreshAnnouncements,
    refreshSession,
    openConfirm,
    openColorPicker,
    showToast,
  } = usePrizm();

  const availableTabs = DEV_TABS.filter((tab) => tab.allowed(user));
  const [activeTab, setActiveTab] = useState<DevTabId>(
    () => DEV_TABS.find((tab) => tab.allowed(user))?.id || 'overview'
  );

  useEffect(() => {
    if (availableTabs.length > 0 && !availableTabs.some((t) => t.id === activeTab)) {
      setActiveTab(availableTabs[0].id);
    }
  }, [activeTab, availableTabs]);

  // Overview state
  const [overviewData, setOverviewData] = useState<any>(null);
  const [overviewLoading, setOverviewLoading] = useState<boolean>(false);

  // Database tables state
  const [tablesList, setTablesList] = useState<any[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>('users');
  const [tableRows, setTableRows] = useState<any[]>([]);
  const [tableColumns, setTableColumns] = useState<any[]>([]);
  const [tableTotal, setTableTotal] = useState<number>(0);
  const [tablePage, setTablePage] = useState<number>(1);
  const [tableLimit, setTableLimit] = useState<number>(25);
  const [tableSort, setTableSort] = useState<string>('');
  const [tableDir, setTableDir] = useState<'asc' | 'desc'>('desc');
  const [tableSearch, setTableSearch] = useState<string>('');
  const tableSearchRef = useRef<string>('');
  const [tableLoading, setTableLoading] = useState<boolean>(false);

  useEffect(() => {
    tableSearchRef.current = tableSearch;
  }, [tableSearch]);

  // Posts moderation state
  const [adminPosts, setAdminPosts] = useState<any[]>([]);
  const [postsTotal, setPostsTotal] = useState<number>(0);
  const [postsPage, setPostsPage] = useState<number>(1);
  const [postsSearch, setPostsSearch] = useState<string>('');
  const [postsKindFilter, setPostsKindFilter] = useState<string>('all');
  const [postsLoading, setPostsLoading] = useState<boolean>(false);
  const [editingPost, setEditingPost] = useState<{
    id: string;
    title: string;
    caption: string;
    tagsText: string;
  } | null>(null);

  // Users moderation state
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [usersTotal, setUsersTotal] = useState<number>(0);
  const [usersPage, setUsersPage] = useState<number>(1);
  const [usersSearch, setUsersSearch] = useState<string>('');
  const [usersFilter, setUsersFilter] = useState<string>('all');
  const [usersLoading, setUsersLoading] = useState<boolean>(false);
  const [selectedUserDossier, setSelectedUserDossier] = useState<any>(null);
  const [dossierLoading, setDossierLoading] = useState<boolean>(false);
  const [suspendReasonInput, setSuspendReasonInput] = useState<string>('');
  const [planTierDraft, setPlanTierDraft] = useState<PlanTier>('free');
  const [planExpiryDraft, setPlanExpiryDraft] = useState<string>('');
  const [stepUpModal, setStepUpModal] = useState<{
    kind: 'force-password-reset' | 'support-session';
    targetUser: any;
  } | null>(null);
  const [stepUpCode, setStepUpCode] = useState<string>('');
  const [stepUpReason, setStepUpReason] = useState<string>('');
  const [stepUpInfo, setStepUpInfo] = useState<string>('');
  const [stepUpSimulatedCode, setStepUpSimulatedCode] = useState<string>('');
  const [stepUpCooldown, setStepUpCooldown] = useState<number>(0);
  const [stepUpError, setStepUpError] = useState<string>('');
  const [stepUpSending, setStepUpSending] = useState<boolean>(false);
  const [stepUpSubmitting, setStepUpSubmitting] = useState<boolean>(false);
  const [pendingTakeover, setPendingTakeover] = useState<{
    id: string;
    targetUsername: string;
    status: 'pending' | 'declined' | 'ended';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (stepUpCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setStepUpCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stepUpCooldown]);

  const requestAdminStepUpCode = useCallback(async () => {
    setStepUpError('');
    setStepUpSending(true);
    try {
      const res = await apiClient.adminRequestStepUpCode();
      if (!res.ok) {
        if (res.data?.retryAfterSeconds) {
          setStepUpCooldown(Number(res.data.retryAfterSeconds));
        }
        setStepUpError(res.data?.error || 'Could not send verification code.');
        return;
      }
      setStepUpCooldown(Number(res.data?.cooldownSeconds || 30));
      setStepUpSimulatedCode(res.data?.simulatedCode ? String(res.data.simulatedCode) : '');
      setStepUpInfo(
        res.data?.maskedEmail
          ? `A 6-digit verification code was sent to ${res.data.maskedEmail}.`
          : 'A 6-digit verification code was sent to your administrator email.'
      );
    } finally {
      setStepUpSending(false);
    }
  }, []);

  const openStepUpModal = useCallback(
    (kind: 'force-password-reset' | 'support-session', targetUser: any) => {
      setStepUpModal({ kind, targetUser });
      setStepUpCode('');
      setStepUpReason(suspendReasonInput.trim());
      setStepUpInfo('');
      setStepUpSimulatedCode('');
      setStepUpError('');
      setStepUpSubmitting(false);
      setPendingTakeover(null);
      void requestAdminStepUpCode();
    },
    [requestAdminStepUpCode, suspendReasonInput]
  );

  const closeStepUpModal = useCallback(() => {
    setStepUpModal(null);
    setStepUpCode('');
    setStepUpReason('');
    setStepUpInfo('');
    setStepUpSimulatedCode('');
    setStepUpError('');
    setStepUpSubmitting(false);
    setPendingTakeover(null);
  }, []);

  // Poll while waiting for the client to approve a pending takeover request.
  useEffect(() => {
    if (!pendingTakeover || pendingTakeover.status !== 'pending') return;
    let cancelled = false;
    const poll = async () => {
      const res = await apiClient.getSupportTakeoverStatus();
      if (cancelled || !res.ok) return;
      const tk = res.data?.takeover;
      if (!tk) return;
      if (tk.status === 'active') {
        cancelled = true;
        const targetHandle = pendingTakeover.targetUsername;
        closeStepUpModal();
        await refreshSession();
        showToast(`@${targetHandle} approved the live takeover.`, 'success');
        navigate('profile');
      } else if (tk.status === 'declined') {
        setPendingTakeover((prev) =>
          prev
            ? {
                ...prev,
                status: 'declined',
                message: `@${prev.targetUsername} declined the session takeover request.`,
              }
            : null
        );
      } else if (tk.status === 'ended') {
        setPendingTakeover((prev) =>
          prev
            ? {
                ...prev,
                status: 'ended',
                message: 'The session takeover request expired or was closed.',
              }
            : null
        );
      }
    };
    const timer = window.setInterval(() => {
      void poll();
    }, 1200);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [pendingTakeover, closeStepUpModal, refreshSession, showToast, navigate]);

  // Daily Color & Palette state
  const [dailyColorData, setDailyColorData] = useState<any>(null);
  const [dailyColorLoading, setDailyColorLoading] = useState<boolean>(false);
  const [overrideHex, setOverrideHex] = useState<string>('#8B75C9');
  const [overrideName, setOverrideName] = useState<string>('');
  const [dailyPaletteData, setDailyPaletteData] = useState<any>(null);
  const [dailyPaletteLoading, setDailyPaletteLoading] = useState<boolean>(false);
  const [overridePaletteTitle, setOverridePaletteTitle] = useState<string>('');
  const [overridePaletteColors, setOverridePaletteColors] = useState<string[]>([
    '#1E1B4B',
    '#312E81',
    '#6D28D9',
    '#A78BFA',
    '#EDE9FE',
  ]);

  // Announcements Studio state
  const [adminAnnouncements, setAdminAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState<boolean>(false);
  const [annDraft, setAnnDraft] = useState<AnnouncementDraft>(() => createEmptyAnnouncementDraft(Boolean(user?.isOwner)));
  const [annSaving, setAnnSaving] = useState<boolean>(false);
  const [newSwatchHex, setNewSwatchHex] = useState<string>('#65BFA5');

  // Team state
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [teamLoading, setTeamLoading] = useState<boolean>(false);
  const [teamEditingUserId, setTeamEditingUserId] = useState<string | null>(null);
  const [teamUsernameInput, setTeamUsernameInput] = useState<string>('');
  const [teamRoleDraft, setTeamRoleDraft] = useState<'co_owner' | 'admin' | 'moderator'>('admin');
  const [teamPermsDraft, setTeamPermsDraft] = useState<Record<AdminPermissionKey, boolean>>(() =>
    getDefaultAdminPermissions('admin')
  );
  const [teamNotesDraft, setTeamNotesDraft] = useState<string>('');
  const [teamCustomBadge, setTeamCustomBadge] = useState<'maggie_rose' | 'custom_shark' | null>(null);
  const [teamCustomBadgeLabel, setTeamCustomBadgeLabel] = useState<string>('Maggie');

  // Site Controls state
  const [controlsDraft, setControlsDraft] = useState<SiteControlsState>(
    () => siteStatus || DEFAULT_SITE_STATUS
  );
  const [controlsLoading, setControlsLoading] = useState<boolean>(false);
  const [controlsSaving, setControlsSaving] = useState<boolean>(false);

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogRecord[]>([]);
  const [auditTotal, setAuditTotal] = useState<number>(0);
  const [auditPage, setAuditPage] = useState<number>(1);
  const [auditFilter, setAuditFilter] = useState<string>('');
  const [auditLoading, setAuditLoading] = useState<boolean>(false);
  // Selected local calendar day (YYYY-MM-DD) or null for all dates; offset follows the browser.
  const [auditDate, setAuditDate] = useState<string | null>(null);
  const auditTzOffset = useMemo(() => new Date().getTimezoneOffset(), []);

  // Loaders per tab
  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const res = await apiClient.adminOverview();
      if (res.ok) {
        setOverviewData(res.data.stats);
      } else {
        showToast(res.data?.error || 'Could not load overview metrics.', 'error');
      }
    } finally {
      setOverviewLoading(false);
    }
  }, [showToast]);

  const loadTablesMeta = useCallback(async () => {
    const res = await apiClient.adminTables();
    if (res.ok && Array.isArray(res.data?.tables)) {
      setTablesList(res.data.tables);
      if (res.data.tables.length > 0) {
        setSelectedTable((prev) =>
          res.data.tables.some((t: any) => t.name === prev) ? prev : res.data.tables[0].name
        );
      }
    } else {
      showToast(res.data?.error || 'Could not load database tables.', 'error');
    }
  }, [showToast]);

  const loadTableQuery = useCallback(
    async (
      tableName: string,
      opts: { page?: number; limit?: number; sort?: string; dir?: 'asc' | 'desc'; q?: string } = {}
    ) => {
      if (!tableName) return;
      setTableLoading(true);
      try {
        const res = await apiClient.adminQueryTable(tableName, {
          page: opts.page ?? tablePage,
          limit: opts.limit ?? tableLimit,
          sort: opts.sort !== undefined ? opts.sort : tableSort,
          dir: opts.dir ?? tableDir,
          q: opts.q !== undefined ? opts.q : tableSearchRef.current,
        });
        if (res.ok) {
          setTableColumns(res.data.columns || []);
          setTableRows(res.data.rows || []);
          setTableTotal(Number(res.data.total || 0));
        } else {
          showToast(res.data?.error || `Failed querying ${tableName}`, 'error');
        }
      } finally {
        setTableLoading(false);
      }
    },
    [showToast, tableDir, tableLimit, tablePage, tableSort]
  );

  const loadPosts = useCallback(
    async (pageNum: number = postsPage) => {
      setPostsLoading(true);
      try {
        const res = await apiClient.adminPosts({ page: pageNum, limit: 25 });
        if (res.ok) {
          setAdminPosts(res.data.posts || []);
          setPostsTotal(Number(res.data.total || 0));
        } else {
          showToast(res.data?.error || 'Failed to load community posts.', 'error');
        }
      } finally {
        setPostsLoading(false);
      }
    },
    [postsPage, showToast]
  );

  const loadUsers = useCallback(
    async (pageNum: number = usersPage) => {
      setUsersLoading(true);
      try {
        const res = await apiClient.adminUsers({ page: pageNum, limit: 25 });
        if (res.ok) {
          setAdminUsers(res.data.users || []);
          setUsersTotal(Number(res.data.total || 0));
        } else {
          showToast(res.data?.error || 'Failed to load users directory.', 'error');
        }
      } finally {
        setUsersLoading(false);
      }
    },
    [showToast, usersPage]
  );

  const loadUserDossier = useCallback(
    async (userId: string) => {
      setDossierLoading(true);
      try {
        const res = await apiClient.adminUserDetail(userId);
        if (res.ok) {
          setSelectedUserDossier(res.data);
          setPlanTierDraft((res.data.user?.rawPlanTier || res.data.user?.planTier || 'free') as PlanTier);
          setPlanExpiryDraft(res.data.user?.premiumExpiresAt || '');
          setSuspendReasonInput(res.data.user?.suspendedReason || '');
        } else {
          showToast(res.data?.error || 'Could not load user dossier.', 'error');
        }
      } finally {
        setDossierLoading(false);
      }
    },
    [showToast]
  );

  const loadDailyColor = useCallback(async () => {
    setDailyColorLoading(true);
    setDailyPaletteLoading(true);
    try {
      const [colorRes, paletteRes] = await Promise.all([
        apiClient.adminDailyColor(),
        apiClient.adminDailyPalette(),
      ]);
      if (colorRes.ok) {
        setDailyColorData(colorRes.data);
        if (colorRes.data?.today?.hex) {
          setOverrideHex(colorRes.data.today.hex);
        }
      } else {
        showToast(colorRes.data?.error || 'Could not load daily color status.', 'error');
      }

      if (paletteRes.ok) {
        setDailyPaletteData(paletteRes.data);
        if (Array.isArray(paletteRes.data?.today?.colors) && paletteRes.data.today.colors.length === 5) {
          setOverridePaletteColors(
            paletteRes.data.today.colors.map((c: any) => c.hex)
          );
        }
        if (paletteRes.data?.today?.title) {
          setOverridePaletteTitle(paletteRes.data.today.title);
        }
      }
    } finally {
      setDailyColorLoading(false);
      setDailyPaletteLoading(false);
    }
  }, [showToast]);

  const loadAnnouncements = useCallback(async () => {
    setAnnouncementsLoading(true);
    try {
      const res = await apiClient.adminAnnouncements();
      if (res.ok) {
        setAdminAnnouncements(res.data.announcements || []);
      } else {
        showToast(res.data?.error || 'Could not load announcements.', 'error');
      }
    } finally {
      setAnnouncementsLoading(false);
    }
  }, [showToast]);

  const loadTeam = useCallback(async () => {
    setTeamLoading(true);
    try {
      const res = await apiClient.adminTeam();
      if (res.ok) {
        setTeamMembers(res.data.team || []);
      } else {
        showToast(res.data?.error || 'Could not load admin team.', 'error');
      }
    } finally {
      setTeamLoading(false);
    }
  }, [showToast]);

  const loadSiteControls = useCallback(async () => {
    setControlsLoading(true);
    try {
      const res = await apiClient.adminGetSiteControls();
      if (res.ok && res.data?.siteControls) {
        const next = { ...DEFAULT_SITE_STATUS, ...res.data.siteControls };
        setControlsDraft(next);
        setSiteStatus(next);
      } else {
        showToast(res.data?.error || 'Could not load site controls.', 'error');
      }
    } finally {
      setControlsLoading(false);
    }
  }, [setSiteStatus, showToast]);

  const loadAuditLogs = useCallback(
    async (pageNum: number = auditPage) => {
      setAuditLoading(true);
      try {
        const res = await apiClient.adminAuditLogs({
          page: pageNum,
          limit: 30,
          date: auditDate,
          tzOffset: auditTzOffset,
        });
        if (res.ok) {
          setAuditLogs(res.data.logs || []);
          setAuditTotal(Number(res.data.total || 0));
        } else {
          showToast(res.data?.error || 'Could not load audit logs.', 'error');
        }
      } finally {
        setAuditLoading(false);
      }
    },
    [auditPage, auditDate, auditTzOffset, showToast]
  );

  const refreshActiveTab = useCallback(() => {
    if (!user?.adminAccess || !backendStatus.d1Bound) return;
    if (activeTab === 'overview') loadOverview();
    else if (activeTab === 'tables') {
      loadTablesMeta();
      loadTableQuery(selectedTable);
    } else if (activeTab === 'posts') loadPosts(postsPage);
    else if (activeTab === 'users') loadUsers(usersPage);
    else if (activeTab === 'daily_color') loadDailyColor();
    else if (activeTab === 'announcements') loadAnnouncements();
    else if (activeTab === 'badges') loadUsers(1);
    else if (activeTab === 'team') loadTeam();
    else if (activeTab === 'site_controls') loadSiteControls();
    else if (activeTab === 'audit_logs') loadAuditLogs(auditPage);
  }, [
    activeTab,
    auditPage,
    backendStatus.d1Bound,
    loadAnnouncements,
    loadAuditLogs,
    loadDailyColor,
    loadOverview,
    loadPosts,
    loadSiteControls,
    loadTableQuery,
    loadTablesMeta,
    loadTeam,
    loadUsers,
    postsPage,
    selectedTable,
    user?.adminAccess,
    usersPage,
  ]);

  // Reload tab data only when the tab or the admin's actual role/permissions change — NOT whenever
  // the session user object is re-created (badge sync, focus checks), which wiped in-progress edits.
  const adminAccessKey = user?.adminAccess ? JSON.stringify(user.adminAccess) : '';
  const latestUserRef = useRef(user);
  latestUserRef.current = user;

  useEffect(() => {
    const currentUser = latestUserRef.current;
    if (!currentUser?.adminAccess || !backendStatus.d1Bound) return;
    const activeTabDef = DEV_TABS.find((t) => t.id === activeTab);
    if (!activeTabDef || !activeTabDef.allowed(currentUser)) return;
    if (activeTab === 'overview') loadOverview();
    else if (activeTab === 'tables') loadTablesMeta();
    else if (activeTab === 'posts') loadPosts(postsPage);
    else if (activeTab === 'users') loadUsers(usersPage);
    else if (activeTab === 'daily_color') loadDailyColor();
    else if (activeTab === 'announcements') loadAnnouncements();
    else if (activeTab === 'badges') loadUsers(1);
    else if (activeTab === 'team') loadTeam();
    else if (activeTab === 'site_controls') loadSiteControls();
    else if (activeTab === 'audit_logs') loadAuditLogs(auditPage);
  }, [
    activeTab,
    auditPage,
    backendStatus.d1Bound,
    loadAnnouncements,
    loadAuditLogs,
    loadDailyColor,
    loadOverview,
    loadPosts,
    loadSiteControls,
    loadTablesMeta,
    loadTeam,
    loadUsers,
    postsPage,
    adminAccessKey,
    usersPage,
  ]);

  useEffect(() => {
    if (activeTab === 'tables' && selectedTable && adminAccessKey && backendStatus.d1Bound) {
      loadTableQuery(selectedTable, { page: tablePage, limit: tableLimit, sort: tableSort, dir: tableDir });
    }
  }, [activeTab, backendStatus.d1Bound, loadTableQuery, selectedTable, tableDir, tableLimit, tablePage, tableSort, adminAccessKey]);

  if (!user || !user.adminAccess) {
    return (
      <section className="max-w-xl mx-auto py-14 px-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[var(--danger)]/12 border border-[var(--danger)]/30 text-[var(--danger)] flex items-center justify-center">
            <Lock size={20} />
          </div>
          <h1 className="text-xl font-bold text-[var(--text)]">Administrator Tools are for staff</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {!user
              ? 'Sign in with an administrator or owner account to open Administrator Tools.'
              : 'Your account does not have administrator permissions to open Administrator Tools.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {!user ? (
              <button
                type="button"
                onClick={() =>
                  setAuthModal({
                    open: true,
                    reason: 'Sign in with your administrator credentials.',
                  })
                }
                className="px-4 py-2 rounded-xl text-xs font-medium cursor-pointer min-h-10"
                style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
              >
                Sign in
              </button>
            ) : null}
            <PageLink
              page="home"
              className="px-4 py-2 rounded-xl text-xs font-medium border border-[var(--border)] bg-[var(--panel)] text-[var(--text)] cursor-pointer hover:bg-[var(--panel-hover)] min-h-10"
            >
              Return home
            </PageLink>
          </div>
        </div>
      </section>
    );
  }

  // The Owner and Co-Owners share owner rights; only the Owner can appoint or change Co-Owners.
  const isTrueConsoleOwner = Boolean(
    user.isOwner || user.adminAccess.isPermanentOwner || user.adminAccess.role === 'owner'
  );
  const isConsoleOwner = isTrueConsoleOwner || user.adminAccess.role === 'co_owner';
  const canElevatedUserOps = Boolean(
    isConsoleOwner || (user.adminAccess.role === 'admin' && hasPerm(user, 'moderate_users'))
  );

  const canTargetElevatedUser = (
    target: any,
    kind: 'support-session' | 'force-password-reset' = 'force-password-reset'
  ): boolean => {
    if (!canElevatedUserOps || !target || target.id === user.id) return false;
    const targetRole = target.adminAccess?.role || target.admin_role || null;
    // Nobody can take over or force-reset Owner.
    if (target.isOwner || targetRole === 'owner') return false;
    if (targetRole === 'co_owner' && !isTrueConsoleOwner) return false;
    // Admins can take over other Admins; only Owner/Co-Owner can force-reset another Admin.
    if (targetRole === 'admin' && kind !== 'support-session' && !isConsoleOwner) return false;
    return true;
  };

  const handleCancelPendingTakeover = async () => {
    await apiClient.endSupportTakeover();
    closeStepUpModal();
    showToast('Takeover request cancelled.', 'info');
  };

  const handleStepUpSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!stepUpModal) return;
    const cleanCode = stepUpCode.replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(cleanCode)) {
      setStepUpError('Enter the 6-digit email verification code.');
      return;
    }
    setStepUpError('');
    setStepUpSubmitting(true);
    try {
      if (stepUpModal.kind === 'force-password-reset') {
        const res = await apiClient.adminForcePasswordReset(stepUpModal.targetUser.id, {
          code: cleanCode,
          reason: stepUpReason.trim() || undefined,
        });
        if (!res.ok) {
          setStepUpError(res.data?.error || 'Could not force password reset.');
          return;
        }
        const targetId = stepUpModal.targetUser.id;
        const targetHandle = stepUpModal.targetUser.username;
        closeStepUpModal();
        showToast(
          `Blocked @${targetHandle}'s current password and signed out all sessions. They must reset their password via email.`,
          'success'
        );
        await Promise.all([loadUsers(usersPage), loadUserDossier(targetId)]);
        return;
      }

      const res = await apiClient.adminStartSupportSession(stepUpModal.targetUser.id, {
        code: cleanCode,
        reason: stepUpReason.trim() || undefined,
      });
      if (!res.ok) {
        setStepUpError(res.data?.error || 'Could not request session takeover.');
        return;
      }
      const targetHandle = stepUpModal.targetUser.username;
      setPendingTakeover({
        id: String(res.data?.takeoverId || res.data?.supportSession?.id || ''),
        targetUsername: targetHandle,
        status: 'pending',
        message: `Waiting for @${targetHandle} to click Approve on their screen...`,
      });
    } finally {
      setStepUpSubmitting(false);
    }
  };

  const activeSessionCount = selectedUserDossier?.user
    ? Array.isArray(selectedUserDossier.activeSessions)
      ? selectedUserDossier.activeSessions.length
      : Number(selectedUserDossier.activeSessions ?? 0)
    : 0;

  // Filtered Posts / Users / Audit Logs
  const filteredPosts = adminPosts.filter((p) => {
    if (postsKindFilter !== 'all' && p.kind !== postsKindFilter) return false;
    if (!postsSearch.trim()) return true;
    const q = postsSearch.trim().toLowerCase();
    return (
      String(p.title || '').toLowerCase().includes(q) ||
      String(p.caption || '').toLowerCase().includes(q) ||
      String(p.author_username || '').toLowerCase().includes(q)
    );
  });

  const filteredUsers = adminUsers.filter((u) => {
    if (usersFilter === 'verified' && !u.verifiedEmail) return false;
    if (usersFilter === 'suspended' && !u.isSuspended) return false;
    if (usersFilter === 'frozen' && u.accountStatus !== 'frozen' && !u.frozenAt) return false;
    if (usersFilter === 'watchlisted' && !u.watchlisted) return false;
    if (usersFilter === 'paid') {
      const effectiveTier = String(u.planTier || u.plan_tier || 'free');
      if (!isPaidTier(effectiveTier)) {
        return false;
      }
    }
    if (usersFilter === 'owner' && !u.isOwner) return false;
    if (!usersSearch.trim()) return true;
    const q = usersSearch.trim().toLowerCase();
    return (
      String(u.username || '').toLowerCase().includes(q) ||
      String(u.display_name || '').toLowerCase().includes(q) ||
      String(u.email || '').toLowerCase().includes(q)
    );
  });

  const filteredAuditLogs = auditLogs.filter((log) => {
    if (!auditFilter.trim()) return true;
    const q = auditFilter.trim().toLowerCase();
    return (
      String(log.action || '').toLowerCase().includes(q) ||
      String(log.actorUsername || '').toLowerCase().includes(q) ||
      String(log.targetType || '').toLowerCase().includes(q) ||
      String(log.targetId || '').toLowerCase().includes(q)
    );
  });

  // Table handlers
  const handleExportTable = async (format: 'csv' | 'json') => {
    if (!selectedTable) return;
    const res = await apiClient.adminExportTable(selectedTable, {
      format,
      sort: tableSort || undefined,
      dir: tableDir,
      q: tableSearch || undefined,
      limit: 1000,
    });
    if (!res.ok) {
      showToast(res.error?.message || 'Table export failed.', 'error');
      return;
    }
    const ext = format === 'csv' ? 'csv' : 'json';
    const mime = format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json';
    downloadTextFile(`${selectedTable}.${ext}`, res.text, mime);
    showToast(`Exported ${selectedTable}.${ext}`, 'success');
  };

  // Post handlers
  const handleSavePostEdit = async () => {
    if (!editingPost) return;
    const tags = editingPost.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const res = await apiClient.adminUpdatePost(editingPost.id, {
      title: editingPost.title,
      caption: editingPost.caption,
      tags,
    });
    if (!res.ok) {
      showToast(res.data?.error || 'Could not update post.', 'error');
      return;
    }
    showToast('Post updated.', 'success');
    setEditingPost(null);
    loadPosts(postsPage);
  };

  const handleDeletePost = async (post: any) => {
    const ok = await openConfirm({
      title: 'Delete community post?',
      message: `Remove "${post.title || post.id}" permanently from the Community Feed?`,
      confirmLabel: 'Delete Post',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.adminDeletePost(post.id);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not delete post.', 'error');
      return;
    }
    showToast('Post deleted.', 'success');
    loadPosts(postsPage);
  };

  // User dossier handlers
  const handleSuspendToggle = async (targetUser: any) => {
    const isCurrentlySuspended = Boolean(targetUser.suspendedAt || targetUser.isSuspended);
    if (isCurrentlySuspended) {
      const ok = await openConfirm({
        title: `Unsuspend @${targetUser.username}?`,
        message: 'Restore login access and active account privileges for this user?',
        confirmLabel: 'Unsuspend',
      });
      if (!ok) return;
      const res = await apiClient.adminUnsuspendUser(targetUser.id);
      if (!res.ok) {
        showToast(res.data?.error || 'Could not unsuspend user.', 'error');
        return;
      }
      showToast(`@${targetUser.username} unsuspended.`, 'success');
    } else {
      const ok = await openConfirm({
        title: `Suspend @${targetUser.username}?`,
        message: `Immediately revoke sessions and block logins for @${targetUser.username}?`,
        confirmLabel: 'Suspend Account',
        destructive: true,
      });
      if (!ok) return;
      const res = await apiClient.adminSuspendUser(targetUser.id, suspendReasonInput.trim());
      if (!res.ok) {
        showToast(res.data?.error || 'Could not suspend user.', 'error');
        return;
      }
      showToast(`@${targetUser.username} suspended.`, 'success');
    }
    await Promise.all([loadUsers(usersPage), loadUserDossier(targetUser.id)]);
  };

  const handleRevokeUserSessions = async (targetUserId: string, sessionId?: string) => {
    const ok = await openConfirm({
      title: sessionId ? 'Revoke selected session?' : 'Revoke all active sessions?',
      message: sessionId
        ? 'Sign out this specific device immediately?'
        : 'Sign this user out from every active device?',
      confirmLabel: 'Revoke',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.adminRevokeUserSessions(targetUserId, sessionId);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not revoke session.', 'error');
      return;
    }
    showToast('Sessions revoked.', 'success');
    loadUserDossier(targetUserId);
  };

  const handleDeleteUser = async (targetUser: any) => {
    const ok = await openConfirm({
      title: `Permanently delete @${targetUser.username}?`,
      message:
        'This destroys their account, saved colors, palettes, posts, and active sessions. This cannot be undone.',
      confirmLabel: 'Delete Account',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.adminDeleteUser(targetUser.id);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not delete user.', 'error');
      return;
    }
    showToast(`Deleted @${targetUser.username}.`, 'success');
    setSelectedUserDossier(null);
    loadUsers(usersPage);
  };

  // Daily Color handlers
  const handleResetDailyColor = async () => {
    const ok = await openConfirm({
      title: "Reset today's Color of the Day?",
      message: 'Replace the current pick with a freshly generated eligible catalog color?',
      confirmLabel: 'Reset Today',
    });
    if (!ok) return;
    const res = await apiClient.adminResetDailyColor();
    if (!res.ok) {
      showToast(res.data?.error || 'Could not reset daily color.', 'error');
      return;
    }
    showToast(`Today's color reset to ${res.data.today?.hex}`, 'success');
    loadDailyColor();
  };

  const handleOverrideDailyColor = async () => {
    const cleanHex = normalizeHex(overrideHex);
    if (!cleanHex) {
      showToast('Enter a valid #RRGGBB hex color for the override.', 'error');
      return;
    }
    const res = await apiClient.adminOverrideDailyColor({
      hex: cleanHex,
      name: overrideName.trim() || undefined,
    });
    if (!res.ok) {
      showToast(res.data?.error || 'Could not override daily color.', 'error');
      return;
    }
    showToast(`Overrode today's color to ${res.data.today?.hex}`, 'success');
    setOverrideName('');
    loadDailyColor();
  };

  const handleClearDailyHistory = async (scope: 'past' | 'all') => {
    const ok = await openConfirm({
      title: scope === 'all' ? 'Clear ALL daily color history?' : 'Clear past daily color history?',
      message:
        scope === 'all'
          ? 'Removes past picks AND today’s pick so the daily color regenerates cleanly on next request.'
          : 'Clears past cooldown history while leaving today’s pick active.',
      confirmLabel: 'Clear History',
      destructive: scope === 'all',
    });
    if (!ok) return;
    const res = await apiClient.adminClearDailyColorHistory(scope);
    if (!res.ok) {
      showToast(res.data?.error || 'Failed to clear history.', 'error');
      return;
    }
    showToast(`Cleared ${scope} daily color history.`, 'success');
    loadDailyColor();
  };

  // Palette of the Day handlers
  const handleResetDailyPalette = async () => {
    const ok = await openConfirm({
      title: 'Reset Palette of the Day?',
      message:
        'Draws a new harmonically cohesive 5-color palette with 5 distinct catalog colors and a unique title.',
      confirmLabel: 'Reset Palette',
    });
    if (!ok) return;
    const res = await apiClient.adminResetDailyPalette();
    if (!res.ok) {
      showToast(res.data?.error || 'Could not reset Palette of the Day.', 'error');
      return;
    }
    showToast(`Palette of the Day reset to "${res.data.today?.title}"`, 'success');
    loadDailyColor();
  };

  const handleRandomizePaletteDraft = () => {
    const entries = pickUniformRandomPalette(COLOR_CATALOG, 5, undefined, overridePaletteColors);
    const existingTitles = (dailyPaletteData?.history || []).map((h: any) => String(h.title || ''));
    const nextTitle = generateUniquePaletteTitle(entries, existingTitles);
    setOverridePaletteColors(entries.map((e) => e.hex));
    setOverridePaletteTitle(nextTitle);
  };

  const handleOverrideDailyPalette = async () => {
    const cleaned: string[] = [];
    const seen = new Set<string>();
    for (const raw of overridePaletteColors) {
      const norm = normalizeHex(raw);
      if (!norm) {
        showToast('All 5 palette slots must be valid #RRGGBB hex codes.', 'error');
        return;
      }
      if (seen.has(norm)) {
        showToast('All 5 palette slots must be distinct colors (no duplicate hex codes).', 'error');
        return;
      }
      seen.add(norm);
      cleaned.push(norm);
    }
    if (cleaned.length !== 5) {
      showToast('Exactly 5 distinct colors are required.', 'error');
      return;
    }
    const res = await apiClient.adminOverrideDailyPalette({
      title: overridePaletteTitle.trim() || undefined,
      colors: cleaned,
    });
    if (!res.ok) {
      showToast(res.data?.error || 'Could not override Palette of the Day.', 'error');
      return;
    }
    showToast(`Set Palette of the Day to "${res.data.today?.title}"`, 'success');
    loadDailyColor();
  };

  const handleClearDailyPaletteHistory = async (scope: 'past' | 'all') => {
    const ok = await openConfirm({
      title:
        scope === 'all'
          ? 'Clear ALL Palette of the Day history?'
          : 'Clear past Palette of the Day history?',
      message:
        scope === 'all'
          ? 'Clears past palettes and regenerates a fresh cohesive 5-color Palette of the Day.'
          : 'Clears archived past palettes while keeping the current Palette of the Day active.',
      confirmLabel: 'Clear Palette History',
      destructive: scope === 'all',
    });
    if (!ok) return;
    const res = await apiClient.adminClearDailyPaletteHistory(scope);
    if (!res.ok) {
      showToast(res.data?.error || 'Failed to clear palette history.', 'error');
      return;
    }
    showToast(`Cleared ${scope} Palette of the Day history.`, 'success');
    loadDailyColor();
  };

  // Announcement Studio handlers
  const updateDraftStyle = (patch: Partial<AnnouncementStyleConfig>) => {
    setAnnDraft((prev) => ({
      ...prev,
      style: { ...prev.style, ...patch },
    }));
  };

  const visibleAnnouncementPresets = ANNOUNCEMENT_STYLE_PRESETS.filter(
    (preset) => !preset.ownerOnly || user?.isOwner
  );

  const handleApplyPreset = (presetIndex: number) => {
    const preset = visibleAnnouncementPresets[presetIndex];
    if (!preset) return;
    setAnnDraft((prev) => ({
      ...prev,
      style: { ...preset.style },
      colors: [...preset.colors],
    }));
  };

  const handleSaveAnnouncement = async () => {
    if (!annDraft.title.trim()) {
      showToast('Announcement title is required.', 'error');
      return;
    }
    if (!isSafeAnnouncementUrl(annDraft.ctaUrl)) {
      showToast('CTA URL must be empty, a relative /path, #anchor, or http(s):// link.', 'error');
      return;
    }
    setAnnSaving(true);
    try {
      const payload = {
        title: annDraft.title.trim(),
        body: annDraft.body,
        badgeLabel: annDraft.badgeLabel.trim(),
        ctaLabel: annDraft.ctaLabel.trim(),
        ctaUrl: annDraft.ctaUrl.trim(),
        colors: annDraft.colors.map((c) => normalizeHex(c)).filter(Boolean),
        style: annDraft.style,
        priority: Number(annDraft.priority) || 100,
        dismissible: Boolean(annDraft.dismissible),
        active: Boolean(annDraft.active),
        startsAt: annDraft.startsAt.trim() || null,
        expiresAt: annDraft.expiresAt.trim() || null,
      };
      const res = annDraft.id
        ? await apiClient.adminUpdateAnnouncement(annDraft.id, payload)
        : await apiClient.adminCreateAnnouncement(payload);
      if (!res.ok) {
        showToast(res.data?.error || 'Could not save announcement.', 'error');
        return;
      }
      showToast(annDraft.id ? 'Announcement updated.' : 'Announcement published.', 'success');
      setAnnDraft(createEmptyAnnouncementDraft(Boolean(user?.isOwner)));
      await Promise.all([loadAnnouncements(), refreshAnnouncements()]);
    } finally {
      setAnnSaving(false);
    }
  };

  const handleEditAnnouncement = (record: AnnouncementRecord) => {
    setAnnDraft({
      id: record.id,
      title: record.title,
      body: record.body || '',
      badgeLabel: record.badgeLabel || '',
      ctaLabel: record.ctaLabel || '',
      ctaUrl: record.ctaUrl || '',
      colors: Array.isArray(record.colors) ? [...record.colors] : [],
      style: { ...ANNOUNCEMENT_STYLE_PRESETS[0].style, ...(record.style || {}) },
      priority: record.priority ?? 100,
      dismissible: Boolean(record.dismissible),
      active: Boolean(record.active),
      startsAt: record.startsAt || '',
      expiresAt: record.expiresAt || '',
    });
  };

  const handleToggleAnnouncementActive = async (record: AnnouncementRecord) => {
    const res = await apiClient.adminUpdateAnnouncement(record.id, { active: !record.active });
    if (!res.ok) {
      showToast(res.data?.error || 'Could not toggle announcement status.', 'error');
      return;
    }
    showToast(record.active ? 'Announcement paused.' : 'Announcement activated.', 'success');
    await Promise.all([loadAnnouncements(), refreshAnnouncements()]);
  };

  const handleDeleteAnnouncement = async (record: AnnouncementRecord) => {
    const ok = await openConfirm({
      title: 'Delete announcement?',
      message: `Remove "${record.title}" permanently?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.adminDeleteAnnouncement(record.id);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not delete announcement.', 'error');
      return;
    }
    showToast('Announcement deleted.', 'success');
    if (annDraft.id === record.id) {
      setAnnDraft(createEmptyAnnouncementDraft(Boolean(user?.isOwner)));
    }
    await Promise.all([loadAnnouncements(), refreshAnnouncements()]);
  };

  // Team handlers
  const handleSaveTeamMember = async () => {
    if (!teamEditingUserId && !teamUsernameInput.trim()) {
      showToast('Enter an existing @username to add to the admin team.', 'error');
      return;
    }
    const customBadgePayload = isConsoleOwner
      ? {
          customBadge: teamCustomBadge,
          customBadgeLabel:
            teamCustomBadge === 'maggie_rose'
              ? teamCustomBadgeLabel.trim() || 'Maggie'
              : teamCustomBadge === 'custom_shark'
                ? teamCustomBadgeLabel.trim() || 'Shark'
                : null,
        }
      : {};
    const payload = teamEditingUserId
      ? {
          userId: teamEditingUserId,
          role: teamRoleDraft,
          permissions: teamPermsDraft,
          notes: teamNotesDraft.trim(),
          ...customBadgePayload,
        }
      : {
          username: teamUsernameInput.trim().replace(/^@/, ''),
          role: teamRoleDraft,
          permissions: teamPermsDraft,
          notes: teamNotesDraft.trim(),
          ...customBadgePayload,
        };
    const res = await apiClient.adminUpsertTeamMember(payload);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not save team member.', 'error');
      return;
    }
    showToast('Admin team permissions saved.', 'success');
    setTeamEditingUserId(null);
    setTeamUsernameInput('');
    setTeamNotesDraft('');
    setTeamCustomBadge(null);
    setTeamCustomBadgeLabel('Maggie');
    loadTeam();
    refreshSession();
  };

  const handleRevokeTeamMember = async (member: any) => {
    const ok = await openConfirm({
      title: `Revoke admin access for @${member.username}?`,
      message: 'This user will immediately lose Administrator Tools access.',
      confirmLabel: 'Revoke Access',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.adminRemoveTeamMember(member.userId);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not revoke admin access.', 'error');
      return;
    }
    showToast(`Revoked admin access for @${member.username}.`, 'success');
    loadTeam();
  };

  // Site Controls handlers
  const toggleDraftRouteList = (
    field: 'underConstructionPages' | 'comingSoonPages',
    routeId: RouteId
  ) => {
    setControlsDraft((prev) => {
      const current = Array.isArray(prev[field]) ? prev[field] : [];
      const exists = current.includes(routeId);
      const nextPages = exists ? current.filter((p) => p !== routeId) : [...current, routeId];
      return { ...prev, [field]: nextPages };
    });
  };

  const toggleConstructionRoute = (routeId: RouteId) => {
    toggleDraftRouteList('underConstructionPages', routeId);
  };

  const toggleComingSoonRoute = (routeId: RouteId) => {
    toggleDraftRouteList('comingSoonPages', routeId);
  };

  const handleSaveSiteControls = async () => {
    setControlsSaving(true);
    try {
      const res = await apiClient.adminUpdateSiteControls(controlsDraft);
      if (!res.ok) {
        showToast(res.data?.error || 'Could not save site controls.', 'error');
        return;
      }
      const next = { ...DEFAULT_SITE_STATUS, ...res.data.siteControls };
      setControlsDraft(next);
      setSiteStatus(next);
      await refreshSiteStatus();
      showToast('Site controls updated.', 'success');
    } finally {
      setControlsSaving(false);
    }
  };

  const handleRevokeAllSessions = async () => {
    const ok = await openConfirm({
      title: 'Revoke ALL non-admin sessions?',
      message:
        'Immediately signs out every non-admin Prizm account across all browsers. Admin sessions stay active.',
      confirmLabel: 'Revoke All Sessions',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.adminRevokeAllSessions();
    if (!res.ok) {
      showToast(res.data?.error || 'Failed to revoke non-admin sessions.', 'error');
      return;
    }
    showToast(`Revoked ${res.data.revokedCount ?? 0} non-admin session(s).`, 'success');
  };

  const previewAnnouncementRecord: AnnouncementRecord = {
    id: annDraft.id || 'preview_draft',
    title: annDraft.title || 'Announcement Preview',
    body: annDraft.body,
    badgeLabel: annDraft.badgeLabel,
    ctaLabel: annDraft.ctaLabel,
    ctaUrl: annDraft.ctaUrl,
    colors: annDraft.colors,
    style: annDraft.style,
    priority: Number(annDraft.priority) || 100,
    dismissible: annDraft.dismissible,
    active: true,
    startsAt: annDraft.startsAt || null,
    expiresAt: annDraft.expiresAt || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    author: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarDataUrl: user.avatarDataUrl,
      isOwner: Boolean(user.isOwner),
      isAdmin: Boolean(user.isAdmin),
      isModerator: Boolean(user.isModerator || user.adminAccess?.role === 'moderator'),
      isPro: Boolean(user.isPro),
      badge: user.badge ?? null,
      customBadge: user.customBadge ?? null,
      customBadgeLabel: user.customBadgeLabel ?? null,
      effectivePlanLabel: user.effectivePlanLabel,
      planTier: user.planTier,
    },
  };

  const urlIsValid = isSafeAnnouncementUrl(annDraft.ctaUrl);

  return (
    <div data-clarity-mask="true" className="space-y-6 pb-10">
      {/* Console Header */}
      <header className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-[var(--accent)] flex items-center justify-center shrink-0">
              <Terminal size={20} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-[var(--text)] tracking-tight">
                  Administrator Tools
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                Signed in as @{user.username}, role: {user.adminAccess.role}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PageLink
              page="updates"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer transition-colors min-h-10"
            >
              <Megaphone size={14} />
              <span>Site updates</span>
            </PageLink>
            <button
              type="button"
              onClick={refreshActiveTab}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer transition-colors min-h-10"
            >
              <RefreshCw size={14} />
              <span>Refresh view</span>
            </button>
          </div>
        </div>

        {/* Permission-Filtered Tabs */}
        <div className="mt-5 flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-4">
          {availableTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer min-h-10 ${
                  isActive
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)] shadow-sm'
                    : 'bg-[var(--panel)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel-hover)] border border-[var(--border)]'
                }`}>
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <section className="space-y-6">
          {overviewLoading && !overviewData ? (
            <div className="p-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--text-secondary)] text-center">
              Loading platform analytics...
            </div>
          ) : overviewData ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
                  <div className="text-xs text-[var(--text-secondary)]">Total accounts</div>
                  <div className="text-2xl font-bold text-[var(--text)]">{overviewData.users?.total ?? 0}</div>
                  <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {overviewData.users?.verified ?? 0} verified,{' '}
                    {overviewData.users?.frozen ?? 0} frozen,{' '}
                    {overviewData.users?.suspended ?? 0} suspended,{' '}
                    {overviewData.users?.watchlisted ?? 0} watchlisted, Free:{' '}
                    {overviewData.users?.tierCounts?.free ?? 0}, Plus:{' '}
                    {overviewData.users?.tierCounts?.plus ?? 0}, Pro:{' '}
                    {overviewData.users?.tierCounts?.pro ?? 0}, Moderators:{' '}
                    {overviewData.users?.tierCounts?.moderator ?? 0}, Admins:{' '}
                    {overviewData.users?.tierCounts?.admin ?? 0}, Owner:{' '}
                    {overviewData.users?.tierCounts?.owner ?? 0}
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
                  <div className="text-xs text-[var(--text-secondary)]">Active sessions</div>
                  <div className="text-2xl font-bold text-[var(--text)]">{overviewData.sessions?.active ?? 0}</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Plus: {overviewData.users?.tierCounts?.plus ?? 0}, Pro:{' '}
                    {overviewData.users?.tierCounts?.pro ?? 0}
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
                  <div className="text-xs text-[var(--text-secondary)]">Community posts</div>
                  <div className="text-2xl font-bold text-[var(--text)]">{overviewData.posts?.total ?? 0}</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {overviewData.posts?.byKind?.palette ?? 0} palettes,{' '}
                    {overviewData.posts?.byKind?.color ?? 0} colors,{' '}
                    {overviewData.posts?.byKind?.note ?? 0} notes
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
                  <div className="text-xs text-[var(--text-secondary)]">Saved assets &amp; engagement</div>
                  <div className="text-2xl font-bold text-[var(--text)]">
                    {(overviewData.engagement?.savedColors ?? 0) +
                      (overviewData.engagement?.savedPalettes ?? 0)}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {overviewData.engagement?.likes ?? 0} likes,{' '}
                    {overviewData.engagement?.saves ?? 0} saves,{' '}
                    {overviewData.engagement?.savedColors ?? 0} colors,{' '}
                    {overviewData.engagement?.savedPalettes ?? 0} palettes
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
                  <div className="text-xs text-[var(--text-secondary)]">AI studio usage</div>
                  <div className="text-2xl font-bold text-[var(--text)]">
                    {overviewData.ai?.today?.credits ?? 0} cr
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Today ({overviewData.ai?.today?.moodUses ?? 0} moods), Total{' '}
                    {overviewData.ai?.allTime?.credits ?? 0} cr
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
                  <div className="text-xs text-[var(--text-secondary)]">Daily color &amp; audits</div>
                  <div className="text-2xl font-bold font-mono text-[var(--text)] flex items-center gap-2">
                    {overviewData.dailyColor?.today?.hex ? (
                      <span
                        className="w-5 h-5 rounded-md border border-white/20 shrink-0"
                        style={{ backgroundColor: overviewData.dailyColor.today.hex }}
                      />
                    ) : null}
                    <span>{overviewData.dailyColor?.today?.hex || '—'}</span>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {overviewData.announcements?.active ?? 0}/{overviewData.announcements?.total ?? 0}{' '}
                    announcements, {overviewData.auditLogsCount ?? 0} audits
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                  <h2 className="text-sm font-medium text-[var(--text)]">Recent accounts</h2>
                  <div className="space-y-2">
                    {(overviewData.recentUsers || []).map((u: any) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {u.avatar_data_url || u.avatarDataUrl ? (
                            <img
                              src={u.avatar_data_url || u.avatarDataUrl}
                              alt={u.display_name || u.username}
                              className="w-8 h-8 rounded-[20%] object-cover border border-[var(--border)] shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-[20%] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-medium shrink-0">
                              {getInitials(u.display_name || u.username)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[var(--text)] truncate">
                              {u.display_name || u.username}
                            </div>
                            <div className="text-xs text-[var(--text-secondary)] truncate">
                              @{u.username}, {u.plan_tier}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs text-[var(--text-secondary)] shrink-0">
                          {formatDateTime(u.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-medium text-[var(--text)]">Recent community posts</h2>
                    <span className="text-xs text-[var(--text-secondary)]">
                      {overviewData.announcements?.active ?? 0} active announcements,{' '}
                      {overviewData.auditLogsCount ?? 0} audit events
                    </span>
                  </div>
                  <div className="space-y-2">
                    {(overviewData.recentPosts || []).map((p: any) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[var(--text)] truncate">
                            {p.title || '(Untitled)'}
                          </div>
                          <div className="text-xs text-[var(--text-secondary)] truncate">
                            {p.kind}, @{p.author_username || 'unknown'}
                          </div>
                        </div>
                        <span className="text-xs text-[var(--text-secondary)] shrink-0">
                          {formatDateTime(p.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <AdminSafetyAlertsPanel showToast={showToast} />
              <SafetyReviewPanel showToast={showToast} />
            </>
          ) : null}
        </section>
      )}

      {/* Owner-only: Excel download + live Google Sheet (above the table viewer) */}
      {activeTab === 'tables' && isTrueConsoleOwner ? <OwnerDataExportPanel /> : null}

      {/* TAB 2: DATABASE TABLES */}
      {activeTab === 'tables' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Table list: exactly 14 rows tall (34px rows + 6px gaps), then it scrolls. On desktop
              its height sets the row height, and the data panel beside it matches it. */}
          <div className="lg:col-span-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
            <h2 className="text-sm font-medium text-[var(--text)]">Database tables</h2>
            <div className="h-[554px] max-h-[554px] overflow-y-auto overscroll-contain space-y-1.5 -mr-2 pr-2">
              {tablesList.map((t: any) => (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => {
                    setSelectedTable(t.name);
                    setTablePage(1);
                    setTableSort('');
                    tableSearchRef.current = '';
                    setTableSearch('');
                  }}
                  className={`w-full h-[34px] shrink-0 flex items-center justify-between px-3 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                    selectedTable === t.name
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'bg-[var(--panel)] text-[var(--text)] hover:bg-[var(--panel-hover)] border-[var(--border)]'
                  }`}
                >
                  <span className="font-mono truncate">{t.name}</span>
                  <span className="text-xs opacity-80">{t.rowCount}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Data panel: on desktop it fills exactly the table list's height (absolute inner layer, so
              its own content never makes the row taller); the rows scroll inside it. */}
          <div className="lg:col-span-9 relative rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
           <div className="flex flex-col gap-4 p-4 sm:p-5 lg:absolute lg:inset-0">
            <div className="flex flex-wrap items-end gap-3 shrink-0">
              <div className="flex-1 min-w-[180px]">
                <label className="block text-xs text-[var(--text-secondary)] mb-1">
                  Search rows in {selectedTable}
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
                    />
                    <input
            aria-label="Filter row values"
                      type="text"
                      value={tableSearch}
                      onChange={(e) => {
                        tableSearchRef.current = e.target.value;
                        setTableSearch(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          setTablePage(1);
                          loadTableQuery(selectedTable, { page: 1, q: tableSearch });
                        }
                      }}
                      placeholder="Filter row values..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTablePage(1);
                      loadTableQuery(selectedTable, { page: 1, q: tableSearch });
                    }}
                    className="px-3 py-2 rounded-xl text-xs font-medium cursor-pointer min-h-10"
                    style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                  >
                    Query
                  </button>
                </div>
              </div>

              <div className="w-36">
                <CustomSelect
                  label="Sort column"
                  value={tableSort}
                  onChange={(val) => {
                    setTableSort(val);
                    setTablePage(1);
                  }}
                  options={[
                    { value: '', label: 'Default order' },
                    ...tableColumns.map((col: any) => ({ value: col.name, label: col.name })),
                  ]}
                />
              </div>

              <div className="w-28">
                <CustomSelect
                  label="Direction"
                  value={tableDir}
                  onChange={(val) => setTableDir(val === 'asc' ? 'asc' : 'desc')}
                  options={[
                    { value: 'desc', label: 'DESC' },
                    { value: 'asc', label: 'ASC' },
                  ]}
                />
              </div>

              <div className="w-24">
                <CustomSelect
                  label="Rows"
                  value={String(tableLimit)}
                  onChange={(val) => {
                    setTableLimit(Number(val) || 25);
                    setTablePage(1);
                  }}
                  options={['25', '50', '100']}
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleExportTable('csv')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                >
                  <Download size={13} />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportTable('json')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                >
                  <Download size={13} />
                  <span>JSON</span>
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 max-h-[554px] lg:max-h-none overflow-auto overscroll-contain rounded-xl border border-[var(--border)]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr>
                    {tableColumns.map((col: any) => (
                      <th
                        key={col.name}
                        className="sticky top-0 z-[1] bg-[var(--panel)] shadow-[inset_0_-1px_0_var(--border)] px-3 py-2.5 font-mono font-medium text-[var(--text)] whitespace-nowrap"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (tableSort === col.name) {
                              setTableDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                            } else {
                              setTableSort(col.name);
                              setTableDir('asc');
                            }
                          }}
                          className="hover:text-[var(--accent)] cursor-pointer"
                        >
                          {col.name}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableLoading ? (
                    <tr>
                      <td
                        colSpan={Math.max(1, tableColumns.length)}
                        className="px-4 py-6 text-center text-[var(--text-secondary)]"
                      >
                        Running query...
                      </td>
                    </tr>
                  ) : tableRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={Math.max(1, tableColumns.length)}
                        className="px-4 py-6 text-center text-[var(--text-secondary)]"
                      >
                        No matching rows found.
                      </td>
                    </tr>
                  ) : (
                    tableRows.map((row: any, rIdx: number) => (
                      <tr key={row.id || rIdx} className="border-b border-[var(--border)]/60 hover:bg-[var(--panel)]/50">
                        {tableColumns.map((col: any) => {
                          const formatted = formatCellValue(row[col.name]);
                          return (
                            <td
                              key={col.name}
                              title={formatted}
                              className="px-3 py-2 font-mono text-xs text-[var(--text-secondary)] max-w-[220px] truncate"
                            >
                              {formatted}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] shrink-0">
              <span>{tableTotal} matching row(s)</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={tablePage <= 1}
                  onClick={() => setTablePage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] disabled:opacity-40 cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                  aria-label="Previous table page"
                >
                  <ChevronLeft size={14} />
                </button>
                <span>
                  Page {tablePage} of {Math.max(1, Math.ceil(tableTotal / tableLimit))}
                </span>
                <button
                  type="button"
                  disabled={tablePage * tableLimit >= tableTotal}
                  onClick={() => setTablePage((p) => p + 1)}
                  className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] disabled:opacity-40 cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                  aria-label="Next table page"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
           </div>
          </div>
        </section>
      )}

      {/* TAB 3: POSTS MODERATION */}
      {activeTab === 'posts' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-3 flex-1">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Filter loaded posts</label>
                <input
            aria-label="Title, caption, or @author"
                  type="text"
                  value={postsSearch}
                  onChange={(e) => setPostsSearch(e.target.value)}
                  placeholder="Title, caption, or @author..."
                  className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div className="w-40">
                <CustomSelect
                  label="Kind"
                  value={postsKindFilter}
                  onChange={(v) => setPostsKindFilter(v)}
                  options={[
                    { value: 'all', label: 'All Kinds' },
                    { value: 'palette', label: 'Palette' },
                    { value: 'color', label: 'Color' },
                    { value: 'note', label: 'Note' },
                  ]}
                />
              </div>
            </div>
            <div className="text-xs text-[var(--text-secondary)]">{postsTotal} total posts</div>
          </div>

          {editingPost && (
            <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-[var(--text)]">Edit Post #{editingPost.id}</h3>
                <button
                  type="button"
                  onClick={() => setEditingPost(null)}
                  className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                  aria-label="Cancel post edit"
                >
                  <X size={15} />
                </button>
              </div>
              <input
            aria-label="Post title"
                type="text"
                value={editingPost.title}
                onChange={(e) => setEditingPost((p) => (p ? { ...p, title: e.target.value } : null))}
                placeholder="Post title"
                className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
              />
              <textarea
            aria-label="Caption"
                rows={3}
                value={editingPost.caption}
                onChange={(e) => setEditingPost((p) => (p ? { ...p, caption: e.target.value } : null))}
                placeholder="Caption"
                className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
              />
              <input
            aria-label="Comma-separated tags"
                type="text"
                value={editingPost.tagsText}
                onChange={(e) => setEditingPost((p) => (p ? { ...p, tagsText: e.target.value } : null))}
                placeholder="Comma-separated tags (e.g. minimal, neon, studio)"
                className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPost(null)}
                  className="px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSavePostEdit}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer min-h-10"
                  style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                >
                  Save changes
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {postsLoading ? (
              <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-secondary)] text-center">
                Loading community posts...
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-secondary)] text-center">
                No matching posts.
              </div>
            ) : (
              filteredPosts.map((post: any) => (
                <div
                  key={post.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-wrap items-start justify-between gap-4"
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex items-center gap-2.5">
                      {post.author_avatar ? (
                        <img
                          src={post.author_avatar}
                          alt={post.author_display_name || post.author_username || 'Author'}
                          className="w-8 h-8 rounded-[20%] object-cover border border-[var(--border)] shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-[20%] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-medium shrink-0">
                          {getInitials(post.author_display_name || post.author_username || 'PZ')}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[var(--text)] truncate">
                          {post.title || '(Untitled Post)'}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          @{post.author_username || 'unknown'}, {post.kind},{' '}
                          {post.likeCount ?? 0} likes, {post.saveCount ?? 0} saves
                        </div>
                      </div>
                    </div>
                    {post.caption ? (
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{post.caption}</p>
                    ) : null}
                    {Array.isArray(post.colors) && post.colors.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {post.colors.map((hex: string, idx: number) => (
                          <span
                            key={`${hex}-${idx}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--border)] bg-[var(--panel)] text-xs font-mono text-[var(--text)]"
                          >
                            <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: hex }} />
                            {hex}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingPost({
                          id: post.id,
                          title: post.title || '',
                          caption: post.caption || '',
                          tagsText: Array.isArray(post.tags) ? post.tags.join(', ') : '',
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs text-[var(--text)] cursor-pointer min-h-10"
                    >
                      <Edit3 size={12} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 text-xs text-[var(--danger)] hover:bg-[var(--danger)]/20 cursor-pointer min-h-10"
                    >
                      <Trash2 size={12} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex items-center justify-end gap-2 text-xs text-[var(--text-secondary)]">
            <button
              type="button"
              disabled={postsPage <= 1}
              onClick={() => setPostsPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] disabled:opacity-40 cursor-pointer min-h-10"
            >
              Prev
            </button>
            <span>
              Page {postsPage} of {Math.max(1, Math.ceil(postsTotal / 25))}
            </span>
            <button
              type="button"
              disabled={postsPage * 25 >= postsTotal}
              onClick={() => setPostsPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] disabled:opacity-40 cursor-pointer min-h-10"
            >
              Next
            </button>
          </div>
        </section>
      )}

      {/* TAB 4: USERS & DOSSIER */}
      {activeTab === 'users' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[180px]">
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Search accounts</label>
                <input
            aria-label="@username, display name, or email"
                  type="text"
                  value={usersSearch}
                  onChange={(e) => setUsersSearch(e.target.value)}
                  placeholder="@username, display name, or email..."
                  className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div className="w-36">
                <CustomSelect
                  label="Filter"
                  value={usersFilter}
                  onChange={(v) => setUsersFilter(v)}
                  options={[
                    { value: 'all', label: 'All Accounts' },
                    { value: 'verified', label: 'Verified' },
                    { value: 'frozen', label: 'Frozen' },
                    { value: 'suspended', label: 'Suspended' },
                    { value: 'watchlisted', label: 'Watchlisted' },
                    { value: 'paid', label: 'Plus / Pro' },
                    { value: 'owner', label: 'Owner' },
                  ]}
                />
              </div>
            </div>

            <div className="space-y-2.5">
              {usersLoading ? (
                <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-secondary)] text-center">
                  Loading user directory...
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-secondary)] text-center">
                  No accounts match your filter.
                </div>
              ) : (
                filteredUsers.map((u: any) => (
                  <div
                    key={u.id}
                    className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                      selectedUserDossier?.user?.id === u.id
                        ? 'border-[var(--accent)] bg-[var(--panel)]'
                        : 'border-[var(--border)] bg-[var(--surface)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {u.avatarDataUrl || u.avatar_data_url ? (
                        <img
                          src={u.avatarDataUrl || u.avatar_data_url}
                          alt={u.display_name || u.username}
                          className="w-9 h-9 rounded-[20%] object-cover border border-[var(--border)] shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-[20%] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-medium shrink-0">
                          {getInitials(u.display_name || u.username)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-medium text-[var(--text)] truncate">
                            {u.display_name || u.username}
                          </span>
                          <UserIdentityBadges user={u} size={13} crownSize={10} />
                          {(u.accountStatus === 'frozen' || u.frozenAt) ? (
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-400 text-xs font-medium">
                              Frozen
                            </span>
                          ) : null}
                          {u.isSuspended ? (
                            <span className="px-1.5 py-0.5 rounded bg-[var(--danger)]/15 text-[var(--danger)] text-xs font-medium">
                              Suspended
                            </span>
                          ) : null}
                          {u.passwordResetRequired ? (
                            <span className="px-1.5 py-0.5 rounded bg-[var(--warning)]/15 text-[var(--warning)] text-xs font-medium">
                              Reset required
                            </span>
                          ) : null}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] truncate">
                          @{u.username},{' '}
                          {u.effectivePlanLabel ||
                            getEffectivePlanLabel(u.plan_tier || u.planTier, {
                              isOwner: u.isOwner,
                              isAdmin: u.isAdmin,
                              isModerator: u.isModerator,
                              adminRole: u.adminRole || u.admin_role,
                            })}{' '}
, {u.verifiedEmail ? 'verified' : 'unverified'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => loadUserDossier(u.id)}
                      className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer shrink-0 min-h-10"
                    >
                      Inspect
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>{usersTotal} account(s)</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={usersPage <= 1}
                  onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] disabled:opacity-40 cursor-pointer min-h-10"
                >
                  Prev
                </button>
                <span>
                  Page {usersPage} of {Math.max(1, Math.ceil(usersTotal / 25))}
                </span>
                <button
                  type="button"
                  disabled={usersPage * 25 >= usersTotal}
                  onClick={() => setUsersPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] disabled:opacity-40 cursor-pointer min-h-10"
                >
                  Next
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            {dossierLoading ? (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-xs text-[var(--text-secondary)] text-center">
                Loading user dossier...
              </div>
            ) : selectedUserDossier?.user ? (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {selectedUserDossier.user.avatarDataUrl ? (
                      <img
                        src={selectedUserDossier.user.avatarDataUrl}
                        alt={selectedUserDossier.user.displayName || selectedUserDossier.user.username}
                        className="w-11 h-11 rounded-[20%] object-cover border border-[var(--border)] shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-[20%] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-sm font-medium">
                        {getInitials(selectedUserDossier.user.displayName || selectedUserDossier.user.username)}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-bold text-[var(--text)]">
                          {selectedUserDossier.user.displayName || selectedUserDossier.user.username}
                        </h3>
                        <UserIdentityBadges user={selectedUserDossier.user} size={14} crownSize={10} />
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        @{selectedUserDossier.user.username},{' '}
                        {selectedUserDossier.user.effectivePlanLabel ||
                          getEffectivePlanLabel(
                            selectedUserDossier.user.planTier || selectedUserDossier.user.plan_tier,
                            {
                              isOwner: selectedUserDossier.user.isOwner,
                              isAdmin: selectedUserDossier.user.isAdmin,
                              isModerator: selectedUserDossier.user.isModerator,
                              adminRole:
                                selectedUserDossier.user.adminRole ||
                                selectedUserDossier.user.adminAccess?.role,
                            }
                          )}{' '}
, {selectedUserDossier.user.email || 'No email'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedUserDossier(null)}
                    aria-label="Close user dossier"
                    className="p-1 text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                    <div className="text-sm font-bold text-[var(--text)]">
                      {selectedUserDossier.savedColorCount ?? 0}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">Saved colors</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                    <div className="text-sm font-bold text-[var(--text)]">
                      {selectedUserDossier.savedPaletteCount ?? 0}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">Palettes</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                    <div className="text-sm font-bold text-[var(--text)]">
                      {selectedUserDossier.aiUsage?.credits_used ?? 0}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">AI credits today</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                    <div className="text-sm font-bold text-[var(--text)]">
                      {selectedUserDossier.purchasedPortalCount ?? 0}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">Portal purchases</div>
                  </div>
                </div>

                {Array.isArray(selectedUserDossier.purchasedPortalItems) &&
                  selectedUserDossier.purchasedPortalItems.length > 0 && (
                    <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-1.5">
                      <div className="text-xs font-medium text-[var(--text)]">
                        Purchased Portal Items (
                        {selectedUserDossier.purchasedPortalCount ??
                          selectedUserDossier.purchasedPortalItems.length}
                        )
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedUserDossier.purchasedPortalItems.map((item: any, idx: number) => (
                          <span
                            key={item.id || `${item.item_id || item.itemId || idx}`}
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs font-mono text-[var(--text)]"
                          >
                            <span>{item.item_id || item.itemId || item.id}</span>
                            {typeof item.price_cents === 'number' && (
                              <span className="text-[var(--text-secondary)]">
                                ${(item.price_cents / 100).toFixed(2)}
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Plan Tier Update */}
                {!selectedUserDossier.user.isOwner && (
                  <div className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-2.5">
                    <div className="text-xs font-medium text-[var(--text)]">Plan assignment</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <CustomSelect
                        label="Tier"
                        value={planTierDraft}
                        onChange={(v) => setPlanTierDraft(v as PlanTier)}
                        options={[
                          { value: 'free', label: 'Free' },
                          { value: 'color_monthly', label: 'Color monthly' },
                          { value: 'color_yearly', label: 'Color yearly' },
                          { value: 'design_monthly', label: 'Design monthly' },
                          { value: 'design_yearly', label: 'Design yearly' },
                          { value: 'developer_monthly', label: 'Developer monthly' },
                          { value: 'developer_yearly', label: 'Developer yearly' },
                          { value: 'color_design_monthly', label: 'Color + Design monthly' },
                          { value: 'color_design_yearly', label: 'Color + Design yearly' },
                          { value: 'all_monthly', label: 'Full monthly' },
                          { value: 'all_yearly', label: 'Full yearly' },
                          { value: 'plus_monthly', label: 'Plus Monthly' },
                          { value: 'plus_yearly', label: 'Plus Yearly' },
                          { value: 'plus_lifetime', label: 'Plus Lifetime' },
                          { value: 'pro_monthly', label: 'Pro Monthly' },
                          { value: 'pro_yearly', label: 'Pro Yearly' },
                          { value: 'pro_lifetime', label: 'Pro Lifetime' },
                          { value: 'premium_monthly', label: 'Legacy Monthly' },
                          { value: 'premium_lifetime', label: 'Legacy Lifetime' },
                          ...(isConsoleOwner ? [{ value: 'owner', label: 'Owner (Permanent)' }] : []),
                        ]}
                      />
                      <div>
                        <label className="block text-xs text-[var(--text-secondary)] mb-1">
                          Expiry ISO (optional)
                        </label>
                        <input
            aria-label="YYYY-MM-DD"
                          type="text"
                          value={planExpiryDraft}
                          onChange={(e) => setPlanExpiryDraft(e.target.value)}
                          placeholder="YYYY-MM-DD..."
                          className="w-full px-2.5 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await apiClient.adminUpdateUserPlan(selectedUserDossier.user.id, {
                          planTier: planTierDraft,
                          expiresAt: planExpiryDraft.trim() || null,
                        });
                        if (!res.ok) {
                          showToast(res.data?.error || 'Could not update user plan.', 'error');
                          return;
                        }
                        showToast('Plan updated.', 'success');
                        await Promise.all([loadUsers(usersPage), loadUserDossier(selectedUserDossier.user.id)]);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer min-h-10"
                      style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                    >
                      Apply plan
                    </button>
                  </div>
                )}

                {/* Moderation Actions */}
                <div className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-2.5">
                  <div className="text-xs font-medium text-[var(--text)]">Account operations</div>
                  {!selectedUserDossier.user.suspendedAt && !selectedUserDossier.user.isOwner && (
                    <input
            aria-label="Moderation / freeze / ban / suspension reason"
                      type="text"
                      value={suspendReasonInput}
                      onChange={(e) => setSuspendReasonInput(e.target.value)}
                      placeholder="Moderation / freeze / ban / suspension reason (optional)"
                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                    />
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const nextVerified = !selectedUserDossier.user.verifiedEmail;
                        const res = await apiClient.adminVerifyUserEmail(
                          selectedUserDossier.user.id,
                          nextVerified
                        );
                        if (!res.ok) {
                          showToast(res.data?.error || 'Failed updating email verification.', 'error');
                          return;
                        }
                        showToast(
                          nextVerified ? 'Marked email verified.' : 'Cleared email verification.',
                          'success'
                        );
                        await Promise.all([loadUsers(usersPage), loadUserDossier(selectedUserDossier.user.id)]);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--text)] cursor-pointer hover:bg-[var(--panel-hover)] min-h-10"
                    >
                      <UserCheck size={12} />
                      <span>
                        {selectedUserDossier.user.verifiedEmail ? 'Unverify Email' : 'Verify Email'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        const res = await apiClient.adminResetUserAiUsage(selectedUserDossier.user.id);
                        if (!res.ok) {
                          showToast(res.data?.error || 'Could not reset AI usage.', 'error');
                          return;
                        }
                        showToast("Reset user's daily AI quota.", 'success');
                        loadUserDossier(selectedUserDossier.user.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--text)] cursor-pointer hover:bg-[var(--panel-hover)] min-h-10"
                    >
                      <RefreshCw size={12} />
                      <span>Reset AI quota</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRevokeUserSessions(selectedUserDossier.user.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--text)] cursor-pointer hover:bg-[var(--panel-hover)] min-h-10"
                    >
                      <Unlock size={12} />
                      <span>Revoke All Sessions ({activeSessionCount})</span>
                    </button>

                    {canTargetElevatedUser(selectedUserDossier.user, 'support-session') && (
                      <button
                        type="button"
                        disabled={
                          activeSessionCount <= 0 ||
                          Boolean(selectedUserDossier.user.suspendedAt) ||
                          Boolean(selectedUserDossier.user.passwordResetRequired)
                        }
                        title={
                          activeSessionCount <= 0
                            ? 'Profile takeover is only available while this user has an active session.'
                            : 'Verify your identity via email code and request client approval to open a live takeover.'
                        }
                        onClick={() => openStepUpModal('support-session', selectedUserDossier.user)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-xs font-medium text-[var(--accent)] cursor-pointer hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed min-h-10"
                      >
                        <Eye size={12} />
                        <span>
                          {activeSessionCount > 0
                            ? 'Access Profile (Active Session)'
                            : 'Access Profile (Offline)'}
                        </span>
                      </button>
                    )}
                    {canTargetElevatedUser(selectedUserDossier.user, 'force-password-reset') && (
                      <button
                        type="button"
                        onClick={() => openStepUpModal('force-password-reset', selectedUserDossier.user)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--warning)]/40 bg-[var(--warning)]/12 text-xs font-medium text-[var(--warning)] cursor-pointer hover:opacity-90 min-h-10"
                      >
                        <KeyRound size={12} />
                        <span>
                          {selectedUserDossier.user.passwordResetRequired
                            ? 'Password Reset Forced'
                            : 'Force Password Reset'}
                        </span>
                      </button>
                    )}

                    {!selectedUserDossier.user.isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSuspendToggle(selectedUserDossier.user)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--warning)]/40 bg-[var(--warning)]/12 text-xs text-[var(--warning)] cursor-pointer min-h-10"
                        >
                          <Ban size={12} />
                          <span>
                            {selectedUserDossier.user.suspendedAt ? 'Unsuspend' : 'Suspend'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(selectedUserDossier.user)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/12 text-xs text-[var(--danger)] cursor-pointer min-h-10"
                        >
                          <UserX size={12} />
                          <span>Delete account</span>
                        </button>
                      </>
                    )}
                  </div>

                  <UserDossierModerationPanel
                    targetUser={selectedUserDossier.user}
                    reasonInput={suspendReasonInput}
                    canManageBadges={hasPerm(user, 'manage_badges')}
                    openConfirm={openConfirm}
                    showToast={showToast}
                    onRefresh={async () => {
                      await Promise.all([loadUsers(usersPage), loadUserDossier(selectedUserDossier.user.id)]);
                    }}
                    onBannedDeleted={() => {
                      setSelectedUserDossier(null);
                      loadUsers(usersPage);
                    }}
                  />
                </div>

                {/* Active Sessions */}
                {Array.isArray(selectedUserDossier.activeSessions) ? (
                  selectedUserDossier.activeSessions.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-medium text-[var(--text)]">
                        Active Sessions ({activeSessionCount})
                      </div>
                      {selectedUserDossier.activeSessions.map((sess: any) => (
                        <div
                          key={sess.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs"
                        >
                          <span className="font-mono text-[var(--text-secondary)] truncate">
                            {sess.id}, exp {formatDateTime(sess.expires_at)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRevokeUserSessions(selectedUserDossier.user.id, sess.id)}
                            className="text-[var(--danger)] hover:underline cursor-pointer shrink-0"
                          >
                            Revoke
                          </button>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text)]">Active sessions</span>
                    <span className="font-mono text-[var(--text-secondary)]">
                      {activeSessionCount} active session(s)
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-xs text-[var(--text-secondary)] text-center">
                Select an account on the left to inspect its dossier, active sessions, and moderation tools.
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 5: DAILY COLOR */}
      {activeTab === 'daily_color' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <h2 className="text-sm font-medium text-[var(--text)]">Today's Color of the Day</h2>
            {dailyColorLoading && !dailyColorData ? (
              <div className="text-xs text-[var(--text-secondary)]">Loading daily color...</div>
            ) : (
              <>
                <div className="flex items-center gap-4 p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                  <div
                    className="w-16 h-16 rounded-xl border border-white/15 shrink-0"
                    style={{ backgroundColor: dailyColorData?.today?.hex || '#8B75C9' }}
                  />
                  <div className="space-y-1">
                    <div className="text-base font-bold font-mono text-[var(--text)]">
                      {dailyColorData?.today?.hex || 'Not picked yet'}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {dailyColorData?.today?.name || 'Auto-generated on next studio request'}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      Date: {dailyColorData?.today?.pick_date || '—'}, Catalog eligible:{' '}
                      {dailyColorData?.stats?.eligibleCount ?? 0} / {dailyColorData?.stats?.totalCount ?? 0}
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-[var(--border)]">
                  <div className="text-xs font-medium text-[var(--text)]">Manual override</div>
                  <ColorTokenInput
                    label="Override Hex"
                    value={overrideHex}
                    onChange={setOverrideHex}
                    onOpenPicker={openColorPicker}
                  />
                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Custom Name (optional)
                    </label>
                    <input
            aria-label="E.g. Midnight Prism"
                      type="text"
                      value={overrideName}
                      onChange={(e) => setOverrideName(e.target.value)}
                      placeholder="e.g. Midnight Prism"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleOverrideDailyColor}
                    className="w-full py-2 rounded-xl text-xs font-medium cursor-pointer min-h-10"
                    style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                  >
                    Set today's override
                  </button>
                </div>

                <div className="space-y-2 pt-3 border-t border-[var(--border)]">
                  <div className="text-xs font-medium text-[var(--text)]">Reset & cooldown history</div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleResetDailyColor}
                      className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                    >
                      Reset & Re-Pick Today
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClearDailyHistory('past')}
                      className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                    >
                      Clear past history
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClearDailyHistory('all')}
                      className="px-3 py-1.5 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 text-xs font-medium text-[var(--danger)] cursor-pointer min-h-10"
                    >
                      Clear all history
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h2 className="text-sm font-medium text-[var(--text)]">Recent daily color history</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(dailyColorData?.history || []).map((row: any) => (
                <div
                  key={row.pick_date}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]"
                >
                  <span
                    className="w-9 h-9 rounded-lg border border-white/15 shrink-0"
                    style={{ backgroundColor: row.hex }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[var(--text)] truncate">{row.name}</div>
                    <div className="text-xs font-mono text-[var(--text-secondary)]">
                      {row.hex}, {row.pick_date}
                    </div>
                  </div>
                </div>
              ))}
              {(!dailyColorData?.history || dailyColorData.history.length === 0) && (
                <div className="text-xs text-[var(--text-secondary)]">No recorded history entries yet.</div>
              )}
            </div>
          </div>

          {/* PALETTE OF THE DAY MODERATION */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-[var(--text)]">
                Featured Palette of the Day
              </h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--accent-soft)] text-[var(--accent)]">
                5 Distinct Colors
              </span>
            </div>

            {dailyPaletteLoading && !dailyPaletteData ? (
              <div className="text-xs text-[var(--text-secondary)]">Loading daily palette...</div>
            ) : (
              <>
                <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-3">
                  <div className="flex h-12 rounded-xl overflow-hidden border border-white/15">
                    {(dailyPaletteData?.today?.colors || []).map((slot: any, idx: number) => (
                      <div
                        key={`current-dp-${slot.hex}-${idx}`}
                        className="flex-1 h-full"
                        style={{ backgroundColor: slot.hex }}
                        title={`${slot.name} (${slot.hex})`}
                      />
                    ))}
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-[var(--text)]">
                      {dailyPaletteData?.today?.title || 'Harmonically Cohesive 5-Color Pick'}
                    </div>
                    <div className="text-xs font-mono text-[var(--text-secondary)]">
                      {(dailyPaletteData?.today?.colors || [])
                        .map((c: any) => c.hex)
                        .join(', ')}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      Updated: {formatDateTime(dailyPaletteData?.today?.createdAt)}, Resets:{' '}
                      {dailyPaletteData?.today?.resetCount ?? 0}
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-[var(--border)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-medium text-[var(--text)]">
                      Manual 5-Color Override
                    </div>
                    <button
                      type="button"
                      onClick={handleRandomizePaletteDraft}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                    >
                      <Sparkles size={11} className="text-[var(--accent)]" />
                      Auto-Roll Cohesive 5
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Unique Palette Title (leave blank to auto-generate)
                    </label>
                    <input
            aria-label="E.g. Velvet Orchid & Lagoon"
                      type="text"
                      value={overridePaletteTitle}
                      onChange={(e) => setOverridePaletteTitle(e.target.value)}
                      placeholder="e.g. Velvet Orchid & Lagoon"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {overridePaletteColors.map((hexVal, idx) => (
                      <ColorTokenInput
                        key={`dp-slot-${idx}`}
                        label={`Slot #${idx + 1}`}
                        value={hexVal}
                        onChange={(nextHex) => {
                          setOverridePaletteColors((prev) =>
                            prev.map((item, i) => (i === idx ? nextHex : item))
                          );
                        }}
                        onOpenPicker={openColorPicker}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleOverrideDailyPalette}
                    className="w-full py-2 rounded-xl text-xs font-medium cursor-pointer min-h-10"
                    style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                  >
                    Set Palette of the Day override
                  </button>
                </div>

                <div className="space-y-2 pt-3 border-t border-[var(--border)]">
                  <div className="text-xs font-medium text-[var(--text)]">
                    Reset & palette archive controls
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleResetDailyPalette}
                      className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                    >
                      Reset & Re-Pick Palette
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClearDailyPaletteHistory('past')}
                      className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                    >
                      Clear past palettes
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClearDailyPaletteHistory('all')}
                      className="px-3 py-1.5 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 text-xs font-medium text-[var(--danger)] cursor-pointer min-h-10"
                    >
                      Clear all palettes
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h2 className="text-sm font-medium text-[var(--text)]">
              Recent Palette of the Day history
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(dailyPaletteData?.history || []).map((item: any) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-2"
                >
                  <div className="flex h-8 rounded-lg overflow-hidden border border-white/10">
                    {(item.colors || []).map((c: any, idx: number) => (
                      <div
                        key={`${item.id}-${c.hex}-${idx}`}
                        className="flex-1 h-full"
                        style={{ backgroundColor: c.hex }}
                        title={`${c.name} (${c.hex})`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-medium text-[var(--text)] truncate">
                      {item.title}
                    </div>
                    <span className="text-xs font-mono text-[var(--text-secondary)] shrink-0">
                      {String(item.createdAt || '').slice(0, 10)}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-[var(--text-secondary)] truncate">
                    {(item.colors || []).map((c: any) => c.hex).join(', ')}
                  </div>
                </div>
              ))}
              {(!dailyPaletteData?.history || dailyPaletteData.history.length === 0) && (
                <div className="text-xs text-[var(--text-secondary)]">
                  No recorded palette history entries yet.
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 6: ANNOUNCEMENTS & STYLE STUDIO */}
      {activeTab === 'announcements' && (
        <section className="space-y-5">
          {/* Live Banner Preview */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--text)]">
                <Sparkles size={14} className="text-[var(--accent)]" />
                <span>Live announcement style studio preview</span>
              </div>
              <span className="text-xs text-[var(--text-secondary)]">
                Layout: {annDraft.style.layout}
              </span>
            </div>
            <AnnouncementBanner previewAnnouncement={previewAnnouncementRecord} previewMode />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Studio Editor */}
            <div className="lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-medium text-[var(--text)] flex items-center gap-2">
                  <Palette size={15} className="text-[var(--accent)]" />
                  <span>{annDraft.id ? 'Edit Announcement' : 'Compose Announcement'}</span>
                </h2>
                {annDraft.id ? (
                  <button
                    type="button"
                    onClick={() => setAnnDraft(createEmptyAnnouncementDraft(Boolean(user?.isOwner)))}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--text)] cursor-pointer min-h-10"
                  >
                    <Plus size={12} />
                    <span>New draft</span>
                  </button>
                ) : null}
              </div>

              {/* Curated Presets */}
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-[var(--text-secondary)]">Curated style presets</div>
                <div
                  className={`grid grid-cols-2 ${
                    visibleAnnouncementPresets.length > 4 ? 'sm:grid-cols-5' : 'sm:grid-cols-4'
                  } gap-2`}
                >
                  {visibleAnnouncementPresets.map((preset, idx) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => handleApplyPreset(idx)}
                      className="p-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-left cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-1 mb-1">
                        {preset.colors.slice(0, 3).map((hex, cIdx) => (
                          <span
                            key={`${hex}-${cIdx}`}
                            className="w-3 h-3 rounded-xs"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <div className="text-xs font-medium text-[var(--text)] truncate">{preset.name}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <CustomSelect
                  label="Layout Variant"
                  value={annDraft.style.layout}
                  onChange={(val) => updateDraftStyle({ layout: val as AnnouncementLayout })}
                  options={[
                    { value: 'hero_banner', label: 'Hero Banner' },
                    { value: 'accent_card', label: 'Accent Card' },
                    { value: 'alert_strip', label: 'Alert Strip' },
                    { value: 'changelog', label: 'Changelog' },
                  ]}
                />
                <CustomSelect
                  label="Title Scale"
                  value={annDraft.style.titleScale || 'lg'}
                  onChange={(val) => updateDraftStyle({ titleScale: val as 'sm' | 'md' | 'lg' })}
                  options={[
                    { value: 'sm', label: 'Compact (sm)' },
                    { value: 'md', label: 'Standard (md)' },
                    { value: 'lg', label: 'Showcase (lg)' },
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Title</label>
                  <input
                    type="text"
                    value={annDraft.title}
                    onChange={(e) => setAnnDraft((p) => ({ ...p, title: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Badge label</label>
                  <input
            aria-label="UPDATE"
                    type="text"
                    value={annDraft.badgeLabel}
                    onChange={(e) => setAnnDraft((p) => ({ ...p, badgeLabel: e.target.value }))}
                    placeholder="UPDATE"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Message body</label>
                <textarea
                  rows={3}
                  value={annDraft.body}
                  onChange={(e) => setAnnDraft((p) => ({ ...p, body: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">CTA label</label>
                  <input
            aria-label="Explore"
                    type="text"
                    value={annDraft.ctaLabel}
                    onChange={(e) => setAnnDraft((p) => ({ ...p, ctaLabel: e.target.value }))}
                    placeholder="Explore"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">CTA URL</label>
                  <input
            aria-label="/color/explorer or https://"
                    type="text"
                    value={annDraft.ctaUrl}
                    onChange={(e) => setAnnDraft((p) => ({ ...p, ctaUrl: e.target.value }))}
                    placeholder="/color/explorer or https://..."
                    className={`w-full px-3 py-2 rounded-xl bg-[var(--background)] border text-xs text-[var(--text)] ${
                      urlIsValid ? 'border-[var(--border)]' : 'border-[var(--danger)]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Priority (1-999)</label>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={annDraft.priority}
                    onChange={(e) => setAnnDraft((p) => ({ ...p, priority: Number(e.target.value) || 100 }))}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                  />
                </div>
              </div>
              {!urlIsValid && (
                <div className="text-xs text-[var(--danger)]">
                  Unsafe CTA URL: use a relative `/path`, `#anchor`, or `https://` URL.
                </div>
              )}

              {/* Color Token Pickers (zero native color inputs) */}
              <div className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-3">
                <div className="text-xs font-medium text-[var(--text)] flex items-center gap-1.5">
                  <Sliders size={13} />
                  <span>Theme palette & gradient tokens</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <ColorTokenInput
                    label="Surface Background"
                    value={annDraft.style.surfaceBg || '#19142B'}
                    onChange={(hex) => updateDraftStyle({ surfaceBg: hex })}
                    onOpenPicker={openColorPicker}
                  />
                  <ColorTokenInput
                    label="Gradient End"
                    value={annDraft.style.gradientEnd || '#2B1F4A'}
                    onChange={(hex) => updateDraftStyle({ gradientEnd: hex })}
                    onOpenPicker={openColorPicker}
                  />
                  <ColorTokenInput
                    label="Border Color"
                    value={annDraft.style.borderColor || '#6D4AFF'}
                    onChange={(hex) => updateDraftStyle({ borderColor: hex })}
                    onOpenPicker={openColorPicker}
                  />
                  <ColorTokenInput
                    label="Accent / CTA"
                    value={annDraft.style.accentColor || '#9B82FF'}
                    onChange={(hex) => updateDraftStyle({ accentColor: hex })}
                    onOpenPicker={openColorPicker}
                  />
                  <ColorTokenInput
                    label="Heading Text"
                    value={annDraft.style.textColor || '#F7F5FF'}
                    onChange={(hex) => updateDraftStyle({ textColor: hex })}
                    onOpenPicker={openColorPicker}
                  />
                  <ColorTokenInput
                    label="Muted Text"
                    value={annDraft.style.mutedTextColor || '#C9C0E8'}
                    onChange={(hex) => updateDraftStyle({ mutedTextColor: hex })}
                    onOpenPicker={openColorPicker}
                  />
                </div>
              </div>

              {/* Interactive Swatch Strip */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Interactive Color Chips ({annDraft.colors.length}/6 &mdash; click chip to remove)
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {annDraft.colors.map((hex, idx) => (
                    <button
                      key={`${hex}-${idx}`}
                      type="button"
                      onClick={() =>
                        setAnnDraft((p) => ({ ...p, colors: p.colors.filter((_, i) => i !== idx) }))
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs font-mono text-[var(--text)] cursor-pointer hover:border-[var(--danger)] min-h-10"
                      title="Remove swatch"
                    >
                      <span className="w-3 h-3 rounded-xs" style={{ backgroundColor: hex }} />
                      <span>{hex}</span>
                      <X size={11} className="text-[var(--text-secondary)]" />
                    </button>
                  ))}
                  {annDraft.colors.length < 6 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openColorPicker(newSwatchHex, setNewSwatchHex)}
                        aria-label="Pick new swatch color"
                        className="w-7 h-7 rounded-lg border border-[var(--border)] cursor-pointer"
                        style={{ backgroundColor: normalizeHex(newSwatchHex) || '#65BFA5' }}
                      />
                      <input
                        type="text"
                        value={newSwatchHex}
                        onChange={(e) => setNewSwatchHex(e.target.value)}
                        className="w-24 px-2 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs font-mono text-[var(--text)]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (annDraft.colors.length >= 6) {
                            showToast('Maximum 6 color chips allowed per announcement.', 'error');
                            return;
                          }
                          const norm = normalizeHex(newSwatchHex);
                          if (!norm) {
                            showToast('Enter a valid #HEX color to add.', 'error');
                            return;
                          }
                          setAnnDraft((p) => ({ ...p, colors: [...p.colors, norm] }));
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                      >
                        Add swatch
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <ToggleSwitch
                  checked={annDraft.active}
                  onChange={(checked) => setAnnDraft((p) => ({ ...p, active: checked }))}
                  label="Active (Published)"
                  size="sm"
                />
                <ToggleSwitch
                  checked={annDraft.dismissible}
                  onChange={(checked) => setAnnDraft((p) => ({ ...p, dismissible: checked }))}
                  label="Dismissible"
                  size="sm"
                />
                <ToggleSwitch
                  checked={annDraft.style.showAuthor !== false}
                  onChange={(checked) => updateDraftStyle({ showAuthor: checked })}
                  label="Show Author"
                  size="sm"
                />
              </div>

              <button
                type="button"
                disabled={annSaving}
                onClick={handleSaveAnnouncement}
                className="w-full py-2.5 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 min-h-10"
                style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
              >
                {annSaving
                  ? 'Saving...'
                  : annDraft.id
                  ? 'Update Announcement'
                  : 'Publish Announcement'}
              </button>
            </div>

            {/* Saved Announcements */}
            <div className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
              <h2 className="text-sm font-medium text-[var(--text)]">Saved announcements</h2>
              {announcementsLoading ? (
                <div className="text-xs text-[var(--text-secondary)]">Loading announcements...</div>
              ) : adminAnnouncements.length === 0 ? (
                <div className="text-xs text-[var(--text-secondary)]">No announcements created yet.</div>
              ) : (
                <div className="space-y-2.5">
                  {adminAnnouncements.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[var(--text)] truncate">{item.title}</div>
                          <div className="text-xs text-[var(--text-secondary)]">
                            {item.style?.layout || 'hero_banner'}, priority {item.priority},{' '}
                            {item.active ? 'active' : 'paused'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleAnnouncementActive(item)}
                            className="px-2 py-1 rounded-md border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--text)] cursor-pointer min-h-10"
                          >
                            {item.active ? 'Pause' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditAnnouncement(item)}
                            className="p-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--text)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                            aria-label={`Edit ${item.title}`}
                          >
                            <Edit3 size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAnnouncement(item)}
                            className="p-1.5 rounded-md border border-[var(--danger)]/40 bg-[var(--danger)]/10 text-[var(--danger)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                            aria-label={`Delete ${item.title}`}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 6B: BADGES STUDIO */}
      {activeTab === 'badges' && (
        <AdminBadgesTab
          openConfirm={openConfirm}
          openColorPicker={openColorPicker}
          showToast={showToast}
          adminUsers={adminUsers}
        />
      )}

      {/* TAB 7: TEAM MANAGEMENT */}
      {activeTab === 'team' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h2 className="text-sm font-medium text-[var(--text)]">Administrator team</h2>
            {teamLoading ? (
              <div className="text-xs text-[var(--text-secondary)]">Loading admin team...</div>
            ) : (
              <div className="space-y-2.5">
                {teamMembers.map((member: any) => (
                  <div
                    key={member.userId}
                    className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {member.avatarDataUrl ? (
                          <img
                            src={member.avatarDataUrl}
                            alt={member.displayName || member.username}
                            className="w-9 h-9 rounded-[20%] object-cover border border-[var(--border)] shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-[20%] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-medium shrink-0">
                            {getInitials(member.displayName || member.username)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium text-[var(--text)] truncate">
                              {member.displayName || member.username}
                            </span>
                            <UserIdentityBadges
                              user={{
                                ...member,
                                isOwner: Boolean(member.isPermanentOwner || member.role === 'owner'),
                                isAdmin: member.role === 'admin' || member.role === 'co_owner',
                                isCoOwner: member.role === 'co_owner',
                                isModerator: member.role === 'moderator',
                              }}
                              size={13}
                              crownSize={10}
                            />
                          </div>
                          <div className="text-xs text-[var(--text-secondary)] truncate">
                            @{member.username},{' '}
                            {member.role === 'co_owner'
                              ? 'Co-Owner'
                              : member.role === 'owner'
                                ? 'Owner'
                                : member.role === 'admin'
                                  ? 'Administrator'
                                  : 'Moderator'}
                            {member.effectivePlanLabel ? `, ${member.effectivePlanLabel}` : ''}
                          </div>
                        </div>
                      </div>

                      {!member.isPermanentOwner && (member.role !== 'co_owner' || isTrueConsoleOwner) && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setTeamEditingUserId(member.userId);
                              setTeamUsernameInput(member.username);
                              const memberRole =
                                member.role === 'co_owner' || member.role === 'moderator'
                                  ? member.role
                                  : 'admin';
                              setTeamRoleDraft(memberRole);
                              setTeamPermsDraft({
                                ...getDefaultAdminPermissions(memberRole),
                                ...(member.permissions || {}),
                              });
                              setTeamNotesDraft(member.notes || '');
                              setTeamCustomBadge(
                                member.customBadge === 'maggie_rose'
                                  ? 'maggie_rose'
                                  : member.customBadge === 'custom_shark'
                                    ? 'custom_shark'
                                    : null
                              );
                              setTeamCustomBadgeLabel(
                                member.customBadgeLabel ||
                                  (member.customBadge === 'custom_shark' ? 'Shark' : 'Maggie')
                              );
                            }}
                            className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--text)] cursor-pointer min-h-10"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRevokeTeamMember(member)}
                            className="px-2.5 py-1 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 text-xs text-[var(--danger)] cursor-pointer min-h-10"
                          >
                            Revoke
                          </button>
                        </div>
                      )}
                    </div>
                    {member.notes ? (
                      <p className="text-xs text-[var(--text-secondary)]">{member.notes}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[var(--text)]">
                {teamEditingUserId ? `Edit @${teamUsernameInput}` : 'Grant Admin Access'}
              </h2>
              {teamEditingUserId && (
                <button
                  type="button"
                  onClick={() => {
                    setTeamEditingUserId(null);
                    setTeamUsernameInput('');
                    setTeamNotesDraft('');
                    setTeamCustomBadge(null);
                    setTeamCustomBadgeLabel('Maggie');
                  }}
                  className="text-xs text-[var(--accent)] hover:underline cursor-pointer"
                >
                  New assignment
                </button>
              )}
            </div>

            {!teamEditingUserId && (
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">
                  Target @username
                </label>
                <input
            aria-label="@username"
                  type="text"
                  value={teamUsernameInput}
                  onChange={(e) => setTeamUsernameInput(e.target.value)}
                  placeholder="@username"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                />
              </div>
            )}

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <CustomSelect
                  label="Role"
                  value={teamRoleDraft}
                  onChange={(val) => {
                    const role =
                      val === 'co_owner' && isTrueConsoleOwner
                        ? 'co_owner'
                        : val === 'moderator'
                          ? 'moderator'
                          : 'admin';
                    setTeamRoleDraft(role);
                    setTeamPermsDraft(getDefaultAdminPermissions(role));
                  }}
                  options={[
                    ...(isTrueConsoleOwner
                      ? [{ value: 'co_owner', label: 'Co-Owner (all owner rights, 7 badges)' }]
                      : []),
                    { value: 'admin', label: 'Administrator (5 badges)' },
                    { value: 'moderator', label: 'Moderator (3 badges)' },
                  ]}
                />
              </div>
              <button
                type="button"
                onClick={() => setTeamPermsDraft(getDefaultAdminPermissions(teamRoleDraft))}
                className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--text)] cursor-pointer min-h-10"
              >
                Role defaults
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[var(--text-secondary)]">Granular permissions</div>
              <div className="grid grid-cols-1 gap-2 p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                {ADMIN_PERMISSION_KEYS.map((permKey) => {
                  const lockedForNonOwner = permKey === 'manage_admins' && !isConsoleOwner;
                  return (
                    <div
                      key={permKey}
                      className="flex items-center justify-between gap-3 py-0.5"
                    >
                      <span
                        className={`text-xs ${
                          lockedForNonOwner
                            ? 'text-[var(--text-secondary)] opacity-65'
                            : 'text-[var(--text)]'
                        }`}
                      >
                        {PERMISSION_LABELS[permKey]}
                        {lockedForNonOwner ? ' (Owner only)' : ''}
                      </span>
                      <ToggleSwitch
                        checked={Boolean(teamPermsDraft[permKey])}
                        disabled={lockedForNonOwner}
                        onChange={(checked) => {
                          if (lockedForNonOwner) return;
                          setTeamPermsDraft((prev) => ({ ...prev, [permKey]: checked }));
                        }}
                        ariaLabel={PERMISSION_LABELS[permKey]}
                        size="sm"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {isConsoleOwner && (
              <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--text)]">
                  <div className="inline-flex items-center gap-2 font-medium">
                    <ToggleSwitch
                      checked={teamCustomBadge === 'maggie_rose'}
                      onChange={(checked) => {
                        setTeamCustomBadge(checked ? 'maggie_rose' : null);
                        if (checked && !teamCustomBadgeLabel.trim()) {
                          setTeamCustomBadgeLabel('Maggie');
                        }
                      }}
                      ariaLabel="Assign Maggie Shark Crest"
                      size="sm"
                    />
                    <span>Assign Maggie shark crest</span>
                  </div>
                  <MaggieSharkBadge size={15} label={teamCustomBadgeLabel || 'Maggie'} />
                </div>

                {teamCustomBadge === 'maggie_rose' && (
                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Custom shark tooltip label
                    </label>
                    <input
            aria-label="Maggie"
                      type="text"
                      maxLength={24}
                      value={teamCustomBadgeLabel}
                      onChange={(e) => setTeamCustomBadgeLabel(e.target.value)}
                      placeholder="Maggie"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                    />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Internal notes</label>
              <input
            aria-label="Role notes"
                type="text"
                value={teamNotesDraft}
                onChange={(e) => setTeamNotesDraft(e.target.value)}
                placeholder="Role notes..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveTeamMember}
              className="w-full py-2.5 rounded-xl text-xs font-medium cursor-pointer min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            >
              {teamEditingUserId ? 'Update Permissions' : 'Save Team Member'}
            </button>
          </div>
        </section>
      )}

      {/* TAB 8: SITE CONTROLS */}
      {activeTab === 'site_controls' && (
        <section className="space-y-5">
          {controlsLoading ? (
            <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-secondary)] text-center">
              Loading site controls...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Site Freeze & Kill Switches */}
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={16} className="text-[var(--danger)]" />
                    <h2 className="text-sm font-medium text-[var(--text)]">Site Freeze & kill switches</h2>
                  </div>

                  <div className="flex items-start justify-between gap-3 p-3 rounded-xl bg-[var(--danger)]/8 border border-[var(--danger)]/30">
                    <div>
                      <div className="text-xs font-medium text-[var(--text)]">Enable global Site Freeze</div>
                      <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                        Puts every page behind the freeze screen below for non-admins and blocks their changes and
                        sign-ins. Staff (Owner, Co-Owners, Admins, Moderators) keep full access, so you can&apos;t lock
                        yourselves out.
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={controlsDraft.siteFrozen}
                      onChange={(checked) =>
                        setControlsDraft((prev) => ({ ...prev, siteFrozen: checked }))
                      }
                      ariaLabel="Enable Global Site Freeze"
                      size="sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">
                        Freeze screen title
                      </label>
                      <input
                        type="text"
                        value={controlsDraft.freezeTitle || ''}
                        maxLength={120}
                        onChange={(e) =>
                          setControlsDraft((prev) => ({ ...prev, freezeTitle: e.target.value }))
                        }
                        placeholder={DEFAULT_FREEZE_TITLE}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">
                        Estimated Return (optional)
                      </label>
                      <input
            aria-label="E.g. 3-5 Days"
                        type="text"
                        value={controlsDraft.freezeEta || ''}
                        maxLength={60}
                        onChange={(e) =>
                          setControlsDraft((prev) => ({ ...prev, freezeEta: e.target.value }))
                        }
                        placeholder="e.g. 3-5 Days"
                        className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Freeze screen message
                    </label>
                    <textarea
                      rows={2}
                      value={controlsDraft.freezeMessage}
                      onChange={(e) =>
                        setControlsDraft((prev) => ({ ...prev, freezeMessage: e.target.value }))
                      }
                      placeholder={DEFAULT_FREEZE_MESSAGE}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setControlsDraft((prev) => ({
                          ...prev,
                          freezeTitle: DEFAULT_FREEZE_TITLE,
                          freezeMessage: DEFAULT_FREEZE_MESSAGE,
                          freezeEta: '',
                        }))
                      }
                      className="mt-1.5 text-xs text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      Reset freeze screen to default text
                    </button>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                    <div className="text-xs font-medium text-[var(--text)]">Feature kill switches</div>
                    <ToggleSwitch
                      checked={controlsDraft.disableRegistrations}
                      onChange={(checked) =>
                        setControlsDraft((p) => ({ ...p, disableRegistrations: checked }))
                      }
                      label="Pause New User Registrations"
                      size="sm"
                    />
                    <ToggleSwitch
                      checked={controlsDraft.disablePosting}
                      onChange={(checked) =>
                        setControlsDraft((p) => ({ ...p, disablePosting: checked }))
                      }
                      label="Pause New Community Feed Posts"
                      size="sm"
                    />
                    <ToggleSwitch
                      checked={controlsDraft.disableAiStudio}
                      onChange={(checked) =>
                        setControlsDraft((p) => ({ ...p, disableAiStudio: checked }))
                      }
                      label="Pause Prizm AI Color Generation"
                      size="sm"
                    />
                  </div>
                </div>

                {/* Under Construction Mode */}
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Wrench size={16} className="text-[var(--warning)]" />
                    <h2 className="text-sm font-medium text-[var(--text)]">Under Construction mode</h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-between gap-2">
                      <span className="text-xs text-[var(--text)]">Full-Site Construction</span>
                      <ToggleSwitch
                        checked={controlsDraft.underConstructionAll}
                        onChange={(checked) =>
                          setControlsDraft((p) => ({ ...p, underConstructionAll: checked }))
                        }
                        ariaLabel="Full-Site Construction"
                        size="sm"
                      />
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-between gap-2">
                      <span className="text-xs text-[var(--text)]">Allow admin preview bypass</span>
                      <ToggleSwitch
                        checked={controlsDraft.allowAdminBypass}
                        onChange={(checked) =>
                          setControlsDraft((p) => ({ ...p, allowAdminBypass: checked }))
                        }
                        ariaLabel="Allow Admin Preview Bypass"
                        size="sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">
                        Maintenance title
                      </label>
                      <input
                        type="text"
                        value={controlsDraft.constructionTitle}
                        onChange={(e) =>
                          setControlsDraft((p) => ({ ...p, constructionTitle: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">
                        Estimated ETA (optional)
                      </label>
                      <input
            aria-label="E.g. 15 minutes"
                        type="text"
                        value={controlsDraft.constructionEta}
                        onChange={(e) =>
                          setControlsDraft((p) => ({ ...p, constructionEta: e.target.value }))
                        }
                        placeholder="e.g. 15 minutes"
                        className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Maintenance message
                    </label>
                    <textarea
                      rows={2}
                      value={controlsDraft.constructionMessage}
                      onChange={(e) =>
                        setControlsDraft((p) => ({ ...p, constructionMessage: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                    />
                  </div>
                </div>
              </div>

              {/* Per-Route Construction Matrix */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-medium text-[var(--text)]">
                      Per-Page Construction Locks ({controlsDraft.underConstructionPages.length} selected)
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Administrator Tools stays unlocked for administrators as a permanent failsafe.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setControlsDraft((p) => ({
                          ...p,
                          underConstructionPages: CONSTRUCTION_ROUTE_OPTIONS.map((r) => r.id),
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--text)] cursor-pointer min-h-10"
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setControlsDraft((p) => ({ ...p, underConstructionPages: [] }))
                      }
                      className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--text)] cursor-pointer min-h-10"
                    >
                      Clear all
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-[var(--text)]">
                      Show Construction Screen Instead of Page Content
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                      When enabled, non-admin visitors see the Under Construction screen on locked pages; when disabled, they can still open the page with an Under Construction banner.
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={controlsDraft.pageConstructionLockAccess !== false}
                    onChange={(checked) =>
                      setControlsDraft((p) => ({ ...p, pageConstructionLockAccess: checked }))
                    }
                    ariaLabel="Show the construction screen on locked pages"
                    size="sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="page-construction-title" className="block text-xs text-[var(--text-secondary)] mb-1">
                      Construction title
                    </label>
                    <input
                      id="page-construction-title"
                      type="text"
                      value={controlsDraft.pageConstructionTitle ?? ''}
                      onChange={(e) =>
                        setControlsDraft((p) => ({ ...p, pageConstructionTitle: e.target.value }))
                      }
                      placeholder="Under Construction"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                    />
                  </div>
                  <div>
                    <label htmlFor="page-construction-eta" className="block text-xs text-[var(--text-secondary)] mb-1">
                      Expected return / ETA (optional)
                    </label>
                    <input
                      id="page-construction-eta"
                      type="text"
                      value={controlsDraft.pageConstructionEta ?? ''}
                      onChange={(e) =>
                        setControlsDraft((p) => ({ ...p, pageConstructionEta: e.target.value }))
                      }
                      placeholder="e.g. 2-3 days"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="page-construction-message" className="block text-xs text-[var(--text-secondary)] mb-1">
                    Construction message
                  </label>
                  <textarea
                    id="page-construction-message"
                    rows={2}
                    value={controlsDraft.pageConstructionMessage ?? ''}
                    onChange={(e) =>
                      setControlsDraft((p) => ({ ...p, pageConstructionMessage: e.target.value }))
                    }
                    placeholder="This page is being worked on and will be back soon. Check back shortly."
                    className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {CONSTRUCTION_ROUTE_OPTIONS.map((routeOpt) => {
                    const checked = controlsDraft.underConstructionPages.includes(routeOpt.id);
                    return (
                      <div
                        key={routeOpt.id}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs transition-colors ${
                          checked
                            ? 'border-[var(--warning)]/50 bg-[var(--warning)]/10 text-[var(--text)]'
                            : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <span className="truncate">{routeOpt.label}</span>
                        <ToggleSwitch
                          checked={checked}
                          onChange={() => toggleConstructionRoute(routeOpt.id)}
                          ariaLabel={`Toggle construction lock for ${routeOpt.label}`}
                          size="sm"
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] flex-wrap gap-3">
                  <div className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Clock size={13} />
                    <span>
                      Last updated:{' '}
                      {controlsDraft.updatedAt
                        ? `${formatDateTime(controlsDraft.updatedAt)} by ${controlsDraft.updatedBy || 'system'}`
                        : 'Never'}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={controlsSaving}
                    onClick={handleSaveSiteControls}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 min-h-10"
                    style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                  >
                    <Check size={14} />
                    <span>{controlsSaving ? 'Saving...' : 'Save Site Controls'}</span>
                  </button>
                </div>
              </div>

              {/* Coming Soon Page Picker */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Sparkles size={16} className="text-[var(--accent)]" />
                      <h3 className="text-sm font-medium text-[var(--text)]">
                        Coming Soon Page Selector ({(controlsDraft.comingSoonPages || []).length} marked)
                      </h3>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Pick and choose which Studio pages display a &ldquo;Coming Soon&rdquo; badge (such as Updates Log while preparing a release) without removing or recreating pages.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setControlsDraft((p) => ({
                          ...p,
                          comingSoonPages: CONSTRUCTION_ROUTE_OPTIONS.map((r) => r.id),
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--text)] cursor-pointer min-h-10"
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setControlsDraft((p) => ({ ...p, comingSoonPages: [] }))
                      }
                      className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--text)] cursor-pointer min-h-10"
                    >
                      Clear all
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-[var(--text)]">
                      Show Coming Soon Screen Instead of Page Content
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                      When enabled, non-admin visitors see the Coming Soon splash screen on marked pages; when disabled, they can still open the page with a Coming Soon banner.
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={controlsDraft.comingSoonLockAccess !== false}
                    onChange={(checked) =>
                      setControlsDraft((p) => ({ ...p, comingSoonLockAccess: checked }))
                    }
                    ariaLabel="Lock marked Coming Soon pages"
                    size="sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Coming Soon title
                    </label>
                    <input
            aria-label="Coming Soon"
                      type="text"
                      value={controlsDraft.comingSoonTitle ?? 'Coming Soon'}
                      onChange={(e) =>
                        setControlsDraft((p) => ({ ...p, comingSoonTitle: e.target.value }))
                      }
                      placeholder="Coming Soon"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Expected Release / ETA (optional)
                    </label>
                    <input
            aria-label="E.g. Shipping this Friday"
                      type="text"
                      value={controlsDraft.comingSoonEta ?? ''}
                      onChange={(e) =>
                        setControlsDraft((p) => ({ ...p, comingSoonEta: e.target.value }))
                      }
                      placeholder="e.g. Shipping this Friday"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Coming Soon message
                  </label>
                  <textarea
            aria-label="Coming soon message"
                    rows={2}
                    value={controlsDraft.comingSoonMessage ?? ''}
                    onChange={(e) =>
                      setControlsDraft((p) => ({ ...p, comingSoonMessage: e.target.value }))
                    }
                    placeholder="This studio page is currently in the works and will launch soon. Check back shortly."
                    className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {CONSTRUCTION_ROUTE_OPTIONS.map((routeOpt) => {
                    const marked = (controlsDraft.comingSoonPages || []).includes(routeOpt.id);
                    return (
                      <div
                        key={`cs-${routeOpt.id}`}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs transition-colors ${
                          marked
                            ? 'border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--text)]'
                            : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="truncate">{routeOpt.label}</span>
                          {marked ? (
                            <span className="px-1.5 py-0.5 rounded-full text-xs font-bold bg-[var(--accent)] text-[var(--accent-contrast)] shrink-0">
                              Soon
                            </span>
                          ) : null}
                        </div>
                        <ToggleSwitch
                          checked={marked}
                          onChange={() => toggleComingSoonRoute(routeOpt.id)}
                          ariaLabel={`Mark ${routeOpt.label} as Coming Soon`}
                          size="sm"
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] flex-wrap gap-3">
                  <span className="text-xs text-[var(--text-secondary)]">
                    Tip: Keep &ldquo;Allow Admin Preview Bypass&rdquo; enabled above to edit Coming Soon pages live while hidden from visitors.
                  </span>
                  <button
                    type="button"
                    disabled={controlsSaving}
                    onClick={handleSaveSiteControls}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 min-h-10"
                    style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                  >
                    <Check size={14} />
                    <span>{controlsSaving ? 'Saving...' : 'Save Coming Soon Settings'}</span>
                  </button>
                </div>
              </div>

              {/* Danger Zone */}
              <div className="rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/6 p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-[var(--danger)] flex items-center gap-2">
                    <ShieldAlert size={16} />
                    <span>Emergency session purge</span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Immediately invalidate all active non-admin sessions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRevokeAllSessions}
                  className="px-4 py-2 rounded-xl border border-[var(--danger)] bg-[var(--danger)] text-white text-xs font-medium cursor-pointer hover:opacity-90 min-h-10"
                >
                  Revoke All Non-Admin Sessions
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* TAB 9: AUDIT LOGS */}
      {activeTab === 'audit_logs' && (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-medium text-[var(--text)]">Administrative audit log</h2>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <AuditLogCalendar
                value={auditDate}
                tzOffset={auditTzOffset}
                onChange={(day) => {
                  setAuditDate(day);
                  setAuditPage(1);
                }}
              />
              <input
            aria-label="Filter by action, @actor, or target"
                type="text"
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                placeholder="Filter by action, @actor, or target..."
                className="flex-1 min-w-0 sm:w-64 sm:flex-none px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
              />
            </div>
          </div>

          <div className="space-y-4">
            {auditLoading ? (
              <div className="py-6 text-center text-xs text-[var(--text-secondary)]">Loading audit trail...</div>
            ) : filteredAuditLogs.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--text-secondary)]">
                {auditDate
                  ? `No audit entries on ${formatDayHeading(auditDate)}.`
                  : 'No matching audit entries.'}
              </div>
            ) : (
              groupByLocalDay(filteredAuditLogs, auditTzOffset).map((group) => (
                <section key={group.day} aria-label={formatDayHeading(group.day)} className="space-y-2">
                  <h3 className="sticky top-0 z-10 -mx-1 px-1 py-1 bg-[var(--surface)] text-xs font-bold text-[var(--text-secondary)] flex items-center justify-between gap-2">
                    <span>{formatDayHeading(group.day)}</span>
                    <span className="font-mono normal-case tracking-normal">
                      {group.entries.length} entr{group.entries.length === 1 ? 'y' : 'ies'}
                    </span>
                  </h3>
              {group.entries.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex flex-wrap items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-mono font-medium">
                        {log.action}
                      </span>
                      <span className="text-xs font-medium text-[var(--text)]">@{log.actorUsername}</span>
                      <span className="text-xs text-[var(--text-secondary)] font-mono">
                        &rarr; {log.targetType}:{log.targetId || 'global'}
                      </span>
                    </div>
                    {log.details && Object.keys(log.details).length > 0 ? (
                      <div className="text-xs font-mono text-[var(--text-secondary)] break-all">
                        {JSON.stringify(log.details)}
                      </div>
                    ) : null}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] shrink-0">
                    {formatDateTime(log.createdAt)}
                  </div>
                </div>
              ))}
                </section>
              ))
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>
              {auditTotal} {auditDate ? 'event(s) on this date' : 'total audit event(s)'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={auditPage <= 1}
                onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] disabled:opacity-40 cursor-pointer min-h-10"
              >
                Prev
              </button>
              <span>
                Page {auditPage} of {Math.max(1, Math.ceil(auditTotal / 30))}
              </span>
              <button
                type="button"
                disabled={auditPage * 30 >= auditTotal}
                onClick={() => setAuditPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] disabled:opacity-40 cursor-pointer min-h-10"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      )}

      {stepUpModal ? (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="prizm-admin-stepup-title"
          onClick={closeStepUpModal}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 prizm-modal-enter space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  {stepUpModal.kind === 'support-session' ? <Eye size={18} /> : <KeyRound size={18} />}
                </div>
                <div>
                  <h3 id="prizm-admin-stepup-title" className="text-base font-medium text-[var(--text)]">
                    {stepUpModal.kind === 'support-session'
                      ? `Access @${stepUpModal.targetUser.username}'s profile`
                      : `Force password reset for @${stepUpModal.targetUser.username}`}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Verify your administrator identity with a 6-digit email code.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeStepUpModal}
                aria-label="Close verification dialog"
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text-secondary)] leading-relaxed">
              {stepUpModal.kind === 'support-session'
                ? `Sends a live session takeover prompt to @${stepUpModal.targetUser.username}. They must click Approve first; once approved, their screen border glows red, they see your cursor, clicks, and typing, and either side can end the takeover immediately.`
                : `Immediately blocks @${stepUpModal.targetUser.username}'s current password and signs them out of all devices. They must verify their email with a recovery code to choose a new password. Recorded in audit logs.`}
            </div>

            {pendingTakeover ? (
              <div className="space-y-4">
                <div
                  className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                    pendingTakeover.status === 'pending'
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--text)]'
                      : 'bg-[var(--danger)]/10 border-[var(--danger)]/40 text-[var(--text)]'
                  }`}
                >
                  {pendingTakeover.message}
                </div>
                <div className="flex items-center justify-end gap-2">
                  {pendingTakeover.status === 'pending' ? (
                    <button
                      type="button"
                      onClick={() => void handleCancelPendingTakeover()}
                      className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer hover:bg-[var(--panel-hover)] min-h-10"
                    >
                      Cancel Request
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={closeStepUpModal}
                      className="px-4 py-2 rounded-xl text-xs font-medium cursor-pointer min-h-10"
                      style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                    >
                      Close
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {stepUpInfo && (
                  <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text)] leading-relaxed">
                    {stepUpInfo}
                  </div>
                )}

                {stepUpSimulatedCode && (
                  <div className="p-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/35 flex items-center justify-between gap-3">
                    <div className="text-xs text-[var(--text)]">
                      Sandbox delivery: Code{' '}
                      <span className="font-mono font-medium">{stepUpSimulatedCode}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStepUpCode(stepUpSimulatedCode)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium shrink-0 cursor-pointer hover:opacity-90 min-h-10"
                    >
                      Fill code
                    </button>
                  </div>
                )}

                <form onSubmit={handleStepUpSubmit} autoComplete="off" className="space-y-3">
                  <input
                    aria-label="6-digit administrator verification code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={stepUpCode}
                    onChange={(e) => {
                      setStepUpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                      if (stepUpError) setStepUpError('');
                    }}
                    placeholder="6-digit verification code"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm font-mono text-[var(--text)] placeholder:text-[var(--text-secondary)] placeholder:font-sans focus:border-[var(--accent)] focus:outline-none"
                    required
                    autoFocus
                  />

                  <input
                    aria-label="Audit reason (optional)"
                    type="text"
                    value={stepUpReason}
                    onChange={(e) => setStepUpReason(e.target.value)}
                    placeholder="Reason for audit log (optional)"
                    maxLength={280}
                    className="w-full px-3.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                  />

                  <div className="flex items-center justify-end text-xs">
                    <button
                      type="button"
                      disabled={stepUpSending || stepUpSubmitting || stepUpCooldown > 0}
                      onClick={() => void requestAdminStepUpCode()}
                      className="text-[var(--accent)] hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer"
                    >
                      {stepUpSending
                        ? 'Sending code...'
                        : stepUpCooldown > 0
                          ? `Resend code (${stepUpCooldown}s)`
                          : 'Resend code'}
                    </button>
                  </div>

                  {stepUpError && <div className="text-xs text-[var(--danger)]">{stepUpError}</div>}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={closeStepUpModal}
                      className="px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer hover:bg-[var(--panel-hover)] min-h-10"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={stepUpSubmitting || stepUpCode.length < 6}
                      className="px-4 py-2 rounded-xl text-xs font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer min-h-10"
                      style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                    >
                      {stepUpSubmitting
                        ? 'Authorizing...'
                        : stepUpModal.kind === 'support-session'
                          ? 'Request Takeover Approval'
                          : 'Force Password Reset'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
