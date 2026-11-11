
/* =========================================
   Prizm — COLOR MIXER
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const ingredientList = document.getElementById("ingredientList");
    const proportionList = document.getElementById("proportionList");
    const mixedPreview = document.getElementById("mixedPreview");

    const resultHex = document.getElementById("resultHex");
    const resultRgb = document.getElementById("resultRgb");
    const resultHsl = document.getElementById("resultHsl");

    const addColorButton = document.getElementById("addColor");
    const saveButton = document.getElementById("saveMixedColor");
    const copyButton = document.getElementById("copyMixedColor");

    const modeDescription = document.getElementById("modeDescription");
    const totalProportion = document.getElementById("totalProportion");
    const mixerMessage = document.getElementById("mixerMessage");

    const STORAGE_KEY = "prizm_mixer_saved_colors";

    let mode = "pigment";
    let nextId = 3;
    let currentResult = "#8B75C9";

    let ingredients = [
        { id: 1, color: "#8B75C9", amount: 50 },
        { id: 2, color: "#E58B72", amount: 50 }
    ];

    const descriptions = {
        pigment: "Pigment mixing combines subtractive color values, producing results similar to mixing paint.",
        rgb: "RGB mixing combines colored light. Adding more light increases brightness, with all three channels at full intensity producing white."
    };

    const tips = {
        pigment: "Pigment mixing works best when you experiment with small proportion changes. Try combining complementary colors to see how they influence each other.",
        rgb: "In RGB mode, adding more light increases brightness. Try combining red, green, and blue at different proportions."
    };

    function clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    function normalizeHex(hex) {
        let value = String(hex).trim().replace(/^#/, "");

        if (/^[0-9a-fA-F]{3}$/.test(value)) {
            value = value.split("").map(char => char + char).join("");
        }

        if (!/^[0-9a-fA-F]{6}$/.test(value)) {
            return null;
        }

        return `#${value.toUpperCase()}`;
    }

    function hexToRgb(hex) {
        const normalized = normalizeHex(hex);

        if (!normalized) return null;

        return {
            r: parseInt(normalized.slice(1, 3), 16),
            g: parseInt(normalized.slice(3, 5), 16),
            b: parseInt(normalized.slice(5, 7), 16)
        };
    }

    function rgbToHex(r, g, b) {
        return "#" + [r, g, b]
            .map(value => clamp(Math.round(value), 0, 255)
                .toString(16).padStart(2, "0"))
            .join("")
            .toUpperCase();
    }

    function rgbToHsl(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);

        let h = 0;
        let s = 0;
        const l = (max + min) / 2;

        if (max !== min) {
            const delta = max - min;

            s = l > 0.5
                ? delta / (2 - max - min)
                : delta / (max + min);

            switch (max) {
                case r:
                    h = (g - b) / delta + (g < b ? 6 : 0);
                    break;
                case g:
                    h = (b - r) / delta + 2;
                    break;
                case b:
                    h = (r - g) / delta + 4;
                    break;
            }

            h *= 60;
        }

        return {
            h: Math.round(h),
            s: Math.round(s * 100),
            l: Math.round(l * 100)
        };
    }

    function mixColors() {
        const total = ingredients.reduce(
            (sum, item) => sum + item.amount,
            0
        );

        if (total === 0) {
            return "#000000";
        }

        const colors = ingredients.map(item => {
            const rgb = hexToRgb(item.color);

            return {
                ...rgb,
                weight: item.amount / total
            };
        });

        let r = 0;
        let g = 0;
        let b = 0;

        if (mode === "rgb") {

            // Additive RGB light mixing.
            colors.forEach(color => {
                r += color.r * color.weight;
                g += color.g * color.weight;
                b += color.b * color.weight;
            });

        } else {

            // Subtractive CMY pigment approximation.
            let cyan = 0;
            let magenta = 0;
            let yellow = 0;

            colors.forEach(color => {
                cyan += (1 - color.r / 255) * color.weight;
                magenta += (1 - color.g / 255) * color.weight;
                yellow += (1 - color.b / 255) * color.weight;
            });

            r = (1 - cyan) * 255;
            g = (1 - magenta) * 255;
            b = (1 - yellow) * 255;
        }

        return rgbToHex(r, g, b);
    }

    function renderIngredients() {
        ingredientList.innerHTML = "";

        ingredients.forEach((item, index) => {

            const ingredient = document.createElement("div");
            ingredient.className = "ingredient";
            ingredient.dataset.id = item.id;

            ingredient.innerHTML = `
                <input
                    class="ingredient-color"
                    type="color"
                    value="${item.color}"
                    aria-label="Choose color ${index + 1}"
                >

                <div class="ingredient-details">
                    <div class="ingredient-topline">
                        <label>Color ${index + 1}</label>
                        <input
                            class="ingredient-hex"
                            type="text"
                            value="${item.color}"
                            maxlength="7"
                            aria-label="HEX value for color ${index + 1}"
                        >
                    </div>

                    <div class="ingredient-ratio">
                        <input
                            type="range"
                            min="0"
                            max="100"
                            value="${item.amount}"
                            aria-label="Proportion of color ${index + 1}"
                        >
                        <span>${item.amount}%</span>
                    </div>
                </div>

                <button
                    class="remove-ingredient"
                    type="button"
                    aria-label="Remove color ${index + 1}"
                    ${ingredients.length <= 2 ? "disabled" : ""}
                >
                    <i class="fa-solid fa-trash"></i>
                </button>
            `;

            const colorInput = ingredient.querySelector(".ingredient-color");
            const hexInput = ingredient.querySelector(".ingredient-hex");
            const rangeInput = ingredient.querySelector('input[type="range"]');
            const amountLabel = ingredient.querySelector(".ingredient-ratio span");
            const removeButton = ingredient.querySelector(".remove-ingredient");

            colorInput.addEventListener("input", () => {
                item.color = colorInput.value.toUpperCase();
                hexInput.value = item.color;
                updateMixer();
            });

            hexInput.addEventListener("change", () => {
                const normalized = normalizeHex(hexInput.value);

                if (!normalized) {
                    hexInput.value = item.color;
                    return;
                }

                item.color = normalized;
                colorInput.value = normalized;
                hexInput.value = normalized;
                updateMixer();
            });

            rangeInput.addEventListener("input", () => {
                item.amount = Number(rangeInput.value);
                amountLabel.textContent = `${item.amount}%`;
                renderProportions();
                updateMixer();
            });

            removeButton.addEventListener("click", () => {
                if (ingredients.length <= 2) return;

                ingredients = ingredients.filter(
                    color => color.id !== item.id
                );

                renderIngredients();
                renderProportions();
                updateMixer();
            });

            ingredientList.appendChild(ingredient);
        });
    }

    function renderProportions() {
        proportionList.innerHTML = "";

        ingredients.forEach((item, index) => {

            const proportion = document.createElement("div");
            proportion.className = "proportion-item";

            proportion.innerHTML = `
                <div class="proportion-heading">
                    <span>Color ${index + 1}</span>
                    <strong>${item.amount}%</strong>
                </div>
                <input
                    type="range"
                    min="0"
                    max="100"
                    value="${item.amount}"
                    aria-label="Color ${index + 1} proportion"
                >
            `;

            const slider = proportion.querySelector("input");
            const label = proportion.querySelector("strong");

            slider.addEventListener("input", () => {
                item.amount = Number(slider.value);
                label.textContent = `${item.amount}%`;

                const ingredient = ingredientList.querySelector(
                    `[data-id="${item.id}"]`
                );

                if (ingredient) {
                    ingredient.querySelector('input[type="range"]').value = item.amount;
                    ingredient.querySelector(".ingredient-ratio span").textContent =
                        `${item.amount}%`;
                }

                updateMixer();
            });

            proportionList.appendChild(proportion);
        });
    }

    function updateMixer() {
        const hex = mixColors();
        const rgb = hexToRgb(hex);
        const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

        currentResult = hex;

        mixedPreview.style.backgroundColor = hex;

        resultHex.textContent = hex;
        resultRgb.textContent = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
        resultHsl.textContent = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;

        const total = ingredients.reduce(
            (sum, item) => sum + item.amount,
            0
        );

        totalProportion.textContent = `${total}%`;
    }

    function setMode(newMode) {
        mode = newMode;

        document.querySelectorAll(".mode-option").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.mode === mode
            );
        });

        modeDescription.textContent = descriptions[mode];
        document.getElementById("mixingTip").textContent = tips[mode];

        updateMixer();
    }

    document.querySelectorAll(".mode-option").forEach(button => {
        button.addEventListener("click", () => {
            setMode(button.dataset.mode);
        });
    });

    addColorButton.addEventListener("click", () => {
        if (ingredients.length >= 6) {
            mixerMessage.textContent = "You can mix up to six colors at once.";
            return;
        }

        ingredients.push({
            id: nextId++,
            color: "#65BFA5",
            amount: 0
        });

        mixerMessage.textContent = "";

        renderIngredients();
        renderProportions();
        updateMixer();
    });

    saveButton.addEventListener("click", () => {
    try {
        const STORAGE_KEY = "prizmSavedColors";

        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        const duplicate = saved.some(
            color => color.hex?.toUpperCase() === currentResult
        );

        if (duplicate) {
            mixerMessage.textContent =
                `${currentResult} is already in your saved colors.`;
            return;
        }

        saved.unshift({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: currentResult,
            hex: currentResult,
            createdAt: new Date().toISOString(),
            source: "mixer",
            mode
        });

        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));

        mixerMessage.textContent =
            `${currentResult} saved to your Saved Colors!`;

    } catch (error) {
        console.error("Unable to save color:", error);

        mixerMessage.textContent =
            "Unable to save this color in your browser.";
    }
});

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(currentResult);
            mixerMessage.textContent = `${currentResult} copied!`;
        } catch (error) {
            mixerMessage.textContent = "Unable to copy the color.";
        }
    });

    document.querySelectorAll("[data-copy]").forEach(button => {
        button.addEventListener("click", async () => {
            const target = document.getElementById(button.dataset.copy);

            try {
                await navigator.clipboard.writeText(target.textContent);

                const originalIcon = button.innerHTML;
                button.innerHTML = '<i class="fa-solid fa-check"></i>';

                setTimeout(() => {
                    button.innerHTML = originalIcon;
                }, 1000);

            } catch (error) {
                console.error("Unable to copy value:", error);
            }
        });
    });

    // INITIALIZE
    renderIngredients();
    renderProportions();
    updateMixer();

});
