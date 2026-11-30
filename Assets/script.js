// Набор из 18 иконок для пар (для сетки 6x6 нужно 18 пар, для 4x4 — 8 пар)
const SYMBOLS = [
    "🚀", "🦊", "💎", "🍀", "⚡", "🎯",
    "🎨", "🎵", "🔥", "🌙", "🍎", "🐳",
    "🧩", "🏆", "🎈", "🌵", "🦋", "🎲"
];

let gridSize = 6; // По умолчанию 6x6
let flippedCards = [];
let matchedPairs = 0;
let totalPairs = 18;
let lockBoard = false;

// Переменные таймера и способностей
let seconds = 0;
let timerInterval = null;
let timerStarted = false;
let isFrozen = false;
let hintsLeft = 1;
let freezesLeft = 1;

// Элементы DOM
const gameBoard = document.getElementById("gameBoard");
const timerDisplay = document.getElementById("timerDisplay");
const pairsDisplay = document.getElementById("pairsDisplay");
const hintBtn = document.getElementById("hintBtn");
const freezeBtn = document.getElementById("freezeBtn");
const hintCount = document.getElementById("hintCount");
const freezeCount = document.getElementById("freezeCount");
const restartBtn = document.getElementById("restartBtn");
const playAgainBtn = document.getElementById("playAgainBtn");
const winModal = document.getElementById("winModal");
const winMessage = document.getElementById("winMessage");

// Перемешивание массива (алгоритм Фишера — Йетса)
function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// Форматирование времени (0:00)
function formatTime(sec) {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

// Запуск новой игры
function initGame() {
    clearInterval(timerInterval);
    seconds = 0;
    timerStarted = false;
    isFrozen = false;
    flippedCards = [];
    matchedPairs = 0;
    lockBoard = false;

    hintsLeft = 1;
    freezesLeft = 1;
    hintCount.textContent = hintsLeft;
    freezeCount.textContent = freezesLeft;
    hintBtn.disabled = false;
    freezeBtn.disabled = false;

    timerDisplay.textContent = "Таймер: 0:00";
    timerDisplay.classList.remove("frozen");
    winModal.classList.remove("open");

    totalPairs = (gridSize * gridSize) / 2;
    pairsDisplay.textContent = `Найдено пар: 0 / ${totalPairs}`;

    // Настройка сетки
    gameBoard.className = "game-board";
    if (gridSize === 4) {
        gameBoard.classList.add("size-4");
    }

    // Берём нужное количество символов, дублируем их для создания пар и перемешиваем
    const selectedSymbols = SYMBOLS.slice(0, totalPairs);
    const deck = shuffle([...selectedSymbols, ...selectedSymbols]);

    // Отрисовка карточек
    gameBoard.innerHTML = "";
    deck.forEach((symbol) => {
        const card = document.createElement("div");
        card.classList.add("card");
        card.dataset.symbol = symbol;

        card.innerHTML = `
            <div class="card-face card-front"></div>
            <div class="card-face card-back">${symbol}</div>
        `;

        card.addEventListener("click", () => handleCardClick(card));
        gameBoard.appendChild(card);
    });

    updateRecordsUI();
}

// Запуск таймера при первом клике
function startTimer() {
    if (timerStarted) return;
    timerStarted = true;
    timerInterval = setInterval(() => {
        if (!isFrozen) {
            seconds++;
            timerDisplay.textContent = `Таймер: ${formatTime(seconds)}`;
        }
    }, 1000);
}

// Обработка клика по карточке
function handleCardClick(card) {
    if (lockBoard) return;
    if (card.classList.contains("flipped") || card.classList.contains("matched")) return;

    startTimer();
    card.classList.add("flipped");
    flippedCards.push(card);

    if (flippedCards.length === 2) {
        checkForMatch();
    }
}

// Проверка совпадения двух открытых карточек
function checkForMatch() {
    const [card1, card2] = flippedCards;
    const isMatch = card1.dataset.symbol === card2.dataset.symbol;

    if (isMatch) {
        card1.classList.add("matched");
        card2.classList.add("matched");
        flippedCards = [];
        matchedPairs++;
        pairsDisplay.textContent = `Найдено пар: ${matchedPairs} / ${totalPairs}`;

        if (matchedPairs === totalPairs) {
            handleWin();
        }
    } else {
        lockBoard = true;
        setTimeout(() => {
            card1.classList.remove("flipped");
            card2.classList.remove("flipped");
            flippedCards = [];
            lockBoard = false;
        }, 800);
    }
}

// Способность 1: Подсказка (показывает все закрытые карты на 2 сек)
hintBtn.addEventListener("click", () => {
    if (hintsLeft <= 0 || lockBoard) return;

    startTimer();
    hintsLeft--;
    hintCount.textContent = hintsLeft;
    hintBtn.disabled = true;
    lockBoard = true;

    const allCards = document.querySelectorAll(".card:not(.matched)");
    allCards.forEach((c) => c.classList.add("flipped"));

    setTimeout(() => {
        allCards.forEach((c) => {
            if (!flippedCards.includes(c)) {
                c.classList.remove("flipped");
            }
        });
        lockBoard = false;
    }, 2000);
});

// Способность 2: Заморозка таймера на 10 секунд
freezeBtn.addEventListener("click", () => {
    if (freezesLeft <= 0 || !timerStarted || isFrozen) return;

    freezesLeft--;
    freezeCount.textContent = freezesLeft;
    freezeBtn.disabled = true;
    isFrozen = true;
    timerDisplay.classList.add("frozen");

    setTimeout(() => {
        isFrozen = false;
        timerDisplay.classList.remove("frozen");
    }, 10000);
});

// Победа и сохранение рекорда
function handleWin() {
    clearInterval(timerInterval);
    const formatted = formatTime(seconds);
    winMessage.textContent = `Вы нашли все пары за ${formatted}`;
    winModal.classList.add("open");

    const storageKey = `memory_record_${gridSize}`;
    const best = localStorage.getItem(storageKey);
    if (!best || seconds < Number(best)) {
        localStorage.setItem(storageKey, seconds);
        updateRecordsUI();
    }
}

function updateRecordsUI() {
    const rec4 = localStorage.getItem("memory_record_4");
    const rec6 = localStorage.getItem("memory_record_6");
    document.getElementById("record4").textContent = rec4 ? formatTime(Number(rec4)) : "—";
    document.getElementById("record6").textContent = rec6 ? formatTime(Number(rec6)) : "—";
}

// Управление выпадающими меню в шапке
const difficultyBtn = document.getElementById("difficultyBtn");
const difficultyMenu = document.getElementById("difficultyMenu");
const recordsBtn = document.getElementById("recordsBtn");
const recordsMenu = document.getElementById("recordsMenu");

difficultyBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    recordsMenu.classList.remove("open");
    difficultyMenu.classList.toggle("open");
});

recordsBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    difficultyMenu.classList.remove("open");
    recordsMenu.classList.toggle("open");
});

document.addEventListener("click", () => {
    difficultyMenu.classList.remove("open");
    recordsMenu.classList.remove("open");
});

// Переключение уровня сложности
document.querySelectorAll(".dropdown-item").forEach((item) => {
    item.addEventListener("click", () => {
        document.querySelectorAll(".dropdown-item").forEach((el) => el.classList.remove("active"));
        item.classList.add("active");
        gridSize = Number(item.dataset.size);
        document.getElementById("currentDifficultyText").textContent = `Ур сложности: ${gridSize}×${gridSize}`;
        initGame();
    });
});

restartBtn.addEventListener("click", initGame);
playAgainBtn.addEventListener("click", initGame);

// Старт при загрузке страницы
initGame();
