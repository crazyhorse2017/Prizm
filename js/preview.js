
/* =========================================
   Prizm — DESIGN PREVIEW
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const colors = {
        primary: "#8B75C9",
        secondary: "#E58B72",
        background: "#17191F",
        surface: "#292D37",
        text: "#F1F1F4"
    };

    const defaults = { ...colors };

    const colorControls = {
        primary: {
            preview: document.getElementById("primaryColorPreview"),
            input: document.getElementById("primaryColorHex")
        },
        secondary: {
            preview: document.getElementById("secondaryColorPreview"),
            input: document.getElementById("secondaryColorHex")
        },
        background: {
            preview: document.getElementById("backgroundColorPreview"),
            input: document.getElementById("backgroundColorHex")
        },
        surface: {
            preview: document.getElementById("surfaceColorPreview"),
            input: document.getElementById("surfaceColorHex")
        },
        text: {
            preview: document.getElementById("textColorPreview"),
            input: document.getElementById("textColorHex")
        }
    };

    const mockup = document.getElementById("designMockup");

    /* -------------------------------------
       COLOR VALIDATION
    ------------------------------------- */

    function normalizeColor(hex) {

        if (typeof hex !== "string") return null;

        const cleaned = hex.trim().replace(/^#/, "");

        const rgb = ColorEngine.hexToRgb(cleaned);

        if (!rgb) return null;

        return ColorEngine.rgbToHex(rgb.r, rgb.g, rgb.b);
    }

    /* -------------------------------------
       UPDATE DESIGN MOCKUP
    ------------------------------------- */

    function updateMockup() {

        mockup.style.setProperty("--mock-primary", colors.primary);
        mockup.style.setProperty("--mock-secondary", colors.secondary);
        mockup.style.setProperty("--mock-background", colors.background);
        mockup.style.setProperty("--mock-surface", colors.surface);
        mockup.style.setProperty("--mock-text", colors.text);
    }

    /* -------------------------------------
       UPDATE COLOR CONTROL
    ------------------------------------- */

    function updateControl(name) {

        const control = colorControls[name];

        control.preview.style.setProperty(
            "--preview-color",
            colors[name]
        );

        control.input.value = colors[name];
        control.input.classList.remove("invalid");
    }

    function updateAll() {

        Object.keys(colors).forEach(updateControl);

        updateMockup();
    }

    /* -------------------------------------
       SET COLOR
    ------------------------------------- */

    function setColor(name, hex) {

        const normalized = normalizeColor(hex);

        if (!normalized) return false;

        colors[name] = normalized;

        updateControl(name);
        updateMockup();

        return true;
    }

    /* -------------------------------------
       CUSTOM COLOR PICKERS
    ------------------------------------- */

    Object.entries(colorControls).forEach(([name, control]) => {

        control.preview.addEventListener("click", () => {

            PrizmColorPicker.open(colors[name], hex => {
                setColor(name, hex);
            });

        });

    });

    /* -------------------------------------
       HEX INPUTS
    ------------------------------------- */

    Object.entries(colorControls).forEach(([name, control]) => {

        const input = control.input;

        function applyInput() {

            if (!setColor(name, input.value)) {
                input.classList.add("invalid");
            }
        }

        input.addEventListener("change", applyInput);

        input.addEventListener("keydown", event => {

            if (event.key === "Enter") {
                applyInput();
                input.blur();
            }

        });

    });

    /* -------------------------------------
       RESET COLORS
    ------------------------------------- */

    document.getElementById("resetPreview").addEventListener("click", () => {

        Object.assign(colors, defaults);

        updateAll();

    });

    /* -------------------------------------
       INITIALIZE
    ------------------------------------- */

    updateAll();

});
