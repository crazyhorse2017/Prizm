/* =========================================
   QUICK CREATE
========================================= */

document.addEventListener("DOMContentLoaded", () => {


    /* =========================================
       ELEMENTS
    ========================================= */

    const randomPalette = document.getElementById("randomPalette");
    const randomizeButton = document.getElementById("randomizeButton");
    const copyPaletteButton = document.getElementById("copyPaletteButton");
    const savePaletteButton = document.getElementById("savePaletteButton");

    const baseColor = document.getElementById("baseColor");
    const baseHex = document.getElementById("baseHex");
    const applyHexButton = document.getElementById("applyHexButton");

    const harmonyType = document.getElementById("harmonyType");
    const generateHarmonyButton = document.getElementById("generateHarmonyButton");

    const harmonyPreview = document.getElementById("harmonyPreview");
    const harmonyTitle = document.getElementById("harmonyTitle");

    const copyHarmonyButton = document.getElementById("copyHarmonyButton");

    /*
       Supports either ID in your HTML.
       You can use saveHarmonyButton for the
       Explore Harmony Save Palette button.
    */
    const saveHarmonyButton =
        document.getElementById("saveHarmonyButton") ||
        document.getElementById("saveHarmonyPaletteButton");

    const toast = document.getElementById("toast");


    let currentPalette = [];
    let currentHarmony = [];


    /* =========================================
       TOAST
    ========================================= */

    function showToast(message) {

        if (!toast) return;

        toast.textContent = message;
        toast.classList.add("show");

        clearTimeout(showToast.timeout);

        showToast.timeout = setTimeout(() => {

            toast.classList.remove("show");

        }, 2500);

    }


    /* =========================================
       COLOR UTILITIES
    ========================================= */

    function randomInt(min, max) {

        return Math.floor(
            Math.random() * (max - min + 1)
        ) + min;

    }


    function hslToHex(h, s, l) {

        h = ((h % 360) + 360) % 360;

        s /= 100;
        l /= 100;

        const a = s * Math.min(l, 1 - l);


        function channel(n) {

            const k = (n + h / 30) % 12;

            const color =
                l -
                a *
                    Math.max(
                        -1,
                        Math.min(
                            k - 3,
                            9 - k,
                            1
                        )
                    );

            return Math.round(255 * color)
                .toString(16)
                .padStart(2, "0");

        }


        return `#${channel(0)}${channel(8)}${channel(4)}`
            .toUpperCase();

    }


    function hexToHsl(hex) {

        hex = hex.replace("#", "");

        const r =
            parseInt(hex.substring(0, 2), 16) / 255;

        const g =
            parseInt(hex.substring(2, 4), 16) / 255;

        const b =
            parseInt(hex.substring(4, 6), 16) / 255;


        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);

        let h = 0;
        let s = 0;

        const l = (max + min) / 2;


        if (max !== min) {

            const d = max - min;

            s =
                l > 0.5
                    ? d / (2 - max - min)
                    : d / (max + min);


            switch (max) {

                case r:

                    h =
                        (g - b) / d +
                        (g < b ? 6 : 0);

                    break;


                case g:

                    h =
                        (b - r) / d + 2;

                    break;


                case b:

                    h =
                        (r - g) / d + 4;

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


    function isValidHex(hex) {

        return /^#[0-9A-Fa-f]{6}$/.test(hex);

    }


    function isValidHexInput(value) {

        return /^[0-9A-Fa-f]{6}$/.test(value);

    }


    function containsOnlyHexCharacters(value) {

        return /^[0-9A-Fa-f]*$/.test(value);

    }


    /* =========================================
       CLIPBOARD
    ========================================= */

    function copyText(text) {

        if (
            navigator.clipboard &&
            window.isSecureContext
        ) {

            return navigator.clipboard.writeText(text);

        }


        return new Promise((resolve, reject) => {

            const textarea =
                document.createElement("textarea");

            textarea.value = text;

            textarea.style.position = "fixed";
            textarea.style.opacity = "0";

            document.body.appendChild(textarea);

            textarea.focus();
            textarea.select();


            try {

                document.execCommand("copy");

                resolve();

            } catch (error) {

                reject(error);

            }


            textarea.remove();

        });

    }


    /* =========================================
       SAVE COLOR
    ========================================= */

    function saveColor(hex) {

        const STORAGE_KEY = "prizmSavedColors";


        try {

            const savedColors =
                JSON.parse(
                    localStorage.getItem(STORAGE_KEY) || "[]"
                );


            const normalizedHex =
                hex.toUpperCase();


            const alreadySaved =
                savedColors.some(color => {

                    return (
                        color.hex &&
                        color.hex.toUpperCase() ===
                            normalizedHex
                    );

                });


            if (alreadySaved) {

                showToast(
                    `${normalizedHex} is already saved`
                );

                return;

            }


            savedColors.push({

                id:
                    `${Date.now()}-${Math.random()
                        .toString(36)
                        .slice(2, 8)}`,

                hex: normalizedHex,

                createdAt:
                    new Date().toISOString(),

                source: "quick-create"

            });


            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(savedColors)
            );


            showToast(
                `${normalizedHex} saved to Saved Colors!`
            );

        } catch (error) {

            console.error(
                "Unable to save color:",
                error
            );

            showToast(
                "Unable to save color"
            );

        }

    }


    /* =========================================
       SAVE PALETTE
    ========================================= */

    function savePalette(
        colors,
        source = "quick-create"
    ) {

        if (
            !Array.isArray(colors) ||
            colors.length === 0
        ) {

            showToast(
                "No colors available to save"
            );

            return;

        }


        const STORAGE_KEY =
            "prizmSavedPalettes";


        try {

            const savedPalettes =
                JSON.parse(
                    localStorage.getItem(STORAGE_KEY) || "[]"
                );


            const normalizedColors =
                colors.map(color =>
                    color.toUpperCase()
                );


            const paletteAlreadySaved =
                savedPalettes.some(palette => {

                    if (
                        !Array.isArray(palette.colors)
                    ) {

                        return false;

                    }


                    const savedColors =
                        palette.colors.map(color =>
                            String(color).toUpperCase()
                        );


                    return (
                        savedColors.length ===
                            normalizedColors.length &&

                        savedColors.every(
                            (color, index) =>
                                color ===
                                normalizedColors[index]
                        )
                    );

                });


            if (paletteAlreadySaved) {

                showToast(
                    "This palette is already saved"
                );

                return;

            }


            const palette = {

                id:
                    `${Date.now()}-${Math.random()
                        .toString(36)
                        .slice(2, 8)}`,

                name:
                    source === "harmony"
                        ? `Harmony Palette ${new Date()
                            .toLocaleDateString()}`
                        : `Quick Create Palette ${new Date()
                            .toLocaleDateString()}`,

                colors: normalizedColors,

                createdAt:
                    new Date().toISOString(),

                source: source

            };


            savedPalettes.push(palette);


            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(savedPalettes)
            );


            /*
               Verify that it actually saved.
            */

            const verification =
                JSON.parse(
                    localStorage.getItem(STORAGE_KEY) || "[]"
                );


            const savedSuccessfully =
                verification.some(item =>
                    item.id === palette.id
                );


            if (savedSuccessfully) {

                showToast(
                    "Palette saved successfully!"
                );

            } else {

                showToast(
                    "Unable to save palette"
                );

            }

        } catch (error) {

            console.error(
                "Unable to save palette:",
                error
            );

            showToast(
                "Unable to save palette"
            );

        }

    }


    /* =========================================
       COLOR ACTION MENU
    ========================================= */

    function createColorActionMenu(hex) {

        const menu =
            document.createElement("div");

        menu.className =
            "color-action-menu";


        const saveButton =
            document.createElement("button");

        saveButton.type = "button";

        saveButton.className =
            "color-action-save";

        saveButton.textContent =
            "Save Color";


        const copyButton =
            document.createElement("button");

        copyButton.type = "button";

        copyButton.className =
            "color-action-copy";

        copyButton.textContent =
            "Copy HEX";


        saveButton.addEventListener(
            "click",
            event => {

                event.preventDefault();
                event.stopPropagation();

                saveColor(hex);

                menu.classList.remove(
                    "show"
                );

            }
        );


        copyButton.addEventListener(
            "click",
            async event => {

                event.preventDefault();
                event.stopPropagation();


                try {

                    await copyText(hex);

                    showToast(
                        `${hex} copied to clipboard`
                    );

                } catch {

                    showToast(
                        "Unable to copy color"
                    );

                }


                menu.classList.remove(
                    "show"
                );

            }
        );


        menu.append(
            saveButton,
            copyButton
        );


        return menu;

    }


    function closeAllColorMenus(
        exceptMenu = null
    ) {

        document
            .querySelectorAll(
                ".color-action-menu.show"
            )
            .forEach(menu => {

                if (menu !== exceptMenu) {

                    menu.classList.remove(
                        "show"
                    );

                }

            });

    }


    /* =========================================
       CREATE INTERACTIVE COLOR CARD
    ========================================= */

    function createInteractiveColor(
        hex,
        type
    ) {

        const colorElement =
            document.createElement("div");


        colorElement.className =
            type === "harmony"
                ? "harmony-color"
                : "palette-color";


        const swatch =
            document.createElement("div");


        swatch.className =
            type === "harmony"
                ? "harmony-color-swatch"
                : "color-block";


        swatch.style.backgroundColor =
            hex;


        const label =
            document.createElement("span");

        label.textContent =
            hex;


        const actionMenu =
            createColorActionMenu(hex);


        colorElement.append(
            swatch,
            label,
            actionMenu
        );


        /*
           LEFT CLICK:
           Open the vertical Save / Copy menu.

           The CSS handles the flip animation
           through .color-action-menu.show.
        */

        colorElement.addEventListener(
            "click",
            event => {

                /*
                   Don't toggle the menu if
                   one of its buttons was clicked.
                */

                if (
                    event.target.closest(
                        ".color-action-menu"
                    )
                ) {

                    return;

                }


                event.stopPropagation();


                const isOpen =
                    actionMenu.classList.contains(
                        "show"
                    );


                closeAllColorMenus(
                    actionMenu
                );


                if (isOpen) {

                    actionMenu.classList.remove(
                        "show"
                    );

                } else {

                    actionMenu.classList.add(
                        "show"
                    );

                }

            }
        );


        return colorElement;

    }


    /* =========================================
       RANDOM PALETTE
    ========================================= */

    function generateRandomPalette() {

        const baseHue =
            randomInt(0, 359);

        const baseSaturation =
            randomInt(45, 75);


        const schemes = [

            [-35, -18, 0, 18, 35],

            [-12, 0, 8, 168, 188],

            [-10, 0, 10, 145, 215],

            [0, 0, 120, 120, 240],

            [0, 90, 180, 180, 270],

            [0, 0, 0, 0, 0]

        ];


        const selectedScheme =
            schemes[
                randomInt(
                    0,
                    schemes.length - 1
                )
            ];


        const lightnessValues = [
            30,
            42,
            54,
            66,
            78
        ];


        currentPalette =
            selectedScheme.map(
                (offset, index) => {

                    const hue =
                        baseHue +
                        offset +
                        randomInt(-4, 4);


                    const saturation =
                        Math.max(
                            35,
                            Math.min(
                                85,
                                baseSaturation +
                                    randomInt(-8, 8)
                            )
                        );


                    const lightness =
                        Math.max(
                            20,
                            Math.min(
                                85,
                                lightnessValues[index] +
                                    randomInt(-5, 5)
                            )
                        );


                    return hslToHex(
                        hue,
                        saturation,
                        lightness
                    );

                }
            );


        renderRandomPalette();

    }


    function renderRandomPalette() {

        if (!randomPalette) return;


        randomPalette.innerHTML = "";


        currentPalette.forEach(hex => {

            const colorElement =
                createInteractiveColor(
                    hex,
                    "palette"
                );


            randomPalette.appendChild(
                colorElement
            );

        });

    }


    if (randomizeButton) {

        randomizeButton.addEventListener(
            "click",
            generateRandomPalette
        );

    }


    if (copyPaletteButton) {

        copyPaletteButton.addEventListener(
            "click",
            async () => {

                if (
                    !currentPalette.length
                ) {

                    showToast(
                        "No palette available"
                    );

                    return;

                }


                try {

                    await copyText(
                        currentPalette.join(", ")
                    );

                    showToast(
                        "Palette copied!"
                    );

                } catch {

                    showToast(
                        "Unable to copy palette"
                    );

                }

            }
        );

    }


    if (savePaletteButton) {

        savePaletteButton.addEventListener(
            "click",
            event => {

                event.preventDefault();
                event.stopPropagation();

                savePalette(
                    currentPalette,
                    "quick-create"
                );

            }
        );

    }


    /* =========================================
       COLOR HARMONY
    ========================================= */

    const harmonyNames = {

        complementary:
            "Complementary Harmony",

        analogous:
            "Analogous Harmony",

        triadic:
            "Triadic Harmony",

        split:
            "Split Complementary Harmony",

        tetradic:
            "Tetradic Harmony",

        monochromatic:
            "Monochromatic Harmony"

    };


    /* =========================================
       HEX INPUT VALIDATION
    ========================================= */

    function setHexInputValid() {

        if (!baseHex) return;


        const wrapper =
            baseHex.closest(
                ".hex-input-wrapper"
            );


        if (wrapper) {

            wrapper.classList.remove(
                "invalid"
            );

        }

    }


    function setHexInputInvalid() {

        if (!baseHex) return;


        const wrapper =
            baseHex.closest(
                ".hex-input-wrapper"
            );


        if (wrapper) {

            wrapper.classList.add(
                "invalid"
            );

        }

    }


    function validateHexInput() {

        if (!baseHex) {

            return false;

        }


        const value =
            baseHex.value
                .trim()
                .toUpperCase();


        baseHex.value = value;


        if (
            !containsOnlyHexCharacters(
                value
            )
        ) {

            setHexInputInvalid();

            return false;

        }


        if (value.length !== 6) {

            setHexInputInvalid();

            return false;

        }


        if (
            !isValidHexInput(value)
        ) {

            setHexInputInvalid();

            return false;

        }


        setHexInputValid();

        return true;

    }


    function applyHexColor() {

        if (
            !baseColor ||
            !validateHexInput()
        ) {

            showToast(
                "Enter a valid 6-character HEX code"
            );

            return;

        }


        const fullHex =
            `#${baseHex.value.toUpperCase()}`;


        baseColor.value =
            fullHex;


        generateHarmony();

    }


    if (baseHex) {

        baseHex.addEventListener(
            "input",
            () => {

                /*
                   Validate only.

                   DO NOT generate the harmony.
                */

                validateHexInput();

            }
        );


        baseHex.addEventListener(
            "keydown",
            event => {

                if (
                    event.key === "Enter"
                ) {

                    event.preventDefault();

                    applyHexColor();

                }

            }
        );

    }


    if (applyHexButton) {

        applyHexButton.addEventListener(
            "click",
            event => {

                event.preventDefault();

                applyHexColor();

            }
        );

    }


    if (baseColor) {

        baseColor.addEventListener(
            "input",
            () => {

                if (baseHex) {

                    baseHex.value =
                        baseColor.value
                            .replace("#", "")
                            .toUpperCase();

                    setHexInputValid();

                }


                generateHarmony();

            }
        );

    }


    /* =========================================
       GENERATE HARMONY
    ========================================= */

    function generateHarmony() {

        if (
            !baseColor ||
            !harmonyPreview
        ) {

            return;

        }


        const hex =
            baseColor.value.toUpperCase();


        if (
            !isValidHex(hex)
        ) {

            return;

        }


        /*
           Get the selected harmony value.

           Supports both:
           - normal select
           - hidden select with custom dropdown
        */

        const type =
            harmonyType &&
            harmonyType.value
                ? harmonyType.value
                : "complementary";


        const {
            h,
            s,
            l
        } = hexToHsl(hex);


        let hues = [];


        switch (type) {

            case "complementary":

                hues = [
                    h,
                    h + 180
                ];

                break;


            case "analogous":

                hues = [
                    h - 40,
                    h - 20,
                    h,
                    h + 20,
                    h + 40
                ];

                break;


            case "triadic":

                hues = [
                    h,
                    h + 120,
                    h + 240
                ];

                break;


            case "split":

                hues = [
                    h,
                    h + 150,
                    h + 210
                ];

                break;


            case "tetradic":

                hues = [
                    h,
                    h + 90,
                    h + 180,
                    h + 270
                ];

                break;


            case "monochromatic":

                currentHarmony = [

                    hslToHex(
                        h,
                        s,
                        20
                    ),

                    hslToHex(
                        h,
                        s,
                        35
                    ),

                    hex,

                    hslToHex(
                        h,
                        s,
                        65
                    ),

                    hslToHex(
                        h,
                        s,
                        80
                    )

                ];


                renderHarmony();

                return;


            default:

                hues = [
                    h,
                    h + 180
                ];

        }


        currentHarmony =
            hues.map(
                (hue, index) => {

                    /*
                       Keep the base color exact.
                    */

                    if (index === 0) {

                        return hex;

                    }


                    const lightnessOffsets = [
                        0,
                        -12,
                        12,
                        -5,
                        18
                    ];


                    const adjustedLightness =
                        Math.max(
                            15,
                            Math.min(
                                85,
                                l +
                                    lightnessOffsets[
                                        index %
                                        lightnessOffsets.length
                                    ]
                            )
                        );


                    return hslToHex(
                        hue,
                        s,
                        adjustedLightness
                    );

                }
            );


        renderHarmony();

    }


    /* =========================================
       RENDER HARMONY
    ========================================= */

    function renderHarmony() {

        if (!harmonyPreview) return;


        harmonyPreview.innerHTML = "";


        const selectedType =
            harmonyType &&
            harmonyType.value
                ? harmonyType.value
                : "complementary";


        if (harmonyTitle) {

            harmonyTitle.textContent =
                harmonyNames[selectedType] ||
                "Color Harmony";

        }


        currentHarmony.forEach(hex => {

            /*
               Harmony colors now use the EXACT
               same Save / Copy action menu as
               the Quick Create palette colors.
            */

            const colorElement =
                createInteractiveColor(
                    hex,
                    "harmony"
                );


            harmonyPreview.appendChild(
                colorElement
            );

        });

    }


    if (generateHarmonyButton) {

        generateHarmonyButton.addEventListener(
            "click",
            event => {

                event.preventDefault();

                generateHarmony();

            }
        );

    }


    /* =========================================
       CUSTOM HARMONY DROPDOWN
    ========================================= */

    const harmonyDropdown =
        document.getElementById(
            "harmonyDropdown"
        );

    const harmonyDropdownButton =
        document.getElementById(
            "harmonyDropdownButton"
        );

    const harmonyDropdownMenu =
        document.getElementById(
            "harmonyDropdownMenu"
        );

    const harmonyDropdownLabel =
        document.getElementById(
            "harmonyDropdownLabel"
        );

    const harmonyOptions =
        document.querySelectorAll(
            ".harmony-dropdown-option"
        );


    if (
        harmonyDropdown &&
        harmonyDropdownButton &&
        harmonyDropdownMenu
    ) {

        harmonyDropdownButton.addEventListener(
            "click",
            event => {

                event.preventDefault();
                event.stopPropagation();


                harmonyDropdown.classList.toggle(
                    "open"
                );

            }
        );


        harmonyOptions.forEach(option => {

            option.addEventListener(
                "click",
                event => {

                    event.preventDefault();
                    event.stopPropagation();


                    const selectedValue =
                        option.dataset.value;


                    const selectedLabel =
                        option.textContent.trim();


                    /*
                       Update hidden/select
                       harmony value.
                    */

                    if (
                        harmonyType &&
                        selectedValue
                    ) {

                        harmonyType.value =
                            selectedValue;

                    }


                    if (
                        harmonyDropdownLabel
                    ) {

                        harmonyDropdownLabel.textContent =
                            selectedLabel;

                    }


                    harmonyOptions.forEach(item => {

                        item.classList.remove(
                            "selected"
                        );

                    });


                    option.classList.add(
                        "selected"
                    );


                    harmonyDropdown.classList.remove(
                        "open"
                    );


                    generateHarmony();

                }
            );

        });


        document.addEventListener(
            "click",
            event => {

                if (
                    !harmonyDropdown.contains(
                        event.target
                    )
                ) {

                    harmonyDropdown.classList.remove(
                        "open"
                    );

                }

            }
        );

    }


    /* =========================================
       COPY HARMONY
    ========================================= */

    if (copyHarmonyButton) {

        copyHarmonyButton.addEventListener(
            "click",
            async event => {

                event.preventDefault();
                event.stopPropagation();


                if (
                    !currentHarmony.length
                ) {

                    showToast(
                        "No harmony available"
                    );

                    return;

                }


                try {

                    await copyText(
                        currentHarmony.join(", ")
                    );

                    showToast(
                        "Harmony copied!"
                    );

                } catch {

                    showToast(
                        "Unable to copy harmony"
                    );

                }

            }
        );

    }


    /* =========================================
       SAVE HARMONY PALETTE
    ========================================= */

    if (saveHarmonyButton) {

        saveHarmonyButton.addEventListener(
            "click",
            event => {

                event.preventDefault();
                event.stopPropagation();

                savePalette(
                    currentHarmony,
                    "harmony"
                );

            }
        );

    }


    /* =========================================
       TAB SWITCHING
    ========================================= */

    const tabs =
        document.querySelectorAll(
            ".create-tab"
        );


    const panels = {

        random:
            document.getElementById(
                "randomPanel"
            ),

        harmony:
            document.getElementById(
                "harmonyPanel"
            )

    };


    tabs.forEach(tab => {

        tab.addEventListener(
            "click",
            () => {

                const selectedTab =
                    tab.dataset.tab;


                tabs.forEach(item => {

                    item.classList.remove(
                        "active"
                    );

                });


                tab.classList.add(
                    "active"
                );


                Object.values(panels)
                    .forEach(panel => {

                        if (panel) {

                            panel.classList.remove(
                                "active"
                            );

                        }

                    });


                if (
                    panels[selectedTab]
                ) {

                    panels[selectedTab]
                        .classList.add(
                            "active"
                        );

                }


                closeAllColorMenus();

            }
        );

    });


    /* =========================================
       SIDEBAR TOGGLE
    ========================================= */

    const sidebarToggle =
        document.getElementById(
            "sidebarToggle"
        );


    const sidebar =
        document.getElementById(
            "sidebar"
        );


    if (
        sidebarToggle &&
        sidebar
    ) {

        sidebarToggle.addEventListener(
            "click",
            () => {

                sidebar.classList.toggle(
                    "collapsed"
                );

            }
        );

    }


    /* =========================================
       CLOSE COLOR MENUS
    ========================================= */

    document.addEventListener(
        "click",
        event => {

            /*
               If the click is not inside any
               palette or harmony color, close
               all open action menus.
            */

            if (
                !event.target.closest(
                    ".palette-color, .harmony-color"
                )
            ) {

                closeAllColorMenus();

            }

        }
    );


    /* =========================================
       INITIALIZE
    ========================================= */

    if (baseHex) {

        baseHex.value =
            baseHex.value
                .replace("#", "")
                .toUpperCase();

    }


    /*
       Make sure a default harmony type exists.
    */

    if (
        harmonyType &&
        !harmonyType.value
    ) {

        harmonyType.value =
            "complementary";

    }


    generateRandomPalette();
    generateHarmony();

});