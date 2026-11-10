/* =========================================
   Prizm — COLOR ENGINE
   Core color conversion and analysis
========================================= */

const ColorEngine = (() => {

    /* =========================================
       BASIC CONVERSIONS
    ========================================= */

    // HEX → RGB
    function hexToRgb(hex) {
        hex = hex.replace("#", "").trim();

        if (/^[0-9a-fA-F]{3}$/.test(hex)) {
            hex = hex
                .split("")
                .map(char => char + char)
                .join("");
        }

        if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
            return null;
        }

        return {
            r: parseInt(hex.substring(0, 2), 16),
            g: parseInt(hex.substring(2, 4), 16),
            b: parseInt(hex.substring(4, 6), 16)
        };
    }


    // RGB → HEX
    function rgbToHex(r, g, b) {

        const clamp = value =>
            Math.max(0, Math.min(255, Math.round(value)));

        const toHex = value =>
            clamp(value).toString(16).padStart(2, "0");

        return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
    }


    // RGB → HSL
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

            const d = max - min;

            s = l > 0.5
                ? d / (2 - max - min)
                : d / (max + min);

            switch (max) {

                case r:
                    h = (g - b) / d + (g < b ? 6 : 0);
                    break;

                case g:
                    h = (b - r) / d + 2;
                    break;

                case b:
                    h = (r - g) / d + 4;
                    break;
            }

            h /= 6;
        }

        return {
            h: Math.round(h * 360) % 360,
            s: Math.round(s * 100),
            l: Math.round(l * 100)
        };
    }


    // HSL → RGB
    function hslToRgb(h, s, l) {

        h = ((h % 360) + 360) % 360 / 360;
        s /= 100;
        l /= 100;

        let r;
        let g;
        let b;

        if (s === 0) {

            r = g = b = l;

        } else {

            const q = l < 0.5
                ? l * (1 + s)
                : l + s - l * s;

            const p = 2 * l - q;

            function hueToRgb(p, q, t) {

                if (t < 0) t += 1;
                if (t > 1) t -= 1;

                if (t < 1 / 6) {
                    return p + (q - p) * 6 * t;
                }

                if (t < 1 / 2) {
                    return q;
                }

                if (t < 2 / 3) {
                    return p + (q - p) *
                        (2 / 3 - t) * 6;
                }

                return p;
            }

            r = hueToRgb(p, q, h + 1 / 3);
            g = hueToRgb(p, q, h);
            b = hueToRgb(p, q, h - 1 / 3);
        }

        return {
            r: Math.round(r * 255),
            g: Math.round(g * 255),
            b: Math.round(b * 255)
        };
    }


    /* =========================================
       RGB → CMYK
    ========================================= */

    function rgbToCmyk(r, g, b) {

        r /= 255;
        g /= 255;
        b /= 255;

        const k = 1 - Math.max(r, g, b);

        if (k === 1) {
            return {
                c: 0,
                m: 0,
                y: 0,
                k: 100
            };
        }

        const c = (1 - r - k) / (1 - k);
        const m = (1 - g - k) / (1 - k);
        const y = (1 - b - k) / (1 - k);

        return {
            c: Math.round(c * 100),
            m: Math.round(m * 100),
            y: Math.round(y * 100),
            k: Math.round(k * 100)
        };
    }


    /* =========================================
       RGB → XYZ
       D65 Illuminant
    ========================================= */

    function rgbToXyz(r, g, b) {

        r /= 255;
        g /= 255;
        b /= 255;

        r = r > 0.04045
            ? Math.pow((r + 0.055) / 1.055, 2.4)
            : r / 12.92;

        g = g > 0.04045
            ? Math.pow((g + 0.055) / 1.055, 2.4)
            : g / 12.92;

        b = b > 0.04045
            ? Math.pow((b + 0.055) / 1.055, 2.4)
            : b / 12.92;

        r *= 100;
        g *= 100;
        b *= 100;

        return {
            x: r * 0.4124 +
               g * 0.3576 +
               b * 0.1805,

            y: r * 0.2126 +
               g * 0.7152 +
               b * 0.0722,

            z: r * 0.0193 +
               g * 0.1192 +
               b * 0.9505
        };
    }


    /* =========================================
       XYZ → LAB
       D65 Reference White
    ========================================= */

    function xyzToLab(x, y, z) {

        const refX = 95.047;
        const refY = 100.000;
        const refZ = 108.883;

        x /= refX;
        y /= refY;
        z /= refZ;

        x = x > 0.008856
            ? Math.cbrt(x)
            : (7.787 * x) + (16 / 116);

        y = y > 0.008856
            ? Math.cbrt(y)
            : (7.787 * y) + (16 / 116);

        z = z > 0.008856
            ? Math.cbrt(z)
            : (7.787 * z) + (16 / 116);

        return {
            l: (116 * y) - 16,
            a: 500 * (x - y),
            b: 200 * (y - z)
        };
    }


    // RGB → LAB
    function rgbToLab(r, g, b) {

        const xyz = rgbToXyz(r, g, b);

        return xyzToLab(
            xyz.x,
            xyz.y,
            xyz.z
        );
    }


    /* =========================================
       LAB → LCH
    ========================================= */

    function labToLch(l, a, b) {

        const c = Math.sqrt(
            a * a +
            b * b
        );

        let h = Math.atan2(b, a) *
            (180 / Math.PI);

        if (h < 0) {
            h += 360;
        }

        return {
            l,
            c,
            h
        };
    }


    // RGB → LCH
    function rgbToLch(r, g, b) {

        const lab = rgbToLab(r, g, b);

        return labToLch(
            lab.l,
            lab.a,
            lab.b
        );
    }


    /* =========================================
       RGB → LUV
       D65
    ========================================= */

    function rgbToLuv(r, g, b) {

        const xyz = rgbToXyz(r, g, b);

        const X = xyz.x;
        const Y = xyz.y;
        const Z = xyz.z;

        const refX = 95.047;
        const refY = 100.000;
        const refZ = 108.883;

        const denominator =
            X + (15 * Y) + (3 * Z);

        const refDenominator =
            refX +
            (15 * refY) +
            (3 * refZ);

        if (denominator === 0) {
            return {
                l: 0,
                u: 0,
                v: 0
            };
        }

        const uPrime =
            (4 * X) / denominator;

        const vPrime =
            (9 * Y) / denominator;

        const refU =
            (4 * refX) /
            refDenominator;

        const refV =
            (9 * refY) /
            refDenominator;

        const yr = Y / refY;

        const l = yr > 0.008856
            ? (116 * Math.cbrt(yr)) - 16
            : 903.3 * yr;

        if (l === 0) {
            return {
                l: 0,
                u: 0,
                v: 0
            };
        }

        return {
            l,
            u: 13 * l * (uPrime - refU),
            v: 13 * l * (vPrime - refV)
        };
    }


    /* =========================================
       RGB → HWB
    ========================================= */

    function rgbToHwb(r, g, b) {

        const hsl = rgbToHsl(r, g, b);

        const whiteness =
            Math.min(r, g, b) / 255;

        const blackness =
            1 - (Math.max(r, g, b) / 255);

        return {
            h: hsl.h,
            w: Math.round(whiteness * 100),
            b: Math.round(blackness * 100)
        };
    }


    /* =========================================
       COLOR HARMONIES
    ========================================= */

    function normalizeHue(h) {
        return ((h % 360) + 360) % 360;
    }


    function complementary(hsl) {

        return [
            { ...hsl },
            {
                ...hsl,
                h: normalizeHue(hsl.h + 180)
            }
        ];
    }


    function analogous(hsl) {

        return [
            {
                ...hsl,
                h: normalizeHue(hsl.h - 30)
            },

            { ...hsl },

            {
                ...hsl,
                h: normalizeHue(hsl.h + 30)
            }
        ];
    }


    function splitComplementary(hsl) {

        return [
            { ...hsl },

            {
                ...hsl,
                h: normalizeHue(hsl.h + 150)
            },

            {
                ...hsl,
                h: normalizeHue(hsl.h + 210)
            }
        ];
    }


    function triadic(hsl) {

        return [
            { ...hsl },

            {
                ...hsl,
                h: normalizeHue(hsl.h + 120)
            },

            {
                ...hsl,
                h: normalizeHue(hsl.h + 240)
            }
        ];
    }


    function tetradic(hsl) {

        return [
            { ...hsl },

            {
                ...hsl,
                h: normalizeHue(hsl.h + 90)
            },

            {
                ...hsl,
                h: normalizeHue(hsl.h + 180)
            },

            {
                ...hsl,
                h: normalizeHue(hsl.h + 270)
            }
        ];
    }


    function square(hsl) {

        return tetradic(hsl);
    }


    /* =========================================
       TINTS & SHADES
    ========================================= */

    function tintsAndShades(hsl) {

        const lightness =
            [10, 20, 30, 40, 50, 60, 70, 80, 90];

        return lightness.map(l => ({
            ...hsl,
            l
        }));
    }


    /* =========================================
       ACCESSIBILITY
    ========================================= */

    function luminance(rgb) {

        const channels = [
            rgb.r,
            rgb.g,
            rgb.b
        ].map(value => {

            value /= 255;

            return value <= 0.04045
                ? value / 12.92
                : Math.pow(
                    (value + 0.055) / 1.055,
                    2.4
                );
        });

        return (
            0.2126 * channels[0] +
            0.7152 * channels[1] +
            0.0722 * channels[2]
        );
    }


    function contrastRatio(color1, color2) {

        const l1 = luminance(color1);
        const l2 = luminance(color2);

        const lighter =
            Math.max(l1, l2);

        const darker =
            Math.min(l1, l2);

        return (
            lighter + 0.05
        ) / (
            darker + 0.05
        );
    }


    function getContrastRating(ratio) {

        if (ratio >= 7) {
            return "Excellent";
        }

        if (ratio >= 4.5) {
            return "Good";
        }

        if (ratio >= 3) {
            return "Limited";
        }

        return "Poor";
    }


    function getWcagLevel(ratio) {

        return {
            aaNormal: ratio >= 4.5,
            aaLarge: ratio >= 3,
            aaaNormal: ratio >= 7,
            aaaLarge: ratio >= 4.5
        };
    }


    /* =========================================
       SIMILAR COLORS
       LAB COLOR DISTANCE
    ========================================= */

    function colorDistance(hex1, hex2) {

        const rgb1 = hexToRgb(hex1);
        const rgb2 = hexToRgb(hex2);

        if (!rgb1 || !rgb2) {
            return Infinity;
        }

        const lab1 = rgbToLab(
            rgb1.r,
            rgb1.g,
            rgb1.b
        );

        const lab2 = rgbToLab(
            rgb2.r,
            rgb2.g,
            rgb2.b
        );

        return Math.sqrt(
            Math.pow(lab1.l - lab2.l, 2) +
            Math.pow(lab1.a - lab2.a, 2) +
            Math.pow(lab1.b - lab2.b, 2)
        );
    }


    /* =========================================
       FORMAT HELPERS
    ========================================= */

    function round(value, decimals = 1) {

        const factor =
            Math.pow(10, decimals);

        return Math.round(
            value * factor
        ) / factor;
    }


    function getAllConversions(hex) {

        const rgb = hexToRgb(hex);

        if (!rgb) return null;

        const normalizedHex =
            rgbToHex(
                rgb.r,
                rgb.g,
                rgb.b
            );

        const hsl =
            rgbToHsl(
                rgb.r,
                rgb.g,
                rgb.b
            );

        const cmyk =
            rgbToCmyk(
                rgb.r,
                rgb.g,
                rgb.b
            );

        const xyz =
            rgbToXyz(
                rgb.r,
                rgb.g,
                rgb.b
            );

        const lab =
            rgbToLab(
                rgb.r,
                rgb.g,
                rgb.b
            );

        const lch =
            rgbToLch(
                rgb.r,
                rgb.g,
                rgb.b
            );

        const luv =
            rgbToLuv(
                rgb.r,
                rgb.g,
                rgb.b
            );

        const hwb =
            rgbToHwb(
                rgb.r,
                rgb.g,
                rgb.b
            );

        return {

            hex: normalizedHex,

            rgb,

            hsl,

            cmyk,

            xyz,

            lab,

            lch,

            luv,

            hwb

        };
    }


    /* =========================================
       PUBLIC API
    ========================================= */

    return {

        hexToRgb,
        rgbToHex,

        rgbToHsl,
        hslToRgb,

        rgbToCmyk,

        rgbToXyz,
        xyzToLab,

        rgbToLab,

        labToLch,
        rgbToLch,

        rgbToLuv,

        rgbToHwb,

        complementary,
        analogous,
        splitComplementary,
        triadic,
        tetradic,
        square,

        tintsAndShades,

        luminance,
        contrastRatio,
        getContrastRating,
        getWcagLevel,

        colorDistance,

        round,

        getAllConversions
    };

})();