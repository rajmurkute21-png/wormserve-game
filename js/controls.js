/**
 * Handles desktop keyboard (Arrows, WASD, Spacebar) and mobile touch controls
 * (D-Pad + canvas swipe) with a 2-step turn buffer to prevent illegal 180-degree reversals.
 */

const KEY_DIRECTION_MAP = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    w: { x: 0, y: -1 },
    s: { x: 0, y: 1 },
    a: { x: -1, y: 0 },
    d: { x: 1, y: 0 },
    W: { x: 0, y: -1 },
    S: { x: 0, y: 1 },
    A: { x: -1, y: 0 },
    D: { x: 1, y: 0 }
};

const DIR_NAME_MAP = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
};

export class InputController {
    /**
     * @param {object} options
     * @param {HTMLCanvasElement} [options.canvas]
     * @param {() => void} [options.onTogglePause]
     * @param {() => boolean} [options.isActive] - Returns true when directional input should be buffered.
     */
    constructor({ canvas = null, onTogglePause = null, isActive = () => true } = {}) {
        this.canvas = canvas;
        this.onTogglePause = onTogglePause;
        this.isActive = isActive;

        this.currentDirection = { x: 1, y: 0 };
        this.turnBuffer = [];
        this.maxBufferSize = 2;

        this.#touchStart = null;
        this.#boundKeyDown = this.#handleKeyDown.bind(this);
        this.#boundTouchStart = this.#handleTouchStart.bind(this);
        this.#boundTouchMove = this.#handleTouchMove.bind(this);
        this.#boundTouchEnd = this.#handleTouchEnd.bind(this);
    }

    #touchStart = null;
    #boundKeyDown;
    #boundTouchStart;
    #boundTouchMove;
    #boundTouchEnd;

    /**
     * Reset buffered turns and set initial facing direction.
     * @param {{ x: number, y: number }} direction
     */
    reset(direction = { x: 1, y: 0 }) {
        this.currentDirection = { ...direction };
        this.turnBuffer = [];
    }

    /**
     * Queue a direction change if it is neither identical to nor opposite of
     * the last planned direction.
     * @param {number} x
     * @param {number} y
     * @returns {boolean} True if queued.
     */
    queueDirection(x, y) {
        if (!this.isActive()) return false;
        if (this.turnBuffer.length >= this.maxBufferSize) return false;

        const reference = this.turnBuffer.length > 0
            ? this.turnBuffer[this.turnBuffer.length - 1]
            : this.currentDirection;

        // Prevent same direction or illegal 180-degree opposite reversal
        if ((x === reference.x && y === reference.y) || (x === -reference.x && y === -reference.y)) {
            return false;
        }

        this.turnBuffer.push({ x, y });
        return true;
    }

    /**
     * Consume the next buffered direction for the current movement tick.
     * @returns {{ x: number, y: number }}
     */
    consumeDirection() {
        if (this.turnBuffer.length > 0) {
            this.currentDirection = this.turnBuffer.shift();
        }
        return this.currentDirection;
    }

    /**
     * Attach keyboard, touch D-pad, and canvas swipe listeners.
     * @param {NodeListOf<HTMLElement> | HTMLElement[]} dpadButtons
     */
    attach(dpadButtons = []) {
        document.addEventListener("keydown", this.#boundKeyDown);

        dpadButtons.forEach(btn => {
            const coords = DIR_NAME_MAP[btn.dataset.dir];
            if (!coords) return;

            btn.addEventListener("pointerdown", e => {
                e.preventDefault();
                this.queueDirection(coords.x, coords.y);
            });
        });

        if (this.canvas) {
            this.canvas.addEventListener("touchstart", this.#boundTouchStart, { passive: false });
            this.canvas.addEventListener("touchmove", this.#boundTouchMove, { passive: false });
            this.canvas.addEventListener("touchend", this.#boundTouchEnd, { passive: false });
        }
    }

    /**
     * Detach listeners when tearing down.
     */
    detach() {
        document.removeEventListener("keydown", this.#boundKeyDown);
        if (this.canvas) {
            this.canvas.removeEventListener("touchstart", this.#boundTouchStart);
            this.canvas.removeEventListener("touchmove", this.#boundTouchMove);
            this.canvas.removeEventListener("touchend", this.#boundTouchEnd);
        }
    }

    #handleKeyDown(e) {
        if (e.code === "Space" || e.key === " ") {
            // Avoid hijacking spacebar when focused on a button or select
            const tag = document.activeElement?.tagName;
            if (tag !== "BUTTON" && tag !== "SELECT") {
                e.preventDefault();
                if (this.onTogglePause) this.onTogglePause();
            }
            return;
        }

        const dir = KEY_DIRECTION_MAP[e.key];
        if (dir) {
            e.preventDefault();
            this.queueDirection(dir.x, dir.y);
        }
    }

    #handleTouchStart(e) {
        if (e.touches.length !== 1) return;
        e.preventDefault();
        const touch = e.touches[0];
        this.#touchStart = { x: touch.clientX, y: touch.clientY };
    }

    #handleTouchMove(e) {
        if (!this.#touchStart) return;
        e.preventDefault();
    }

    #handleTouchEnd(e) {
        if (!this.#touchStart || e.changedTouches.length === 0) return;
        e.preventDefault();

        const touch = e.changedTouches[0];
        const dx = touch.clientX - this.#touchStart.x;
        const dy = touch.clientY - this.#touchStart.y;
        this.#touchStart = null;

        const minSwipe = 22;
        if (Math.abs(dx) < minSwipe && Math.abs(dy) < minSwipe) return;

        if (Math.abs(dx) > Math.abs(dy)) {
            this.queueDirection(dx > 0 ? 1 : -1, 0);
        } else {
            this.queueDirection(0, dy > 0 ? 1 : -1);
        }
    }
}
