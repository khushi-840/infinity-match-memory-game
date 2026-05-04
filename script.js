/**
 * Infinity Match - Game Logic
 * A scalable memory matching game with dynamic grid generation.
 */

// --- Game Configuration & State ---
const EMOJIS = ['🚀', '🎨', '🧩', '🎸', '🎮', '🍕', '🐱', '🦄', '🌈', '🍦', '🍩', '🥑', '🛸', '👻', '💎', '🔥', '🦁', '🐼', '🦊', '🐨', '🐸', '🐙', '🦖', '⚽', '🏀', '🎭', '🎧', '🔭', '🪐', '⚡', '🍀', '🦋'];

let state = {
    level: 1,
    moves: 0,
    time: 0,
    timerId: null,
    isProcessing: false,
    firstCard: null,
    secondCard: null,
    matchedPairs: 0,
    totalPairs: 0,
    bestLevel: localStorage.getItem('bestLevel') || 1
};

// --- DOM Elements ---
const board = document.getElementById('game-board');
const levelDisplay = document.getElementById('level-display');
const movesDisplay = document.getElementById('moves-display');
const timerDisplay = document.getElementById('timer-display');
const bestDisplay = document.getElementById('best-display');
const levelModal = document.getElementById('level-modal');
const gameOverModal = document.getElementById('game-over-modal');

// --- Initialization ---
function init() {
    bestDisplay.textContent = state.bestLevel;
    startLevel();
    
    // Global Event Listeners
    document.getElementById('restart-btn').addEventListener('click', restartGame);
    document.getElementById('next-btn').addEventListener('click', () => {
        levelModal.classList.remove('active');
        state.level++;
        startLevel();
    });
    document.getElementById('retry-btn').addEventListener('click', () => {
        gameOverModal.classList.remove('active');
        restartGame();
    });
}

/**
 * Starts a new level, recalculates grid and shuffles cards.
 */
function startLevel() {
    state.moves = 0;
    state.matchedPairs = 0;
    state.isProcessing = false;
    state.firstCard = null;
    state.secondCard = null;
    
    // Update HUD
    levelDisplay.textContent = state.level;
    movesDisplay.textContent = state.moves;
    
    // Update Best Level
    if (state.level > state.bestLevel) {
        state.bestLevel = state.level;
        localStorage.setItem('bestLevel', state.bestLevel);
        bestDisplay.textContent = state.bestLevel;
    }

    // Determine Pairs (Level 1 = 2 pairs, Level 2 = 4 pairs, etc.)
    state.totalPairs = state.level + 1;
    const totalCards = state.totalPairs * 2;
    
    // Dynamic Grid Calculation
    calculateGrid(totalCards);
    
    // Prepare Cards
    const levelEmojis = selectEmojis(state.totalPairs);
    const deck = [...levelEmojis, ...levelEmojis];
    shuffle(deck);
    
    renderBoard(deck);
    startTimer();
}

/**
 * Calculates optimal rows and columns for the grid.
 */
function calculateGrid(count) {
    let cols = Math.ceil(Math.sqrt(count));
    
    // Cap columns based on screen size for better layout and responsiveness
    const maxCols = window.innerWidth <= 480 ? 6 : 10;
    if (cols > maxCols) cols = maxCols;
    
    // Ensure rows * cols is enough
    let rows = Math.ceil(count / cols);
    
    document.documentElement.style.setProperty('--cols', cols);
}

/**
 * Randomly selects emojis from the pool.
 */
function selectEmojis(count) {
    const pool = [...EMOJIS];
    // If we need more emojis than in pool, we'll repeat them with a twist (not likely for initial levels)
    const selection = [];
    for (let i = 0; i < count; i++) {
        const index = Math.floor(Math.random() * pool.length);
        selection.push(pool[index]);
        // Remove to avoid duplicates in the same level if possible
        if (pool.length > 1) pool.splice(index, 1);
    }
    return selection;
}

/**
 * Fisher-Yates Shuffle Algorithm
 */
function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

/**
 * Renders the cards onto the board.
 */
function renderBoard(deck) {
    board.innerHTML = '';
    const fragment = document.createDocumentFragment();
    deck.forEach((symbol, index) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.symbol = symbol;
        card.dataset.index = index;
        
        card.innerHTML = `
            <div class="card-face card-back"></div>
            <div class="card-face card-front">${symbol}</div>
        `;
        
        card.addEventListener('click', () => handleCardClick(card));
        fragment.appendChild(card);
    });
    board.appendChild(fragment);
}

/**
 * Handles the card flip and matching logic.
 */
function handleCardClick(card) {
    if (state.isProcessing || card.classList.contains('flipped') || card.classList.contains('matched')) {
        return;
    }

    card.classList.add('flipped');

    if (!state.firstCard) {
        state.firstCard = card;
    } else {
        state.secondCard = card;
        state.moves++;
        movesDisplay.textContent = state.moves;
        checkMatch();
    }
}

/**
 * Checks if the two flipped cards match.
 */
function checkMatch() {
    state.isProcessing = true;
    
    const isMatch = state.firstCard.dataset.symbol === state.secondCard.dataset.symbol;

    if (isMatch) {
        state.matchedPairs++;
        state.firstCard.classList.add('matched');
        state.secondCard.classList.add('matched');
        resetTurn();
        
        if (state.matchedPairs === state.totalPairs) {
            handleLevelComplete();
        }
    } else {
        // Difficulty scaling: flip-back delay decreases at higher levels (min 400ms)
        const delay = Math.max(400, 1000 - (state.level * 50));
        setTimeout(() => {
            state.firstCard.classList.remove('flipped');
            state.secondCard.classList.remove('flipped');
            resetTurn();
        }, delay);
    }
}

function resetTurn() {
    state.firstCard = null;
    state.secondCard = null;
    state.isProcessing = false;
}

/**
 * Timer Logic
 */
function startTimer() {
    clearInterval(state.timerId);
    // Base time is 30s + 10s per level
    state.time = 20 + (state.level * 10);
    updateTimerDisplay();

    state.timerId = setInterval(() => {
        state.time--;
        updateTimerDisplay();
        
        if (state.time <= 0) {
            handleGameOver();
        }
    }, 1000);
}

function updateTimerDisplay() {
    const mins = Math.floor(state.time / 60);
    const secs = state.time % 60;
    timerDisplay.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function handleLevelComplete() {
    clearInterval(state.timerId);
    setTimeout(() => {
        levelModal.classList.add('active');
    }, 500);
}

function handleGameOver() {
    clearInterval(state.timerId);
    gameOverModal.classList.add('active');
}

function restartGame() {
    state.level = 1;
    startLevel();
}

// Start the game
init();
