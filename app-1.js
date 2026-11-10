document.addEventListener('DOMContentLoaded', () => {
    const savedAccent = localStorage.getItem('dashboard-accent-color');
    if (savedAccent) {
        document.documentElement.style.setProperty('--accent', savedAccent);
    }

    const contentArea = document.querySelector('td[width="80%"]');
    const pickerContainer = document.createElement('div');
    if (contentArea && document.getElementById('theme-picker-marker')) {
        pickerContainer.className = 'theme-picker-container';
        pickerContainer.style.marginTop = '25px';
        pickerContainer.style.display = 'flex';
        pickerContainer.style.gap = '12px';
        const colorOptions = [
            { name: 'Gold', value: '#E0AF68' },
            { name: 'Purple', value: '#8B75C9' },
            { name: 'Coral', value: '#E58B72' },
            { name: 'Green', value: '#65BFA5' },
            { name: 'Blue', value: '#75A9D6' }
        ];
        colorOptions.forEach(color => {
            const button = document.createElement('button');
            button.title = `Switch accent to ${color.name}`;
            button.style.width = '35px';
            button.style.height = '35px';
            button.style.borderRadius = '50%';
            button.style.border = '2px solid var(--border)';
            button.style.backgroundColor = color.value;
            button.style.cursor = 'pointer';
            button.style.transition = 'transform 0.1s ease';
            button.addEventListener('mouseenter', () => button.style.transform = 'scale(1.15)');
            button.addEventListener('mouseleave', () => button.style.transform = 'scale(1)');
            button.addEventListener('click', () => {
                document.documentElement.style.setProperty('--accent', color.value);
                localStorage.setItem('dashboard-accent-color', color.value);
            });
            pickerContainer.appendChild(button);
        });
        const label = document.createElement('p');
        label.innerText = 'Choose Interface Accent Palette:';
        label.style.marginTop = '20px';
        label.style.padding = '0';
        label.style.border = 'none';
        label.style.backgroundColor = 'transparent';
        contentArea.appendChild(label);
        contentArea.appendChild(pickerContainer);
    }

    const rSlider = document.getElementById('slider-red');
    const gSlider = document.getElementById('slider-green');
    const bSlider = document.getElementById('slider-blue');
    const rVal = document.getElementById('val-red');
    const gVal = document.getElementById('val-green');
    const bVal = document.getElementById('val-blue');
    const preview = document.getElementById('color-preview');
    const hexTxt = document.getElementById('hex-string');
    const rgbTxt = document.getElementById('rgb-string');
    const wrapper = document.getElementById('presets-wrapper');

    if (rSlider && gSlider && bSlider) {
        function updateMixer(r, g, b) {
            r = Math.max(0, Math.min(255, parseInt(r) || 0));
            g = Math.max(0, Math.min(255, parseInt(g) || 0));
            b = Math.max(0, Math.min(255, parseInt(b) || 0));
            rSlider.value = r;
            gSlider.value = g;
            bSlider.value = b;
            if (rVal) rVal.innerText = r;
            if (gVal) gVal.innerText = g;
            if (bVal) bVal.innerText = b;
            const hex = "#" + [r, g, b].map(x => {
                const hexStr = x.toString(16).toUpperCase();
                return hexStr.length === 1 ? "0" + hexStr : hexStr;
            }).join("");
            if (preview) preview.style.backgroundColor = hex;
            if (hexTxt) hexTxt.innerText = hex;
            if (rgbTxt) rgbTxt.innerText = `rgb(${r}, ${g}, ${b})`;
        }

        function handleSliderInput() {
            updateMixer(rSlider.value, gSlider.value, bSlider.value);
        }

        rSlider.addEventListener('input', handleSliderInput);
        gSlider.addEventListener('input', handleSliderInput);
        bSlider.addEventListener('input', handleSliderInput);

        const urlParams = new URLSearchParams(window.location.search);
        const presetData = urlParams.get('presets');

        if (presetData) {
            const colors = presetData.split(',');
            colors.forEach(color => {
                const hex = color.trim();
                if (!hex) return;
                const btn = document.createElement('div');
                btn.className = 'preset-btn';
                btn.style.backgroundColor = hex;
                btn.style.border = '1px solid var(--border)';
                btn.style.padding = '10px';
                btn.style.borderRadius = '6px';
                btn.style.cursor = 'pointer';
                const cleanHex = hex.replace('#', '');
                const r = parseInt(cleanHex.substring(0,2), 16) || 0;
                const g = parseInt(cleanHex.substring(2,4), 16) || 0;
                const b = parseInt(cleanHex.substring(4,6), 16) || 0;
                const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
                btn.style.color = (yiq >= 128) ? '#000' : '#fff';
                btn.innerText = hex;
                btn.addEventListener('click', () => {
                    updateMixer(r, g, b);
                });
                if (wrapper) wrapper.appendChild(btn);
            });
            if (colors.length > 0) {
                const firstColor = colors[0].trim().replace('#', '');
                updateMixer(
                    parseInt(firstColor.substring(0,2), 16) || 0,
                    parseInt(firstColor.substring(2,4), 16) || 0,
                    parseInt(firstColor.substring(4,6), 16) || 0
                );
            }
        } else {
            updateMixer(34, 197, 94);
        }
    }
});

let currentQuestionIndex = 1;
const totalQuestions = 7;
let selectedIndex = null;
let isAnswerChecked = false;
let totalCorrectScore = 0;

window.checkOrNext = function() {
    const currentBox = document.getElementById(`q${currentQuestionIndex}`);
    const feedback = document.getElementById('quiz-feedback');
    const actionBtn = document.getElementById('btn-quiz-action');
    if (!currentBox || !feedback || !actionBtn) return;
    const correctAnswer = parseInt(currentBox.getAttribute('data-correct'));
    const items = currentBox.querySelectorAll('.option-item');
    if (!isAnswerChecked) {
        if (selectedIndex === null) {
            alert('Please select an option first.');
            return;
        }
        isAnswerChecked = true;
        if (selectedIndex === correctAnswer) {
            items[selectedIndex].classList.remove('selected');
            items[selectedIndex].classList.add('correct-highlight');
            feedback.innerText = "✨ Correct! Excellent interpretation of the color matrix mechanics.";
            feedback.className = "feedback-box success";
            totalCorrectScore++;
        } else {
            items[selectedIndex].classList.remove('selected');
            items[selectedIndex].classList.add('incorrect-highlight');
            if(items[correctAnswer]) {
                items[correctAnswer].classList.add('correct-highlight');
            }
            feedback.innerText = "❌ Incorrect. Re-examine the textbook chapter theory specifications.";
            feedback.className = "feedback-box danger";
        }
        actionBtn.innerText = currentQuestionIndex === totalQuestions ? "Review Final Results" : "Next Question";
    } else {
        if (currentQuestionIndex < totalQuestions) {
            currentBox.classList.remove('active');
            currentQuestionIndex++;
            const nextBox = document.getElementById(`q${currentQuestionIndex}`);
            if(nextBox) nextBox.classList.add('active');
            selectedIndex = null;
            isAnswerChecked = false;
            feedback.className = "feedback-box";
            actionBtn.innerText = "Check Answer";
            const progress = document.getElementById('quiz-progress');
            if(progress) progress.innerText = `Question ${currentQuestionIndex} of ${totalQuestions}`;
        } else {
            const progress = document.getElementById('quiz-progress');
            if(progress) progress.innerText = "Evaluation Completed";
            currentBox.innerHTML = `<h3>Challenge Results Summary</h3><p style='color:var(--text-secondary); line-height:1.6; margin-top:15px;'>You accurately answered <strong>${totalCorrectScore} out of ${totalQuestions}</strong> statements correctly. Keep practicing your geometric color calculations!</p>`;
            feedback.style.display = 'none';
            actionBtn.style.display = 'none';
        }
    }
};

document.addEventListener('click', (event) => {
    const optionItem = event.target.closest('.option-item');
    if (!optionItem || isAnswerChecked) return;
    const currentBox = document.getElementById(`q${currentQuestionIndex}`);
    if (!currentBox) return;
    const items = currentBox.querySelectorAll('.option-item');
    if (!Array.from(items).includes(optionItem)) return;
    items.forEach(item => item.classList.remove('selected'));
    optionItem.classList.add('selected');
    selectedIndex = Array.from(items).indexOf(optionItem);
});