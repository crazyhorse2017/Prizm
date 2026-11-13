import json
import re
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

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
    for rel in ("package.json", "wrangler.jsonc"):
        path = ROOT / rel
        raw = path.read_text(encoding="utf-8")
        cleaned = re.sub(r"^\s*//.*$", "", raw, flags=re.MULTILINE)
        data = json.loads(cleaned)
        if rel == "wrangler.jsonc":
            assert data.get("main") == "./src/worker/index.js", "wrangler.jsonc main mismatch"
            assert data.get("assets", {}).get("not_found_handling") == "single-page-application"
            assert "/api/*" in data.get("assets", {}).get("run_worker_first", [])
            assert data.get("d1_databases", [{}])[0].get("binding") == "DB"

    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    assert "/src/main.jsx" in index_html, "index.html missing /src/main.jsx entry"
    vite_cfg = (ROOT / "vite.config.js").read_text(encoding="utf-8")
    assert "@cloudflare/vite-plugin" in vite_cfg and "@tailwindcss/vite" in vite_cfg
    print("PASS: package.json, wrangler.jsonc, vite.config.js, and index.html verified")


def verify_sqlite_schema_and_worker_queries():
    sql_path = ROOT / "migrations" / "0001_init.sql"
    sql = sql_path.read_text(encoding="utf-8")
    db = sqlite3.connect(":memory:")
    db.executescript(sql)
    tables = [
        r[0]
        for r in db.execute(
            "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
        ).fetchall()
    ]
    expected = [
        "friends",
        "post_likes",
        "post_saves",
        "posts",
        "saved_colors",
        "saved_palettes",
        "sessions",
        "users",
    ]
    assert tables == expected, f"Expected tables {expected}, got {tables}"

    for t in expected:
        count = db.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        assert count == 0, f"Table {t} should initialize empty, found {count}"

    # Verify every SQL statement in src/worker/router.js compiles cleanly against D1 schema
    router_src = (ROOT / "src" / "worker" / "router.js").read_text(encoding="utf-8")
    sql_matches = re.findall(r"prepare\s*\(\s*`([\s\S]*?)`", router_src)
    assert len(sql_matches) >= 18, f"Expected >= 18 prepared SQL statements in router.js, got {len(sql_matches)}"
    for idx, stmt in enumerate(sql_matches, 1):
        try:
            db.execute(f"EXPLAIN {stmt.strip()}", ("test",) * stmt.count("?"))
        except Exception as exc:
            raise AssertionError(f"SQL statement #{idx} in router.js failed SQLite compile: {stmt}\nError: {exc}")

    print(f"PASS: migrations/0001_init.sql (8 empty tables) + {len(sql_matches)} Worker SQL queries verified against SQLite")


def collect_exports(text: str) -> tuple[bool, set[str]]:
    has_default = bool(re.search(r"(?m)^\s*export\s+default\b", text))
    names = set()
    for m in re.finditer(
        r"(?m)^\s*export\s+(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)",
        text,
    ):
        names.add(m.group(1))
    for m in re.finditer(r"(?m)^\s*export\s*\{([^}]+)\}", text):
        parts = m.group(1).split(",")
        for part in parts:
            part = part.strip()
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
    files = sorted(list(src_dir.rglob("*.js")) + list(src_dir.rglob("*.jsx")))
    assert len(files) >= 30, f"Expected full app modules under src/, found {len(files)}"

    export_table = {}
    for f in files:
        text = f.read_text(encoding="utf-8")
        export_table[f.resolve()] = collect_exports(text)

    for f in files:
        text = f.read_text(encoding="utf-8")
        rel_path = f.relative_to(ROOT)

        # Ban native browser dialogs, native <select>, native <input type="color"> or <input type="range">
        if f.suffix in (".js", ".jsx") and "test" not in rel_path.parts:
            if re.search(r"\b(?:window\.)?(?:alert|confirm|prompt)\s*\(", text):
                raise AssertionError(f"Native browser dialog found in {rel_path}")
            if re.search(r"<select\b", text):
                raise AssertionError(f"Native <select> element found in {rel_path}; use CustomSelect")
            if re.search(r"<input[^>]+type\s*=\s*['\"](?:color|range)['\"]", text):
                raise AssertionError(f"Native color/range input found in {rel_path}; use CustomSlider/ColorPickerModal")

        # Validate lucide-react imports avoid removed v1 brand icons
        for m in re.finditer(r"import\s*\{([^}]+)\}\s*from\s*['\"]lucide-react['\"]", text):
            imported = [p.strip().split(" as ")[0].strip() for p in m.group(1).split(",") if p.strip()]
            bad = [name for name in imported if name in REMOVED_LUCIDE_BRAND_ICONS]
            if bad:
                raise AssertionError(f"Removed Lucide v1 icon(s) {bad} imported in {rel_path}")

        # Verify relative imports resolve and match target exports
        for m in re.finditer(
            r"""(?m)^\s*import\s+([^'"]*?)\s+from\s+['"](\.[^'"]+)['"]\s*;?""",
            text,
        ):
            clause = m.group(1).strip()
            spec = m.group(2)
            base = (f.parent / spec).resolve()
            candidates = [base]
            if not base.suffix:
                candidates.extend([Path(str(base) + ".js"), Path(str(base) + ".jsx")])
            target = next((c for c in candidates if c.exists() and c.is_file()), None)
            if not target:
                raise AssertionError(f"Broken import '{spec}' in {rel_path}")

            has_default, target_names = export_table.get(target, (False, set()))
            named_match = re.search(r"\{([^}]+)\}", clause)
            if named_match:
                for item in named_match.group(1).split(","):
                    item = item.strip()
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

    # Also check HomePage does NOT import/embed Explorer widgets & preserves exact headline
    home_src = (src_dir / "pages" / "HomePage.jsx").read_text(encoding="utf-8")
    assert "Every color," in home_src and "fully unfolded." in home_src, "Homepage headline mismatch"
    assert "ColorExplorerPage" not in home_src, "Homepage must not embed Color Explorer"

    # Verify every navigate('...') page target & Sidebar route resolves inside App.jsx switch
    app_src = (src_dir / "App.jsx").read_text(encoding="utf-8")
    app_routes = set(re.findall(r"case\s+'([a-z-]+)'\s*:", app_src))
    assert len(app_routes) == 17, f"Expected 17 page routes in App.jsx, got {len(app_routes)}: {sorted(app_routes)}"

    for f in files:
        text = f.read_text(encoding="utf-8")
        rel_path = f.relative_to(ROOT)
        for target_route in re.findall(r"\bnavigate\s*\(\s*'([a-z-]+)'\s*\)", text):
            assert target_route in app_routes, f"Unknown navigate('{target_route}') route in {rel_path}"

        # Verify every PascalCase JSX tag <Foo in .jsx is imported or locally declared
        if f.suffix == ".jsx":
            imported_syms = set()
            for imp in re.finditer(r"(?ms)^\s*import\s+([^'\"`]*?)\s+from\s+['\"][^'\"]+['\"]\s*;?", text):
                clause = imp.group(1).strip()
                nm = re.search(r"\{([^}]+)\}", clause)
                if nm:
                    for part in nm.group(1).split(","):
                        part = part.strip()
                        if not part:
                            continue
                        local = part.split(" as ", 1)[1].strip() if " as " in part else part
                        imported_syms.add(local)
                default_part = re.sub(r"\{[^}]*\}", "", clause).replace(",", "").strip()
                if default_part and not default_part.startswith("*"):
                    imported_syms.add(default_part)

            local_defs = set(
                re.findall(r"\b(?:function|const|let|var|class)\s+([A-Z][A-Za-z0-9_]*)\b", text)
            )
            # Dynamic component props like <Icon ... /> when Icon is assigned in .map(
            assigned_caps = set(re.findall(r"\b([A-Z][A-Za-z0-9_]*)\s*=", text))
            known_components = imported_syms | local_defs | assigned_caps | {"StrictMode", "Fragment"}
            for tag in re.findall(r"<([A-Z][A-Za-z0-9]*)\b", text):
                assert tag in known_components, f"Unresolved JSX component <{tag}> in {rel_path}"

    print(f"PASS: Verified {len(files)} JS/JSX source files (imports, exports, lucide icons, JSX tags, 17 routes)")


if __name__ == "__main__":
    verify_configs()
    verify_sqlite_schema_and_worker_queries()
    verify_source_modules()
