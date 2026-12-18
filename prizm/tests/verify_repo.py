import json
import re
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT / "tests") not in sys.path:
    sys.path.insert(0, str(ROOT / "tests"))

import ts_strip

REMOVED_LUCIDE_BRAND_ICONS = {
    "Github",
    "Instagram",
    "Twitter",
    "Dribbble",
    "Facebook",
    "Linkedin",
    "Youtube",
    "Slack",
    "Figma",
    "Chrome",
    "Gitlab",
}


def verify_configs():
    for rel in ("package.json", "tsconfig.json", "wrangler.jsonc"):
        path = ROOT / rel
        assert path.exists(), f"Missing required config file: {rel}"
        raw = path.read_text(encoding="utf-8")
        cleaned = re.sub(r"^\s*//.*$", "", raw, flags=re.MULTILINE)
        data = json.loads(cleaned)
        if rel == "package.json":
            scripts = data.get("scripts", {})
            assert "typecheck" in scripts, "package.json missing typecheck script"
            dev_deps = data.get("devDependencies", {})
            for dep in ("typescript", "@types/react", "@types/react-dom", "@cloudflare/workers-types"):
                assert dep in dev_deps, f"package.json missing devDependency {dep}"
        elif rel == "tsconfig.json":
            compiler_opts = data.get("compilerOptions", {})
            assert compiler_opts.get("jsx") == "react-jsx", "tsconfig.json jsx must be 'react-jsx'"
            assert compiler_opts.get("strict") is True, "tsconfig.json strict must be true"
            assert compiler_opts.get("allowImportingTsExtensions") is True, (
                "tsconfig.json allowImportingTsExtensions must be true"
            )
        elif rel == "wrangler.jsonc":
            assert data.get("main") == "./src/worker/index.ts", "wrangler.jsonc main mismatch"
            assert data.get("assets", {}).get("not_found_handling") == "single-page-application"
            assert "/api/*" in data.get("assets", {}).get("run_worker_first", [])
            assert data.get("d1_databases", [{}])[0].get("binding") == "DB"

    assert not (ROOT / "vite.config.js").exists(), "Legacy vite.config.js must be removed"
    vite_cfg_path = ROOT / "vite.config.ts"
    assert vite_cfg_path.exists(), "Missing vite.config.ts"
    vite_cfg = vite_cfg_path.read_text(encoding="utf-8")
    assert "@cloudflare/vite-plugin" in vite_cfg and "@tailwindcss/vite" in vite_cfg

    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    assert "/src/main.tsx" in index_html, "index.html missing /src/main.tsx entry"
    assert "/src/main.jsx" not in index_html, "index.html still references legacy /src/main.jsx"

    vite_env_path = ROOT / "src" / "vite-env.d.ts"
    assert vite_env_path.exists(), "Missing src/vite-env.d.ts"
    vite_env_text = vite_env_path.read_text(encoding="utf-8")
    assert "EyeDropper" in vite_env_text, "src/vite-env.d.ts missing Window.EyeDropper declaration"

    prizm_types_path = ROOT / "src" / "types" / "prizm.ts"
    assert prizm_types_path.exists(), "Missing src/types/prizm.ts"
    prizm_types_text = prizm_types_path.read_text(encoding="utf-8")
    for req_type in ("ThemeMode", "AccentPreset", "CvdMode", "PlanTier", "PaymentMethodType", "Env", "UserProfile"):
        assert req_type in prizm_types_text, f"src/types/prizm.ts missing {req_type}"
    assert "'active'" in prizm_types_text, "AccentPreset in src/types/prizm.ts must include 'active'"
    assert "'link'" in prizm_types_text and "'cashapp'" in prizm_types_text, (
        "PaymentMethodType in src/types/prizm.ts must include 'link' and 'cashapp'"
    )

    leftover_js = list((ROOT / "src").rglob("*.js")) + list((ROOT / "src").rglob("*.jsx"))
    leftover_test_js = list((ROOT / "tests" / "suites").rglob("*.js"))
    assert not leftover_js, f"Leftover .js/.jsx files found in src/: {[str(p.relative_to(ROOT)) for p in leftover_js]}"
    assert not leftover_test_js, (
        f"Leftover .js files found in tests/suites/: {[str(p.relative_to(ROOT)) for p in leftover_test_js]}"
    )

    print(
        "PASS: package.json, tsconfig.json, wrangler.jsonc, vite.config.ts, src/vite-env.d.ts, src/types/prizm.ts, and index.html verified"
    )


# Tokens introduced by migrations/0006_v6_social_dms_sync.sql. Statements touching them are
# skipped by the pre-V6 schema checks and validated by _assert_v6_schema_and_queries instead.
V6_TOKENS = (
    "user_follows",
    "dm_thread_states",
    "e2ee_key_backup_json",
    "edited_at",
    "deleted_at",
)


# Tokens introduced by migrations/0008_reactions_and_post_attachments.sql (validated by _assert_v8).
V8_TOKENS = (
    "dm_reactions",
    "images_json",
    "file_json",
)


# Tokens introduced by migrations/0009_comment_threads.sql (validated by _assert_v9).
V9_TOKENS = (
    "parent_id",
    "notifications_seen_at",
)


# Tokens introduced by migrations/0010_marketplace_activity.sql (validated by _assert_v10).
V10_TOKENS = ("marketplace_activity", "marketplace_claims")


V11_TOKENS = ("ai_safety_flags",)


def _is_v11_stmt(stmt: str) -> bool:
    return any(tok in stmt.lower() for tok in V11_TOKENS)


def _is_v10_stmt(stmt: str) -> bool:
    return any(tok in stmt.lower() for tok in V10_TOKENS) or _is_v11_stmt(stmt)


def _is_v9_stmt(stmt: str) -> bool:
    lowered = stmt.lower()
    return any(tok in lowered for tok in V9_TOKENS) or _is_v10_stmt(stmt)


def _is_v8_stmt(stmt: str) -> bool:
    """True for statements needing 0008 or later (pre-V8 checks skip them)."""
    lowered = stmt.lower()
    return any(tok in lowered for tok in V8_TOKENS) or _is_v9_stmt(stmt)


def _is_v6_stmt(stmt: str) -> bool:
    """True for statements needing 0006 or later (pre-V6 checks skip them)."""
    lowered = stmt.lower()
    return any(tok in lowered for tok in V6_TOKENS) or _is_v8_stmt(stmt)


def _assert_v2_schema_and_queries(db: sqlite3.Connection, label: str, sql_matches: list[str]):
    tables = [
        r[0]
        for r in db.execute(
            "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
        ).fetchall()
    ]
    expected = [
        "ai_daily_usage",
        "daily_color_history",
        "friends",
        "post_likes",
        "post_saves",
        "posts",
        "saved_colors",
        "saved_palettes",
        "saved_payment_methods",
        "sessions",
        "users",
    ]
    assert tables == expected, f"[{label}] Expected tables {expected}, got {tables}"

    for t in expected:
        count = db.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        assert count == 0, f"[{label}] Table {t} should initialize empty, found {count}"

    user_cols = {r[1] for r in db.execute("PRAGMA table_info(users)").fetchall()}
    for required_col in ("plan_tier", "preferences_json", "premium_expires_at"):
        assert required_col in user_cols, f"[{label}] Missing users.{required_col} column"

    pm_cols = {r[1]: r for r in db.execute("PRAGMA table_info(saved_payment_methods)").fetchall()}
    for nullable_col in ("last4", "exp_month", "exp_year"):
        assert nullable_col in pm_cols, f"[{label}] Missing saved_payment_methods.{nullable_col} column"
        assert pm_cols[nullable_col][3] == 0, (
            f"[{label}] Expected saved_payment_methods.{nullable_col} nullable (notnull==0), got {pm_cols[nullable_col][3]}"
        )

    indexes = {
        r[0]
        for r in db.execute(
            "SELECT name FROM sqlite_master WHERE type='index'"
        ).fetchall()
    }
    for required_idx in ("idx_daily_color_hex_date", "idx_saved_payment_methods_user"):
        assert required_idx in indexes, f"[{label}] Missing index {required_idx}"

    v3_or_v4_tokens = (
        "suspended_at",
        "admin_users",
        "daily_color_meta",
        "announcements",
        "admin_audit_logs",
        "site_settings",
        "developer_purchases",
        "developer_ide_drafts",
        "friend_requests",
        "custom_badge",
        "custom_badge_label",
        "image_data_url",
        "code_snippet",
        "code_language",
        "badges",
        "user_badges",
        "site_updates",
        "post_comments",
        "comment_likes",
        "direct_messages",
        "admin_notifications",
        "banned_identifiers",
        "flagged_username_keywords",
        "account_status",
        "frozen_at",
        "frozen_reason",
        "watchlisted",
        "watchlisted_at",
        "watchlisted_reason",
        "e2ee_public_key_json",
        "style_json",
    )
    for idx, stmt in enumerate(sql_matches, 1):
        if any(tok in stmt.lower() for tok in v3_or_v4_tokens) or _is_v6_stmt(stmt):
            continue
        try:
            db.execute(f"EXPLAIN {stmt.strip()}", ("test",) * stmt.count("?"))
        except Exception as exc:
            raise AssertionError(
                f"[{label}] SQL statement #{idx} failed SQLite compile: {stmt}\nError: {exc}"
            )


def _assert_v3_schema_and_queries(db: sqlite3.Connection, label: str, sql_matches: list[str]):
    tables = [
        r[0]
        for r in db.execute(
            "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
        ).fetchall()
    ]
    expected = [
        "admin_audit_logs",
        "admin_users",
        "ai_daily_usage",
        "announcements",
        "daily_color_history",
        "daily_color_meta",
        "friends",
        "post_likes",
        "post_saves",
        "posts",
        "saved_colors",
        "saved_palettes",
        "saved_payment_methods",
        "sessions",
        "site_settings",
        "users",
    ]
    assert tables == expected, f"[{label}] Expected tables {expected}, got {tables}"

    for t in expected:
        count = db.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        assert count == 0, f"[{label}] Table {t} should initialize empty, found {count}"

    user_cols = {r[1]: r for r in db.execute("PRAGMA table_info(users)").fetchall()}
    for required_col in (
        "plan_tier",
        "preferences_json",
        "premium_expires_at",
        "suspended_at",
        "suspended_reason",
        "suspended_by",
    ):
        assert required_col in user_cols, f"[{label}] Missing users.{required_col} column"

    assert user_cols["suspended_reason"][3] == 1, (
        f"[{label}] Expected users.suspended_reason to be NOT NULL, got notnull={user_cols['suspended_reason'][3]}"
    )
    assert user_cols["suspended_at"][3] == 0, (
        f"[{label}] Expected users.suspended_at to be nullable, got notnull={user_cols['suspended_at'][3]}"
    )
    assert user_cols["suspended_by"][3] == 0, (
        f"[{label}] Expected users.suspended_by to be nullable, got notnull={user_cols['suspended_by'][3]}"
    )

    indexes = {
        r[0]
        for r in db.execute(
            "SELECT name FROM sqlite_master WHERE type='index'"
        ).fetchall()
    }
    for required_idx in (
        "idx_daily_color_hex_date",
        "idx_saved_payment_methods_user",
        "idx_admin_users_role",
        "idx_announcements_active_priority",
        "idx_admin_audit_logs_created",
    ):
        assert required_idx in indexes, f"[{label}] Missing index {required_idx}"

    v4_tokens = (
        "developer_purchases",
        "developer_ide_drafts",
        "friend_requests",
        "custom_badge",
        "custom_badge_label",
        "image_data_url",
        "code_snippet",
        "code_language",
        "badges",
        "user_badges",
        "site_updates",
        "post_comments",
        "comment_likes",
        "direct_messages",
        "admin_notifications",
        "banned_identifiers",
        "flagged_username_keywords",
        "account_status",
        "frozen_at",
        "frozen_reason",
        "watchlisted",
        "watchlisted_at",
        "watchlisted_reason",
        "e2ee_public_key_json",
        "style_json",
    )
    for idx, stmt in enumerate(sql_matches, 1):
        if any(v4_tok in stmt.lower() for v4_tok in v4_tokens) or _is_v6_stmt(stmt):
            continue
        try:
            db.execute(f"EXPLAIN {stmt.strip()}", ("test",) * stmt.count("?"))
        except Exception as exc:
            raise AssertionError(
                f"[{label}] SQL statement #{idx} failed SQLite compile: {stmt}\nError: {exc}"
            )


def _assert_v4_schema_and_queries(db: sqlite3.Connection, label: str, sql_matches: list[str]):
    tables = [
        r[0]
        for r in db.execute(
            "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
        ).fetchall()
    ]
    expected = [
        "admin_audit_logs",
        "admin_users",
        "ai_daily_usage",
        "announcements",
        "daily_color_history",
        "daily_color_meta",
        "developer_ide_drafts",
        "developer_purchases",
        "friend_requests",
        "friends",
        "post_likes",
        "post_saves",
        "posts",
        "saved_colors",
        "saved_palettes",
        "saved_payment_methods",
        "sessions",
        "site_settings",
        "users",
    ]
    assert tables == expected, f"[{label}] Expected 19 tables {expected}, got {tables}"

    for t in expected:
        count = db.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        assert count == 0, f"[{label}] Table {t} should initialize empty, found {count}"

    admin_cols = {r[1]: r for r in db.execute("PRAGMA table_info(admin_users)").fetchall()}
    for col in ("custom_badge", "custom_badge_label"):
        assert col in admin_cols, f"[{label}] Missing admin_users.{col} column"
        assert admin_cols[col][3] == 0, (
            f"[{label}] Expected admin_users.{col} nullable, got notnull={admin_cols[col][3]}"
        )

    post_cols = {r[1]: r for r in db.execute("PRAGMA table_info(posts)").fetchall()}
    for col in ("image_data_url", "code_snippet", "code_language"):
        assert col in post_cols, f"[{label}] Missing posts.{col} column"
        assert post_cols[col][3] == 0, (
            f"[{label}] Expected posts.{col} nullable, got notnull={post_cols[col][3]}"
        )

    draft_cols = {r[1]: r for r in db.execute("PRAGMA table_info(developer_ide_drafts)").fetchall()}
    for col in ("id", "user_id", "item_id", "mode", "files_json", "updated_at"):
        assert col in draft_cols, f"[{label}] Missing developer_ide_drafts.{col} column"
    assert draft_cols["item_id"][4] == "'__scratch__'", (
        f"[{label}] Expected developer_ide_drafts.item_id default \"'__scratch__'\", got {draft_cols['item_id'][4]!r}"
    )
    assert draft_cols["item_id"][3] == 1, (
        f"[{label}] Expected developer_ide_drafts.item_id NOT NULL"
    )

    purchase_cols = {r[1]: r for r in db.execute("PRAGMA table_info(developer_purchases)").fetchall()}
    for col in (
        "id",
        "user_id",
        "item_id",
        "price_cents",
        "stripe_session_id",
        "stripe_payment_intent_id",
        "status",
        "created_at",
    ):
        assert col in purchase_cols, f"[{label}] Missing developer_purchases.{col} column"
    assert purchase_cols["status"][4] == "'paid'", (
        f"[{label}] Expected developer_purchases.status default \"'paid'\", got {purchase_cols['status'][4]!r}"
    )

    freq_cols = {r[1]: r for r in db.execute("PRAGMA table_info(friend_requests)").fetchall()}
    for col in ("id", "sender_id", "recipient_id", "status", "created_at", "responded_at"):
        assert col in freq_cols, f"[{label}] Missing friend_requests.{col} column"
    assert freq_cols["status"][4] == "'pending'", (
        f"[{label}] Expected friend_requests.status default \"'pending'\", got {freq_cols['status'][4]!r}"
    )

    indexes = {
        r[0]
        for r in db.execute(
            "SELECT name FROM sqlite_master WHERE type='index'"
        ).fetchall()
    }
    for required_idx in (
        "idx_daily_color_hex_date",
        "idx_saved_payment_methods_user",
        "idx_admin_users_role",
        "idx_announcements_active_priority",
        "idx_admin_audit_logs_created",
        "idx_dev_purchases_user_item",
        "idx_dev_purchases_pi",
        "idx_dev_drafts_user_item",
        "idx_friend_req_pair",
        "idx_friend_req_recipient",
    ):
        assert required_idx in indexes, f"[{label}] Missing index {required_idx}"

    v5_tokens = (
        "badges",
        "user_badges",
        "site_updates",
        "post_comments",
        "comment_likes",
        "direct_messages",
        "admin_notifications",
        "banned_identifiers",
        "flagged_username_keywords",
        "account_status",
        "frozen_at",
        "frozen_reason",
        "watchlisted",
        "watchlisted_at",
        "watchlisted_reason",
        "e2ee_public_key_json",
        "style_json",
    )
    for idx, stmt in enumerate(sql_matches, 1):
        if any(v5_tok in stmt.lower() for v5_tok in v5_tokens) or _is_v6_stmt(stmt):
            continue
        try:
            db.execute(f"EXPLAIN {stmt.strip()}", ("test",) * stmt.count("?"))
        except Exception as exc:
            raise AssertionError(
                f"[{label}] SQL statement #{idx} failed SQLite compile: {stmt}\nError: {exc}"
            )


def _assert_v5_schema_and_queries(db: sqlite3.Connection, label: str, sql_matches: list[str]):
    tables = [
        r[0]
        for r in db.execute(
            "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
        ).fetchall()
    ]
    expected = [
        "admin_audit_logs",
        "admin_notifications",
        "admin_users",
        "ai_daily_usage",
        "announcements",
        "badges",
        "banned_identifiers",
        "comment_likes",
        "daily_color_history",
        "daily_color_meta",
        "developer_ide_drafts",
        "developer_purchases",
        "direct_messages",
        "flagged_username_keywords",
        "friend_requests",
        "friends",
        "post_comments",
        "post_likes",
        "post_saves",
        "posts",
        "saved_colors",
        "saved_palettes",
        "saved_payment_methods",
        "sessions",
        "site_settings",
        "site_updates",
        "user_badges",
        "users",
    ]
    assert tables == expected, f"[{label}] Expected 28 tables {expected}, got {tables}"

    for t in expected:
        count = db.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        assert count == 0, f"[{label}] Table {t} should initialize empty, found {count}"

    user_cols = {r[1]: r for r in db.execute("PRAGMA table_info(users)").fetchall()}
    for col in (
        "account_status",
        "frozen_at",
        "frozen_reason",
        "watchlisted_at",
        "watchlisted_reason",
        "watchlisted_by",
        "e2ee_public_key_json",
    ):
        assert col in user_cols, f"[{label}] Missing users.{col} column"

    post_cols = {r[1]: r for r in db.execute("PRAGMA table_info(posts)").fetchall()}
    assert "style_json" in post_cols, f"[{label}] Missing posts.style_json column"

    for idx, stmt in enumerate(sql_matches, 1):
        if _is_v6_stmt(stmt):
            continue
        try:
            db.execute(f"EXPLAIN {stmt.strip()}", ("test",) * stmt.count("?"))
        except Exception as exc:
            raise AssertionError(
                f"[{label}] SQL statement #{idx} failed SQLite compile: {stmt}\nError: {exc}"
            )


def _assert_v6_schema_and_queries(db: sqlite3.Connection, label: str, sql_matches: list[str]):
    tables = [
        r[0]
        for r in db.execute(
            "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
        ).fetchall()
    ]
    for t in ("user_follows", "dm_thread_states"):
        assert t in tables, f"[{label}] Missing V6 table {t}"
    assert len(tables) == 30, f"[{label}] Expected 30 tables after 0006, got {len(tables)}: {tables}"

    for t in tables:
        count = db.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        assert count == 0, f"[{label}] Table {t} should initialize empty, found {count}"

    user_cols = {r[1] for r in db.execute("PRAGMA table_info(users)").fetchall()}
    assert "e2ee_key_backup_json" in user_cols, f"[{label}] Missing users.e2ee_key_backup_json column"
    dm_cols = {r[1] for r in db.execute("PRAGMA table_info(direct_messages)").fetchall()}
    for col in ("edited_at", "deleted_at"):
        assert col in dm_cols, f"[{label}] Missing direct_messages.{col} column"

    # The migration and the runtime guard in src/worker/schema.ts must agree on dm_thread_states.
    state_cols = [r[1] for r in db.execute("PRAGMA table_info(dm_thread_states)").fetchall()]
    expected_state_cols = [
        "user_id",
        "peer_id",
        "cleared_before_at",
        "deleted_at",
        "retention_mode",
        "last_viewed_at",
        "updated_at",
    ]
    assert state_cols == expected_state_cols, (
        f"[{label}] dm_thread_states columns {state_cols} != {expected_state_cols}"
    )
    schema_ts = (ROOT / "src" / "worker" / "schema.ts").read_text(encoding="utf-8")
    assert "peer_id TEXT NOT NULL" in schema_ts and "PRIMARY KEY (user_id, peer_id)" in schema_ts, (
        "src/worker/schema.ts dm_thread_states must use peer_id like 0006_v6_social_dms_sync.sql"
    )

    for idx, stmt in enumerate(sql_matches, 1):
        if _is_v8_stmt(stmt):
            continue
        try:
            db.execute(f"EXPLAIN {stmt.strip()}", ("test",) * stmt.count("?"))
        except Exception as exc:
            raise AssertionError(
                f"[{label}] SQL statement #{idx} failed SQLite compile: {stmt}\nError: {exc}"
            )


def _assert_v7_co_owner_upgrade(db: sqlite3.Connection, label: str, v7_sql: str, sql_matches: list[str]):
    """0007 rebuilds admin_users so role may be 'co_owner', preserving every existing row."""
    db.execute(
        "INSERT OR IGNORE INTO users (id, username, display_name, password_hash, password_salt, created_at) "
        "VALUES ('v7-probe', 'v7_probe_user', 'V7 Probe', 'h', 's', '2026-01-01T00:00:00.000Z')"
    )
    db.execute(
        "INSERT INTO admin_users (user_id, role, permissions_json, notes, custom_badge, custom_badge_label, created_at, updated_at) "
        "VALUES ('v7-probe', 'admin', '{\"tables\":true}', 'keep me', 'maggie_rose', 'Maggie', '2026-01-01', '2026-01-02')"
    )
    try:
        db.execute(
            "UPDATE admin_users SET role = 'co_owner' WHERE user_id = 'v7-probe'"
        )
        raise AssertionError(f"[{label}] pre-0007 admin_users unexpectedly accepted role 'co_owner'")
    except sqlite3.IntegrityError:
        pass

    db.executescript(v7_sql)
    ddl = db.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name='admin_users'").fetchone()[0]
    assert "co_owner" in ddl, f"[{label}] admin_users CHECK does not allow co_owner after 0007"
    row = db.execute(
        "SELECT role, permissions_json, notes, custom_badge, custom_badge_label, created_at, updated_at "
        "FROM admin_users WHERE user_id = 'v7-probe'"
    ).fetchone()
    assert row == ("admin", '{"tables":true}', "keep me", "maggie_rose", "Maggie", "2026-01-01", "2026-01-02"), (
        f"[{label}] 0007 did not preserve admin_users row: {row}"
    )
    db.execute("UPDATE admin_users SET role = 'co_owner' WHERE user_id = 'v7-probe'")
    try:
        db.execute("UPDATE admin_users SET role = 'superuser' WHERE user_id = 'v7-probe'")
        raise AssertionError(f"[{label}] admin_users accepted an invalid role after 0007")
    except sqlite3.IntegrityError:
        pass
    indexes = {r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='index'").fetchall()}
    assert "idx_admin_users_role" in indexes, f"[{label}] 0007 dropped idx_admin_users_role"
    tables = [r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
    assert "admin_users_v7" not in tables and len(tables) == 30, f"[{label}] unexpected tables after 0007: {tables}"

    # schema.ts must ship the same widened constraint and rebuild for un-migrated databases.
    schema_ts = (ROOT / "src" / "worker" / "schema.ts").read_text(encoding="utf-8")
    assert schema_ts.count("CHECK (role IN ('owner', 'co_owner', 'admin', 'moderator'))") >= 2, (
        "src/worker/schema.ts must create admin_users with the co_owner role and rebuild old tables"
    )

    db.execute("DELETE FROM admin_users WHERE user_id = 'v7-probe'")
    db.execute("DELETE FROM users WHERE id = 'v7-probe'")
    for idx, stmt in enumerate(sql_matches, 1):
        if _is_v8_stmt(stmt):
            continue
        try:
            db.execute(f"EXPLAIN {stmt.strip()}", ("test",) * stmt.count("?"))
        except Exception as exc:
            raise AssertionError(f"[{label}] SQL statement #{idx} failed SQLite compile: {stmt}\nError: {exc}")


def _assert_v8_reactions_and_attachments(db: sqlite3.Connection, label: str, v8_sql: str, sql_matches: list[str]):
    """0008 adds dm_reactions + posts.images_json/file_json; every Worker query must compile after it."""
    db.executescript(v8_sql)
    tables = [r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
    assert "dm_reactions" in tables and len(tables) == 31, f"[{label}] unexpected tables after 0008: {tables}"
    assert db.execute("SELECT COUNT(*) FROM dm_reactions").fetchone()[0] == 0, f"[{label}] dm_reactions must start empty"
    react_cols = [r[1] for r in db.execute("PRAGMA table_info(dm_reactions)").fetchall()]
    assert react_cols == ["message_id", "user_id", "emoji", "created_at"], f"[{label}] dm_reactions columns {react_cols}"
    db.execute("INSERT INTO dm_reactions VALUES ('dm_x', 'u1', '❤️', '2026-01-01')")
    db.execute("INSERT OR IGNORE INTO dm_reactions VALUES ('dm_x', 'u1', '❤️', '2026-01-02')")
    assert db.execute("SELECT COUNT(*) FROM dm_reactions").fetchone()[0] == 1, f"[{label}] duplicate reaction allowed"
    db.execute("DELETE FROM dm_reactions")
    post_cols = {r[1]: r for r in db.execute("PRAGMA table_info(posts)").fetchall()}
    assert "images_json" in post_cols and post_cols["images_json"][4] == "'[]'", f"[{label}] posts.images_json missing/default"
    assert "file_json" in post_cols, f"[{label}] posts.file_json missing"

    schema_ts = (ROOT / "src" / "worker" / "schema.ts").read_text(encoding="utf-8")
    for needle in ("CREATE TABLE IF NOT EXISTS dm_reactions", "'images_json'", "'file_json'"):
        assert needle in schema_ts, f"src/worker/schema.ts must mirror 0008 ({needle})"

    for idx, stmt in enumerate(sql_matches, 1):
        if _is_v9_stmt(stmt):
            continue
        try:
            db.execute(f"EXPLAIN {stmt.strip()}", ("test",) * stmt.count("?"))
        except Exception as exc:
            raise AssertionError(f"[{label}] SQL statement #{idx} failed SQLite compile: {stmt}\nError: {exc}")


def _assert_v9_comment_threads(db: sqlite3.Connection, label: str, v9_sql: str, sql_matches: list[str]):
    """0009 adds post_comments.parent_id (threaded replies); every Worker query must compile after it."""
    db.executescript(v9_sql)
    tables = [r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
    assert len(tables) == 31, f"[{label}] 0009 must not add tables: {tables}"
    cols = [r[1] for r in db.execute("PRAGMA table_info(post_comments)").fetchall()]
    assert "parent_id" in cols, f"[{label}] post_comments.parent_id missing"
    user_cols = [r[1] for r in db.execute("PRAGMA table_info(users)").fetchall()]
    assert "notifications_seen_at" in user_cols, f"[{label}] users.notifications_seen_at missing"
    assert db.execute("SELECT COUNT(*) FROM post_comments").fetchone()[0] == 0, f"[{label}] post_comments must start empty"
    schema_ts = (ROOT / "src" / "worker" / "schema.ts").read_text(encoding="utf-8")
    assert "'parent_id'" in schema_ts, "src/worker/schema.ts must mirror 0009 (post_comments.parent_id)"
    assert "'notifications_seen_at'" in schema_ts, "src/worker/schema.ts must mirror 0009 (users.notifications_seen_at)"
    for idx, stmt in enumerate(sql_matches, 1):
        if _is_v10_stmt(stmt):
            continue
        try:
            db.execute(f"EXPLAIN {stmt.strip()}", ("test",) * stmt.count("?"))
        except Exception as exc:
            raise AssertionError(f"[{label}] SQL statement #{idx} failed SQLite compile: {stmt}\nError: {exc}")


def _assert_v10_marketplace_activity(db: sqlite3.Connection, label: str, v10_sql: str, sql_matches: list[str]):
    """0010 adds the marketplace_activity log; every Worker query must compile after it."""
    db.executescript(v10_sql)
    tables = [r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
    assert "marketplace_activity" in tables and "marketplace_claims" in tables and len(tables) == 33, (
        f"[{label}] unexpected tables after 0010: {tables}"
    )
    claim_cols = [r[1] for r in db.execute("PRAGMA table_info(marketplace_claims)").fetchall()]
    assert claim_cols == ["id", "user_id", "item_id", "project_name", "licence_id", "claimed_at"], f"[{label}] claims {claim_cols}"
    assert db.execute("SELECT COUNT(*) FROM marketplace_claims").fetchone()[0] == 0, f"[{label}] claims must start empty"
    cols = [r[1] for r in db.execute("PRAGMA table_info(marketplace_activity)").fetchall()]
    assert cols == ["id", "user_id", "item_id", "action", "created_at"], f"[{label}] marketplace_activity columns {cols}"
    assert db.execute("SELECT COUNT(*) FROM marketplace_activity").fetchone()[0] == 0, f"[{label}] must start empty"
    schema_ts = (ROOT / "src" / "worker" / "schema.ts").read_text(encoding="utf-8")
    for needle in ("CREATE TABLE IF NOT EXISTS marketplace_activity", "CREATE TABLE IF NOT EXISTS marketplace_claims"):
        assert needle in schema_ts, f"src/worker/schema.ts must mirror 0010 ({needle})"
    for idx, stmt in enumerate(sql_matches, 1):
        if _is_v11_stmt(stmt):
            continue
        try:
            db.execute(f"EXPLAIN {stmt.strip()}", ("test",) * stmt.count("?"))
        except Exception as exc:
            raise AssertionError(f"[{label}] SQL statement #{idx} failed SQLite compile: {stmt}\nError: {exc}")


def _assert_v11_ai_safety_flags(db: sqlite3.Connection, label: str, v11_sql: str, sql_matches: list[str]):
    """0011 adds ai_safety_flags (flagged Prizm AI messages); every Worker query must compile after it."""
    db.executescript(v11_sql)
    tables = [r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
    assert "ai_safety_flags" in tables and len(tables) == 34, f"[{label}] unexpected tables after 0011: {tables}"
    cols = [r[1] for r in db.execute("PRAGMA table_info(ai_safety_flags)").fetchall()]
    assert cols == [
        "id", "user_id", "category", "severity", "source", "message_text", "reply_text", "context_json", "created_at"
    ], f"[{label}] ai_safety_flags columns {cols}"
    assert db.execute("SELECT COUNT(*) FROM ai_safety_flags").fetchone()[0] == 0, f"[{label}] must start empty"
    schema_ts = (ROOT / "src" / "worker" / "schema.ts").read_text(encoding="utf-8")
    assert "CREATE TABLE IF NOT EXISTS ai_safety_flags" in schema_ts, "src/worker/schema.ts must mirror 0011"
    for idx, stmt in enumerate(sql_matches, 1):
        try:
            db.execute(f"EXPLAIN {stmt.strip()}", ("test",) * stmt.count("?"))
        except Exception as exc:
            raise AssertionError(f"[{label}] SQL statement #{idx} failed SQLite compile: {stmt}\nError: {exc}")


def collect_worker_dml_queries(file_paths: list[Path]) -> list[str]:
    sql_matches = []
    for path in file_paths:
        if not path.exists():
            continue
        text = path.read_text(encoding="utf-8")
        matches = re.findall(r"prepare\s*\(\s*`([\s\S]*?)`", text)
        for m in matches:
            trimmed = m.strip().replace("${placeholders}", "?")
            first_word = trimmed.split()[0].upper() if trimmed.split() else ""
            if first_word in ("PRAGMA", "CREATE", "ALTER", "DROP"):
                continue
            sql_matches.append(trimmed)
    return sql_matches


def verify_sqlite_schema_and_worker_queries():
    init_sql = (ROOT / "migrations" / "0001_init.sql").read_text(encoding="utf-8")
    v2_sql = (ROOT / "migrations" / "0002_v2_features.sql").read_text(encoding="utf-8")
    v3_migration_file = ROOT / "migrations" / "0003_developer_console.sql"
    assert v3_migration_file.exists(), "Missing migrations/0003_developer_console.sql"
    v3_sql = v3_migration_file.read_text(encoding="utf-8")
    v4_migration_file = ROOT / "migrations" / "0004_developer_portal.sql"
    assert v4_migration_file.exists(), "Missing migrations/0004_developer_portal.sql"
    v4_sql = v4_migration_file.read_text(encoding="utf-8")
    v5_migration_file = ROOT / "migrations" / "0005_v5_community_safety.sql"
    assert v5_migration_file.exists(), "Missing migrations/0005_v5_community_safety.sql"
    v5_sql = v5_migration_file.read_text(encoding="utf-8")
    v6_migration_file = ROOT / "migrations" / "0006_v6_social_dms_sync.sql"
    assert v6_migration_file.exists(), "Missing migrations/0006_v6_social_dms_sync.sql"
    v6_sql = v6_migration_file.read_text(encoding="utf-8")
    v7_migration_file = ROOT / "migrations" / "0007_co_owner_role.sql"
    assert v7_migration_file.exists(), "Missing migrations/0007_co_owner_role.sql"
    v7_sql = v7_migration_file.read_text(encoding="utf-8")
    v8_migration_file = ROOT / "migrations" / "0008_reactions_and_post_attachments.sql"
    assert v8_migration_file.exists(), "Missing migrations/0008_reactions_and_post_attachments.sql"
    v8_sql = v8_migration_file.read_text(encoding="utf-8")
    v9_migration_file = ROOT / "migrations" / "0009_comment_threads.sql"
    assert v9_migration_file.exists(), "Missing migrations/0009_comment_threads.sql"
    v9_sql = v9_migration_file.read_text(encoding="utf-8")
    v10_migration_file = ROOT / "migrations" / "0010_marketplace_activity.sql"
    assert v10_migration_file.exists(), "Missing migrations/0010_marketplace_activity.sql"
    v10_sql = v10_migration_file.read_text(encoding="utf-8")
    v11_migration_file = ROOT / "migrations" / "0011_ai_safety_flags.sql"
    assert v11_migration_file.exists(), "Missing migrations/0011_ai_safety_flags.sql"
    v11_sql = v11_migration_file.read_text(encoding="utf-8")

    router_path = ROOT / "src" / "worker" / "router.ts"
    schema_path = ROOT / "src" / "worker" / "schema.ts"
    admin_path = ROOT / "src" / "worker" / "admin.ts"
    portal_path = ROOT / "src" / "worker" / "portal.ts"
    moderation_path = ROOT / "src" / "worker" / "moderationHelpers.ts"
    assert portal_path.exists(), "Missing src/worker/portal.ts"
    assert moderation_path.exists(), "Missing src/worker/moderationHelpers.ts"

    router_sql_matches = collect_worker_dml_queries([router_path])
    assert len(router_sql_matches) >= 18, (
        f"Expected >= 18 prepared SQL statements in router.ts, got {len(router_sql_matches)}"
    )

    all_sources = [router_path]
    if schema_path.exists():
        all_sources.append(schema_path)
    if admin_path.exists():
        all_sources.append(admin_path)
    all_sources.append(portal_path)
    all_sources.append(moderation_path)
    all_sources.append(ROOT / "src" / "worker" / "marketplaceWatch.ts")
    all_sources.append(ROOT / "src" / "worker" / "aiSafety.ts")
    all_sql_matches = collect_worker_dml_queries(all_sources)

    # 1. Fresh 0001 -> 0002 -> 0003 -> 0004 -> 0005 check (8 -> 11 -> 16 -> 19 -> 28 empty tables)
    fresh_db = sqlite3.connect(":memory:")
    try:
        fresh_db.executescript(init_sql)
        fresh_tables = fresh_db.execute(
            "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
        ).fetchone()[0]
        assert fresh_tables == 8, f"Expected 8 base tables after 0001_init.sql, got {fresh_tables}"
        fresh_user_cols = {r[1] for r in fresh_db.execute("PRAGMA table_info(users)").fetchall()}
        assert not {"plan_tier", "preferences_json", "premium_expires_at"} & fresh_user_cols, (
            "0001_init.sql must leave V2 user columns for the 0002 migration"
        )
        fresh_db.executescript(v2_sql)
        _assert_v2_schema_and_queries(fresh_db, "fresh 0001_init.sql + 0002_v2_features.sql", router_sql_matches)
        fresh_db.executescript(v3_sql)
        _assert_v3_schema_and_queries(fresh_db, "0001..0003_developer_console.sql", all_sql_matches)
        fresh_db.executescript(v4_sql)
        _assert_v4_schema_and_queries(
            fresh_db,
            "0001_init.sql + 0003_developer_console.sql + 0004_developer_portal.sql",
            all_sql_matches,
        )
        fresh_db.executescript(v5_sql)
        _assert_v5_schema_and_queries(
            fresh_db,
            "0001..0005_v5_community_safety.sql",
            all_sql_matches,
        )
        fresh_db.executescript(v6_sql)
        _assert_v6_schema_and_queries(
            fresh_db,
            "0001..0006_v6_social_dms_sync.sql",
            all_sql_matches,
        )
        _assert_v7_co_owner_upgrade(fresh_db, "0001..0007_co_owner_role.sql", v7_sql, all_sql_matches)
        _assert_v8_reactions_and_attachments(fresh_db, "0001..0008", v8_sql, all_sql_matches)
        _assert_v9_comment_threads(fresh_db, "0001..0009", v9_sql, all_sql_matches)
        _assert_v10_marketplace_activity(fresh_db, "0001..0010", v10_sql, all_sql_matches)
        _assert_v11_ai_safety_flags(fresh_db, "0001..0011", v11_sql, all_sql_matches)
    finally:
        fresh_db.close()

    # 2. Incremental V1 -> V2 -> V3 upgrade check via 0002_v2_features.sql & 0003_developer_console.sql
    v1_schema_sql = """
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  display_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  auth_provider TEXT NOT NULL DEFAULT 'local',
  verified_email INTEGER NOT NULL DEFAULT 0,
  verified_phone INTEGER NOT NULL DEFAULT 0,
  pending_code TEXT,
  pending_channel TEXT,
  bio TEXT NOT NULL DEFAULT '',
  avatar_data_url TEXT NOT NULL DEFAULT '',
  socials_json TEXT NOT NULL DEFAULT '{"instagram":"","dribbble":"","twitter":"","website":""}',
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower ON users(LOWER(username));
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users(LOWER(email)) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone ON users(phone) WHERE phone IS NOT NULL;
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS saved_colors (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  hex TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_saved_colors_user_hex ON saved_colors(user_id, hex);
CREATE TABLE IF NOT EXISTS saved_palettes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  colors_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_saved_palettes_user ON saved_palettes(user_id);
CREATE TABLE IF NOT EXISTS friends (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, friend_id)
);
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('palette', 'color', 'note')),
  title TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  colors_json TEXT NOT NULL DEFAULT '[]',
  tags_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(author_id);
CREATE TABLE IF NOT EXISTS post_likes (
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (post_id, user_id)
);
CREATE TABLE IF NOT EXISTS post_saves (
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (post_id, user_id)
);
"""
    upgraded_db = sqlite3.connect(":memory:")
    try:
        upgraded_db.executescript(v1_schema_sql)
        v1_tables = [
            r[0]
            for r in upgraded_db.execute(
                "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
            ).fetchall()
        ]
        assert len(v1_tables) == 8, f"Expected 8 V1 tables before 0002 migration, got {len(v1_tables)}"
        upgraded_db.execute(
            """
            INSERT INTO users (id, username, display_name, password_hash, password_salt, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            ("seed-user-1", "seeduser", "Seed User", "hash", "salt", "2026-01-01T00:00:00.000Z"),
        )
        upgraded_db.executescript(v2_sql)
        seeded_row = upgraded_db.execute(
            "SELECT plan_tier, preferences_json, premium_expires_at FROM users WHERE id = ?",
            ("seed-user-1",),
        ).fetchone()
        assert seeded_row == ("free", "{}", None), f"Unexpected V2 defaults on upgraded user row: {seeded_row}"

        # Apply 0003_developer_console.sql
        upgraded_db.executescript(v3_sql)
        seeded_v3_row = upgraded_db.execute(
            "SELECT suspended_at, suspended_reason, suspended_by FROM users WHERE id = ?",
            ("seed-user-1",),
        ).fetchone()
        assert seeded_v3_row == (None, "", None), f"Unexpected V3 defaults on upgraded user row: {seeded_v3_row}"

        upgraded_db.execute("DELETE FROM users WHERE id = ?", ("seed-user-1",))
        _assert_v3_schema_and_queries(
            upgraded_db,
            "V1 + 0002_v2_features.sql + 0003_developer_console.sql",
            all_sql_matches,
        )

        # Apply 0004_developer_portal.sql + 0005_v5_community_safety.sql
        upgraded_db.executescript(v4_sql)
        _assert_v4_schema_and_queries(
            upgraded_db,
            "V1 + 0002_v2_features.sql + 0003_developer_console.sql + 0004_developer_portal.sql",
            all_sql_matches,
        )
        upgraded_db.executescript(v5_sql)
        _assert_v5_schema_and_queries(
            upgraded_db,
            "V1..0005_v5_community_safety.sql",
            all_sql_matches,
        )
        upgraded_db.executescript(v6_sql)
        _assert_v6_schema_and_queries(
            upgraded_db,
            "V1..0006_v6_social_dms_sync.sql",
            all_sql_matches,
        )
        _assert_v7_co_owner_upgrade(upgraded_db, "V1..0007_co_owner_role.sql", v7_sql, all_sql_matches)
        _assert_v8_reactions_and_attachments(upgraded_db, "V1..0008", v8_sql, all_sql_matches)
        _assert_v9_comment_threads(upgraded_db, "V1..0009", v9_sql, all_sql_matches)
        _assert_v10_marketplace_activity(upgraded_db, "V1..0010", v10_sql, all_sql_matches)
        _assert_v11_ai_safety_flags(upgraded_db, "V1..0011", v11_sql, all_sql_matches)
    finally:
        upgraded_db.close()

    # 3. Legacy V3 -> V4 one-way friends normalization upgrade check on separate DB
    legacy_friends_db = sqlite3.connect(":memory:")
    try:
        legacy_friends_db.executescript(init_sql)
        legacy_friends_db.executescript(v3_sql)
        for uid, uname in (("u1", "user_one"), ("u2", "user_two"), ("u3", "user_three")):
            legacy_friends_db.execute(
                """
                INSERT INTO users (id, username, display_name, password_hash, password_salt, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (uid, uname, uname, "hash", "salt", "2026-01-01T00:00:00.000Z"),
            )
        legacy_friends_db.execute(
            "INSERT INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?)",
            ("u1", "u2", "2026-02-01T00:00:00.000Z"),
        )
        legacy_friends_db.execute(
            "INSERT INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?)",
            ("u2", "u1", "2026-02-01T00:00:00.000Z"),
        )
        legacy_friends_db.execute(
            "INSERT INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?)",
            ("u1", "u3", "2026-02-02T00:00:00.000Z"),
        )

        legacy_friends_db.executescript(v4_sql)

        remaining_friends = legacy_friends_db.execute(
            "SELECT user_id, friend_id FROM friends ORDER BY user_id, friend_id"
        ).fetchall()
        assert remaining_friends == [("u1", "u2"), ("u2", "u1")], (
            f"Expected mutual pair ('u1','u2') + ('u2','u1') to stay in friends and one-way ('u1','u3') removed, got {remaining_friends}"
        )

        migrated_requests = legacy_friends_db.execute(
            "SELECT id, sender_id, recipient_id, status, created_at FROM friend_requests"
        ).fetchall()
        assert migrated_requests == [
            ("fr_mig_u1_u3", "u1", "u3", "pending", "2026-02-02T00:00:00.000Z")
        ], f"Unexpected migrated friend_requests rows: {migrated_requests}"
    finally:
        legacy_friends_db.close()

    print(
        f"PASS: migrations/0001..0009 (31 empty tables, V5/V6 columns, co_owner role rebuild, reactions + post attachments, comment threads, legacy friends normalization) + {len(all_sql_matches)} Worker SQL queries verified against SQLite"
    )


def collect_exports(text: str) -> tuple[bool, set[str]]:
    has_default = bool(re.search(r"(?m)^\s*export\s+default\b", text))
    names = set()
    for m in re.finditer(
        r"(?m)^\s*export\s+(?:async\s+)?(?:function\*?|const|let|var|class|interface|type)\s+([A-Za-z_$][\w$]*)",
        text,
    ):
        names.add(m.group(1))
    for m in re.finditer(r"(?m)^\s*export\s+(?:type\s+)?\{([^}]+)\}", text):
        parts = m.group(1).split(",")
        for part in parts:
            part = re.sub(r"^type\s+", "", part.strip())
            if not part:
                continue
            if " as " in part:
                alias = part.split(" as ", 1)[1].strip()
                if alias == "default":
                    has_default = True
                else:
                    names.add(alias)
            else:
                names.add(part)
    return has_default, names


def verify_source_modules():
    src_dir = ROOT / "src"
    files = sorted(
        [p for p in list(src_dir.rglob("*.ts")) + list(src_dir.rglob("*.tsx")) if not p.name.endswith(".d.ts")]
    )
    assert len(files) >= 30, f"Expected full app modules under src/, found {len(files)}"
    assert not (src_dir / "pages" / "ColorTheoryPage.tsx").exists(), (
        "Removed page src/pages/ColorTheoryPage.tsx must not exist"
    )

    export_table = {}
    for f in files:
        text = f.read_text(encoding="utf-8")
        export_table[f.resolve()] = collect_exports(text)

    for f in files:
        text = f.read_text(encoding="utf-8")
        rel_path = f.relative_to(ROOT)
        lower_text = text.lower()
        assert "developer console" not in lower_text, (
            f"Legacy 'Developer Console' string found in {rel_path}"
        )
        assert "colortheorypage" not in lower_text, (
            f"Legacy 'ColorTheoryPage' reference found in {rel_path}"
        )

        # Ban client modules (client dirs + src/App.tsx + src/main.tsx + src/data/) from importing server-side portalCatalog
        client_isolated_segments = {"pages", "components", "context", "utils", "data", "App.tsx", "main.tsx"}
        if (
            len(rel_path.parts) >= 2
            and rel_path.parts[0] == "src"
            and rel_path.parts[1] in client_isolated_segments
        ):
            if re.search(
                r"""(?:from\s+|import\s*\(\s*|^\s*import\s+)['"][^'"]*portalCatalog[^'"]*['"]""",
                text,
                flags=re.MULTILINE,
            ):
                raise AssertionError(
                    f"Client module {rel_path} must never import worker portalCatalog"
                )

        # Ban native browser dialogs, native <select>, native <input type="color"> or <input type="range">
        if f.suffix in (".ts", ".tsx") and "test" not in rel_path.parts:
            if re.search(r"\b(?:window\.)?(?:alert|confirm|prompt)\s*\(", text):
                raise AssertionError(f"Native browser dialog found in {rel_path}")
            if re.search(r"<select\b", text):
                raise AssertionError(f"Native <select> element found in {rel_path}; use CustomSelect")
            if re.search(r"<input[^>]+type\s*=\s*['\"](?:color|range)['\"]", text):
                raise AssertionError(f"Native color/range input found in {rel_path}; use CustomSlider/ColorPickerModal")
            if re.search(r"<img\b[^>]*className\s*=\s*[{'\\\"][^}'\\\"]*rounded-full", text, flags=re.DOTALL):
                raise AssertionError(
                    f"Circular profile image found in {rel_path}; avatars must use rounded-[20%]"
                )

            banned_copy = (
                "welcome to the future",
                "unlock your potential",
                "take your experience to the next level",
                "where innovation meets",
                "designed with you in mind",
                "everything you need, all in one place",
                "experience the difference",
                "built for the modern world",
            )
            lower_text = text.lower()
            found_copy = [phrase for phrase in banned_copy if phrase in lower_text]
            if found_copy:
                raise AssertionError(
                    f"Generic AI marketing copy found in {rel_path}: {found_copy}"
                )

        # Validate lucide-react imports avoid removed v1 brand icons
        for m in re.finditer(r"import\s+(?:type\s+)?\{([^}]+)\}\s*from\s*['\"]lucide-react['\"]", text):
            imported = [
                re.sub(r"^type\s+", "", p.strip()).split(" as ")[0].strip()
                for p in m.group(1).split(",")
                if p.strip()
            ]
            bad = [name for name in imported if name in REMOVED_LUCIDE_BRAND_ICONS]
            if bad:
                raise AssertionError(f"Removed Lucide v1 icon(s) {bad} imported in {rel_path}")

        # Verify relative imports resolve and match target exports. Marketplace catalog files hold buyers'
        # package sources as strings, so their './src/...' imports point inside those packages, not this repo.
        is_catalog_source = f.parent.name == "worker" and f.name.startswith("portalCatalog")
        for m in [] if is_catalog_source else re.finditer(
            r"""(?m)^\s*import\s+(?:type\s+)?([^'"]*?)\s+from\s+['"](\.[^'"]+)['"]\s*;?""",
            text,
        ):
            clause = m.group(1).strip()
            spec = m.group(2)
            base = (f.parent / spec).resolve()
            candidates = [base]
            if not base.suffix:
                candidates.extend([Path(str(base) + ".ts"), Path(str(base) + ".tsx")])
            target = next((c for c in candidates if c.exists() and c.is_file()), None)
            if not target:
                raise AssertionError(f"Broken import '{spec}' in {rel_path}")

            # Pages CMS content (content/**): JSON and Markdown files are imported as one default value.
            if target.suffix in (".json", ".md"):
                if target.suffix == ".json":
                    try:
                        json.loads(target.read_text(encoding="utf-8"))
                    except ValueError as exc:
                        raise AssertionError(f"Invalid JSON in {target.relative_to(ROOT)}: {exc}") from exc
                if "{" in clause:
                    raise AssertionError(f"Import content file '{spec}' as a default import in {rel_path}")
                continue

            has_default, target_names = export_table.get(target, (False, set()))
            named_match = re.search(r"\{([^}]+)\}", clause)
            if named_match:
                for item in named_match.group(1).split(","):
                    item = re.sub(r"^type\s+", "", item.strip())
                    if not item:
                        continue
                    orig = item.split(" as ", 1)[0].strip()
                    if orig not in target_names:
                        raise AssertionError(
                            f"Missing named export '{orig}' from '{spec}' imported in {rel_path}"
                        )
            cleaned_clause = re.sub(r"\{[^}]*\}", "", clause).replace(",", "").strip()
            if cleaned_clause and not cleaned_clause.startswith("*"):
                if not has_default:
                    raise AssertionError(
                        f"Missing default export from '{spec}' imported in {rel_path}"
                    )

    # Also check HomePage uses the owner-supplied PrismLight hero (2026-12-10) and does NOT embed Explorer widgets.
    home_src = (src_dir / "pages" / "HomePage.tsx").read_text(encoding="utf-8")
    assert "import PrismLight from '../components/PrismLight.tsx'" in home_src, "Homepage must import PrismLight"
    assert not (src_dir / "components" / "PrismHero.tsx").exists(), "Old explosion PrismHero must stay removed"
    hero_dir = ROOT / "public" / "prizm-hero"
    for asset in re.findall(r"\$\{HERO\}/([\w.-]+)", home_src):
        assert (hero_dir / asset).is_file(), f"Homepage hero asset missing: public/prizm-hero/{asset}"
    assert len(re.findall(r"\$\{HERO\}/", home_src)) == 11, "PrismLight takes exactly 11 hero images"
    assert "Every color," not in home_src, "Replaced homepage headline must not remain"
    assert "ColorExplorerPage" not in home_src, "Homepage must not embed Color Explorer"

    # Verify every navigate('...') page target & Sidebar route resolves inside App.tsx switch
    app_src = (src_dir / "App.tsx").read_text(encoding="utf-8")
    app_routes = set(re.findall(r"case\s+'([a-z-]+)'\s*:", app_src))
    assert "theory" not in app_routes, "Legacy 'theory' route must be removed from App.tsx"
    assert len(app_routes) == 33, f"Expected 33 page routes in App.tsx, got {len(app_routes)}: {sorted(app_routes)}"

    # Every page needs Google title/description metadata (src/data/seoPages.ts), with the same path
    # as the router (PrizmContext STUDIO_PAGE_TO_PATH).
    seo_src = (src_dir / "data" / "seoPages.ts").read_text(encoding="utf-8")
    ctx_src = (src_dir / "context" / "PrizmContext.tsx").read_text(encoding="utf-8")
    path_block = ctx_src.split("STUDIO_PAGE_TO_PATH", 1)[1].split("});", 1)[0]
    route_paths = dict(re.findall(r"'?([a-z-]+)'?:\s*'(/[^']*)'", path_block))
    for route in app_routes:
        m = re.search(rf"(?:'{re.escape(route)}'|\b{re.escape(route)}):\s*\{{[^}}]*?path:\s*'([^']+)'", seo_src, re.S)
        assert m, f"src/data/seoPages.ts has no entry for page '{route}'"
        assert route_paths.get(route) == m.group(1), (
            f"seoPages.ts path for '{route}' is {m.group(1)}, router uses {route_paths.get(route)}"
        )

    # SEO wording is edited in Pages CMS (content/site/seo.json): same rules as the siteControlsUi suite.
    seo_text = json.loads((ROOT / "content" / "site" / "seo.json").read_text(encoding="utf-8"))
    seo_routes = dict(re.findall(r"^\s*'?([a-z-]+)'?:\s*\{\s*path:\s*'[^']*',\s*index:\s*(true|false)\s*\}", seo_src, re.M))
    assert seo_routes, "src/data/seoPages.ts: SEO_ROUTES not found"
    seen_titles: set[str] = set()
    seen_descriptions: set[str] = set()
    for route, indexed in seo_routes.items():
        entry = seo_text.get(route) or {}
        title, description = entry.get("title", ""), entry.get("description", "")
        assert title and len(title) <= 60, f"content/site/seo.json: '{route}' title must be 1-60 characters"
        assert title not in seen_titles, f"content/site/seo.json: '{route}' title is used twice"
        seen_titles.add(title)
        if indexed == "true":
            assert 110 <= len(description) <= 160, (
                f"content/site/seo.json: '{route}' description is {len(description)} characters (110-160)"
            )
            assert description not in seen_descriptions, f"content/site/seo.json: '{route}' description is used twice"
            seen_descriptions.add(description)

    for f in files:
        text = f.read_text(encoding="utf-8")
        rel_path = f.relative_to(ROOT)
        for target_route in re.findall(r"\bnavigate\s*\(\s*'([a-z-]+)'\s*\)", text):
            # The Developer Portal renders outside App's switch; navigate() loads it as a page.
            portal_routes = {"css-generator", "developer-portal"}
            assert target_route in app_routes or target_route in portal_routes, f"Unknown navigate('{target_route}') route in {rel_path}"

        # Verify every PascalCase JSX tag <Foo in .tsx is imported or locally declared
        if f.suffix == ".tsx":
            imported_syms = set()
            for imp in re.finditer(
                r"(?ms)^\s*import\s+(?:type\s+)?([^'\"`]*?)\s+from\s+['\"][^'\"]+['\"]\s*;?",
                text,
            ):
                clause = imp.group(1).strip()
                nm = re.search(r"\{([^}]+)\}", clause)
                if nm:
                    for part in nm.group(1).split(","):
                        part = re.sub(r"^type\s+", "", part.strip())
                        if not part:
                            continue
                        local = part.split(" as ", 1)[1].strip() if " as " in part else part
                        imported_syms.add(local)
                default_part = re.sub(r"\{[^}]*\}", "", clause).replace(",", "").strip()
                if default_part and not default_part.startswith("*"):
                    imported_syms.add(default_part)

            local_defs = set(
                re.findall(r"\b(?:function|const|let|var|class|interface|type)\s+([A-Z][A-Za-z0-9_]*)\b", text)
            )
            assigned_caps = set(re.findall(r"\b([A-Z][A-Za-z0-9_]*)\s*=", text))
            known_components = imported_syms | local_defs | assigned_caps | {"StrictMode", "Fragment"}
            for m_tag in re.finditer(r"(?<![A-Za-z0-9_$.])<([A-Z][A-Za-z0-9]*)\b", text):
                tag = m_tag.group(1)
                # Ignore TypeScript generic parameter lists like `<T>(...)` or `<T extends ...>(...)`
                rest = text[m_tag.start():]
                close_angle = rest.find(">")
                if close_angle != -1 and rest[close_angle + 1 :].lstrip().startswith("("):
                    continue
                assert tag in known_components, f"Unresolved JSX component <{tag}> in {rel_path}"

    print(f"PASS: Verified {len(files)} TS/TSX source files (imports, exports, lucide icons, JSX tags, 29 routes)")


# Product split (2026-12-12): tools live under /color, /design and /dev. Old addresses only survive as
# redirects in public/_redirects and as fallback aliases in PrizmContext's STUDIO_PATH_TO_PAGE.
# A line that must keep an old address on purpose carries the marker "old-path-ok".
OLD_TOOL_PATHS = (
    "/explorer", "/harmony", "/pairing", "/catalog", "/daily-color", "/daily-palette", "/quick-create",
    "/palette-maker", "/eyedropper", "/gradient-generator", "/photo-editor", "/contrast", "/design-preview",
    "/css-generator", "/developer-portal",
)


def verify_no_old_tool_paths():
    pattern = re.compile(r"""(["'`])(%s)(["'`?#])""" % "|".join(re.escape(x) for x in OLD_TOOL_PATHS))
    targets = [p for p in (ROOT / "src").rglob("*.ts*") if p.name != "PrizmContext.tsx"]
    targets += [ROOT / "index.html", ROOT / "public" / "sitemap.xml", ROOT / "public" / "llms.txt"]
    hits = []
    for path in targets:
        for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if pattern.search(line) and "old-path-ok" not in line:
                hits.append(f"{path.relative_to(ROOT)}:{n}: {line.strip()[:120]}")
    context = (ROOT / "src" / "context" / "PrizmContext.tsx").read_text(encoding="utf-8")
    start = context.index("export const STUDIO_PAGE_TO_PATH")
    page_to_path = context[start:context.index("});", start)]
    hits += [f"STUDIO_PAGE_TO_PATH still uses {m.group(2)}" for m in pattern.finditer(page_to_path)]
    redirects = (ROOT / "public" / "_redirects").read_text(encoding="utf-8")
    missing = [x for x in OLD_TOOL_PATHS if not re.search(r"^%s\s" % re.escape(x), redirects, re.M)]
    assert not missing, f"public/_redirects has no redirect for: {missing}"
    assert not hits, "Old tool addresses still hard-coded (use getStudioPagePath / STUDIO_PAGE_TO_PATH):\n" + "\n".join(hits)
    print(f"PASS: No old tool addresses left; {len(OLD_TOOL_PATHS)} old paths redirect in public/_redirects")


if __name__ == "__main__":
    verify_configs()
    verify_sqlite_schema_and_worker_queries()
    verify_source_modules()
    verify_no_old_tool_paths()
    ts_strip.self_test()
