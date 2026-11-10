
/* ========================================
   Prizm — SHARED PALETTE STORAGE
======================================== */

window.PrizmPalettes = (() => {

    const STORAGE_KEY = "prizmSavedPalettes";

    function getAll() {
        try {
            const palettes = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            return Array.isArray(palettes) ? palettes : [];
        } catch {
            return [];
        }
    }

    function save(name, colors) {
        name = String(name || "").trim();

        colors = [...new Set(
            (colors || []).map(color => {
                let hex = String(color).trim().toUpperCase();

                if (!hex.startsWith("#")) hex = "#" + hex;

                if (/^#[0-9A-F]{3}$/i.test(hex)) {
                    hex = "#" + hex.slice(1)
                        .split("")
                        .map(char => char + char)
                        .join("");
                }

                return hex;
            })
        )];

        if (!name) {
            return { success: false, message: "Enter a palette name." };
        }

        if (colors.length < 2 || colors.length > 10) {
            return {
                success: false,
                message: "Palettes must contain between 2 and 10 colors."
            };
        }

        if (colors.some(color => !/^#[0-9A-F]{6}$/i.test(color))) {
            return { success: false, message: "One or more colors are invalid." };
        }

        const palettes = getAll();

        const palette = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name,
            colors,
            createdAt: new Date().toISOString()
        };

        palettes.unshift(palette);

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(palettes));

            window.dispatchEvent(new CustomEvent("prizm:palette-saved", {
                detail: palette
            }));

            return { success: true, palette };

        } catch {
            return {
                success: false,
                message: "Unable to save. Browser storage may be full."
            };
        }
    }

    return { getAll, save };

})();
