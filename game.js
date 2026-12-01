
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const CELL = 30;
const COLS = canvas.width / CELL;
const ROWS = canvas.height / CELL;

let worm = [];
let food = [];
let walls = [];

let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };

let score = 0;
let timeLeft = 60;
let gameRunning = false;
let gameOver = false;

let moveInterval;
let timerInterval;
let wallInterval;

const timerDisplay = document.getElementById("timer");
const scoreDisplay = document.getElementById("score");
const lengthDisplay = document.getElementById("length");
const wallDisplay = document.getElementById("walls");
const message = document.getElementById("message");
const queueDisplay = document.getElementById("queue");

function resetGame() {
    clearInterval(moveInterval);
    clearInterval(timerInterval);
    clearInterval(wallInterval);

    worm = [
        {x: 5, y: 6},
        {x: 6, y: 6},
        {x: 7, y: 6},
        {x: 8, y: 6},
        {x: 9, y: 6}
    ];

    food = [];
    walls = [];

    direction = {x: 1, y: 0};
    nextDirection = {x: 1, y: 0};

    score = 0;
    timeLeft = 60;
    gameOver = false;
    gameRunning = false;

    for (let i = 0; i < 4; i++) {
        spawnFood();
    }

    updateStatus();
    drawGame();

    message.textContent = "Press START GAME to play!";
    timerDisplay.textContent = "01:00";
}

function randomPosition() {
    return {
        x: Math.floor(Math.random() * COLS),
        y: Math.floor(Math.random() * ROWS)
    };
}

function occupied(x, y) {
    return worm.some(p => p.x === x && p.y === y) ||
        walls.some(p => p.x === x && p.y === y) ||
        food.some(p => p.x === x && p.y === y);
}

function spawnFood() {
    let p;

    do {
        p = randomPosition();
    } while (occupied(p.x, p.y));

    food.push(p);
}

function changeDirection(x, y) {
    if (x === -direction.x && y === -direction.y) return;

    nextDirection = {x, y};
}

document.addEventListener("keydown", e => {
    const keys = {
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        w: [0, -1],
        s: [0, 1],
        a: [-1, 0],
        d: [1, 0]
    };

    if (keys[e.key]) {
        e.preventDefault();
        changeDirection(...keys[e.key]);
    }
});

function startGame() {
    if (gameRunning || gameOver) return;

    gameRunning = true;
    message.textContent = "Survive as long as possible!";

    moveInterval = setInterval(moveWorm, 160);

    timerInterval = setInterval(() => {
        timeLeft--;
        updateStatus();

        if (timeLeft <= 0) {
            endGame("TIME UP!");
        }
    }, 1000);

    wallInterval = setInterval(spawnWalls, 8000);
}

function moveWorm() {
    direction = nextDirection;

    const head = worm[worm.length - 1];

    const newHead = {
        x: head.x + direction.x,
        y: head.y + direction.y
    };

    const eating = food.some(
        p => p.x === newHead.x && p.y === newHead.y
    );

    const hitWall = walls.some(
        p => p.x === newHead.x && p.y === newHead.y
    );

    const hitBody = worm.slice(eating ? 0 : 1).some(
        p => p.x === newHead.x && p.y === newHead.y
    );

    if (
        newHead.x < 0 ||
        newHead.x >= COLS ||
        newHead.y < 0 ||
        newHead.y >= ROWS ||
        hitWall ||
        hitBody
    ) {
        endGame("GAME OVER!");
        return;
    }

    // ENQUEUE: add new head to the rear of the queue
    worm.push(newHead);

    if (eating) {
        // Food eaten: retain the oldest segment
        food = food.filter(
            p => !(p.x === newHead.x && p.y === newHead.y)
        );

        score++;
        spawnFood();
    } else {
        // DEQUEUE: remove oldest segment
        worm.shift();
    }

    updateStatus();
    drawGame();
}

function spawnWalls() {
    for (let i = 0; i < 2; i++) {
        const p = randomPosition();

        if (!occupied(p.x, p.y)) {
            walls.push(p);
        }
    }

    updateStatus();
    drawGame();
}

function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Checkerboard background
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            ctx.fillStyle = (x + y) % 2 === 0
                ? "#64e69b" : "#45ce83";

            ctx.fillRect(
                x * CELL, y * CELL, CELL, CELL
            );
        }
    }

    // Walls
    walls.forEach(p => {
        ctx.fillStyle = "#b85d20";
        ctx.fillRect(
            p.x * CELL + 2,
            p.y * CELL + 2,
            CELL - 4,
            CELL - 4
        );

        ctx.strokeStyle = "#713914";
        ctx.strokeRect(
            p.x * CELL + 2,
            p.y * CELL + 2,
            CELL - 4,
            CELL - 4
        );
    });

    // Food
    food.forEach(p => {
        ctx.beginPath();
        ctx.arc(
            p.x * CELL + CELL / 2,
            p.y * CELL + CELL / 2,
            9, 0, Math.PI * 2
        );

        ctx.fillStyle = "#ffcf27";
        ctx.fill();
        ctx.strokeStyle = "#b47700";
        ctx.stroke();
    });

    // Worm body
    worm.forEach((p, i) => {
        ctx.fillStyle = i === worm.length - 1
            ? "#f04457" : "#e77b35";

        ctx.beginPath();
        ctx.arc(
            p.x * CELL + CELL / 2,
            p.y * CELL + CELL / 2,
            12, 0, Math.PI * 2
        );

        ctx.fill();
    });

    // Worm head
    const head = worm[worm.length - 1];

    if (head) {
        ctx.fillStyle = "#d92f42";
        ctx.beginPath();
        ctx.arc(
            head.x * CELL + CELL / 2,
            head.y * CELL + CELL / 2,
            13, 0, Math.PI * 2
        );
        ctx.fill();
    }
}

function updateStatus() {
    timerDisplay.textContent =
        `00:${String(timeLeft).padStart(2, "0")}`;

    scoreDisplay.textContent = score;
    lengthDisplay.textContent = worm.length;
    wallDisplay.textContent = walls.length;

    queueDisplay.textContent =
        "TAIL → " + worm.map(() => "●").join(" ") + " → HEAD";
}

function endGame(reason) {
    clearInterval(moveInterval);
    clearInterval(timerInterval);
    clearInterval(wallInterval);

    gameRunning = false;
    gameOver = true;

    message.textContent = `${reason} Score: ${score}`;

    drawGame();
}

document.getElementById("startBtn").addEventListener(
    "click", startGame
);

document.getElementById("restartBtn").addEventListener(
    "click", () => {
        resetGame();
        startGame();
    }
);

resetGame();
