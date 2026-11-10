/* ========================================
   Prizm — SETTINGS
======================================== */

document.addEventListener("DOMContentLoaded", () => {

    const STORAGE_KEY = "prizmSettings";
    const PALETTE_KEY = "prizmSavedPalettes";

    const defaults = {
        accent: "#8B75C9",
        theme: "dark",
        colorFormat: "HEX",
        showColorInfo: true
    };

    /* ========================================
       ELEMENTS
    ======================================== */

    const accentOptions = document.querySelectorAll(".accent-option");
    const themeOptions = document.querySelectorAll(".theme-option");

    const colorFormat = document.getElementById("colorFormat");
    const showColorInfo = document.getElementById("showColorInfo");

    const clearPalettes = document.getElementById("clearPalettes");
    const resetSettings = document.getElementById("resetSettings");

    const status = document.getElementById("settingsStatus");

    const modal = document.getElementById("confirmationModal");
    const modalBackdrop = document.getElementById("confirmationBackdrop");
    const modalTitle = document.getElementById("confirmationTitle");
    const modalMessage = document.getElementById("confirmationMessage");
    const modalCancel = document.getElementById("confirmationCancel");
    const modalConfirm = document.getElementById("confirmationConfirm");

    let settings = loadSettings();
    let pendingAction = null;

    /* ========================================
       LOAD SETTINGS
    ======================================== */

    function loadSettings() {

        try {

            return {
                ...defaults,
                ...JSON.parse(
                    localStorage.getItem(STORAGE_KEY) || "{}"
                )
            };

        } catch (error) {

            console.error("Unable to load settings:", error);

            return { ...defaults };
        }
    }

    /* ========================================
       SAVE SETTINGS
    ======================================== */

    function saveSettings() {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(settings)
            );

            applySettings();

            showStatus("Settings saved.");

        } catch (error) {

            console.error("Unable to save settings:", error);

            showStatus("Unable to save settings.");
        }
    }

    /* ========================================
       STATUS MESSAGE
    ======================================== */

    function showStatus(message) {

        if (!status) return;

        status.textContent = message;

        clearTimeout(showStatus.timeout);

        showStatus.timeout = setTimeout(() => {
            status.textContent = "";
        }, 2500);
    }

    /* ========================================
       COLOR UTILITIES
    ======================================== */

    function hexToRgba(hex, alpha) {

        const value = hex.replace("#", "");

        const number = parseInt(value, 16);

        const r = (number >> 16) & 255;
        const g = (number >> 8) & 255;
        const b = number & 255;

        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    /* ========================================
       APPLY SETTINGS
    ======================================== */

    function applySettings() {

        document.documentElement.style.setProperty(
            "--accent-primary",
            settings.accent
        );

        document.documentElement.style.setProperty(
            "--accent-primary-soft",
            hexToRgba(settings.accent, 0.15)
        );

        document.documentElement.setAttribute(
            "data-theme",
            settings.theme
        );

        document.documentElement.style.colorScheme =
            settings.theme;

        accentOptions.forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.accent === settings.accent
            );
        });

        themeOptions.forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.theme === settings.theme
            );
        });

        if (colorFormat) {
            colorFormat.value = settings.colorFormat;
        }

        if (showColorInfo) {
            showColorInfo.checked = settings.showColorInfo;
        }
    }

    /* ========================================
       CUSTOM CONFIRMATION MODAL
    ======================================== */

    function openConfirmation(title, message, buttonText, action) {

        if (
            !modal ||
            !modalTitle ||
            !modalMessage ||
            !modalConfirm
        ) {
            console.error(
                "Confirmation modal elements are missing."
            );

            return;
        }

        modalTitle.textContent = title;

        modalMessage.textContent = message;

        modalConfirm.textContent = buttonText;

        pendingAction = action;

        modal.classList.add("active");

        modal.setAttribute("aria-hidden", "false");

        modalConfirm.focus();
    }

    function closeConfirmation() {

        if (!modal) return;

        modal.classList.remove("active");

        modal.setAttribute("aria-hidden", "true");

        pendingAction = null;
    }

    /* ========================================
       ACCENT COLOR OPTIONS
    ======================================== */

    accentOptions.forEach(button => {

        button.addEventListener("click", () => {

            settings.accent = button.dataset.accent;

            saveSettings();
        });
    });

    /* ========================================
       THEME OPTIONS
    ======================================== */

    themeOptions.forEach(button => {

        button.addEventListener("click", () => {

            settings.theme = button.dataset.theme;

            saveSettings();
        });
    });

    /* ========================================
       COLOR FORMAT
    ======================================== */

    if (colorFormat) {

        colorFormat.addEventListener("change", () => {

            settings.colorFormat = colorFormat.value;

            saveSettings();
        });
    }

    /* ========================================
       COLOR INFORMATION
    ======================================== */

    if (showColorInfo) {

        showColorInfo.addEventListener("change", () => {

            settings.showColorInfo = showColorInfo.checked;

            saveSettings();
        });
    }

    /* ========================================
       RESET SETTINGS
    ======================================== */

    if (resetSettings) {

        resetSettings.addEventListener("click", () => {

            openConfirmation(
                "Reset Settings?",
                "This will restore your appearance and preferences to their default values.",
                "Reset Settings",
                () => {

                    settings = { ...defaults };

                    localStorage.setItem(
                        STORAGE_KEY,
                        JSON.stringify(settings)
                    );

                    applySettings();

                    showStatus(
                        "Settings restored to defaults."
                    );
                }
            );
        });
    }

    /* ========================================
       CLEAR SAVED PALETTES
    ======================================== */

    if (clearPalettes) {

        clearPalettes.addEventListener("click", () => {

            openConfirmation(
                "Clear Saved Palettes?",
                "This will permanently delete every palette saved in this browser.",
                "Clear Palettes",
                () => {

                    localStorage.removeItem(PALETTE_KEY);

                    window.dispatchEvent(
                        new CustomEvent("prizm:palettes-cleared")
                    );

                    showStatus("All saved palettes cleared.");
                }
            );
        });
    }

    /* ========================================
       CONFIRMATION ACTION
    ======================================== */

    if (modalConfirm) {

        modalConfirm.addEventListener("click", () => {

            if (typeof pendingAction === "function") {
                pendingAction();
            }

            closeConfirmation();
        });
    }

    /* ========================================
       CANCEL CONFIRMATION
    ======================================== */

    if (modalCancel) {

        modalCancel.addEventListener(
            "click",
            closeConfirmation
        );
    }

    /* ========================================
       CONFIRMATION BACKDROP
    ======================================== */

    if (modalBackdrop) {

        modalBackdrop.addEventListener(
            "click",
            closeConfirmation
        );
    }

    /* ========================================
       ESCAPE KEY
    ======================================== */

    document.addEventListener("keydown", event => {

        if (
            event.key === "Escape" &&
            modal &&
            modal.classList.contains("active")
        ) {
            closeConfirmation();
        }
    });

    /* ========================================
       INITIALIZE
    ======================================== */

    applySettings();

});