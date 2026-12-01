import { Queue } from "./queue.js";
import { FoodManager } from "./food.js";
import { WallManager } from "./walls.js";
import { InputController } from "./controls.js";
import { GameTimer } from "./timer.js";
import { StorageManager } from "./storage.js";
import { AudioManager } from "./audio.js";

const DIFFICULTY_SPEED_MS = {
    easy: 210,
    normal: 160,
    turbo: 115
};

/**
 * Core game engine (Phase 7: integrates AudioManager and feedback animations).
 * @param {StorageManager} [storage]
 * @param {AudioManager} [audio]
 */
export function initGame(storage = new StorageManager(), audio = new AudioManager()) {
    const canvas = document.getElementById("gameCanvas");
    const canvasWrapper = canvas.parentElement;
    const ctx = canvas.getContext("2d");

    const CELL = 30;
    const COLS = canvas.width / CELL;
    const ROWS = canvas.height / CELL;

    let settings = storage.getSettings();

    const worm = new Queue();
    const foodManager = new FoodManager(COLS, ROWS, 4);
    const wallManager = new WallManager(COLS, ROWS, 28);

    let direction = { x: 1, y: 0 };
    let score = 0;
    let bestScore = storage.getBestScore(settings.mode);
    let gameRunning = false;
    let gamePaused = false;
    let gameOver = false;

    let moveInterval = null;
    let wallInterval = null;
    let rafId = null;

    const timerDisplay = document.getElementById("timer");
    const scoreDisplay = document.getElementById("score");
    const bestScoreDisplay = document.getElementById("bestScore");
    const lengthDisplay = document.getElementById("length");
    const wallDisplay = document.getElementById("walls");
    const message = document.getElementById("message");
    const queueDisplay = document.getElementById("queue");
    const dequeuePill = document.getElementById("queueDequeueOp");
    const enqueuePill = document.getElementById("queueEnqueueOp");
    const modeBadge = document.getElementById("modeBadge");
    const startOverlay = document.getElementById("startOverlay");
    const overlayBadge = document.getElementById("overlayBadge");
    const overlayTitle = document.getElementById("overlayTitle");
    const overlayDesc = document.getElementById("overlayDesc");
    const overlayStartBtn = document.getElementById("overlayStartBtn");
    const startBtn = document.getElementById("startBtn");

    const timer = new GameTimer({
        mode: settings.mode,
        durationSeconds: 60,
        onTick: (_sec, formatted) => {
            if (timerDisplay) timerDisplay.textContent = formatted;
        },
        onExpire: () => {
            endGame("TIME UP!", false);
        }
    });

    const inputController = new InputController({
        canvas,
        onTogglePause: () => togglePause(),
        isActive: () => gameRunning && !gamePaused && !gameOver
    });

    function triggerPop(el) {
        if (!el) return;
        el.classList.remove("is-pop");
        void el.offsetWidth;
        el.classList.add("is-pop");
    }

    function triggerCollisionShake() {
        if (!canvasWrapper) return;
        canvasWrapper.classList.remove("is-shaking");
        void canvasWrapper.offsetWidth;
        canvasWrapper.classList.add("is-shaking");
    }

    function updateModeBadge() {
        if (!modeBadge) return;
        const label = settings.mode === "endless" ? "Endless" : "60s Survival";
        modeBadge.innerHTML = `<span class="mode-dot" aria-hidden="true"></span>${label}`;
    }

    function clearLoops() {
        clearInterval(moveInterval);
        clearInterval(wallInterval);
        moveInterval = null;
        wallInterval = null;
        timer.stop();
        audio.stopMusic();

        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
    }

    function startIntervals() {
        clearLoops();
        const tickMs = DIFFICULTY_SPEED_MS[settings.difficulty] || DIFFICULTY_SPEED_MS.normal;
        moveInterval = setInterval(moveWorm, tickMs);
        timer.start();
        wallInterval = setInterval(spawnWalls, 7000);
        audio.startMusic();
        rafId = requestAnimationFrame(renderLoop);
    }

    function isWormAt(x, y) {
        return worm.some(p => p.x === x && p.y === y);
    }

    function isOccupied(x, y) {
        return isWormAt(x, y) || wallManager.hasWallAt(x, y) || foodManager.hasFoodAt(x, y);
    }

    function updateQueueVisual(lastAction = "idle") {
        if (dequeuePill && enqueuePill) {
            dequeuePill.classList.remove("active-dequeue", "active-retain");
            enqueuePill.classList.remove("active-enqueue");

            if (lastAction === "move") {
                dequeuePill.textContent = "DEQUEUE (Tail)";
                dequeuePill.classList.add("active-dequeue");
                enqueuePill.classList.add("active-enqueue");
            } else if (lastAction === "eat") {
                dequeuePill.textContent = "RETAIN (Tail)";
                dequeuePill.classList.add("active-retain");
                enqueuePill.classList.add("active-enqueue");
            } else {
                dequeuePill.textContent = "DEQUEUE (Tail)";
            }
        }

        const fragment = document.createDocumentFragment();
        worm.forEach((seg, index, len) => {
            const node = document.createElement("span");
            node.className = "queue-node";
            if (index === 0) node.classList.add("is-front");
            if (index === len - 1) node.classList.add("is-rear");
            node.textContent = index === 0 ? "F" : index === len - 1 ? "R" : `${index}`;
            node.title = `(${seg.x}, ${seg.y})`;
            fragment.appendChild(node);
        });

        queueDisplay.replaceChildren(fragment);
    }

    function resetGame() {
        clearLoops();
        if (canvasWrapper) canvasWrapper.classList.remove("is-shaking");

        worm.clear();
        for (let x = 5; x <= 9; x++) {
            worm.enqueue({ x, y: 6 });
        }

        foodManager.reset();
        wallManager.reset();

        direction = { x: 1, y: 0 };
        inputController.reset(direction);

        score = 0;
        bestScore = storage.getBestScore(settings.mode);
        gameOver = false;
        gamePaused = false;
        gameRunning = false;

        timer.reset(settings.mode);
        updateModeBadge();
        foodManager.fillBoard(isOccupied);

        updateStatus("idle");
        drawGame(performance.now());

        message.textContent = "Press START GAME to play!";
        message.classList.remove("is-danger");
        startBtn.textContent = "START GAME";

        if (startOverlay) {
            overlayBadge.textContent = settings.mode === "endless" ? "ENDLESS MODE" : "FIFO QUEUE ARCADE";
            overlayTitle.textContent = "WORMSURVE";
            overlayDesc.textContent = settings.mode === "endless"
                ? "Collect glowing food, dodge dynamic walls, and survive as long as you can."
                : "Collect glowing food to grow your worm, dodge dynamic walls, and survive for 60 seconds.";
            overlayStartBtn.textContent = "START GAME";
            startOverlay.hidden = false;
        }
    }

    function renderLoop(now) {
        drawGame(now);
        if (gameRunning && !gamePaused && !gameOver) {
            rafId = requestAnimationFrame(renderLoop);
        } else {
            rafId = null;
        }
    }

    function startGame() {
        if (gameRunning || gameOver) return;

        audio.playClick();
        gameRunning = true;
        gamePaused = false;
        if (startOverlay) startOverlay.hidden = true;
        startBtn.textContent = "PAUSE";
        message.textContent = "Survive as long as possible!";
        message.classList.remove("is-danger");

        startIntervals();
    }

    function togglePause() {
        if (!gameRunning || gameOver) return;

        audio.playClick();
        if (!gamePaused) {
            gamePaused = true;
            clearLoops();
            startBtn.textContent = "RESUME";
            message.textContent = "Game paused. Press Space or Resume to continue.";
            if (startOverlay) {
                overlayBadge.textContent = "PAUSED";
                overlayTitle.textContent = "GAME PAUSED";
                overlayDesc.textContent = "Press Spacebar or click Resume to jump back into the arena.";
                overlayStartBtn.textContent = "RESUME";
                startOverlay.hidden = false;
            }
        } else {
            gamePaused = false;
            if (startOverlay) startOverlay.hidden = true;
            startBtn.textContent = "PAUSE";
            message.textContent = "Survive as long as possible!";
            startIntervals();
        }
    }

    function moveWorm() {
        if (!gameRunning || gamePaused || gameOver) return;

        direction = inputController.consumeDirection();

        const head = worm.peekRear();
        if (!head) return;

        const newHead = {
            x: head.x + direction.x,
            y: head.y + direction.y
        };

        const eating = foodManager.hasFoodAt(newHead.x, newHead.y);
        const hitWall = wallManager.hasWallAt(newHead.x, newHead.y);

        const hitBody = worm.some(
            p => p.x === newHead.x && p.y === newHead.y,
            eating ? 0 : 1
        );

        if (
            newHead.x < 0 ||
            newHead.x >= COLS ||
            newHead.y < 0 ||
            newHead.y >= ROWS ||
            hitWall ||
            hitBody
        ) {
            endGame("GAME OVER!", true);
            return;
        }

        // ENQUEUE: add new head to the REAR of the FIFO queue
        worm.enqueue(newHead);

        if (eating) {
            const consumed = foodManager.consumeAt(newHead.x, newHead.y);
            const pts = consumed ? consumed.points : 1;
            score += pts;
            bestScore = storage.updateBestScore(settings.mode, score);
            audio.playEat(pts);
            triggerPop(scoreDisplay);
            foodManager.fillBoard(isOccupied);
            updateStatus("eat");
        } else {
            // DEQUEUE: remove oldest tail segment from FRONT
            worm.dequeue();
            updateStatus("move");
        }
    }

    function spawnWalls() {
        if (!gameRunning || gamePaused || gameOver) return;

        const added = wallManager.spawnWave({
            elapsedSeconds: timer.getElapsedSeconds(),
            head: worm.peekRear(),
            isWormAt,
            isFoodAt: (x, y) => foodManager.hasFoodAt(x, y),
            foodItems: foodManager.items
        });

        if (added > 0) {
            updateStatus();
        }
    }

    function drawHeadEyes(head) {
        const cx = head.x * CELL + CELL / 2;
        const cy = head.y * CELL + CELL / 2;
        const forward = 4;
        const side = 5;

        const eye1 = {
            x: cx + direction.x * forward - direction.y * side,
            y: cy + direction.y * forward + direction.x * side
        };
        const eye2 = {
            x: cx + direction.x * forward + direction.y * side,
            y: cy + direction.y * forward - direction.x * side
        };

        [eye1, eye2].forEach(eye => {
            ctx.beginPath();
            ctx.arc(eye.x, eye.y, 3.2, 0, Math.PI * 2);
            ctx.fillStyle = "#FFFFFF";
            ctx.fill();

            ctx.beginPath();
            ctx.arc(eye.x + direction.x * 1.1, eye.y + direction.y * 1.1, 1.5, 0, Math.PI * 2);
            ctx.fillStyle = "#101820";
            ctx.fill();
        });
    }

    function drawGame(now = performance.now()) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
                ctx.fillStyle = (x + y) % 2 === 0
                    ? "#55E88A" : "#44CF76";

                ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
            }
        }

        wallManager.draw(ctx, CELL, now);
        foodManager.draw(ctx, CELL, now);

        // Draw connected worm spine + segments from FRONT (tail) to REAR (head)
        let prevCenter = null;
        worm.forEach((p, i, len) => {
            const cx = p.x * CELL + CELL / 2;
            const cy = p.y * CELL + CELL / 2;
            const isHead = i === len - 1;
            const isTail = i === 0;
            const radius = isHead ? 13 : isTail ? 9.5 : 11.5;

            if (prevCenter) {
                ctx.beginPath();
                ctx.moveTo(prevCenter.x, prevCenter.y);
                ctx.lineTo(cx, cy);
                ctx.strokeStyle = "#FF8B35";
                ctx.lineWidth = 18;
                ctx.lineCap = "round";
                ctx.stroke();
            }

            ctx.fillStyle = isHead ? "#FF465A" : isTail ? "#FFB067" : "#FF8B35";
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.fill();

            prevCenter = { x: cx, y: cy };
        });

        const head = worm.peekRear();
        if (head) {
            drawHeadEyes(head);
        }
    }

    function updateStatus(lastAction) {
        scoreDisplay.textContent = score;
        if (bestScoreDisplay) bestScoreDisplay.textContent = bestScore;
        lengthDisplay.textContent = worm.size();
        wallDisplay.textContent = wallManager.count();

        if (lastAction) {
            updateQueueVisual(lastAction);
        }
    }

    function endGame(reason, collided = false) {
        clearLoops();

        gameRunning = false;
        gamePaused = false;
        gameOver = true;
        startBtn.textContent = "START GAME";

        if (collided) {
            audio.playCollision();
            triggerCollisionShake();
        } else {
            audio.playClick();
        }

        bestScore = storage.updateBestScore(settings.mode, score);
        updateStatus();

        message.textContent = `${reason} Score: ${score} (Food: ${foodManager.collectedCount})`;
        message.classList.add("is-danger");

        if (startOverlay) {
            overlayBadge.textContent = reason;
            overlayTitle.textContent = `SCORE: ${score}`;
            overlayDesc.textContent = `Best Score: ${bestScore} • Food: ${foodManager.collectedCount} • Length: ${worm.size()} • Obstacles: ${wallManager.count()}`;
            overlayStartBtn.textContent = "PLAY AGAIN";
            startOverlay.hidden = false;
        }

        drawGame(performance.now());
    }

    startBtn.addEventListener("click", () => {
        if (!gameRunning && !gameOver) {
            startGame();
        } else if (gameRunning && !gameOver) {
            togglePause();
        } else if (gameOver) {
            resetGame();
            startGame();
        }
    });

    if (overlayStartBtn) {
        overlayStartBtn.addEventListener("click", () => {
            if (gamePaused) {
                togglePause();
                return;
            }
            if (gameOver) {
                resetGame();
            }
            startGame();
        });
    }

    document.getElementById("restartBtn").addEventListener("click", () => {
        audio.playClick();
        resetGame();
        startGame();
    });

    inputController.attach(document.querySelectorAll("[data-dir]"));
    resetGame();

    return {
        applySettings(nextSettings, { reset = false } = {}) {
            settings = nextSettings;
            updateModeBadge();
            if (gameRunning && !gamePaused && !gameOver) {
                if (settings.soundEnabled && settings.musicEnabled) {
                    audio.startMusic();
                } else {
                    audio.stopMusic();
                }
            }
            if (reset) {
                resetGame();
            }
        }
    };
}
