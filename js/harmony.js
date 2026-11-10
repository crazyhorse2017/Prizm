
/* =========================================
   Prizm — COLOR HARMONY ENGINE
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    const preview = document.getElementById("baseColorPreview");
    const hexInput = document.getElementById("baseHexInput");
    const applyButton = document.getElementById("applyBaseColor");

    const palette = document.getElementById("generatedPalette");
    const paletteTitle = document.getElementById("paletteTitle");
    const paletteDescription = document.getElementById("paletteDescription");
    const copyButton = document.getElementById("copyPalette");

    let currentColor = "#8B75C9";
    let currentHarmony = "complementary";
    let currentPalette = [];

    const harmonyInfo = {
        complementary: {
            title: "Complementary Harmony",
            description: "Colors positioned opposite each other on the color wheel."
        },
        analogous: {
            title: "Analogous Harmony",
            description: "Neighboring colors that create a cohesive and natural appearance."
        },
        triadic: {
            title: "Triadic Harmony",
            description: "Three colors evenly spaced around the color wheel."
        },
        split: {
            title: "Split-Complementary Harmony",
            description: "A base color paired with two colors adjacent to its complement."
        },
        tetradic: {
            title: "Tetradic Harmony",
            description: "Four colors arranged into two complementary pairs."
        }
    };

    function getHarmonyColors(hex, type) {
        const rgb = ColorEngine.hexToRgb(hex);
        const hsl = ColorEngine.rgbToHsl(rgb.r, rgb.g, rgb.b);

        let colors = [];

        switch (type) {
            case "complementary":
                colors = [
                    hsl,
                    ColorEngine.complementary(hsl)
                ];
                break;

            case "analogous":
                colors = ColorEngine.analogous(hsl);
                break;

            case "triadic":
                colors = ColorEngine.triadic(hsl);
                break;

            case "split":
                colors = [
                    { ...hsl },
                    { ...hsl, h: (hsl.h + 150) % 360 },
                    { ...hsl, h: (hsl.h + 210) % 360 }
                ];
                break;

            case "tetradic":
                colors = [
                    { ...hsl },
                    { ...hsl, h: (hsl.h + 90) % 360 },
                    { ...hsl, h: (hsl.h + 180) % 360 },
                    { ...hsl, h: (hsl.h + 270) % 360 }
                ];
                break;
        }

        return colors.map(color => {
            const converted = ColorEngine.hslToRgb(
                color.h,
                color.s,
                color.l
            );

            return ColorEngine.rgbToHex(
                converted.r,
                converted.g,
                converted.b
            );
        });
    }

function renderHarmonyPreviews() {
    document.querySelectorAll(".harmony-type-card").forEach(button => {
        const visual = button.querySelector(".harmony-type-visual");

        if (!visual) return;

        const colors = getHarmonyColors(
            currentColor,
            button.dataset.harmony
        );

        visual.innerHTML = "";

        colors.forEach(hex => {
            const swatch = document.createElement("span");
            swatch.style.backgroundColor = hex;
            visual.appendChild(swatch);
        });
    });
}

    function renderPalette() {
        currentPalette = getHarmonyColors(currentColor, currentHarmony);

        const info = harmonyInfo[currentHarmony];

        paletteTitle.textContent = info.title;
        paletteDescription.textContent = info.description;

        palette.innerHTML = "";

        currentPalette.forEach((hex, index) => {
            const card = document.createElement("button");

            card.className = "palette-color";
            card.type = "button";
            card.setAttribute("aria-label", `Use ${hex} as base color`);

            const name = index === 0 ? "Base Color" : `Harmony ${index}`;

            card.innerHTML = `
                <div class="palette-color-swatch"
                     style="background-color: ${hex}"></div>

                <div class="palette-color-info">
                    <span class="palette-color-name">${name}</span>
                    <span class="palette-color-hex">${hex}</span>
                </div>
            `;

            card.addEventListener("click", () => {
                setBaseColor(hex);
            });

            palette.appendChild(card);
        });

        document.querySelectorAll(".harmony-type-card").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.harmony === currentHarmony
            );
        });
        renderHarmonyPreviews();
    }

    function setBaseColor(hex) {
    const rgb = ColorEngine.hexToRgb(hex);

    if (!rgb) {
        hexInput.classList.add("invalid");
        return;
    }

    hexInput.classList.remove("invalid");

    currentColor = ColorEngine.rgbToHex(rgb.r, rgb.g, rgb.b);

    hexInput.value = currentColor;

    // Update the base color preview.
    preview.style.setProperty("--preview-color", currentColor);

    // Regenerate the harmony palette and previews.
    renderPalette();
}

    const chooseColor =
        document.getElementById(
            "chooseColor"
        );


    if (chooseColor) {

        chooseColor.addEventListener(
            "click",
            () => {

                PrizmColorPicker.open(
                    currentColor,
                    updateColor
                );

            }
        );

    }

    // Apply HEX input.
    applyButton.addEventListener("click", () => {
        setBaseColor(hexInput.value);
    });

    hexInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            setBaseColor(hexInput.value);
        }
    });

    // Switch harmony types.
    document.querySelectorAll(".harmony-type-card").forEach(button => {
        button.addEventListener("click", () => {
            currentHarmony = button.dataset.harmony;
            renderPalette();
        });
    });

    // Copy generated palette.
    copyButton.addEventListener("click", async () => {
        const text = currentPalette.join(", ");

        try {
            await navigator.clipboard.writeText(text);

            const original = copyButton.innerHTML;

            copyButton.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';

            setTimeout(() => {
                copyButton.innerHTML = original;
            }, 1200);

        } catch (error) {
            console.error("Unable to copy palette:", error);
        }
    });

    // Initial setup.
    setBaseColor(currentColor);
});
