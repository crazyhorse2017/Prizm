
/* =========================================
   Prizm — CSS GENERATOR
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

    const controls = {
        primary: {
            preview: document.getElementById("primaryPreview"),
            input: document.getElementById("primaryHex")
        },
        secondary: {
            preview: document.getElementById("secondaryPreview"),
            input: document.getElementById("secondaryHex")
        },
        background: {
            preview: document.getElementById("backgroundPreview"),
            input: document.getElementById("backgroundHex")
        },
        surface: {
            preview: document.getElementById("surfacePreview"),
            input: document.getElementById("surfaceHex")
        },
        text: {
            preview: document.getElementById("textPreview"),
            input: document.getElementById("textHex")
        }
    };

    const generatedCSS = document.getElementById("generatedCSS");
    const selectorSelect = document.getElementById("selectorSelect");
    const formatSelect = document.getElementById("formatSelect");
    const codeStatus = document.getElementById("codeStatus");
    const livePreview = document.getElementById("generatorLivePreview");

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
       COLOR FORMATTING
    ------------------------------------- */

    function formatColor(hex) {

        if (formatSelect.value === "hex") {
            return hex.toUpperCase();
        }

        const rgb = ColorEngine.hexToRgb(hex);

        return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
    }

    /* -------------------------------------
       GENERATE CSS
    ------------------------------------- */

    function generateCSS() {

        const selector = selectorSelect.value;

        const variables = [
            ["primary", "color-primary"],
            ["secondary", "color-secondary"],
            ["background", "color-background"],
            ["surface", "color-surface"],
            ["text", "color-text"]
        ];

        let css = `${selector} {\n`;

        variables.forEach(([key, variable]) => {

            css += `    --${variable}: ${formatColor(colors[key])};\n`;

        });

        css += "}";

        generatedCSS.value = css;
        codeStatus.textContent = "CSS generated successfully";
    }

    /* -------------------------------------
       UPDATE LIVE PREVIEW
    ------------------------------------- */

    function updateLivePreview() {

        livePreview.style.setProperty(
            "--generated-primary",
            colors.primary
        );

        livePreview.style.setProperty(
            "--generated-secondary",
            colors.secondary
        );

        livePreview.style.setProperty(
            "--generated-background",
            colors.background
        );

        livePreview.style.setProperty(
            "--generated-surface",
            colors.surface
        );

        livePreview.style.setProperty(
            "--generated-text",
            colors.text
        );
    }

    /* -------------------------------------
       UPDATE COLOR CONTROL
    ------------------------------------- */

    function updateControl(name) {

        const control = controls[name];

        control.preview.style.setProperty(
            "--generator-color",
            colors[name]
        );

        control.input.value = colors[name];
        control.input.classList.remove("invalid");
    }

    function updateAll() {

        Object.keys(colors).forEach(updateControl);

        updateLivePreview();
        generateCSS();
    }

    /* -------------------------------------
       SET COLOR
    ------------------------------------- */

    function setColor(name, hex) {

        const normalized = normalizeColor(hex);

        if (!normalized) return false;

        colors[name] = normalized;

        updateControl(name);
        updateLivePreview();
        generateCSS();

        return true;
    }

    /* -------------------------------------
       CUSTOM COLOR PICKERS
    ------------------------------------- */

    Object.entries(controls).forEach(([name, control]) => {

        control.preview.addEventListener("click", () => {

            PrizmColorPicker.open(colors[name], hex => {
                setColor(name, hex);
            });

        });

    });

    /* -------------------------------------
       HEX INPUTS
    ------------------------------------- */

    Object.entries(controls).forEach(([name, control]) => {

        const input = control.input;

        function applyInput() {

            if (!setColor(name, input.value)) {
                input.classList.add("invalid");
                codeStatus.textContent = "Invalid HEX color";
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
       GENERATION SETTINGS
    ------------------------------------- */

    selectorSelect.addEventListener("change", generateCSS);
    formatSelect.addEventListener("change", generateCSS);

    /* -------------------------------------
       RESET COLORS
    ------------------------------------- */

    document.getElementById("resetGenerator").addEventListener("click", () => {

        Object.assign(colors, defaults);

        updateAll();
    });

    /* -------------------------------------
       COPY CSS
    ------------------------------------- */

    document.getElementById("copyCSS").addEventListener("click", async () => {

        try {

            await navigator.clipboard.writeText(generatedCSS.value);

            codeStatus.textContent = "CSS copied to clipboard!";

        } catch (error) {

            generatedCSS.select();

            const copied = document.execCommand("copy");

            codeStatus.textContent = copied
                ? "CSS copied to clipboard!"
                : "Unable to copy. Select the code manually.";

            window.getSelection()?.removeAllRanges();
        }

    });

    /* -------------------------------------
       INITIALIZE
    ------------------------------------- */

    updateAll();

});
