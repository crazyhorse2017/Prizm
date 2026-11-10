
/* =========================================
   Prizm — REUSABLE COLOR PICKER
   HSV COLOR FIELD
========================================= */

const PrizmColorPicker = (() => {

    let currentColor = "#8B75C9";

    let hue = 270;
    let saturation = 42;
    let value = 79;

    let activeCallback = null;

    let modal;
    let saturationArea;
    let cursor;
    let hueSlider;
    let preview;
    let hexInput;
    let rgbInput;
    let hslInput;

    function clamp(number, min, max) {
        return Math.min(max, Math.max(min, number));
    }

    // RGB TO HSV
    function rgbToHsv(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const delta = max - min;

        let h = 0;

        if (delta !== 0) {
            if (max === r) {
                h = 60 * (((g - b) / delta) % 6);
            } else if (max === g) {
                h = 60 * ((b - r) / delta + 2);
            } else {
                h = 60 * ((r - g) / delta + 4);
            }
        }

        if (h < 0) h += 360;

        const s = max === 0 ? 0 : delta / max * 100;
        const v = max * 100;

        return { h, s, v };
    }

    // HSV TO RGB
    function hsvToRgb(h, s, v) {
        s /= 100;
        v /= 100;

        const chroma = v * s;
        const x = chroma * (1 - Math.abs((h / 60) % 2 - 1));
        const m = v - chroma;

        let r = 0;
        let g = 0;
        let b = 0;

        if (h < 60) {
            [r, g, b] = [chroma, x, 0];
        } else if (h < 120) {
            [r, g, b] = [x, chroma, 0];
        } else if (h < 180) {
            [r, g, b] = [0, chroma, x];
        } else if (h < 240) {
            [r, g, b] = [0, x, chroma];
        } else if (h < 300) {
            [r, g, b] = [x, 0, chroma];
        } else {
            [r, g, b] = [chroma, 0, x];
        }

        return {
            r: Math.round((r + m) * 255),
            g: Math.round((g + m) * 255),
            b: Math.round((b + m) * 255)
        };
    }

    function clampHex(hex) {
        return hex.trim().startsWith("#")
            ? hex.trim()
            : `#${hex.trim()}`;
    }

    function createModal() {

        if (modal) return;

        modal = document.createElement("div");
        modal.className = "color-picker-modal";

        modal.innerHTML = `
            <div class="color-picker-panel" role="dialog"
                 aria-modal="true" aria-labelledby="pickerTitle">

                <div class="color-picker-header">
                    <h3 id="pickerTitle">Choose a color</h3>
                    <button type="button" class="color-picker-close"
                            aria-label="Close picker">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div class="color-picker-saturation">
                    <div class="color-picker-cursor"></div>
                </div>

                <input
                    type="range"
                    class="color-picker-hue"
                    min="0"
                    max="359"
                    value="270"
                    aria-label="Hue"
                >

                <div class="color-picker-preview-row">
                    <div class="color-picker-preview"></div>
                    <div class="color-picker-preview-info">
                        <span>SELECTED COLOR</span>
                        <strong>#8B75C9</strong>
                    </div>
                </div>

                <div class="color-picker-fields">

                    <div class="color-picker-field">
                        <label for="pickerHex">HEX</label>
                        <input id="pickerHex" type="text"
                               maxlength="7" value="#8B75C9">
                    </div>

                    <div class="color-picker-field">
                        <label for="pickerRgb">RGB</label>
                        <input id="pickerRgb" type="text"
                               value="139, 117, 201">
                    </div>

                    <div class="color-picker-field">
                        <label for="pickerHsl">HSL</label>
                        <input id="pickerHsl" type="text"
                               value="270, 50%, 60%">
                    </div>

                </div>

                <div class="color-picker-actions">
                    <button type="button"
                            class="btn btn-secondary color-picker-eyedropper">
                        <i class="fa-solid fa-eye-dropper"></i>
                        Eyedropper
                    </button>

                    <button type="button"
                            class="btn btn-secondary color-picker-cancel">
                        Cancel
                    </button>

                    <button type="button"
                            class="btn btn-primary color-picker-apply">
                        Apply Color
                    </button>
                </div>

            </div>
        `;

        document.body.appendChild(modal);

        saturationArea = modal.querySelector(".color-picker-saturation");
        cursor = modal.querySelector(".color-picker-cursor");
        hueSlider = modal.querySelector(".color-picker-hue");
        preview = modal.querySelector(".color-picker-preview");
        hexInput = modal.querySelector("#pickerHex");
        rgbInput = modal.querySelector("#pickerRgb");
        hslInput = modal.querySelector("#pickerHsl");

        modal.querySelector(".color-picker-close")
            .addEventListener("click", close);

        modal.querySelector(".color-picker-cancel")
            .addEventListener("click", close);

        modal.querySelector(".color-picker-apply")
            .addEventListener("click", apply);

        modal.addEventListener("click", event => {
            if (event.target === modal) close();
        });

        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && modal.classList.contains("open")) {
                close();
            }
        });

        // HUE SLIDER
        hueSlider.addEventListener("input", () => {
            hue = Number(hueSlider.value);
            updateFromHsv();
        });

        // SATURATION / VALUE FIELD
        let dragging = false;

        function updateSaturationPosition(event) {
            const rect = saturationArea.getBoundingClientRect();

            if (!rect.width || !rect.height) return;

            const x = clamp(
                (event.clientX - rect.left) / rect.width,
                0,
                1
            );

            const y = clamp(
                (event.clientY - rect.top) / rect.height,
                0,
                1
            );

            saturation = x * 100;
            value = (1 - y) * 100;

            updateFromHsv();
        }

        // Clicking immediately selects a color.
        saturationArea.addEventListener("pointerdown", event => {
            event.preventDefault();

            dragging = true;

            updateSaturationPosition(event);

            saturationArea.setPointerCapture(event.pointerId);
        });

        // Dragging continuously selects colors.
        saturationArea.addEventListener("pointermove", event => {
            if (!dragging) return;

            updateSaturationPosition(event);
        });

        saturationArea.addEventListener("pointerup", event => {
            if (!dragging) return;

            updateSaturationPosition(event);
            dragging = false;
        });

        saturationArea.addEventListener("pointercancel", () => {
            dragging = false;
        });

        saturationArea.addEventListener("lostpointercapture", () => {
            dragging = false;
        });

        // HEX INPUT
        hexInput.addEventListener("change", () => {
            const rgb = ColorEngine.hexToRgb(clampHex(hexInput.value));

            if (!rgb) {
                updateDisplay();
                return;
            }

            setColor(ColorEngine.rgbToHex(rgb.r, rgb.g, rgb.b));
        });

        // RGB INPUT
        rgbInput.addEventListener("change", () => {
            const values = rgbInput.value.match(/\d+(?:\.\d+)?/g);

            if (!values || values.length !== 3) {
                updateDisplay();
                return;
            }

            const [r, g, b] = values.map(Number);

            if ([r, g, b].some(v => v < 0 || v > 255)) {
                updateDisplay();
                return;
            }

            setColor(ColorEngine.rgbToHex(r, g, b));
        });

        // HSL INPUT
        hslInput.addEventListener("change", () => {
            const values = hslInput.value.match(/\d+(?:\.\d+)?/g);

            if (!values || values.length !== 3) {
                updateDisplay();
                return;
            }

            const [h, s, l] = values.map(Number);

            if (h > 360 || s > 100 || l > 100) {
                updateDisplay();
                return;
            }

            const rgb = ColorEngine.hslToRgb(h, s, l);

            setColor(ColorEngine.rgbToHex(rgb.r, rgb.g, rgb.b));
        });

        // EYEDROPPER
        const eyedropperButton = modal.querySelector(
            ".color-picker-eyedropper"
        );

        if (!window.EyeDropper) {
            eyedropperButton.disabled = true;
            eyedropperButton.title =
                "Eyedropper is not supported by this browser.";
        } else {
            eyedropperButton.addEventListener("click", async () => {
                try {
                    const result = await new EyeDropper().open();
                    setColor(result.sRGBHex);
                } catch (error) {
                    if (error.name !== "AbortError") {
                        console.error("Eyedropper failed:", error);
                    }
                }
            });
        }
    }

    // SET COLOR FROM HEX
    function setColor(hex) {
        const rgb = ColorEngine.hexToRgb(hex);

        if (!rgb) return;

        currentColor = ColorEngine.rgbToHex(rgb.r, rgb.g, rgb.b);

        const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);

        hue = hsv.h;
        saturation = hsv.s;
        value = hsv.v;

        updateDisplay();
    }

    // UPDATE COLOR FROM HSV
    function updateFromHsv() {
        const rgb = hsvToRgb(hue, saturation, value);

        currentColor = ColorEngine.rgbToHex(
            rgb.r,
            rgb.g,
            rgb.b
        );

        updateDisplay();
    }

    // UPDATE ALL PICKER ELEMENTS
    function updateDisplay() {
        const rgb = ColorEngine.hexToRgb(currentColor);
        const hsl = ColorEngine.rgbToHsl(rgb.r, rgb.g, rgb.b);

        hueSlider.value = Math.round(hue);

        saturationArea.style.backgroundColor =
            `hsl(${hue}, 100%, 50%)`;

        cursor.style.left = `${saturation}%`;
        cursor.style.top = `${100 - value}%`;

        preview.style.backgroundColor = currentColor;

        modal.querySelector(".color-picker-preview-info strong")
            .textContent = currentColor;

        hexInput.value = currentColor;

        rgbInput.value = `${rgb.r}, ${rgb.g}, ${rgb.b}`;

        hslInput.value = `${hsl.h}, ${hsl.s}%, ${hsl.l}%`;
    }

    // OPEN PICKER
    function open(initialColor, callback) {
        createModal();

        activeCallback = callback;

        setColor(initialColor || currentColor);

        modal.classList.add("open");

        modal.querySelector(".color-picker-close").focus();
    }

    // CLOSE PICKER
    function close() {
        if (!modal) return;

        modal.classList.remove("open");
        activeCallback = null;
    }

    // APPLY SELECTED COLOR
    function apply() {
        if (activeCallback) {
            activeCallback(currentColor);
        }

        close();
    }

    return {
        open,
        close
    };

})();
