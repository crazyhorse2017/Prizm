/* =========================================
   Prizm — COLOR EXPLORER
   Interactive color controls and analysis
========================================= */

document.addEventListener("DOMContentLoaded", () => {


    /* =========================================
       DOM ELEMENTS
    ========================================= */

    const preview =
        document.getElementById("colorPreview");

    const hexValue =
        document.getElementById("hexValue");

    const rgbValue =
        document.getElementById("rgbValue");

    const hslValue =
        document.getElementById("hslValue");


    // Sliders

    const hueSlider =
        document.getElementById("hueSlider");

    const satSlider =
        document.getElementById("satSlider");

    const lightSlider =
        document.getElementById("lightSlider");

    const rSlider =
        document.getElementById("rSlider");

    const gSlider =
        document.getElementById("gSlider");

    const bSlider =
        document.getElementById("bSlider");

    // HWB sliders

    const hwbHueSlider =
        document.getElementById("hwbHueSlider");

    const whitenessSlider =
        document.getElementById("whitenessSlider");

    const blacknessSlider =
        document.getElementById("blacknessSlider");


    // Control panels

    const hslControls =
    document.getElementById("hslControls");

const rgbControls =
    document.getElementById("rgbControls");

const hwbControls =
    document.getElementById("hwbControls");


    // Shades

    const shadeStrip =
        document.getElementById("shadeStrip");


    /* =========================================
       COLOR STATE
    ========================================= */

    let currentColor = "#8B75C9";

    let activeTab = "hsl";


    /* =========================================
       ELEMENT REFERENCES
    ========================================= */

    const elements = {

        // HSL slider values

        hue:
            document.getElementById("hueValue"),

        sat:
            document.getElementById("satValue"),

        light:
            document.getElementById("lightValue"),


        // RGB slider values

        red:
            document.getElementById("rValue"),

        green:
            document.getElementById("gValue"),

        blue:
            document.getElementById("bValue"),

        // HWB slider values

    hwbHue:
        document.getElementById("hwbHueValue"),

    whiteness:
        document.getElementById("whitenessValue"),

    blackness:
        document.getElementById("blacknessValue"),


        // Basic information

        infoHue:
            document.getElementById("infoHue"),

        infoSat:
            document.getElementById("infoSat"),

        infoLight:
            document.getElementById("infoLight"),

        infoRed:
            document.getElementById("infoRed"),

        infoGreen:
            document.getElementById("infoGreen"),

        infoBlue:
            document.getElementById("infoBlue"),


        /* =====================================
           TECHNICAL CONVERSIONS
        ===================================== */

        technicalHex:
            document.getElementById("technicalHex"),

        technicalRgb:
            document.getElementById("technicalRgb"),

        technicalHsl:
            document.getElementById("technicalHsl"),

        technicalCmyk:
            document.getElementById("technicalCmyk"),

        technicalLab:
            document.getElementById("technicalLab"),

        technicalLch:
            document.getElementById("technicalLch"),

        technicalXyz:
            document.getElementById("technicalXyz"),

        technicalLuv:
            document.getElementById("technicalLuv"),

        technicalHwb:
            document.getElementById("technicalHwb"),


        /* =====================================
           ACCESSIBILITY
        ===================================== */

        contrastWhite:
            document.getElementById("contrastWhite"),

        contrastBlack:
            document.getElementById("contrastBlack"),

        whiteRating:
            document.getElementById("whiteRating"),

        blackRating:
            document.getElementById("blackRating"),


        /* =====================================
           COLOR BLINDNESS
        ===================================== */

        colorBlindScore:
            document.getElementById("colorBlindScore"),

        colorBlindRating:
            document.getElementById("colorBlindRating")

    };


    /* =========================================
       SAFE TEXT UPDATE
    ========================================= */

    function setText(element, value) {

        if (element) {
            element.textContent = value;
        }

    }


    /* =========================================
       MAIN COLOR UPDATE
    ========================================= */

    function updateColor(hex) {

        const data =
            ColorEngine.getAllConversions(hex);

        if (!data) return;


        const rgb = data.rgb;
        const hsl = data.hsl;
        const hwb = data.hwb;


        currentColor =
            data.hex;


        /* =====================================
           PREVIEW
        ===================================== */

        if (preview) {
            preview.style.backgroundColor =
                currentColor;
        }


        /* =====================================
           PRIMARY VALUES
        ===================================== */

        const rgbString =
            `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;

        const hslString =
            `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;


        setText(
            hexValue,
            currentColor
        );

        setText(
            rgbValue,
            rgbString
        );

        setText(
            hslValue,
            hslString
        );


        /* =====================================
           HSL CONTROLS
        ===================================== */

        if (hueSlider) {
            hueSlider.value =
                hsl.h;
        }

        if (satSlider) {
            satSlider.value =
                hsl.s;
        }

        if (lightSlider) {
            lightSlider.value =
                hsl.l;
        }


        setText(
            elements.hue,
            `${hsl.h}°`
        );

        setText(
            elements.sat,
            `${hsl.s}%`
        );

        setText(
            elements.light,
            `${hsl.l}%`
        );


        /* =====================================
           RGB CONTROLS
        ===================================== */

        if (rSlider) {
            rSlider.value =
                rgb.r;
        }

        if (gSlider) {
            gSlider.value =
                rgb.g;
        }

        if (bSlider) {
            bSlider.value =
                rgb.b;
        }


        setText(
            elements.red,
            rgb.r
        );

        setText(
            elements.green,
            rgb.g
        );

        setText(
            elements.blue,
            rgb.b
        );

        /* =====================================
           HWB CONTROLS
        ===================================== */

        if (hwbHueSlider) {

            hwbHueSlider.value =
                hwb.h;

        }


        if (whitenessSlider) {

            whitenessSlider.value =
                hwb.w;

        }


        if (blacknessSlider) {

            blacknessSlider.value =
                hwb.b;

        }


        setText(
            elements.hwbHue,
            `${hwb.h}°`
        );


        setText(
            elements.whiteness,
            `${hwb.w}%`
        );


        setText(
            elements.blackness,
            `${hwb.b}%`
        );

        /* =====================================
           INFORMATION PANEL
        ===================================== */

        setText(
            elements.infoHue,
            `${hsl.h}°`
        );

        setText(
            elements.infoSat,
            `${hsl.s}%`
        );

        setText(
            elements.infoLight,
            `${hsl.l}%`
        );

        setText(
            elements.infoRed,
            rgb.r
        );

        setText(
            elements.infoGreen,
            rgb.g
        );

        setText(
            elements.infoBlue,
            rgb.b
        );


        /* =====================================
           TECHNICAL CONVERSIONS
        ===================================== */

        updateTechnicalConversions(data);


        /* =====================================
           ACCESSIBILITY
        ===================================== */

        updateAccessibility(rgb);


        /* =====================================
           SLIDER GRADIENTS
        ===================================== */

        updateSliderGradients(
            rgb,
            hsl,
            hwb
        );


        /* =====================================
           SHADES
        ===================================== */

        renderShades(hsl);


        /* =====================================
           HARMONIES
        ===================================== */

        renderHarmonies(hsl);


        /* =====================================
           SIMILAR COLORS
        ===================================== */

        renderSimilarColors(
            currentColor
        );

    }


    /* =========================================
       TECHNICAL CONVERSIONS
    ========================================= */

    function updateTechnicalConversions(data) {

        const {
            hex,
            rgb,
            hsl,
            cmyk,
            lab,
            lch,
            xyz,
            luv,
            hwb
        } = data;


        setText(
            elements.technicalHex,
            hex
        );


        setText(
            elements.technicalRgb,
            `${rgb.r}, ${rgb.g}, ${rgb.b}`
        );


        setText(
            elements.technicalHsl,
            `${hsl.h}, ${hsl.s}, ${hsl.l}`
        );


        setText(
            elements.technicalCmyk,

            `${cmyk.c}, ${cmyk.m}, ` +
            `${cmyk.y}, ${cmyk.k}`
        );


        setText(
            elements.technicalLab,

            `${ColorEngine.round(lab.l)}, ` +
            `${ColorEngine.round(lab.a)}, ` +
            `${ColorEngine.round(lab.b)}`
        );


        setText(
            elements.technicalLch,

            `${ColorEngine.round(lch.l)}, ` +
            `${ColorEngine.round(lch.c)}, ` +
            `${ColorEngine.round(lch.h)}`
        );


        setText(
            elements.technicalXyz,

            `${ColorEngine.round(xyz.x)}, ` +
            `${ColorEngine.round(xyz.y)}, ` +
            `${ColorEngine.round(xyz.z)}`
        );


        setText(
            elements.technicalLuv,

            `${ColorEngine.round(luv.l)}, ` +
            `${ColorEngine.round(luv.u)}, ` +
            `${ColorEngine.round(luv.v)}`
        );


        setText(
            elements.technicalHwb,

            `${hwb.h}, ${hwb.w}, ${hwb.b}`
        );

    }


    /* =========================================
       ACCESSIBILITY
    ========================================= */

    function updateAccessibility(rgb) {

        const white = {
            r: 255,
            g: 255,
            b: 255
        };


        const black = {
            r: 0,
            g: 0,
            b: 0
        };


        const whiteRatio =
            ColorEngine.contrastRatio(
                rgb,
                white
            );


        const blackRatio =
            ColorEngine.contrastRatio(
                rgb,
                black
            );


        const whiteRating =
            ColorEngine.getContrastRating(
                whiteRatio
            );


        const blackRating =
            ColorEngine.getContrastRating(
                blackRatio
            );


        setText(
            elements.contrastWhite,
            `${whiteRatio.toFixed(2)}:1`
        );


        setText(
            elements.contrastBlack,
            `${blackRatio.toFixed(2)}:1`
        );


        setText(
            elements.whiteRating,
            whiteRating
        );


        setText(
            elements.blackRating,
            blackRating
        );

    }

        /* =========================================
       HWB TO RGB
    ========================================= */

    function hwbToRgb(
        hue,
        whiteness,
        blackness
    ) {

        /*
           Normalize values.
        */

        hue =
            ((Number(hue) % 360) + 360) % 360;

        whiteness =
            Math.max(
                0,
                Math.min(
                    100,
                    Number(whiteness)
                )
            ) / 100;

        blackness =
            Math.max(
                0,
                Math.min(
                    100,
                    Number(blackness)
                )
            ) / 100;


        /*
           HWB requires whiteness + blackness
           to not exceed 1.

           If they do, normalize them.
        */

        if (
            whiteness + blackness > 1
        ) {

            const total =
                whiteness + blackness;

            whiteness /= total;
            blackness /= total;

        }


        /*
           Start with a fully saturated
           RGB color at the selected hue.
        */

        const pure =
            ColorEngine.hslToRgb(
                hue,
                100,
                50
            );


        /*
           Mix toward white, then black.
        */

        const factor =
            1 - whiteness - blackness;


        return {

            r:
                Math.round(
                    pure.r * factor +
                    255 * whiteness
                ),

            g:
                Math.round(
                    pure.g * factor +
                    255 * whiteness
                ),

            b:
                Math.round(
                    pure.b * factor +
                    255 * whiteness
                )

        };

    }

    /* =========================================
       SLIDER GRADIENTS
    ========================================= */

    function updateSliderGradients(
    rgb,
    hsl,
    hwb
) {

    /* =====================================
       HSL
    ===================================== */

    if (hueSlider) {

        hueSlider.style.setProperty(
            "--slider-gradient",

            "linear-gradient(to right, " +

            Array.from(
                { length: 13 },

                (_, i) =>
                    `hsl(${i * 30}, 100%, 50%)`
            ).join(", ") +

            ")"
        );

    }


    if (satSlider) {

        const pureHue =
            ColorEngine.hslToRgb(
                hsl.h,
                100,
                50
            );


        const pureHueHex =
            ColorEngine.rgbToHex(
                pureHue.r,
                pureHue.g,
                pureHue.b
            );


        satSlider.style.setProperty(
            "--slider-gradient",

            `linear-gradient(
                to right,
                #808080,
                ${pureHueHex}
            )`
        );

    }


    if (lightSlider) {

        const pureHue =
            ColorEngine.hslToRgb(
                hsl.h,
                100,
                50
            );


        const pureHueHex =
            ColorEngine.rgbToHex(
                pureHue.r,
                pureHue.g,
                pureHue.b
            );


        lightSlider.style.setProperty(
            "--slider-gradient",

            `linear-gradient(
                to right,
                #000000,
                ${pureHueHex},
                #FFFFFF
            )`
        );

    }


    /* =====================================
       RGB

       FIXED:
       Black -> Full Channel
    ===================================== */

    if (rSlider) {

        rSlider.style.setProperty(
            "--slider-gradient",
            "linear-gradient(to right, #000000, #FF0000)"
        );

    }


    if (gSlider) {

        gSlider.style.setProperty(
            "--slider-gradient",
            "linear-gradient(to right, #000000, #00FF00)"
        );

    }


    if (bSlider) {

        bSlider.style.setProperty(
            "--slider-gradient",
            "linear-gradient(to right, #000000, #0000FF)"
        );

    }


    /* =====================================
       HWB
    ===================================== */

    if (hwbHueSlider) {

        hwbHueSlider.style.setProperty(
            "--slider-gradient",

            "linear-gradient(to right, " +

            Array.from(
                { length: 13 },

                (_, i) =>
                    `hsl(${i * 30}, 100%, 50%)`
            ).join(", ") +

            ")"
        );

    }


    /*
       WHITENESS

       0% -> 100%

       Black -> White
    */

    if (whitenessSlider) {

        whitenessSlider.style.setProperty(
            "--slider-gradient",

            "linear-gradient(to right, #000000, #FFFFFF)"
        );

    }


    /*
       BLACKNESS

       0% -> 100%

       White -> Black
    */

    if (blacknessSlider) {

        blacknessSlider.style.setProperty(
            "--slider-gradient",

            "linear-gradient(to right, #FFFFFF, #000000)"
        );

    }

}


    /* =========================================
       TINTS & SHADES
    ========================================= */

    function renderShades(hsl) {

        if (!shadeStrip) return;


        const shades =
            ColorEngine.tintsAndShades(hsl);


        shadeStrip.innerHTML = "";


        shades.forEach(shade => {

            const rgb =
                ColorEngine.hslToRgb(
                    shade.h,
                    shade.s,
                    shade.l
                );


            const hex =
                ColorEngine.rgbToHex(
                    rgb.r,
                    rgb.g,
                    rgb.b
                );


            const button =
                document.createElement("button");


            button.className =
                "shade-swatch";


            button.style.backgroundColor =
                hex;


            button.title =
                hex;


            button.setAttribute(
                "aria-label",
                `Select ${hex}`
            );


            if (hex === currentColor) {

                button.classList.add(
                    "selected"
                );

            }


            button.addEventListener(
                "click",
                () => updateColor(hex)
            );


            shadeStrip.appendChild(
                button
            );

        });

    }


    /* =========================================
       HARMONIES
    ========================================= */

    function renderHarmonies(hsl) {

        const harmonyContainers = {

            complementary:
                document.getElementById(
                    "complementaryHarmony"
                ),

            analogous:
                document.getElementById(
                    "analogousHarmony"
                ),

            splitComplementary:
                document.getElementById(
                    "splitComplementaryHarmony"
                ),

            triadic:
                document.getElementById(
                    "triadicHarmony"
                ),

            tetradic:
                document.getElementById(
                    "tetradicHarmony"
                ),

            square:
                document.getElementById(
                    "squareHarmony"
                )

        };


        const harmonyData = {

            complementary:
                ColorEngine.complementary(hsl),

            analogous:
                ColorEngine.analogous(hsl),

            splitComplementary:
                ColorEngine.splitComplementary(hsl),

            triadic:
                ColorEngine.triadic(hsl),

            tetradic:
                ColorEngine.tetradic(hsl),

            square:
                ColorEngine.square(hsl)

        };


        Object.entries(
            harmonyContainers
        ).forEach(([type, container]) => {

            if (!container) return;


            container.innerHTML = "";


            harmonyData[type].forEach(color => {

                const rgb =
                    ColorEngine.hslToRgb(
                        color.h,
                        color.s,
                        color.l
                    );


                const hex =
                    ColorEngine.rgbToHex(
                        rgb.r,
                        rgb.g,
                        rgb.b
                    );


                const button =
                    document.createElement(
                        "button"
                    );


                button.className =
                    "harmony-swatch";


                button.style.backgroundColor =
                    hex;


                button.title =
                    hex;


                button.setAttribute(
                    "aria-label",
                    `Select ${hex}`
                );


                button.addEventListener(
                    "click",
                    () => updateColor(hex)
                );


                container.appendChild(
                    button
                );

            });

        });

    }


    /* =========================================
       SIMILAR COLORS
    ========================================= */

    function renderSimilarColors(hex) {

        const container =
            document.getElementById(
                "similarColors"
            );


        if (!container) return;


        /*
            This gives the Similar Colors section
            something useful immediately.

            Later, when we connect the actual
            Prizm color-name database, this can
            compare the selected color against
            every named color using LAB distance.
        */

        const rgb =
            ColorEngine.hexToRgb(hex);


        const hsl =
            ColorEngine.rgbToHsl(
                rgb.r,
                rgb.g,
                rgb.b
            );


        const variations = [

            {
                h: hsl.h - 12,
                s: Math.min(100, hsl.s + 8),
                l: hsl.l
            },

            {
                h: hsl.h + 12,
                s: Math.min(100, hsl.s + 5),
                l: hsl.l
            },

            {
                h: hsl.h - 25,
                s: hsl.s,
                l: Math.min(95, hsl.l + 8)
            },

            {
                h: hsl.h + 25,
                s: hsl.s,
                l: Math.max(5, hsl.l - 8)
            }

        ];


        container.innerHTML = "";


        variations.forEach(variation => {

            const rgbVariation =
                ColorEngine.hslToRgb(
                    variation.h,
                    variation.s,
                    variation.l
                );


            const variationHex =
                ColorEngine.rgbToHex(
                    rgbVariation.r,
                    rgbVariation.g,
                    rgbVariation.b
                );


            const item =
                document.createElement("button");


            item.className =
                "similar-color-item";


            item.innerHTML = `

                <span
                    class="similar-color-swatch"
                    style="background:${variationHex}">
                </span>

                <span class="similar-color-hex">
                    ${variationHex}
                </span>

            `;


            item.addEventListener(
                "click",
                () => updateColor(variationHex)
            );


            container.appendChild(
                item
            );

        });

    }


    /* =========================================
       HSL SLIDER EVENTS
    ========================================= */

    function handleHslChange() {

        const rgb =
            ColorEngine.hslToRgb(

                Number(
                    hueSlider.value
                ),

                Number(
                    satSlider.value
                ),

                Number(
                    lightSlider.value
                )

            );


        updateColor(
            ColorEngine.rgbToHex(
                rgb.r,
                rgb.g,
                rgb.b
            )
        );

    }


    if (hueSlider) {
        hueSlider.addEventListener(
            "input",
            handleHslChange
        );
    }


    if (satSlider) {
        satSlider.addEventListener(
            "input",
            handleHslChange
        );
    }


    if (lightSlider) {
        lightSlider.addEventListener(
            "input",
            handleHslChange
        );
    }


    /* =========================================
       RGB SLIDER EVENTS
    ========================================= */

    function handleRgbChange() {

        updateColor(

            ColorEngine.rgbToHex(

                Number(
                    rSlider.value
                ),

                Number(
                    gSlider.value
                ),

                Number(
                    bSlider.value
                )

            )

        );

    }


    if (rSlider) {
        rSlider.addEventListener(
            "input",
            handleRgbChange
        );
    }


    if (gSlider) {
        gSlider.addEventListener(
            "input",
            handleRgbChange
        );
    }


    if (bSlider) {
        bSlider.addEventListener(
            "input",
            handleRgbChange
        );
    }

    /* =========================================
       HWB SLIDER EVENTS
    ========================================= */

    function handleHwbChange() {

        if (
            !hwbHueSlider ||
            !whitenessSlider ||
            !blacknessSlider
        ) {
            return;
        }


        const rgb =
            hwbToRgb(

                Number(
                    hwbHueSlider.value
                ),

                Number(
                    whitenessSlider.value
                ),

                Number(
                    blacknessSlider.value
                )

            );


        updateColor(

            ColorEngine.rgbToHex(
                rgb.r,
                rgb.g,
                rgb.b
            )

        );

    }


    if (hwbHueSlider) {

        hwbHueSlider.addEventListener(
            "input",
            handleHwbChange
        );

    }


    if (whitenessSlider) {

        whitenessSlider.addEventListener(
            "input",
            handleHwbChange
        );

    }


    if (blacknessSlider) {

        blacknessSlider.addEventListener(
            "input",
            handleHwbChange
        );

    }


    /* =========================================
       COLOR PICKER
    ========================================= */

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


    /* =========================================
   COLOR ADJUSTMENT TABS
========================================= */

const controlTabs =
    document.querySelectorAll(".control-tab");


const controlPanels = {

    hsl:
        document.getElementById(
            "hslControls"
        ),

    rgb:
        document.getElementById(
            "rgbControls"
        ),

    hwb:
        document.getElementById(
            "hwbControls"
        )

};


controlTabs.forEach(tab => {

    tab.addEventListener(
        "click",
        () => {

            const selectedTab =
                tab.dataset.tab;


            /* =====================================
               RESET TABS
            ===================================== */

            controlTabs.forEach(item => {

                item.classList.remove(
                    "active"
                );

            });


            tab.classList.add(
                "active"
            );


            /* =====================================
               HIDE ALL PANELS
            ===================================== */

            Object.values(controlPanels)
                .forEach(panel => {

                    if (panel) {

                        panel.classList.add(
                            "hidden"
                        );

                    }

                });


            /* =====================================
               SHOW SELECTED PANEL
            ===================================== */

            const selectedPanel =
                controlPanels[selectedTab];


            if (selectedPanel) {

                selectedPanel.classList.remove(
                    "hidden"
                );

            }

        }
    );

});

    /* =========================================
       QUICK COLORS
    ========================================= */

    document
        .querySelectorAll("[data-color]")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    updateColor(
                        button.dataset.color
                    );

                }
            );

        });


    /* =========================================
       COPY VALUES
    ========================================= */

    document
        .querySelectorAll("[data-copy]")
        .forEach(button => {

            button.addEventListener(
                "click",
                async () => {

                    const target =
                        document.getElementById(
                            button.dataset.copy
                        );


                    if (!target) return;


                    try {

                        await navigator.clipboard
                            .writeText(
                                target.textContent
                            );


                        const originalIcon =
                            button.innerHTML;


                        button.innerHTML =
                            '<i class="fa-solid fa-check"></i>';


                        setTimeout(() => {

                            button.innerHTML =
                                originalIcon;

                        }, 1000);

                    } catch (error) {

                        console.error(
                            "Unable to copy color value:",
                            error
                        );

                    }

                }
            );

        });


    /* =========================================
       INITIAL COLOR
    ========================================= */

    const urlParams =
        new URLSearchParams(
            window.location.search
        );


    const urlHex =
        urlParams.get("hex");


    if (
        urlHex &&
        /^#[0-9A-F]{6}$/i.test(urlHex)
    ) {

        updateColor(
            urlHex.toUpperCase()
        );

    } else {

        updateColor(
            "#8B75C9"
        );

    }

});