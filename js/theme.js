
/* ========================================
   Prizm — GLOBAL THEME
======================================== */

(() => {
    const defaults = {
        accent: "#8B75C9",
        theme: "dark"
    };

    let settings = { ...defaults };

    try {
        settings = {
            ...defaults,
            ...JSON.parse(localStorage.getItem("prizmSettings") || "{}")
        };
    } catch {
        // Use defaults if saved settings cannot be read.
    }

    const root = document.documentElement;

    root.style.setProperty("--accent-primary", settings.accent);
    root.style.setProperty(
        "--accent-primary-soft",
        hexToRgba(settings.accent, 0.15)
    );

    root.dataset.theme = settings.theme;
    root.style.colorScheme = settings.theme;

    function hexToRgba(hex, alpha) {
        const value = hex.replace("#", "");
        const number = parseInt(value, 16);

        const r = (number >> 16) & 255;
        const g = (number >> 8) & 255;
        const b = number & 255;

        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
})();
