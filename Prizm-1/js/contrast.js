
/* =========================================
   Prizm — CONTRAST CHECKER ENGINE
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const foregroundPreview = document.getElementById("foregroundPreview");
    const backgroundPreview = document.getElementById("backgroundPreview");

    const foregroundHex = document.getElementById("foregroundHex");
    const backgroundHex = document.getElementById("backgroundHex");

    const contrastPreview = document.getElementById("contrastPreview");

    const contrastRatio = document.getElementById("contrastRatio");
    const ratioScaleFill = document.getElementById("ratioScaleFill");

    const wcagVerdict = document.getElementById("wcagVerdict");

    let foregroundColor = "#FFFFFF";
    let backgroundColor = "#17191F";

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
       CONTRAST CALCULATION
    ------------------------------------- */

    function getContrastRatio(first, second) {

        const rgbOne = ColorEngine.hexToRgb(first);
        const rgbTwo = ColorEngine.hexToRgb(second);

        return ColorEngine.contrastRatio(rgbOne, rgbTwo);
    }

    /* -------------------------------------
       WCAG RESULTS
    ------------------------------------- */

    function setWcagResult(elementId, passes) {

        const element = document.getElementById(elementId);
        const status = element.querySelector(".wcag-status");

        element.classList.remove("pass", "fail");
        element.classList.add(passes ? "pass" : "fail");

        status.textContent = passes ? "PASS" : "FAIL";
    }

    function analyzeAccessibility(ratio) {

        const results = [
            { id: "aaNormal", threshold: 4.5 },
            { id: "aaLarge", threshold: 3 },
            { id: "aaaNormal", threshold: 7 },
            { id: "aaaLarge", threshold: 4.5 },
            { id: "uiContrast", threshold: 3 }
        ];

        results.forEach(result => {
            setWcagResult(result.id, ratio >= result.threshold);
        });

        let message = "";

        if (ratio >= 7) {
            message = "Excellent! Your color combination meets WCAG AAA requirements for both normal and large text, as well as interface components.";
        } else if (ratio >= 4.5) {
            message = "Good contrast! Your combination meets WCAG AA requirements for normal text and large text, along with interface components. It does not meet AAA requirements.";
        } else if (ratio >= 3) {
            message = "Your combination meets WCAG AA requirements for large text and interface components, but fails normal text requirements.";
        } else {
            message = "Your combination does not meet WCAG AA contrast requirements. Try using a lighter foreground or darker background, or vice versa.";
        }

        wcagVerdict.innerHTML = `
            <i class="fa-solid fa-circle-info"></i>
            <span>${message}</span>
        `;
    }

    /* -------------------------------------
       UPDATE LIVE PREVIEW
    ------------------------------------- */

    function updatePreview() {

        contrastPreview.style.backgroundColor = backgroundColor;
        contrastPreview.style.color = foregroundColor;

        foregroundPreview.style.setProperty(
            "--contrast-color",
            foregroundColor
        );

        backgroundPreview.style.setProperty(
            "--contrast-color",
            backgroundColor
        );
    }

    /* -------------------------------------
       UPDATE CONTRAST SCALE
    ------------------------------------- */

    function updateScale(ratio) {

        const percentage = Math.min((ratio / 21) * 100, 100);

        ratioScaleFill.style.width = `${percentage}%`;
    }

    /* -------------------------------------
       UPDATE EVERYTHING
    ------------------------------------- */

    function updateContrast() {

        foregroundHex.value = foregroundColor;
        backgroundHex.value = backgroundColor;

        updatePreview();

        const ratio = getContrastRatio(
            foregroundColor,
            backgroundColor
        );

        contrastRatio.textContent = `${ratio.toFixed(2)}:1`;

        updateScale(ratio);
        analyzeAccessibility(ratio);
    }

    /* -------------------------------------
       CUSTOM COLOR PICKERS
    ------------------------------------- */

    foregroundPreview.addEventListener("click", () => {

        PrizmColorPicker.open(foregroundColor, hex => {

            foregroundColor = normalizeColor(hex);
            foregroundHex.classList.remove("invalid");

            updateContrast();
        });
    });

    backgroundPreview.addEventListener("click", () => {

        PrizmColorPicker.open(backgroundColor, hex => {

            backgroundColor = normalizeColor(hex);
            backgroundHex.classList.remove("invalid");

            updateContrast();
        });
    });

    /* -------------------------------------
       HEX INPUTS
    ------------------------------------- */

    function applyHex(input, colorType) {

        const normalized = normalizeColor(input.value);

        if (!normalized) {
            input.classList.add("invalid");
            return;
        }

        input.classList.remove("invalid");

        if (colorType === "foreground") {
            foregroundColor = normalized;
        } else {
            backgroundColor = normalized;
        }

        updateContrast();
    }

    foregroundHex.addEventListener("change", () => {
        applyHex(foregroundHex, "foreground");
    });

    backgroundHex.addEventListener("change", () => {
        applyHex(backgroundHex, "background");
    });

    [foregroundHex, backgroundHex].forEach(input => {

        input.addEventListener("keydown", event => {

            if (event.key === "Enter") {

                applyHex(
                    input,
                    input === foregroundHex ? "foreground" : "background"
                );

                input.blur();
            }
        });
    });

    /* -------------------------------------
       SWAP COLORS
    ------------------------------------- */

    document.getElementById("swapContrastColors").addEventListener("click", () => {

        [foregroundColor, backgroundColor] = [
            backgroundColor,
            foregroundColor
        ];

        foregroundHex.classList.remove("invalid");
        backgroundHex.classList.remove("invalid");

        updateContrast();
    });

    /* -------------------------------------
       INITIALIZE
    ------------------------------------- */

    updateContrast();

});
