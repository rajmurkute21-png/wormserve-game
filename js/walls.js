/**
 * Manages gradual dynamic obstacle placement with safe-zone and anti-trap validation.
 */
export class WallManager {
    /**
     * @param {number} cols - Grid columns.
     * @param {number} rows - Grid rows.
     * @param {number} [maxWalls=28] - Maximum walls allowed on the board.
     */
    constructor(cols, rows, maxWalls = 28) {
        this.cols = cols;
        this.rows = rows;
        this.maxWalls = maxWalls;
        this.items = [];
    }

    /**
     * Clear all obstacles.
     */
    reset() {
        this.items = [];
    }

    /**
     * Return total number of obstacles.
     * @returns {number}
     */
    count() {
        return this.items.length;
    }

    /**
     * Check whether a wall exists at (x, y).
     * @param {number} x
     * @param {number} y
     * @returns {boolean}
     */
    hasWallAt(x, y) {
        return this.items.some(w => w.x === x && w.y === y);
    }

    /**
     * Determine how many walls to spawn in a wave based on elapsed survival time.
     * @param {number} elapsedSeconds
     * @returns {number}
     */
    getWaveSize(elapsedSeconds) {
        if (elapsedSeconds < 15) return 1;
        if (elapsedSeconds < 35) return 2;
        return 3;
    }

    /**
     * Verify via BFS from worm head that placing a wall at candidate (cx, cy)
     * does not trap the worm or isolate food in unreachable pockets.
     * @param {number} cx
     * @param {number} cy
     * @param {{ x: number, y: number }} head
     * @param {(x: number, y: number) => boolean} isWormAt
     * @param {Array<{ x: number, y: number }>} foodItems
     * @returns {boolean}
     */
    #isPlacementSafe(cx, cy, head, isWormAt, foodItems) {
        // Keep a 2-tile Manhattan buffer around the worm head and 3 tiles ahead
        const dist = Math.abs(cx - head.x) + Math.abs(cy - head.y);
        if (dist <= 2) return false;

        const visited = new Uint8Array(this.cols * this.rows);
        const queueX = [head.x];
        const queueY = [head.y];
        visited[head.y * this.cols + head.x] = 1;

        let reachable = 0;
        let qIdx = 0;
        const dirs = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
        ];

        while (qIdx < queueX.length) {
            const x = queueX[qIdx];
            const y = queueY[qIdx];
            qIdx++;

            for (const [dx, dy] of dirs) {
                const nx = x + dx;
                const ny = y + dy;
                if (nx < 0 || nx >= this.cols || ny < 0 || ny >= this.rows) continue;

                const flat = ny * this.cols + nx;
                if (visited[flat]) continue;
                if (nx === cx && ny === cy) continue;
                if (this.hasWallAt(nx, ny) || isWormAt(nx, ny)) continue;

                visited[flat] = 1;
                reachable++;
                queueX.push(nx);
                queueY.push(ny);
            }
        }

        // Require sufficient open space and all current food to remain reachable
        if (reachable < 24) return false;
        for (const f of foodItems) {
            if (!visited[f.y * this.cols + f.x]) {
                return false;
            }
        }

        return true;
    }

    /**
     * Spawn a wave of safe obstacles.
     * @param {object} params
     * @param {number} params.elapsedSeconds
     * @param {{ x: number, y: number }} params.head
     * @param {(x: number, y: number) => boolean} params.isWormAt
     * @param {(x: number, y: number) => boolean} params.isFoodAt
     * @param {Array<{ x: number, y: number }>} params.foodItems
     * @returns {number} Number of walls added in this wave.
     */
    spawnWave({ elapsedSeconds, head, isWormAt, isFoodAt, foodItems }) {
        if (this.items.length >= this.maxWalls || !head) return 0;

        const targetToAdd = Math.min(
            this.getWaveSize(elapsedSeconds),
            this.maxWalls - this.items.length
        );

        let added = 0;
        let attempts = 0;
        const maxAttempts = 60;

        while (added < targetToAdd && attempts < maxAttempts) {
            attempts++;
            const x = Math.floor(Math.random() * this.cols);
            const y = Math.floor(Math.random() * this.rows);

            if (this.hasWallAt(x, y) || isWormAt(x, y) || isFoodAt(x, y)) {
                continue;
            }

            if (!this.#isPlacementSafe(x, y, head, isWormAt, foodItems)) {
                continue;
            }

            this.items.push({
                x,
                y,
                spawnTime: performance.now()
            });
            added++;
        }

        return added;
    }

    /**
     * Render all walls with a smooth pop-in appearance animation.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} cellSize
     * @param {number} now
     */
    draw(ctx, cellSize, now) {
        const animMs = 240;

        for (const w of this.items) {
            const t = Math.min(1, (now - w.spawnTime) / animMs);
            // Ease-out back feel
            const scale = t < 1 ? 0.4 + 0.6 * (1 - Math.pow(1 - t, 3)) : 1;
            const size = (cellSize - 4) * scale;
            const cx = w.x * cellSize + cellSize / 2;
            const cy = w.y * cellSize + cellSize / 2;

            ctx.save();
            ctx.globalAlpha = 0.35 + 0.65 * t;
            ctx.fillStyle = "#18252D";
            ctx.fillRect(cx - size / 2, cy - size / 2, size, size);

            ctx.strokeStyle = "#FF8B35";
            ctx.lineWidth = 2;
            ctx.strokeRect(cx - size / 2, cy - size / 2, size, size);

            // Inner rivet detail
            ctx.fillStyle = "rgba(255, 139, 53, 0.35)";
            ctx.fillRect(cx - size * 0.16, cy - size * 0.16, size * 0.32, size * 0.32);
            ctx.restore();
        }
    }
}
