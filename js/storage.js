/**
 * Safe LocalStorage wrapper for personal best scores and user settings.
 */

const STORAGE_KEY = "wormsurve_arcade_v1";

const DEFAULT_DATA = {
    bestScores: {
        survival: 0,
        endless: 0
    },
    settings: {
        soundEnabled: true,
        musicEnabled: false,
        mode: "survival",
        difficulty: "normal"
    }
};

export class StorageManager {
    /**
     * @param {Storage | null} [backend] - Injectable storage backend for testing.
     */
    constructor(backend = typeof window !== "undefined" ? window.localStorage : null) {
        this.backend = backend;
    }

    /**
     * Load persisted state merged with defaults.
     * @returns {typeof DEFAULT_DATA}
     */
    load() {
        if (!this.backend) return structuredClone(DEFAULT_DATA);

        try {
            const raw = this.backend.getItem(STORAGE_KEY);
            if (!raw) return structuredClone(DEFAULT_DATA);
            const parsed = JSON.parse(raw);

            return {
                bestScores: {
                    ...DEFAULT_DATA.bestScores,
                    ...(parsed?.bestScores || {})
                },
                settings: {
                    ...DEFAULT_DATA.settings,
                    ...(parsed?.settings || {})
                }
            };
        } catch {
            return structuredClone(DEFAULT_DATA);
        }
    }

    /**
     * Persist state safely.
     * @param {typeof DEFAULT_DATA} data
     */
    save(data) {
        if (!this.backend) return;
        try {
            this.backend.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch {
            // Ignore storage quota / private-mode errors
        }
    }

    /**
     * Get best score for a given mode.
     * @param {"survival" | "endless"} mode
     * @returns {number}
     */
    getBestScore(mode = "survival") {
        const data = this.load();
        return Number(data.bestScores[mode]) || 0;
    }

    /**
     * Update best score if newScore exceeds stored value.
     * @param {"survival" | "endless"} mode
     * @param {number} newScore
     * @returns {number} The resulting best score.
     */
    updateBestScore(mode, newScore) {
        const data = this.load();
        const current = Number(data.bestScores[mode]) || 0;
        const best = Math.max(current, newScore);
        data.bestScores[mode] = best;
        this.save(data);
        return best;
    }

    /**
     * Retrieve saved settings.
     * @returns {typeof DEFAULT_DATA.settings}
     */
    getSettings() {
        return this.load().settings;
    }

    /**
     * Merge and save partial settings.
     * @param {Partial<typeof DEFAULT_DATA.settings>} partial
     * @returns {typeof DEFAULT_DATA.settings}
     */
    saveSettings(partial) {
        const data = this.load();
        data.settings = { ...data.settings, ...partial };
        this.save(data);
        return data.settings;
    }
}
