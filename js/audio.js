/**
 * Web Audio API synthesizer for arcade SFX and optional background music.
 * Never autoplays before explicit user interaction.
 */
export class AudioManager {
    /**
     * @param {boolean} [enabled=true]
     */
    constructor(enabled = true) {
        this.enabled = enabled;
        this.musicEnabled = false;
        this.#ctx = null;
        this.#musicTimer = null;
        this.#step = 0;
    }

    #ctx = null;
    #musicTimer = null;
    #step = 0;

    /**
     * Lazily create and resume AudioContext on user gesture.
     * @returns {AudioContext | null}
     */
    #ensureContext() {
        if (!this.enabled || typeof window === "undefined") return null;

        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;

        if (!this.#ctx) {
            this.#ctx = new AudioCtx();
        }
        if (this.#ctx.state === "suspended") {
            this.#ctx.resume().catch(() => {});
        }
        return this.#ctx;
    }

    /**
     * Enable or disable all audio.
     * @param {boolean} enabled
     */
    setEnabled(enabled) {
        this.enabled = Boolean(enabled);
        if (!this.enabled) {
            this.stopMusic();
        }
    }

    /**
     * Toggle optional background synth loop.
     * @param {boolean} enabled
     */
    setMusicEnabled(enabled) {
        this.musicEnabled = Boolean(enabled);
        if (!this.musicEnabled || !this.enabled) {
            this.stopMusic();
        }
    }

    /**
     * Play a short crisp UI button sound.
     */
    playClick() {
        const ctx = this.#ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.05);

        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.065);
    }

    /**
     * Play rising arcade chime when food is collected.
     * @param {number} [points=1]
     */
    playEat(points = 1) {
        const ctx = this.#ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const baseFreq = points > 1 ? 660 : 540;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.11);

        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
    }

    /**
     * Play low descending impact on wall/self collision.
     */
    playCollision() {
        const ctx = this.#ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.28);

        gain.gain.setValueAtTime(0.13, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.31);
    }

    /**
     * Start subtle background synth pulse during active gameplay (only if enabled).
     */
    startMusic() {
        if (!this.enabled || !this.musicEnabled || this.#musicTimer !== null) return;
        const ctx = this.#ensureContext();
        if (!ctx) return;

        const notes = [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 349.23];
        this.#musicTimer = setInterval(() => {
            if (!this.enabled || !this.musicEnabled) {
                this.stopMusic();
                return;
            }
            const c = this.#ensureContext();
            if (!c) return;

            const now = c.currentTime;
            const osc = c.createOscillator();
            const gain = c.createGain();

            osc.type = "sine";
            osc.frequency.setValueAtTime(notes[this.#step % notes.length], now);
            this.#step++;

            gain.gain.setValueAtTime(0.025, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

            osc.connect(gain);
            gain.connect(c.destination);
            osc.start(now);
            osc.stop(now + 0.24);
        }, 280);
    }

    /**
     * Stop background synth loop.
     */
    stopMusic() {
        if (this.#musicTimer !== null) {
            clearInterval(this.#musicTimer);
            this.#musicTimer = null;
        }
    }
}
