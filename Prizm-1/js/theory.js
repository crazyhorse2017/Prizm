
/* ========================================
   Prizm — COLOR THEORY
======================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ========================================
       BROWSER BACK SCROLL RESTORATION
    ======================================== */

    if ("scrollRestoration" in history) {
        history.scrollRestoration = "manual";
    }

    function resetPageScroll() {
        window.scrollTo(0, 0);

        requestAnimationFrame(() => {
            window.scrollTo(0, 0);
        });
    }

    window.addEventListener("pageshow", resetPageScroll);

    /* ========================================
       COLOR UTILITIES
    ======================================== */

    function hslToRgb(h, s, l) {
        h /= 360;
        s /= 100;
        l /= 100;

        let r, g, b;

        if (s === 0) {
            r = g = b = l;
        } else {
            const hueToRgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;

                if (t < 1 / 6) return p + (q - p) * 6 * t;
                if (t < 1 / 2) return q;
                if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;

                return p;
            };

            const q = l < 0.5
                ? l * (1 + s)
                : l + s - l * s;

            const p = 2 * l - q;

            r = hueToRgb(p, q, h + 1 / 3);
            g = hueToRgb(p, q, h);
            b = hueToRgb(p, q, h - 1 / 3);
        }

        return [
            Math.round(r * 255),
            Math.round(g * 255),
            Math.round(b * 255)
        ];
    }

    function rgbToHex(r, g, b) {
        return "#" + [r, g, b]
            .map(value => Math.round(value).toString(16).padStart(2, "0"))
            .join("")
            .toUpperCase();
    }

    function hslToHex(h, s, l) {
        return rgbToHex(...hslToRgb(h, s, l));
    }

    function normalizeHue(hue) {
        return ((hue % 360) + 360) % 360;
    }

    async function copyText(text) {
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            const temporary = document.createElement("textarea");

            temporary.value = text;
            temporary.style.position = "fixed";
            temporary.style.opacity = "0";

            document.body.appendChild(temporary);
            temporary.select();

            try {
                document.execCommand("copy");
            } finally {
                temporary.remove();
            }
        }
    }

    const namedColors = [
    ["Red", "#FF0000"],
    ["Crimson", "#DC143C"],
    ["Coral", "#FF7F50"],
    ["Salmon", "#FA8072"],
    ["Orange", "#FFA500"],
    ["Amber", "#FFBF00"],
    ["Gold", "#FFD700"],
    ["Yellow", "#FFFF00"],
    ["Lime", "#BFFF00"],
    ["Green", "#008000"],
    ["Emerald", "#50C878"],
    ["Mint", "#98FF98"],
    ["Teal", "#008080"],
    ["Turquoise", "#40E0D0"],
    ["Cyan", "#00FFFF"],
    ["Sky Blue", "#87CEEB"],
    ["Blue", "#0000FF"],
    ["Royal Blue", "#4169E1"],
    ["Navy", "#000080"],
    ["Periwinkle", "#CCCCFF"],
    ["Indigo", "#4B0082"],
    ["Violet", "#8F00FF"],
    ["Purple", "#800080"],
    ["Lavender", "#E6E6FA"],
    ["Magenta", "#FF00FF"],
    ["Pink", "#FFC0CB"],
    ["Hot Pink", "#FF69B4"],
    ["Rose", "#FF007F"],
    ["Brown", "#8B4513"],
    ["Chocolate", "#7B3F00"],
    ["Tan", "#D2B48C"],
    ["Beige", "#F5F5DC"],
    ["Olive", "#808000"],
    ["Maroon", "#800000"],
    ["Gray", "#808080"]
];

function getColorName(hue, saturation, lightness) {
    if (lightness <= 5) return "Black";
    if (lightness >= 97) return "White";

    if (saturation <= 8) {
        if (lightness < 35) return "Dark Gray";
        if (lightness > 75) return "Light Gray";
        return "Gray";
    }

    const hex = hslToHex(hue, saturation, lightness);

    const r = parseInt(hex.substring(1, 3), 16);
    const g = parseInt(hex.substring(3, 5), 16);
    const b = parseInt(hex.substring(5, 7), 16);

    let closestName = "Unknown";
    let smallestDistance = Infinity;

    for (const [name, colorHex] of namedColors) {
        const cr = parseInt(colorHex.substring(1, 3), 16);
        const cg = parseInt(colorHex.substring(3, 5), 16);
        const cb = parseInt(colorHex.substring(5, 7), 16);

        const meanRed = (r + cr) / 2;

        const distance =
            (2 + meanRed / 256) * Math.pow(r - cr, 2) +
            4 * Math.pow(g - cg, 2) +
            (2 + (255 - meanRed) / 256) * Math.pow(b - cb, 2);

        if (distance < smallestDistance) {
            smallestDistance = distance;
            closestName = name;
        }
    }

    if (lightness < 20) return `Very Dark ${closestName}`;
    if (lightness < 35) return `Dark ${closestName}`;
    if (lightness > 85) return `Very Light ${closestName}`;
    if (lightness > 75) return `Light ${closestName}`;

    if (saturation < 35 && lightness > 55) {
        return `Pale ${closestName}`;
    }

    if (saturation < 40) {
        return `Muted ${closestName}`;
    }

    return closestName;
}

    /* ========================================
       INTERACTIVE COLOR WHEEL
    ======================================== */

    const interactiveWheel = document.getElementById("interactiveWheel");
    const wheelIndicator = document.getElementById("wheelIndicator");

    const hueSlider = document.getElementById("hueSlider");
    const saturationSlider = document.getElementById("saturationSlider");
    const lightnessSlider = document.getElementById("lightnessSlider");

    const hueValue = document.getElementById("hueValue");
    const saturationValue = document.getElementById("saturationValue");
    const lightnessValue = document.getElementById("lightnessValue");

    const wheelColorSwatch = document.getElementById("wheelColorSwatch");
    const wheelColorName = document.getElementById("wheelColorName");
    const wheelHexDisplay = document.getElementById("wheelHexDisplay");

    const copyWheelHex = document.getElementById("copyWheelHex");

    let wheelDragging = false;

    /*
       The wheel's hue starts at the top and rotates clockwise.
       Saturation is represented by distance from the center.
    */

    function updateWheelIndicator() {
        if (!interactiveWheel || !wheelIndicator) return;

        const hue = Number(hueSlider.value);
        const saturation = Number(saturationSlider.value);

        const wheelSize = interactiveWheel.getBoundingClientRect().width;

        const center = wheelSize / 2;

        const indicatorRadius = 11;
        const maxRadius = center - indicatorRadius - 2;

        // CSS conic-gradient starts at the top.
        const angle = (hue - 90) * Math.PI / 180;

        const distance = (saturation / 100) * maxRadius;

        const x = center + Math.cos(angle) * distance;
        const y = center + Math.sin(angle) * distance;

        wheelIndicator.style.left = `${x}px`;
        wheelIndicator.style.top = `${y}px`;
    }
function updateSliderGradients() {
    const hue = Number(hueSlider.value);
    const saturation = Number(saturationSlider.value);

    const currentHue = `hsl(${hue}, 100%, 50%)`;
    const currentColor = `hsl(${hue}, ${saturation}%, 50%)`;

    hueSlider.style.setProperty(
        "--slider-gradient",
        "linear-gradient(to right, " +
        "#ff0000, #ffff00, #00ff00, #00ffff, " +
        "#0000ff, #ff00ff, #ff0000)"
    );

    saturationSlider.style.setProperty(
        "--slider-gradient",
        `linear-gradient(to right, hsl(${hue}, 0%, 50%), ${currentHue})`
    );

    lightnessSlider.style.setProperty(
        "--slider-gradient",
        `linear-gradient(to right, #000000, ${currentColor}, #ffffff)`
    );
}

    function updateWheel() {
    const hue = Number(hueSlider.value);
    const saturation = Number(saturationSlider.value);
    const lightness = Number(lightnessSlider.value);

    const hex = hslToHex(hue, saturation, lightness);

    hueValue.textContent = `${hue}°`;
    saturationValue.textContent = `${saturation}%`;
    lightnessValue.textContent = `${lightness}%`;

    wheelColorSwatch.style.background = hex;
    wheelColorName.textContent = getColorName(
    hue,
    saturation,
    lightness
);

    wheelHexDisplay.textContent = hex;

    wheelColorSwatch.title = hex;

    updateWheelIndicator();
    updateSliderGradients();
}

    /*
       Convert a pointer position into hue and saturation.
       The pointer is clamped to the circular wheel boundary.
    */

    function updateWheelFromPointer(event) {
        const rect = interactiveWheel.getBoundingClientRect();

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        let x = event.clientX - rect.left - centerX;
        let y = event.clientY - rect.top - centerY;

        const distance = Math.sqrt(x * x + y * y);

        const indicatorRadius = 11;
        const maxRadius = centerX - indicatorRadius - 2;

        // Prevent the indicator from moving outside the circle.
        if (distance > maxRadius) {
            const scale = maxRadius / distance;

            x *= scale;
            y *= scale;
        }

        const clampedDistance = Math.sqrt(x * x + y * y);

        // Convert the pointer angle into the wheel's hue.
        let angle = Math.atan2(y, x) * 180 / Math.PI;

        let hue = Math.round(normalizeHue(angle + 90));

        // Center position represents zero saturation.
        let saturation = Math.round(
            (clampedDistance / maxRadius) * 100
        );

        saturation = Math.max(0, Math.min(100, saturation));

        hueSlider.value = hue;
        saturationSlider.value = saturation;

        updateWheel();
    }

    interactiveWheel.addEventListener("pointerdown", event => {
        if (event.button !== undefined && event.button !== 0) return;

        wheelDragging = true;

        interactiveWheel.classList.add("is-dragging");

        interactiveWheel.setPointerCapture(event.pointerId);

        updateWheelFromPointer(event);
    });

    interactiveWheel.addEventListener("pointermove", event => {
        if (!wheelDragging) return;

        updateWheelFromPointer(event);
    });

    function stopWheelDragging() {
        if (!wheelDragging) return;

        wheelDragging = false;

        interactiveWheel.classList.remove("is-dragging");
    }

    interactiveWheel.addEventListener("pointerup", stopWheelDragging);
    interactiveWheel.addEventListener("pointercancel", stopWheelDragging);
    interactiveWheel.addEventListener("lostpointercapture", stopWheelDragging);

    // Keyboard support for the wheel indicator.
    interactiveWheel.addEventListener("keydown", event => {
        const hue = Number(hueSlider.value);
        const saturation = Number(saturationSlider.value);

        const hueStep = event.shiftKey ? 15 : 1;
        const saturationStep = event.shiftKey ? 10 : 1;

        switch (event.key) {
            case "ArrowRight":
                hueSlider.value = normalizeHue(hue + hueStep);
                break;

            case "ArrowLeft":
                hueSlider.value = normalizeHue(hue - hueStep);
                break;

            case "ArrowUp":
                saturationSlider.value = Math.min(100, saturation + saturationStep);
                break;

            case "ArrowDown":
                saturationSlider.value = Math.max(0, saturation - saturationStep);
                break;

            default:
                return;
        }

        event.preventDefault();
        updateWheel();
    });

    [hueSlider, saturationSlider, lightnessSlider]
        .forEach(slider => {
            slider.addEventListener("input", updateWheel);
        });

    copyWheelHex.addEventListener("click", async () => {
        await copyText(wheelHexDisplay.textContent);

        const icon = copyWheelHex.querySelector("i");

        icon.className = "fa-solid fa-check";

        setTimeout(() => {
            icon.className = "fa-solid fa-copy";
        }, 1200);
    });

    // Keep the indicator positioned correctly after resizing.
    window.addEventListener("resize", updateWheelIndicator);

    updateWheel();

    /* ========================================
       INTERACTIVE COLOR HARMONIES
    ======================================== */

    const harmonySelector = document.getElementById("harmonySelector");
    const harmonySwatches = document.getElementById("harmonySwatches");
    const harmonyTitle = document.getElementById("harmonyTitle");
    const harmonyDescription = document.getElementById("harmonyDescription");

    const harmonyHue = document.getElementById("harmonyHue");
    const harmonyHueValue = document.getElementById("harmonyHueValue");
    const copyHarmony = document.getElementById("copyHarmony");

    let activeHarmony = "complementary";
    let currentHarmonyColors = [];

    const harmonyData = {
        complementary: {
            title: "Complementary",
            description:
                "Two hues positioned opposite each other on the color wheel. Their contrast creates visual energy and helps important elements stand out.",
            offsets: [0, 180]
        },

        analogous: {
            title: "Analogous",
            description:
                "Neighboring hues that share visual qualities. This arrangement creates a cohesive palette with smooth transitions between colors.",
            offsets: [-30, 0, 30]
        },

        triadic: {
            title: "Triadic",
            description:
                "Three hues evenly spaced around the color wheel. This creates variety while keeping a balanced and structured relationship.",
            offsets: [0, 120, 240]
        },

        split: {
            title: "Split-Complementary",
            description:
                "One base hue paired with the two hues beside its complement. It provides strong contrast with more flexibility than a direct complementary pairing.",
            offsets: [0, 150, 210]
        },

        tetradic: {
            title: "Tetradic",
            description:
                "Four hues arranged as two complementary pairs. It offers a wide range of possibilities but benefits from a clearly chosen dominant color.",
            offsets: [0, 90, 180, 270]
        }
    };

    function renderHarmony() {
        const baseHue = Number(harmonyHue.value);
        const harmony = harmonyData[activeHarmony];

        currentHarmonyColors = harmony.offsets.map(offset =>
            hslToHex(normalizeHue(baseHue + offset), 65, 55)
        );

        harmonyTitle.textContent = harmony.title;
        harmonyDescription.textContent = harmony.description;
        harmonyHueValue.textContent = `${baseHue}°`;

        harmonySwatches.innerHTML = "";

        currentHarmonyColors.forEach(color => {
            const swatch = document.createElement("div");

            swatch.className = "harmony-swatch";
            swatch.style.background = color;
            swatch.title = `Copy ${color}`;
            swatch.setAttribute("role", "button");
            swatch.setAttribute("tabindex", "0");
            swatch.setAttribute("aria-label", `Copy color ${color}`);

            const label = document.createElement("span");
            label.textContent = color;

            swatch.appendChild(label);

            async function copySwatchColor() {
                await copyText(color);

                label.textContent = "Copied!";

                setTimeout(() => {
                    label.textContent = color;
                }, 1000);
            }

            swatch.addEventListener("click", copySwatchColor);

            swatch.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    copySwatchColor();
                }
            });

            harmonySwatches.appendChild(swatch);
        });
    }

    harmonySelector.addEventListener("click", event => {
        const button = event.target.closest("[data-harmony]");

        if (!button) return;

        activeHarmony = button.dataset.harmony;

        harmonySelector.querySelectorAll(".harmony-option")
            .forEach(option => {
                option.classList.remove("active");
                option.setAttribute("aria-pressed", "false");
            });

        button.classList.add("active");
        button.setAttribute("aria-pressed", "true");

        renderHarmony();
    });

    harmonyHue.addEventListener("input", renderHarmony);

    copyHarmony.addEventListener("click", async () => {
        await copyText(currentHarmonyColors.join(", "));

        const original = copyHarmony.innerHTML;

        copyHarmony.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';

        setTimeout(() => {
            copyHarmony.innerHTML = original;
        }, 1200);
    });

    renderHarmony();

    /* ========================================
       COLOR THEORY QUIZ
    ======================================== */

    const questions = [
        {
            question: "Which color relationship uses two hues positioned opposite each other on the color wheel?",
            options: [
                "Analogous",
                "Complementary",
                "Triadic",
                "Tetradic"
            ],
            answer: 1,
            explanation: "Complementary colors sit opposite each other on the color wheel, creating a strong contrast."
        },
        {
            question: "What does saturation describe?",
            options: [
                "How warm a color is",
                "How bright a screen is",
                "How intense or muted a color appears",
                "How much black a color contains"
            ],
            answer: 2,
            explanation: "Saturation describes the intensity of a color. Highly saturated colors appear vivid, while less saturated colors appear muted."
        },
        {
            question: "Which color relationship uses neighboring hues on the color wheel?",
            options: [
                "Analogous",
                "Complementary",
                "Split-Complementary",
                "Triadic"
            ],
            answer: 0,
            explanation: "Analogous colors sit next to each other on the color wheel and often create cohesive combinations."
        },
        {
            question: "In the traditional RYB color model, what do red and yellow create when mixed?",
            options: [
                "Green",
                "Violet",
                "Blue",
                "Orange"
            ],
            answer: 3,
            explanation: "In the traditional RYB model, red and yellow combine to create orange."
        },
        {
            question: "What is the minimum WCAG AA contrast ratio for normal-sized text?",
            options: [
                "2:1",
                "3:1",
                "4.5:1",
                "7:1"
            ],
            answer: 2,
            explanation: "WCAG AA requires at least 4.5:1 contrast for normal text. Large text has a lower requirement of 3:1."
        }
    ];

    const quizProgress = document.getElementById("quizProgress");
    const quizScore = document.getElementById("quizScore");
    const quizProgressFill = document.getElementById("quizProgressFill");

    const quizQuestion = document.getElementById("quizQuestion");
    const quizOptions = document.getElementById("quizOptions");
    const quizFeedback = document.getElementById("quizFeedback");
    const quizNext = document.getElementById("quizNext");

    const quizContent = document.getElementById("quizContent");
    const quizComplete = document.getElementById("quizComplete");
    const quizFinalScore = document.getElementById("quizFinalScore");
    const restartQuiz = document.getElementById("restartQuiz");

    let currentQuestion = 0;
    let score = 0;
    let selectedAnswer = null;
    let answered = false;

    function renderQuestion() {
        const question = questions[currentQuestion];

        selectedAnswer = null;
        answered = false;

        quizProgress.textContent =
            `QUESTION ${currentQuestion + 1} OF ${questions.length}`;

        quizScore.textContent = `${score} CORRECT`;

        quizProgressFill.style.width =
            `${(currentQuestion / questions.length) * 100}%`;

        quizQuestion.textContent = question.question;
        quizFeedback.textContent = "";
        quizFeedback.className = "quiz-feedback";

        quizNext.disabled = true;
        quizNext.textContent = "Check Answer";

        quizOptions.innerHTML = "";

        question.options.forEach((option, index) => {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "quiz-option";
            button.textContent = option;

            button.addEventListener("click", () => {
                if (answered) return;

                selectedAnswer = index;

                quizOptions.querySelectorAll(".quiz-option")
                    .forEach(item => item.classList.remove("selected"));

                button.classList.add("selected");
                quizNext.disabled = false;
            });

            quizOptions.appendChild(button);
        });
    }

    function checkAnswer() {
        if (selectedAnswer === null || answered) return;

        answered = true;

        const question = questions[currentQuestion];
        const options = quizOptions.querySelectorAll(".quiz-option");

        const isCorrect = selectedAnswer === question.answer;

        if (isCorrect) {
            score++;

            quizFeedback.textContent =
                `Correct! ${question.explanation}`;

            quizFeedback.classList.add("correct");
        } else {
            quizFeedback.textContent =
                `Not quite. The correct answer is "${question.options[question.answer]}". ${question.explanation}`;

            quizFeedback.classList.add("incorrect");
        }

        options.forEach((option, index) => {
            option.disabled = true;

            if (index === question.answer) {
                option.classList.add("correct");
            } else if (index === selectedAnswer) {
                option.classList.add("incorrect");
            }
        });

        quizScore.textContent = `${score} CORRECT`;

        quizNext.textContent =
            currentQuestion === questions.length - 1
                ? "See Results"
                : "Next Question";
    }

    function nextQuestion() {
        if (!answered) {
            checkAnswer();
            return;
        }

        currentQuestion++;

        if (currentQuestion >= questions.length) {
            showResults();
            return;
        }

        renderQuestion();
    }

    function showResults() {
        quizContent.hidden = true;
        quizComplete.hidden = false;

        quizProgressFill.style.width = "100%";
        quizProgress.textContent = "CHALLENGE COMPLETE";
        quizScore.textContent = `${score} / ${questions.length}`;

        let message;

        if (score === questions.length) {
            message = "Perfect score! You've mastered these color theory basics.";
        } else if (score >= 3) {
            message = "Nice work! You've got a good understanding of the fundamentals.";
        } else {
            message = "Good start! Review the lessons and give it another try.";
        }

        quizFinalScore.textContent =
            `You answered ${score} out of ${questions.length} questions correctly. ${message}`;
    }

    function resetQuiz() {
        currentQuestion = 0;
        score = 0;

        quizComplete.hidden = true;
        quizContent.hidden = false;

        renderQuestion();
    }

    quizNext.addEventListener("click", nextQuestion);
    restartQuiz.addEventListener("click", resetQuiz);

    renderQuestion();

});
