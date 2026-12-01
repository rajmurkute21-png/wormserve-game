import { initGame } from "./game.js";
import { StorageManager } from "./storage.js";
import { AudioManager } from "./audio.js";

document.addEventListener("DOMContentLoaded", () => {
    const storage = new StorageManager();
    const savedSettings = storage.getSettings();
    const audio = new AudioManager(savedSettings.soundEnabled);
    audio.setMusicEnabled(savedSettings.musicEnabled);

    const game = initGame(storage, audio);

    const soundToggleBtn = document.getElementById("soundToggleBtn");
    const soundLabel = document.getElementById("soundLabel");
    const settingsBtn = document.getElementById("settingsBtn");
    const settingsModal = document.getElementById("settingsModal");
    const closeSettingsBtn = document.getElementById("closeSettingsBtn");
    const modeSelect = document.getElementById("modeSelect");
    const difficultySelect = document.getElementById("difficultySelect");
    const musicToggle = document.getElementById("musicToggle");

    function renderSoundState(enabled) {
        if (!soundToggleBtn || !soundLabel) return;
        soundToggleBtn.setAttribute("aria-pressed", String(enabled));
        soundLabel.textContent = enabled ? "Sound On" : "Sound Off";
    }

    renderSoundState(savedSettings.soundEnabled);

    if (modeSelect) modeSelect.value = savedSettings.mode;
    if (difficultySelect) difficultySelect.value = savedSettings.difficulty;
    if (musicToggle) musicToggle.checked = Boolean(savedSettings.musicEnabled);

    if (soundToggleBtn) {
        soundToggleBtn.addEventListener("click", () => {
            const current = soundToggleBtn.getAttribute("aria-pressed") === "true";
            const nextState = !current;
            renderSoundState(nextState);
            audio.setEnabled(nextState);
            if (nextState) audio.playClick();
            const updated = storage.saveSettings({ soundEnabled: nextState });
            game.applySettings(updated);
        });
    }

    if (modeSelect) {
        modeSelect.addEventListener("change", () => {
            audio.playClick();
            const updated = storage.saveSettings({ mode: modeSelect.value });
            game.applySettings(updated, { reset: true });
        });
    }

    if (difficultySelect) {
        difficultySelect.addEventListener("change", () => {
            audio.playClick();
            const updated = storage.saveSettings({ difficulty: difficultySelect.value });
            game.applySettings(updated, { reset: true });
        });
    }

    if (musicToggle) {
        musicToggle.addEventListener("change", () => {
            const enabled = musicToggle.checked;
            audio.setMusicEnabled(enabled);
            audio.playClick();
            const updated = storage.saveSettings({ musicEnabled: enabled });
            game.applySettings(updated);
        });
    }

    if (settingsBtn && settingsModal && closeSettingsBtn) {
        settingsBtn.addEventListener("click", () => {
            audio.playClick();
            settingsModal.hidden = false;
        });

        closeSettingsBtn.addEventListener("click", () => {
            audio.playClick();
            settingsModal.hidden = true;
        });

        settingsModal.addEventListener("click", (e) => {
            if (e.target === settingsModal) {
                settingsModal.hidden = true;
            }
        });
    }
});
