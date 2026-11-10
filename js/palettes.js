/* ========================================
   Prizm — SAVED COLLECTIONS
======================================== */

document.addEventListener("DOMContentLoaded", () => {

    const STORAGE_KEY = "prizmSavedPalettes";
    const COLOR_STORAGE_KEY = "prizmSavedColors";

    /* ========================================
       ELEMENTS
    ======================================== */

    const grid = document.getElementById("savedPalettesGrid");
    const emptyState = document.getElementById("emptyPalettes");

    const modal = document.getElementById("paletteModal");
    const form = document.getElementById("paletteForm");
    const colorInputs = document.getElementById("paletteColorInputs");

    const paletteName = document.getElementById("paletteName");
    const paletteSearch = document.getElementById("paletteSearch");

    const paletteCount = document.getElementById("paletteCount");
    const colorCount = document.getElementById("colorCount");
    const paletteResults = document.getElementById("paletteResults");
    const paletteTabCount = document.getElementById("paletteTabCount");
    const colorTabCount = document.getElementById("colorTabCount");

    const formPreview = document.getElementById("paletteFormPreview");
    const formError = document.getElementById("paletteFormError");
    const colorInputCount = document.getElementById("colorInputCount");

    const paletteView = document.getElementById("savedPalettesView");
    const colorsView = document.getElementById("savedColorsView");

    const colorGrid = document.getElementById("savedColorsGrid");
    const emptyColors = document.getElementById("emptySavedColors");
    const colorSearch = document.getElementById("colorSearch");
    const colorResults = document.getElementById("colorResults");
    const noColorResults = document.getElementById("noColorResults");

    const addColorForm = document.getElementById("addSavedColorForm");
    const colorPicker = document.getElementById("savedColorPicker");
    const colorHex = document.getElementById("savedColorHex");
    const colorName = document.getElementById("savedColorName");
    const colorError = document.getElementById("savedColorError");

    let palettes = loadPalettes();
    let savedColors = loadSavedColors();

    /* ========================================
       STORAGE
    ======================================== */

    function loadPalettes() {
        try {
            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            return Array.isArray(saved) ? saved : [];

        } catch (error) {
            console.error("Unable to load palettes:", error);
            return [];
        }
    }

    function savePalettes() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(palettes)
            );

            return true;

        } catch (error) {
            console.error("Unable to save palettes:", error);

            alert(
                "Unable to save palettes. Your browser storage may be full."
            );

            return false;
        }
    }

    function loadSavedColors() {
        try {
            const saved = JSON.parse(
                localStorage.getItem(COLOR_STORAGE_KEY) || "[]"
            );

            return Array.isArray(saved) ? saved : [];

        } catch (error) {
            console.error("Unable to load saved colors:", error);
            return [];
        }
    }

    function saveSavedColors() {
        try {
            localStorage.setItem(
                COLOR_STORAGE_KEY,
                JSON.stringify(savedColors)
            );

            return true;

        } catch (error) {
            console.error("Unable to save colors:", error);

            colorError.textContent =
                "Unable to save. Your browser storage may be full.";

            return false;
        }
    }

    /* ========================================
       COLOR UTILITIES
    ======================================== */

    function isValidHex(hex) {
        return /^#(?:[0-9A-F]{3}|[0-9A-F]{6})$/i.test(hex);
    }

    function normalizeHex(hex) {
        hex = String(hex).trim().toUpperCase();

        if (!hex.startsWith("#")) {
            hex = "#" + hex;
        }

        if (/^#[0-9A-F]{3}$/i.test(hex)) {
            hex = "#" + hex.slice(1).split("")
                .map(char => char + char)
                .join("");
        }

        return hex;
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    async function copyText(text) {
        try {
            await navigator.clipboard.writeText(text);

        } catch {
            const temporary = document.createElement("textarea");

            temporary.value = text;

            document.body.appendChild(temporary);

            temporary.select();

            document.execCommand("copy");

            temporary.remove();
        }
    }

    /* ========================================
       CUSTOM CONFIRMATION MODAL
    ======================================== */

    function confirmDelete(title, message) {
        return new Promise(resolve => {

            const overlay = document.createElement("div");

            overlay.className = "prizm-confirm-overlay";

            overlay.innerHTML = `
                <div class="prizm-confirm-modal"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="confirmTitle">

                    <div class="prizm-confirm-icon">
                        <i class="fa-solid fa-trash"></i>
                    </div>

                    <h2 id="confirmTitle">
                        ${escapeHTML(title)}
                    </h2>

                    <p>${escapeHTML(message)}</p>

                    <div class="prizm-confirm-actions">

                        <button type="button" class="confirm-cancel">
                            Cancel
                        </button>

                        <button type="button" class="confirm-delete">
                            Delete
                        </button>

                    </div>
                </div>
            `;

            if (!document.getElementById("prizmConfirmStyles")) {

                const style = document.createElement("style");

                style.id = "prizmConfirmStyles";

                style.textContent = `
                    .prizm-confirm-overlay {
                        position: fixed;
                        inset: 0;
                        z-index: 99999;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        padding: 20px;
                        background: rgba(0, 0, 0, 0.72);
                        backdrop-filter: blur(8px);
                        animation: confirmFadeIn 0.2s ease;
                    }

                    .prizm-confirm-modal {
                        width: 100%;
                        max-width: 400px;
                        padding: 32px;
                        text-align: center;
                        background: #1c1e27;
                        border: 1px solid rgba(255,255,255,0.1);
                        border-radius: 18px;
                        box-shadow: 0 20px 70px rgba(0,0,0,0.45);
                        animation: confirmSlideIn 0.25s ease;
                    }

                    .prizm-confirm-icon {
                        width: 54px;
                        height: 54px;
                        margin: 0 auto 18px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        border-radius: 50%;
                        background: rgba(220, 85, 85, 0.12);
                        color: #e47777;
                        font-size: 21px;
                    }

                    .prizm-confirm-modal h2 {
                        margin: 0 0 10px;
                        color: #f3f0f7;
                        font-size: 21px;
                    }

                    .prizm-confirm-modal p {
                        margin: 0;
                        color: #aaa8b5;
                        font-size: 14px;
                        line-height: 1.6;
                    }

                    .prizm-confirm-actions {
                        display: flex;
                        gap: 12px;
                        margin-top: 28px;
                    }

                    .prizm-confirm-actions button {
                        flex: 1;
                        padding: 12px 18px;
                        border: 1px solid rgba(255,255,255,0.12);
                        border-radius: 9px;
                        font: inherit;
                        font-size: 14px;
                        font-weight: 600;
                        cursor: pointer;
                        transition: 0.2s ease;
                    }

                    .confirm-cancel {
                        color: #d0ced8;
                        background: #292c37;
                    }

                    .confirm-cancel:hover {
                        background: #353946;
                    }

                    .confirm-delete {
                        color: white;
                        background: #b94f5a;
                        border-color: #b94f5a !important;
                    }

                    .confirm-delete:hover {
                        background: #d15c68;
                    }

                    @keyframes confirmFadeIn {
                        from { opacity: 0; }
                        to { opacity: 1; }
                    }

                    @keyframes confirmSlideIn {
                        from {
                            opacity: 0;
                            transform: translateY(12px) scale(0.97);
                        }

                        to {
                            opacity: 1;
                            transform: translateY(0) scale(1);
                        }
                    }
                `;

                document.head.appendChild(style);
            }

            document.body.appendChild(overlay);

            const previousOverflow = document.body.style.overflow;

            document.body.style.overflow = "hidden";

            const cancelButton =
                overlay.querySelector(".confirm-cancel");

            const deleteButton =
                overlay.querySelector(".confirm-delete");

            let closed = false;

            function close(result) {
                if (closed) return;

                closed = true;

                overlay.remove();

                document.body.style.overflow = previousOverflow;

                document.removeEventListener(
                    "keydown",
                    handleKeydown
                );

                resolve(result);
            }

            function handleKeydown(event) {
                if (event.key === "Escape") {
                    close(false);
                }
            }

            cancelButton.addEventListener(
                "click",
                () => close(false)
            );

            deleteButton.addEventListener(
                "click",
                () => close(true)
            );

            overlay.addEventListener("click", event => {
                if (event.target === overlay) {
                    close(false);
                }
            });

            document.addEventListener(
                "keydown",
                handleKeydown
            );

            cancelButton.focus();
        });
    }

    /* ========================================
       COLLECTION TABS
    ======================================== */

    document.querySelectorAll(".collection-tab").forEach(tab => {

        tab.addEventListener("click", () => {

            const view = tab.dataset.view;

            document.querySelectorAll(".collection-tab")
                .forEach(item => item.classList.remove("active"));

            tab.classList.add("active");

            paletteView.hidden = view !== "palettes";
            colorsView.hidden = view !== "colors";

            if (view === "colors") {
                renderSavedColors();
            }
        });
    });

    /* ========================================
       PALETTE STATS
    ======================================== */

    function updateStats() {

        paletteCount.textContent = palettes.length;

        const totalColors = palettes.reduce(
            (total, palette) => total + palette.colors.length,
            0
        );

        colorCount.textContent = totalColors;

        paletteTabCount.textContent = palettes.length;
        colorTabCount.textContent = savedColors.length;
    }

    /* ========================================
       RENDER PALETTES
    ======================================== */

    function renderPalettes() {

        const search = paletteSearch.value.trim().toLowerCase();

        const filtered = palettes.filter(palette =>
            palette.name.toLowerCase().includes(search) ||
            palette.colors.some(color =>
                color.toLowerCase().includes(search)
            )
        );

        updateStats();

        paletteResults.textContent =
            `${filtered.length} ${filtered.length === 1 ? "palette" : "palettes"}`;

        grid.querySelectorAll(".palette-card, .no-search-results")
            .forEach(element => element.remove());

        emptyState.style.display =
            palettes.length === 0 ? "block" : "none";

        if (palettes.length === 0) return;

        emptyState.style.display = "none";

        if (filtered.length === 0) {

            const message = document.createElement("div");

            message.className = "no-search-results";

            message.textContent =
                "No palettes match your search.";

            grid.appendChild(message);

            return;
        }

        filtered.forEach(palette => {

            const card = document.createElement("article");

            card.className = "palette-card";

            const swatches = palette.colors.map(color => `
                <div class="palette-swatch"
                    style="background:${color}"
                    data-copy-color="${color}"
                    title="Copy ${color}">

                    <span class="swatch-copy">${color}</span>

                </div>
            `).join("");

            const date = palette.createdAt
                ? new Date(palette.createdAt).toLocaleDateString()
                : "Saved palette";

            card.innerHTML = `
                <div class="palette-swatches">
                    ${swatches}
                </div>

                <div class="palette-card-content">

                    <div class="palette-card-top">

                        <div>
                            <h3>${escapeHTML(palette.name)}</h3>

                            <span class="palette-card-meta">
                                ${palette.colors.length} colors · ${date}
                            </span>
                        </div>

                        <div class="palette-card-actions">

                            <button class="icon-button"
                                data-action="copy"
                                title="Copy all colors"
                                aria-label="Copy palette colors">

                                <i class="fa-solid fa-copy"></i>

                            </button>

                            <button class="icon-button delete"
                                data-action="delete"
                                title="Delete palette"
                                aria-label="Delete palette">

                                <i class="fa-solid fa-trash"></i>

                            </button>

                        </div>
                    </div>
                </div>
            `;

            card.dataset.id = palette.id;

            grid.appendChild(card);
        });
    }

    /* ========================================
       PALETTE MODAL
    ======================================== */

    function openModal() {

        form.reset();

        colorInputs.innerHTML = "";

        addColorInput("#8B75C9");
        addColorInput("#E58B72");

        formError.textContent = "";

        updateFormPreview();

        modal.classList.add("open");

        modal.setAttribute("aria-hidden", "false");

        document.body.style.overflow = "hidden";

        paletteName.focus();
    }

    function closeModal() {

        modal.classList.remove("open");

        modal.setAttribute("aria-hidden", "true");

        document.body.style.overflow = "";
    }

    document.getElementById("openCreatePalette")
        .addEventListener("click", openModal);

    document.getElementById("emptyCreatePalette")
        .addEventListener("click", openModal);

    document.getElementById("closePaletteModal")
        .addEventListener("click", closeModal);

    document.getElementById("cancelPalette")
        .addEventListener("click", closeModal);

    document.getElementById("modalBackdrop")
        .addEventListener("click", closeModal);

    document.addEventListener("keydown", event => {

        if (
            event.key === "Escape" &&
            modal.classList.contains("open")
        ) {
            closeModal();
        }
    });

    /* ========================================
       PALETTE COLOR INPUTS
    ======================================== */

    function addColorInput(initialColor = "#8B75C9") {

        if (colorInputs.children.length >= 10) {

            formError.textContent =
                "A palette can contain a maximum of 10 colors.";

            return;
        }

        const row = document.createElement("div");

        row.className = "palette-color-input";

        row.innerHTML = `
            <input type="color"
                value="${initialColor}"
                aria-label="Choose color">

            <input type="text"
                value="${initialColor}"
                maxlength="7"
                aria-label="HEX color"
                spellcheck="false">

            <button type="button"
                class="remove-color"
                aria-label="Remove color">

                <i class="fa-solid fa-xmark"></i>

            </button>
        `;

        const picker = row.querySelector('input[type="color"]');

        const hexInput = row.querySelector('input[type="text"]');

        picker.addEventListener("input", () => {

            hexInput.value = picker.value.toUpperCase();

            formError.textContent = "";

            updateFormPreview();
        });

        hexInput.addEventListener("input", () => {

            const value = normalizeHex(hexInput.value);

            if (isValidHex(value)) {

                picker.value = value;

                formError.textContent = "";

                updateFormPreview();
            }
        });

        hexInput.addEventListener("blur", () => {

            const value = normalizeHex(hexInput.value);

            if (isValidHex(value)) {

                hexInput.value = value;

                picker.value = value;
            }

            updateFormPreview();
        });

        row.querySelector(".remove-color")
            .addEventListener("click", () => {

                if (colorInputs.children.length <= 2) {

                    formError.textContent =
                        "A palette needs at least 2 colors.";

                    return;
                }

                row.remove();

                updateFormPreview();
            });

        colorInputs.appendChild(row);

        updateFormPreview();
    }

    document.getElementById("addPaletteColor")
        .addEventListener("click", () => addColorInput());

    function getFormColors() {

        return [...colorInputs.querySelectorAll('input[type="text"]')]
            .map(input => normalizeHex(input.value));
    }

    function updateFormPreview() {

        const colors = getFormColors();

        formPreview.innerHTML = colors.map(color =>
            `<div style="background:${isValidHex(color) ? color : "#292D37"}"></div>`
        ).join("");

        colorInputCount.textContent =
            `${colors.length} ${colors.length === 1 ? "color" : "colors"}`;
    }

    /* ========================================
       SAVE PALETTE
    ======================================== */

    form.addEventListener("submit", event => {

        event.preventDefault();

        const name = paletteName.value.trim();

        const colors = getFormColors();

        if (!name) {

            formError.textContent =
                "Please enter a palette name.";

            return;
        }

        if (colors.length < 2) {

            formError.textContent =
                "Add at least 2 colors.";

            return;
        }

        if (colors.some(color => !isValidHex(color))) {

            formError.textContent =
                "One or more HEX values are invalid.";

            return;
        }

        const palette = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name,
            colors,
            createdAt: new Date().toISOString()
        };

        palettes.unshift(palette);

        if (!savePalettes()) {

            palettes.shift();

            return;
        }

        renderPalettes();

        closeModal();
    });

    /* ========================================
       PALETTE ACTIONS
    ======================================== */

    grid.addEventListener("click", async event => {

        const card = event.target.closest(".palette-card");

        if (!card) return;

        const palette = palettes.find(
            item => item.id === card.dataset.id
        );

        if (!palette) return;

        const swatch = event.target.closest("[data-copy-color]");

        if (swatch) {

            await copyText(swatch.dataset.copyColor);

            return;
        }

        const action = event.target.closest("[data-action]")?.dataset.action;

        if (action === "copy") {

            await copyText(palette.colors.join(", "));
        }

        if (action === "delete") {

            const confirmed = await confirmDelete(
                "Delete Palette?",
                `Are you sure you want to delete "${palette.name}"? This cannot be undone.`
            );

            if (!confirmed) return;

            const previous = palettes;

            palettes = palettes.filter(
                item => item.id !== palette.id
            );

            if (!savePalettes()) {

                palettes = previous;

                return;
            }

            renderPalettes();
        }
    });

    /* ========================================
       PALETTE SEARCH
    ======================================== */

    paletteSearch.addEventListener("input", renderPalettes);

    /* ========================================
       SAVED COLORS
    ======================================== */

    function renderSavedColors() {

        const search = colorSearch.value.trim().toLowerCase();

        const filtered = savedColors.filter(color =>
            (color.name || color.hex).toLowerCase().includes(search) ||
            color.hex.toLowerCase().includes(search)
        );

        colorGrid.innerHTML = "";

        updateStats();

        colorResults.textContent =
            `${filtered.length} ${filtered.length === 1 ? "color" : "colors"}`;

        emptyColors.style.display =
            savedColors.length === 0 ? "block" : "none";

        noColorResults.hidden =
            savedColors.length === 0 || filtered.length !== 0;

        if (savedColors.length === 0) return;

        filtered.forEach(color => {

            const card = document.createElement("article");

            card.className = "saved-color-card";

            card.dataset.id = color.id;

            card.innerHTML = `
                <div class="saved-color-swatch"
                    style="background:${color.hex}"
                    data-copy-color="${color.hex}"
                    title="Copy ${color.hex}">
                </div>

                <div class="saved-color-content">

                    <div class="saved-color-top">

                        <h3>${escapeHTML(color.name || color.hex)}</h3>

                        <div class="saved-color-actions">

                            <button class="icon-button"
                                data-action="copy-color"
                                title="Copy HEX"
                                aria-label="Copy color">

                                <i class="fa-solid fa-copy"></i>

                            </button>

                            <button class="icon-button delete"
                                data-action="delete-color"
                                title="Delete color"
                                aria-label="Delete color">

                                <i class="fa-solid fa-trash"></i>

                            </button>

                        </div>
                    </div>

                    <span class="saved-color-hex">
                        ${color.hex}
                    </span>

                </div>
            `;

            colorGrid.appendChild(card);
        });
    }

    /* ========================================
       ADD COLOR FORM
    ======================================== */

    function openAddColorForm() {

        addColorForm.hidden = false;

        colorError.textContent = "";

        colorPicker.value = "#8B75C9";

        colorHex.value = "#8B75C9";

        colorName.value = "";

        colorName.focus();
    }

    function closeAddColorForm() {

        addColorForm.hidden = true;

        colorError.textContent = "";
    }

    document.getElementById("openAddColor")
        .addEventListener("click", openAddColorForm);

    document.getElementById("emptyAddColor")
        .addEventListener("click", openAddColorForm);

    document.getElementById("closeAddColor")
        .addEventListener("click", closeAddColorForm);

    document.getElementById("cancelAddColor")
        .addEventListener("click", closeAddColorForm);

    colorPicker.addEventListener("input", () => {

        colorHex.value = colorPicker.value.toUpperCase();

        colorError.textContent = "";
    });

    colorHex.addEventListener("input", () => {

        const value = normalizeHex(colorHex.value);

        if (isValidHex(value)) {

            colorPicker.value = value;

            colorError.textContent = "";
        }
    });

    colorHex.addEventListener("blur", () => {

        const value = normalizeHex(colorHex.value);

        if (isValidHex(value)) {

            colorHex.value = value;

            colorPicker.value = value;
        }
    });

    /* ========================================
       SAVE INDIVIDUAL COLOR
    ======================================== */

    document.getElementById("saveIndividualColor")
        .addEventListener("click", () => {

            const hex = normalizeHex(colorHex.value);

            const name = colorName.value.trim();

            if (!isValidHex(hex)) {

                colorError.textContent =
                    "Enter a valid HEX color.";

                return;
            }

            const duplicate = savedColors.some(
                color => color.hex.toUpperCase() === hex
            );

            if (duplicate) {

                colorError.textContent =
                    "This color is already saved.";

                return;
            }

            const color = {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                name: name || hex,
                hex,
                createdAt: new Date().toISOString()
            };

            savedColors.unshift(color);

            if (!saveSavedColors()) {

                savedColors.shift();

                return;
            }

            renderSavedColors();

            closeAddColorForm();
        });

    /* ========================================
       SAVED COLOR ACTIONS
    ======================================== */

    colorGrid.addEventListener("click", async event => {

        const card = event.target.closest(".saved-color-card");

        if (!card) return;

        const color = savedColors.find(
            item => item.id === card.dataset.id
        );

        if (!color) return;

        if (
            event.target.closest("[data-copy-color]") ||
            event.target.closest('[data-action="copy-color"]')
        ) {

            await copyText(color.hex);

            return;
        }

        if (event.target.closest('[data-action="delete-color"]')) {

            const confirmed = await confirmDelete(
                "Delete Saved Color?",
                `Are you sure you want to delete "${color.name || color.hex}"? This cannot be undone.`
            );

            if (!confirmed) return;

            const previous = savedColors;

            savedColors = savedColors.filter(
                item => item.id !== color.id
            );

            if (!saveSavedColors()) {

                savedColors = previous;

                return;
            }

            renderSavedColors();
        }
    });

    /* ========================================
       SAVED COLOR SEARCH
    ======================================== */

    colorSearch.addEventListener("input", renderSavedColors);

    /* ========================================
       INITIAL RENDER
    ======================================== */

    renderPalettes();

    renderSavedColors();

});