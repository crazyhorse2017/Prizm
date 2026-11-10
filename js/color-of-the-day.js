/* ========================================
   PRIZM — COLOR OF THE DAY
======================================== */

document.addEventListener("DOMContentLoaded", async () => {

    /* ========================================
       CONFIG
    ======================================== */

    const COLOR_DATABASE_URL = "../data/coolors_colors.json";
    const SAVED_COLORS_KEY = "prizmSavedColors";


    /* ========================================
       ELEMENTS
    ======================================== */

    const dateDisplay = document.getElementById("dateDisplay");

    const dailyColorSwatch =
        document.getElementById("dailyColorSwatch");

    const dailyColorName =
        document.getElementById("dailyColorName");

    const dailyColorHex =
        document.getElementById("dailyColorHex");

    const colorHistory =
        document.getElementById("colorHistory");

    const copyHexButton =
        document.getElementById("copyHexButton");

    const saveColorButton =
        document.getElementById("saveColorButton");

    const openExplorerButton =
        document.getElementById("openExplorerButton");

    const colorToast =
        document.getElementById("colorToast");

    const colorToastText =
        document.getElementById("colorToastText");


    /* ========================================
       DATE
    ======================================== */

    const today = new Date();

    dateDisplay.textContent =
        today.toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric"
        });


    /* ========================================
       LOAD COLOR DATABASE
    ======================================== */

    async function loadColorDatabase() {

        const response = await fetch(COLOR_DATABASE_URL);

        if (!response.ok) {
            throw new Error(
                "Unable to load color database."
            );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error(
                "Color database is not a valid array."
            );
        }

        /*
           Remove invalid entries and make
           sure every color has a name + HEX.
        */

        return data.filter(color =>
            color &&
            typeof color.name === "string" &&
            typeof color.hex === "string" &&
            /^#[0-9A-F]{6}$/i.test(
                color.hex.trim()
            )
        );
    }


    /* ========================================
       CONTINUOUS DAY NUMBER

       Does not reset on January 1st.
    ======================================== */

    function getDayNumber(date) {

        const utcDate = Date.UTC(
            date.getFullYear(),
            date.getMonth(),
            date.getDate()
        );

        return Math.floor(
            utcDate / (1000 * 60 * 60 * 24)
        );
    }


    /* ========================================
       DETERMINISTIC HASH
    ======================================== */

    function hashString(value) {

        let hash = 2166136261;

        for (let i = 0; i < value.length; i++) {

            hash ^= value.charCodeAt(i);

            hash = Math.imul(
                hash,
                16777619
            );
        }

        return hash >>> 0;
    }


    /* ========================================
       SEEDED RANDOM NUMBER GENERATOR
    ======================================== */

    function createSeededRandom(seed) {

        let value = seed >>> 0;

        return function () {

            value += 0x6D2B79F5;

            let result = value;

            result = Math.imul(
                result ^ (result >>> 15),
                result | 1
            );

            result ^= result +
                Math.imul(
                    result ^ (result >>> 7),
                    result | 61
                );

            return (
                (result ^ (result >>> 14)) >>> 0
            ) / 4294967296;
        };
    }


    /* ========================================
       DETERMINISTIC SHUFFLE

       Same seed = same order everywhere.
    ======================================== */

    function seededShuffle(items, seed) {

        const shuffled = [...items];

        const random =
            createSeededRandom(seed);

        for (
            let i = shuffled.length - 1;
            i > 0;
            i--
        ) {

            const j = Math.floor(
                random() * (i + 1)
            );

            [
                shuffled[i],
                shuffled[j]
            ] = [
                shuffled[j],
                shuffled[i]
            ];
        }

        return shuffled;
    }


    /* ========================================
       REMOVE DUPLICATE HEX VALUES

       Your database may theoretically contain
       multiple names for the same HEX value.

       Color of the Day is based on HEX values,
       so duplicates must be removed first.
    ======================================== */

    function getUniqueColors(colors) {

        const seenHexes = new Set();

        return colors.filter(color => {

            const hex =
                color.hex.trim().toUpperCase();

            if (seenHexes.has(hex)) {
                return false;
            }

            seenHexes.add(hex);

            return true;
        });
    }


    /* ========================================
       GET DAILY COLOR

       HOW IT WORKS:

       1. Remove duplicate HEX values.
       2. Put all colors into a deterministic
          shuffled cycle.
       3. Every color appears exactly once
          during that cycle.
       4. When the cycle ends, generate a new
          deterministic shuffle.

       Since your database has 540+ unique
       colors, every color is locked out for
       much longer than 365 days.

       No backend.
       No cron job.
       No localStorage required.
    ======================================== */

    function getDailyColor(colors) {

        const uniqueColors =
            getUniqueColors(colors);

        if (!uniqueColors.length) {
            return null;
        }

        const dayNumber =
            getDayNumber(today);

        const cycleNumber =
            Math.floor(
                dayNumber / uniqueColors.length
            );

        const positionInCycle =
            dayNumber % uniqueColors.length;


        /* Unique deterministic seed per cycle */

        const seed = hashString(
            `prizm-color-cycle-${cycleNumber}`
        );


        /* Deterministically shuffle colors */

        const shuffledColors =
            seededShuffle(
                uniqueColors,
                seed
            );


        return shuffledColors[
            positionInCycle
        ];
    }


    /* ========================================
       HISTORY
    ======================================== */

    const historicalColors = {

        "Tyrian Purple": `
            Tyrian Purple is one of history's most famous and expensive dyes.
            It was traditionally produced from secretions of Mediterranean
            murex sea snails, requiring enormous quantities of shells to
            create relatively small amounts of dye. Its rarity and cost made
            purple clothing strongly associated with wealth, political power,
            and eventually Roman imperial authority.
        `,

        "Ultramarine": `
            Ultramarine was historically produced from lapis lazuli, a vivid
            blue stone mined primarily in the mountains of Afghanistan. During
            the Renaissance, high-quality ultramarine could be extraordinarily
            expensive, and artists sometimes reserved it for especially
            important subjects, including the robes of the Virgin Mary.
        `,

        "Mummy Brown": `
            Mummy Brown was a historical pigment with an unusually disturbing
            origin: some versions were produced using material associated with
            imported Egyptian mummies. The pigment became known among European
            artists before eventually disappearing as supplies, ethics, and
            public attitudes changed.
        `,

        "Scheele's Green": `
            Scheele's Green was a brilliant nineteenth-century pigment made
            using copper arsenite. Its striking appearance made it popular in
            wallpapers, fabrics, and decorative objects, but its arsenic
            content made the pigment dangerous and contributed to growing
            concerns about toxic household materials.
        `,

        "Prussian Blue": `
            Prussian Blue was one of the first major modern synthetic pigments,
            discovered accidentally in Berlin in the early eighteenth century.
            Its deep, powerful blue quickly became important to European art,
            printing, and painting, and later appeared in works including
            Japanese woodblock prints.
        `,

        "International Klein Blue": `
            International Klein Blue was developed by French artist Yves Klein,
            who sought a way to preserve the intense visual effect of raw
            ultramarine pigment. The resulting color became inseparable from
            Klein's artistic identity and his famous monochrome works.
        `,

        "Periwinkle": `
            Periwinkle is a pale blue-violet hue named after the flowering
            periwinkle plant, Vinca minor. The color became increasingly
            recognizable in modern popular culture through uses in design,
            art materials, and consumer products. Its soft balance between blue
            and violet has made it a familiar choice for calm, imaginative,
            and slightly nostalgic visual palettes.
        `,

        "Cochineal": `
            Cochineal is a vivid red color historically produced from tiny
            scale insects that live on prickly pear cacti. The pigment became
            one of the world's most valuable natural dyes and was traded across
            continents for textiles, art, and decoration. Related carmine
            pigments are still used today in products including cosmetics and
            some foods.
        `,

        "Dragon's Blood": `
            Dragon's Blood takes its dramatic name from a deep red natural
            resin obtained from several different tree species. For centuries,
            it has been used in varnishes, pigments, traditional medicines,
            and ritual objects. Its unusual name and rich crimson appearance
            helped make it one of the most recognizable historical materials
            associated with red color.
        `,

        "Indian Yellow": `
            Indian Yellow was a famous historical pigment known for its warm,
            luminous golden appearance. Its precise early production history
            has become difficult to separate from legend and conflicting
            accounts, but the pigment became especially valued by artists for
            its distinctive transparent yellow tones before modern synthetic
            alternatives eventually replaced it.
        `
    };


    /* ========================================
       GENERATE COLOR STORY
    ======================================== */

    /* ========================================
   COLOR STORY HELPERS
======================================== */

function getHueDescription(hue) {

    if (
        hue < 15 ||
        hue >= 345
    ) {
        return "red";
    }


    if (hue < 45) {
        return "orange";
    }


    if (hue < 70) {
        return "golden";
    }


    if (hue < 95) {
        return "yellow-green";
    }


    if (hue < 160) {
        return "green";
    }


    if (hue < 190) {
        return "cyan";
    }


    if (hue < 250) {
        return "blue";
    }


    if (hue < 290) {
        return "violet";
    }


    if (hue < 330) {
        return "purple";
    }


    return "rose";
}


function getSaturationDescription(saturation) {

    if (saturation < 20) {
        return "very low";
    }


    if (saturation < 40) {
        return "gentle";
    }


    if (saturation < 65) {
        return "balanced";
    }


    if (saturation < 80) {
        return "strong";
    }


    return "intense";
}


function getLightnessDescription(lightness) {

    if (lightness < 20) {
        return "very deep";
    }


    if (lightness < 40) {
        return "dark";
    }


    if (lightness < 60) {
        return "balanced";
    }


    if (lightness < 80) {
        return "bright";
    }


    return "very light";
}

    /* ========================================
   GENERATE COLOR STORY
======================================== */

function generateHistory(color) {

    const exactHistory =
        historicalColors[color.name];

    if (exactHistory) {
        return exactHistory.trim();
    }


    const rgb =
        ColorEngine.hexToRgb(
            color.hex
        );


    if (!rgb) {
        return "A unique color selected from Prizm's color collection.";
    }


    const hsl =
        ColorEngine.rgbToHsl(
            rgb.r,
            rgb.g,
            rgb.b
        );


    const temperature =
        getColorTemperature(hsl);


    const character =
        getColorCharacter(hsl);


    const hueDescription =
        getHueDescription(hsl.h);


    const saturationDescription =
        getSaturationDescription(hsl.s);


    const lightnessDescription =
        getLightnessDescription(hsl.l);


    return `
        ${color.name} is a ${temperature.toLowerCase()} color with a
        ${character.toLowerCase()} personality. Its ${hueDescription}
        hue is shaped by ${saturationDescription} saturation and
        ${lightnessDescription} lightness. In Prizm, this particular
        version is represented by ${color.hex}, giving the color a precise
        digital identity while its name gives it a more human character.
    `.replace(/\s+/g, " ").trim();

}


    /* ========================================
       COPY
    ======================================== */

    async function copyText(text) {

        try {

            await navigator.clipboard.writeText(text);

        } catch {

            const textarea =
                document.createElement("textarea");

            textarea.value = text;

            document.body.appendChild(textarea);

            textarea.select();

            document.execCommand("copy");

            textarea.remove();
        }
    }


    /* ========================================
       TOAST
    ======================================== */

    let toastTimeout;


    function showToast(message) {

        colorToastText.textContent = message;

        colorToast.classList.add("show");

        clearTimeout(toastTimeout);

        toastTimeout = setTimeout(() => {

            colorToast.classList.remove("show");

        }, 2500);
    }


    /* ========================================
       SAVED COLORS
    ======================================== */

    function loadSavedColors() {

        try {

            const saved =
                JSON.parse(
                    localStorage.getItem(
                        SAVED_COLORS_KEY
                    ) || "[]"
                );

            return Array.isArray(saved)
                ? saved
                : [];

        } catch {

            return [];
        }
    }


    function saveSavedColors(colors) {

        try {

            localStorage.setItem(
                SAVED_COLORS_KEY,
                JSON.stringify(colors)
            );

            return true;

        } catch (error) {

            console.error(error);

            return false;
        }
    }

    /* ========================================
   COLOR PROFILE
======================================== */

function getColorTemperature(hsl) {

    const hue = hsl.h;

    // Reds, oranges, yellows
    if (
        hue < 70 ||
        hue >= 330
    ) {
        return "Warm";
    }

    // Greens and purple transition areas
    if (
        hue >= 70 &&
        hue < 170
    ) {
        return "Neutral";
    }

    // Blues, cyans, and blue-violets
    if (
        hue >= 170 &&
        hue < 300
    ) {
        return "Cool";
    }

    return "Neutral";
}


function getColorCharacter(hsl) {

    const { h, s, l } = hsl;

    // Very low saturation
    if (s < 15) {

        if (l < 35) {
            return "Muted & Serious";
        }

        if (l > 75) {
            return "Soft & Minimal";
        }

        return "Balanced & Neutral";
    }


    // Very dark colors
    if (l < 25) {
        return "Deep & Dramatic";
    }


    // Very light colors
    if (l > 80) {
        return "Light & Delicate";
    }


    // Highly saturated colors
    if (s > 75) {

        if (h < 70 || h >= 330) {
            return "Bold & Energetic";
        }

        if (h >= 170 && h < 300) {
            return "Vivid & Dynamic";
        }

        return "Bright & Expressive";
    }


    // Medium saturation personality
    if (h < 45 || h >= 330) {
        return "Warm & Confident";
    }

    if (h < 90) {
        return "Optimistic & Lively";
    }

    if (h < 170) {
        return "Natural & Balanced";
    }

    if (h < 250) {
        return "Calm & Focused";
    }

    if (h < 330) {
        return "Creative & Mysterious";
    }

    return "Expressive & Bold";
}


function updateColorProfile(hex) {

    const rgb =
        ColorEngine.hexToRgb(hex);

    if (!rgb) return;


    const hsl =
        ColorEngine.rgbToHsl(
            rgb.r,
            rgb.g,
            rgb.b
        );


    dailyColorRgb.textContent =
        `${rgb.r}, ${rgb.g}, ${rgb.b}`;


    dailyColorHsl.textContent =
        `${hsl.h}°, ${hsl.s}%, ${hsl.l}%`;


    dailyColorTemperature.textContent =
        getColorTemperature(hsl);


    dailyColorCharacter.textContent =
        getColorCharacter(hsl);
}

    /* ========================================
       INITIALIZE
    ======================================== */

    try {

        const colors =
            await loadColorDatabase();


        if (!colors.length) {

            throw new Error(
                "The color database is empty."
            );
        }


        const color =
            getDailyColor(colors);


        if (!color) {

            throw new Error(
                "Unable to select today's color."
            );
        }


        /* ----------------------------
   UPDATE UI
---------------------------- */

dailyColorName.textContent =
    color.name;

dailyColorHex.textContent =
    color.hex;


dailyColorSwatch.style.background =
    color.hex;
    updateColorProfile(color.hex);


colorHistory.textContent =
    generateHistory(color);


        /* ========================================
           COPY HEX
        ======================================== */

        copyHexButton.addEventListener(
            "click",
            async () => {

                await copyText(color.hex);

                showToast(
                    `${color.hex} copied to clipboard`
                );

            }
        );


        /* ========================================
           SAVE COLOR
        ======================================== */

        saveColorButton.addEventListener(
            "click",
            () => {

                const savedColors =
                    loadSavedColors();


                const alreadySaved =
                    savedColors.some(
                        saved =>
                            typeof saved.hex === "string" &&
                            saved.hex.toUpperCase() ===
                            color.hex.toUpperCase()
                    );


                if (alreadySaved) {

                    showToast(
                        "This color is already saved"
                    );

                    return;
                }


                savedColors.unshift({

                    id:
                        `${Date.now()}-${Math.random()
                            .toString(36)
                            .slice(2, 8)}`,

                    name:
                        color.name,

                    hex:
                        color.hex,

                    createdAt:
                        new Date().toISOString()

                });


                const savedSuccessfully =
                    saveSavedColors(savedColors);


                if (!savedSuccessfully) {

                    showToast(
                        "Unable to save this color"
                    );

                    return;
                }


                showToast(
                    `${color.name} saved`
                );

            }
        );


        /* ========================================
           OPEN COLOR EXPLORER
        ======================================== */

        function openExplorer() {

            window.location.href =
                `explorer.html?hex=${encodeURIComponent(
                    color.hex
                )}`;
        }


        dailyColorSwatch.addEventListener(
            "click",
            openExplorer
        );


        openExplorerButton.addEventListener(
            "click",
            openExplorer
        );


    } catch (error) {

        console.error(error);

        dailyColorName.textContent =
            "Unable to load today's color";

        dailyColorHex.textContent =
            "ERROR";

        colorHistory.textContent =
            "Prizm couldn't load the color database. " +
            "Make sure coolors_colors.json is located " +
            "in the correct data folder.";
    }

});

const dailyColorRgb =
    document.getElementById("dailyColorRgb");

const dailyColorHsl =
    document.getElementById("dailyColorHsl");

const dailyColorTemperature =
    document.getElementById("dailyColorTemperature");

const dailyColorCharacter =
    document.getElementById("dailyColorCharacter");