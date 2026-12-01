/**
 * Manages survival countdown (60s default) or endless count-up timer
 * without duplicate intervals.
 */
export class GameTimer {
    /**
     * @param {object} options
     * @param {"survival" | "endless"} [options.mode="survival"]
     * @param {number} [options.durationSeconds=60]
     * @param {(seconds: number, formatted: string) => void} [options.onTick]
     * @param {() => void} [options.onExpire]
     */
    constructor({ mode = "survival", durationSeconds = 60, onTick = null, onExpire = null } = {}) {
        this.mode = mode;
        this.durationSeconds = durationSeconds;
        this.onTick = onTick;
        this.onExpire = onExpire;

        this.seconds = mode === "survival" ? durationSeconds : 0;
        this.elapsed = 0;
        this.#intervalId = null;
    }

    #intervalId = null;

    /**
     * Format seconds as MM:SS.
     * @param {number} totalSeconds
     * @returns {string}
     */
    static format(totalSeconds) {
        const safe = Math.max(0, Math.floor(totalSeconds));
        const mins = Math.floor(safe / 60);
        const secs = safe % 60;
        return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    /**
     * Reset timer for the given mode.
     * @param {"survival" | "endless"} [mode=this.mode]
     */
    reset(mode = this.mode) {
        this.stop();
        this.mode = mode;
        this.seconds = mode === "survival" ? this.durationSeconds : 0;
        this.elapsed = 0;
        if (this.onTick) {
            this.onTick(this.seconds, GameTimer.format(this.seconds));
        }
    }

    /**
     * Start or resume the 1-second interval, guaranteeing no duplicate intervals.
     */
    start() {
        this.stop();
        this.#intervalId = setInterval(() => {
            this.elapsed += 1;

            if (this.mode === "survival") {
                this.seconds = Math.max(0, this.seconds - 1);
            } else {
                this.seconds += 1;
            }

            if (this.onTick) {
                this.onTick(this.seconds, GameTimer.format(this.seconds));
            }

            if (this.mode === "survival" && this.seconds <= 0) {
                this.stop();
                if (this.onExpire) this.onExpire();
            }
        }, 1000);
    }

    /**
     * Pause/stop the interval.
     */
    stop() {
        if (this.#intervalId !== null) {
            clearInterval(this.#intervalId);
            this.#intervalId = null;
        }
    }

    /**
     * Return elapsed seconds since game start.
     * @returns {number}
     */
    getElapsedSeconds() {
        return this.elapsed;
    }

    /**
     * Whether the timer interval is currently active.
     * @returns {boolean}
     */
    isRunning() {
        return this.#intervalId !== null;
    }
}
