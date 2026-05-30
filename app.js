// App State
let currentInput = '0';
let previousInput = '';
let operator = '';
let isNewCalculation = false;
let history = [];
try {
    const savedHistory = localStorage.getItem('calc_history');
    if (savedHistory) {
        history = JSON.parse(savedHistory);
    }
} catch (e) {
    console.warn('LocalStorage is blocked or unavailable:', e);
}

// DOM Elements
const displayEl = document.getElementById('display');
const expressionEl = document.getElementById('expression');
const historyDrawerEl = document.getElementById('history-drawer');
const historyToggleBtn = document.getElementById('history-toggle');
const historyCloseBtn = document.getElementById('history-close');
const historyListEl = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history');
const buttons = document.querySelectorAll('.btn');

// Web Audio API for Premium UI Sound Synthesizer
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playSound(type) {
    try {
        initAudio();
        if (!audioCtx) return;
        
        // Resume context if suspended (browser security autoplay policies)
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        const now = audioCtx.currentTime;
        
        if (type === 'click') {
            osc.frequency.setValueAtTime(800, now);
            osc.frequency.exponentialRampToValueAtTime(100, now + 0.04);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
            osc.start(now);
            osc.stop(now + 0.04);
        } else if (type === 'operator') {
            osc.frequency.setValueAtTime(1000, now);
            osc.frequency.exponentialRampToValueAtTime(300, now + 0.06);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
            osc.start(now);
            osc.stop(now + 0.06);
        } else if (type === 'equals') {
            // High double success chime
            osc.frequency.setValueAtTime(900, now);
            osc.frequency.setValueAtTime(1200, now + 0.06);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
        } else if (type === 'clear') {
            // Descending sweep
            osc.frequency.setValueAtTime(600, now);
            osc.frequency.exponentialRampToValueAtTime(150, now + 0.15);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
        }
    } catch (e) {
        console.warn('Audio feedback failed to play:', e);
    }
}

// Render Screen Displays
function updateDisplay() {
    // Format large numbers with commas if they don't contain decimal/operators
    if (!isNaN(currentInput) && currentInput !== '' && !currentInput.includes('.') && currentInput.length < 15) {
        displayEl.innerText = Number(currentInput).toLocaleString('en-US');
    } else {
        displayEl.innerText = currentInput;
    }
    
    // Auto-scroll screen display to the right if numbers are too long
    displayEl.scrollLeft = displayEl.scrollWidth;
}

// Append Number to Display
function appendNumber(num) {
    playSound('click');
    if (isNewCalculation) {
        currentInput = num;
        isNewCalculation = false;
    } else {
        if (currentInput === '0') {
            currentInput = num;
        } else {
            currentInput += num;
        }
    }
    updateDisplay();
}

// Select Operator
function selectOperator(opName) {
    playSound('operator');
    
    // Convert mathematical symbol representation
    let opSymbol = opName;
    if (opName === 'divide') opSymbol = '/';
    else if (opName === 'multiply') opSymbol = '*';
    else if (opName === 'subtract') opSymbol = '-';
    else if (opName === 'add') opSymbol = '+';

    if (operator && !isNewCalculation) {
        calculateResult();
    }
    
    previousInput = currentInput;
    operator = opSymbol;
    expressionEl.innerText = `${previousInput} ${opNameSymbol(opSymbol)}`;
    currentInput = '0';
    isNewCalculation = false;
    updateDisplay();
}

function opNameSymbol(symbol) {
    if (symbol === '/') return '÷';
    if (symbol === '*') return '×';
    return symbol;
}

// Perform math calculation
function calculateResult() {
    if (!operator) return;
    
    const prev = parseFloat(previousInput);
    const current = parseFloat(currentInput);
    
    if (isNaN(prev) || isNaN(current)) return;
    
    let result = 0;
    switch (operator) {
        case '+': result = prev + current; break;
        case '-': result = prev - current; break;
        case '*': result = prev * current; break;
        case '/': 
            if (current === 0) {
                currentInput = 'Error';
                updateDisplay();
                playSound('clear');
                return;
            }
            result = prev / current; 
            break;
        default: return;
    }
    
    // Formatting float results to avoid IEEE floating point errors
    const roundedResult = parseFloat(result.toFixed(8)).toString();
    
    const fullExpr = `${previousInput} ${opNameSymbol(operator)} ${currentInput} =`;
    expressionEl.innerText = fullExpr;
    
    // Save to history
    saveHistoryItem(fullExpr, roundedResult);
    
    currentInput = roundedResult;
    operator = '';
    previousInput = '';
    isNewCalculation = true;
    
    playSound('equals');
    updateDisplay();
}

// Backspace one char
function performBackspace() {
    playSound('click');
    if (currentInput.length > 1) {
        currentInput = currentInput.slice(0, -1);
    } else {
        currentInput = '0';
    }
    updateDisplay();
}

// Reset calculator state
function clearCalculator() {
    playSound('clear');
    currentInput = '0';
    previousInput = '';
    operator = '';
    expressionEl.innerText = '';
    isNewCalculation = false;
    updateDisplay();
}

// Percentage calculator
function percentage() {
    playSound('operator');
    const val = parseFloat(currentInput);
    if (!isNaN(val)) {
        currentInput = (val / 100).toString();
        updateDisplay();
    }
}

// Append decimal dot
function appendDecimal() {
    playSound('click');
    if (isNewCalculation) {
        currentInput = '0.';
        isNewCalculation = false;
    } else if (!currentInput.includes('.')) {
        currentInput += '.';
    }
    updateDisplay();
}

// History Management
function saveHistoryItem(expr, result) {
    const item = { expr, result, id: Date.now() };
    history.unshift(item);
    if (history.length > 30) history.pop(); // Cap history items at 30
    try {
        localStorage.setItem('calc_history', JSON.stringify(history));
    } catch (e) {
        console.warn('Could not save history to localStorage:', e);
    }
    renderHistory();
}

function renderHistory() {
    historyListEl.innerHTML = '';
    if (history.length === 0) {
        historyListEl.innerHTML = '<div class="empty-history">لا توجد عمليات سابقة بعد.</div>';
        return;
    }
    
    history.forEach(item => {
        const itemEl = document.createElement('div');
        itemEl.className = 'history-item';
        itemEl.innerHTML = `
            <div class="history-expr" dir="ltr">${item.expr}</div>
            <div class="history-res" dir="ltr">${item.result}</div>
        `;
        itemEl.addEventListener('click', () => {
            currentInput = item.result;
            expressionEl.innerText = '';
            operator = '';
            previousInput = '';
            isNewCalculation = false;
            updateDisplay();
            historyDrawerEl.classList.remove('active');
            playSound('click');
        });
        historyListEl.appendChild(itemEl);
    });
}

function clearAllHistory() {
    playSound('clear');
    history = [];
    try {
        localStorage.removeItem('calc_history');
    } catch (e) {
        console.warn('Could not remove history from localStorage:', e);
    }
    renderHistory();
}

// Ripple animation effect on button clicks
function createRipple(event) {
    const button = event.currentTarget;
    const circle = document.createElement('span');
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;
    
    const rect = button.getBoundingClientRect();
    
    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - rect.left - radius}px`;
    circle.style.top = `${event.clientY - rect.top - radius}px`;
    circle.classList.add('ripple');
    
    // Remove previous ripples
    const ripple = button.getElementsByClassName('ripple')[0];
    if (ripple) {
        ripple.remove();
    }
    
    button.appendChild(circle);
}

// Keyboard input compatibility
document.addEventListener('keydown', (e) => {
    const key = e.key;
    if (key >= '0' && key <= '9') appendNumber(key);
    else if (key === '.') appendDecimal();
    else if (key === 'Enter' || key === '=') calculateResult();
    else if (key === 'Backspace') performBackspace();
    else if (key === 'Escape' || key.toLowerCase() === 'c') clearCalculator();
    else if (key === '+') selectOperator('add');
    else if (key === '-') selectOperator('subtract');
    else if (key === '*') selectOperator('multiply');
    else if (key === '/') selectOperator('divide');
    else if (key === '%') percentage();
});

// Event Listeners for Elements
buttons.forEach(button => {
    button.addEventListener('click', (e) => {
        createRipple(e);
        
        // Handle input categories
        if (button.dataset.num !== undefined) {
            appendNumber(button.dataset.num);
        } else if (button.dataset.action) {
            const action = button.dataset.action;
            if (action === 'clear') clearCalculator();
            else if (action === 'backspace') performBackspace();
            else if (action === 'percent') percentage();
            else if (action === 'decimal') appendDecimal();
            else if (action === 'calculate') calculateResult();
            else {
                selectOperator(action);
            }
        }
    });
});

// History drawer toggle
historyToggleBtn.addEventListener('click', () => {
    initAudio();
    playSound('click');
    historyDrawerEl.classList.add('active');
});

historyCloseBtn.addEventListener('click', () => {
    playSound('click');
    historyDrawerEl.classList.remove('active');
});

clearHistoryBtn.addEventListener('click', clearAllHistory);

// Initial Execution
renderHistory();
updateDisplay();
