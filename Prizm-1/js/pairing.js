
/* =========================================
   Prizm — COLOR PAIRING ENGINE
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const colorOneHex = document.getElementById("colorOneHex");
    const colorTwoHex = document.getElementById("colorTwoHex");

    const colorOnePreview = document.getElementById("colorOnePreview");
    const colorTwoPreview = document.getElementById("colorTwoPreview");

    const colorOneRgb = document.getElementById("colorOneRgb");
    const colorTwoRgb = document.getElementById("colorTwoRgb");

    const comparisonOne = document.getElementById("comparisonOne");
    const comparisonTwo = document.getElementById("comparisonTwo");

    const contrastRatio = document.getElementById("contrastRatio");
    const contrastNote = document.getElementById("contrastNote");
    const hueDifference = document.getElementById("hueDifference");
    const brightnessDifference = document.getElementById("brightnessDifference");

    const normalTextResult = document.getElementById("normalTextResult");
    const largeTextResult = document.getElementById("largeTextResult");
    const uiResult = document.getElementById("uiResult");

    const pairingVerdict = document.getElementById("pairingVerdict");

    let colorOne = "#8B75C9";
    let colorTwo = "#75C98B";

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
       COLOR INFORMATION
    ------------------------------------- */

    function getRgb(hex) {
        return ColorEngine.hexToRgb(hex);
    }

    function getHsl(hex) {
        const rgb = getRgb(hex);
        return ColorEngine.rgbToHsl(rgb.r, rgb.g, rgb.b);
    }

    function getHueDifference(first, second) {
        const hueOne = getHsl(first).h;
        const hueTwo = getHsl(second).h;

        const difference = Math.abs(hueOne - hueTwo);

        return Math.min(difference, 360 - difference);
    }

    function getBrightnessDifference(first, second) {
        const rgbOne = getRgb(first);
        const rgbTwo = getRgb(second);

        const luminanceOne = ColorEngine.luminance(rgbOne);
        const luminanceTwo = ColorEngine.luminance(rgbTwo);

        return Math.abs(luminanceOne - luminanceTwo) * 100;
    }

    /* -------------------------------------
       CONTRAST ANALYSIS
    ------------------------------------- */

    function getContrast(first, second) {
        return ColorEngine.contrastRatio(
            getRgb(first),
            getRgb(second)
        );
    }

    function setContrastResult(element, passes) {
        element.classList.remove("pass", "fail");
        element.classList.add(passes ? "pass" : "fail");

        element.querySelector("strong").textContent =
            passes ? "Pass" : "Fail";
    }

    function analyzeContrast(ratio) {

        setContrastResult(normalTextResult, ratio >= 4.5);
        setContrastResult(largeTextResult, ratio >= 3);
        setContrastResult(uiResult, ratio >= 3);

        if (ratio >= 7) {
            contrastNote.textContent = "Excellent text contrast";
        } else if (ratio >= 4.5) {
            contrastNote.textContent = "Meets WCAG AA for normal text";
        } else if (ratio >= 3) {
            contrastNote.textContent = "Suitable for large text only";
        } else {
            contrastNote.textContent = "Low accessibility contrast";
        }
    }

    /* -------------------------------------
       PAIRING VERDICT
    ------------------------------------- */

    function generateVerdict(ratio, hueDiff, brightnessDiff) {

        let message = "";

        if (ratio >= 7) {
            message = "These colors have excellent contrast and meet WCAG AAA requirements for normal text.";
        } else if (ratio >= 4.5) {
            message = "These colors provide strong contrast and meet WCAG AA requirements for normal text.";
        } else if (ratio >= 3) {
            message = "These colors provide moderate contrast. They meet the WCAG AA threshold for large text and UI components, but not normal text.";
        } else {
            message = "These colors have limited contrast. Consider adjusting their lightness or choosing a darker or lighter alternative.";
        }

        if (hueDiff <= 15) {
            message += " Their hues are very close, creating a subtle color relationship.";
        } else if (hueDiff >= 150 && hueDiff <= 210) {
            message += " Their hues are approximately complementary, creating a strong visual contrast.";
        } else if (hueDiff >= 100) {
            message += " Their hues are relatively far apart, creating a more varied combination.";
        }

        if (brightnessDiff < 10) {
            message += " Their relative luminance is also very similar.";
        }

        pairingVerdict.innerHTML = `
            <i class="fa-solid fa-circle-info"></i>
            <span>${message}</span>
        `;
    }

    /* -------------------------------------
       UPDATE DISPLAY
    ------------------------------------- */

    function updatePairing() {

        const rgbOne = getRgb(colorOne);
        const rgbTwo = getRgb(colorTwo);

        colorOneHex.value = colorOne;
        colorTwoHex.value = colorTwo;

        colorOnePreview.style.setProperty("--pairing-color", colorOne);
        colorTwoPreview.style.setProperty("--pairing-color", colorTwo);

        colorOneRgb.textContent =
            `RGB(${rgbOne.r}, ${rgbOne.g}, ${rgbOne.b})`;

        colorTwoRgb.textContent =
            `RGB(${rgbTwo.r}, ${rgbTwo.g}, ${rgbTwo.b})`;

        comparisonOne.style.backgroundColor = colorOne;
        comparisonTwo.style.backgroundColor = colorTwo;

        const ratio = getContrast(colorOne, colorTwo);
        const hueDiff = getHueDifference(colorOne, colorTwo);
        const brightnessDiff = getBrightnessDifference(colorOne, colorTwo);

        contrastRatio.textContent = `${ratio.toFixed(2)}:1`;
        hueDifference.textContent = `${hueDiff.toFixed(0)}°`;
        brightnessDifference.textContent = `${brightnessDiff.toFixed(1)}%`;

        analyzeContrast(ratio);
        generateVerdict(ratio, hueDiff, brightnessDiff);
    }

    /* -------------------------------------
       CUSTOM COLOR PICKERS
    ------------------------------------- */

    colorOnePreview.addEventListener("click", () => {
        PrizmColorPicker.open(colorOne, hex => {
            colorOne = normalizeColor(hex);
            colorOneHex.classList.remove("invalid");
            updatePairing();
        });
    });

    colorTwoPreview.addEventListener("click", () => {
        PrizmColorPicker.open(colorTwo, hex => {
            colorTwo = normalizeColor(hex);
            colorTwoHex.classList.remove("invalid");
            updatePairing();
        });
    });

    /* -------------------------------------
       HEX INPUTS
    ------------------------------------- */

    function applyHex(input, colorNumber) {

        const normalized = normalizeColor(input.value);

        if (!normalized) {
            input.classList.add("invalid");
            return;
        }

        input.classList.remove("invalid");

        if (colorNumber === 1) {
            colorOne = normalized;
        } else {
            colorTwo = normalized;
        }

        updatePairing();
    }

    colorOneHex.addEventListener("change", () => {
        applyHex(colorOneHex, 1);
    });

    colorTwoHex.addEventListener("change", () => {
        applyHex(colorTwoHex, 2);
    });

    [colorOneHex, colorTwoHex].forEach(input => {
        input.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                applyHex(input, input === colorOneHex ? 1 : 2);
                input.blur();
            }
        });
    });

    /* -------------------------------------
       SWAP COLORS
    ------------------------------------- */

    document.getElementById("swapColors").addEventListener("click", () => {

        [colorOne, colorTwo] = [colorTwo, colorOne];

        colorOneHex.classList.remove("invalid");
        colorTwoHex.classList.remove("invalid");

        updatePairing();
    });

    /* -------------------------------------
       COPY PAIRING
    ------------------------------------- */

    document.getElementById("copyPairing").addEventListener("click", async () => {

        const text = `AURELIS COLOR PAIRING
Color One: ${colorOne}
Color Two: ${colorTwo}
Contrast Ratio: ${getContrast(colorOne, colorTwo).toFixed(2)}:1`;

        const button = document.getElementById("copyPairing");
        const original = button.innerHTML;

        try {
            await navigator.clipboard.writeText(text);

            button.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';

            setTimeout(() => {
                button.innerHTML = original;
            }, 1200);

        } catch (error) {
            console.error("Unable to copy pairing:", error);
        }
    });

    /* -------------------------------------
       INITIALIZE
    ------------------------------------- */

    updatePairing();

});
