/**
 * Manages multiple food varieties, safe spawning, and collection burst animations.
 */

const FOOD_TYPES = [
    { id: "gold", color: "#FFD84D", stroke: "#B47700", highlight: "#FFF3B0", points: 1, radius: 9 },
    { id: "coral", color: "#FF6B6B", stroke: "#B8293D", highlight: "#FFC2C2", points: 2, radius: 9.5 },
    { id: "amber", color: "#FF8B35", stroke: "#A84E0D", highlight: "#FFD1AD", points: 1, radius: 8.5 }
];

export class FoodManager {
    /**
     * @param {number} cols - Grid columns.
     * @param {number} rows - Grid rows.
     * @param {number} [targetCount=4] - Number of active food balls to maintain.
     */
    constructor(cols, rows, targetCount = 4) {
        this.cols = cols;
        this.rows = rows;
        this.targetCount = targetCount;
        this.items = [];
        this.bursts = [];
        this.collectedCount = 0;
    }

    /**
     * Reset all food items, bursts, and collection counter.
     */
    reset() {
        this.items = [];
        this.bursts = [];
        this.collectedCount = 0;
    }

    /**
     * Check whether a food item already occupies (x, y).
     * @param {number} x
     * @param {number} y
     * @returns {boolean}
     */
    hasFoodAt(x, y) {
        return this.items.some(f => f.x === x && f.y === y);
    }

    /**
     * Spawn food until targetCount is reached, avoiding occupied cells.
     * @param {(x: number, y: number) => boolean} isOccupied
     */
    fillBoard(isOccupied) {
        while (this.items.length < this.targetCount) {
            if (!this.spawnOne(isOccupied)) {
                break;
            }
        }
    }

    /**
     * Spawn a single food ball on a free cell.
     * @param {(x: number, y: number) => boolean} isOccupied
     * @returns {boolean} True if spawned successfully.
     */
    spawnOne(isOccupied) {
        const freeCells = [];
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                if (!isOccupied(x, y) && !this.hasFoodAt(x, y)) {
                    freeCells.push({ x, y });
                }
            }
        }

        if (freeCells.length === 0) return false;

        const chosen = freeCells[Math.floor(Math.random() * freeCells.length)];
        const roll = Math.random();
        const type = roll < 0.18 ? FOOD_TYPES[1] : roll < 0.55 ? FOOD_TYPES[0] : FOOD_TYPES[2];

        this.items.push({
            x: chosen.x,
            y: chosen.y,
            type,
            spawnTime: performance.now()
        });
        return true;
    }

    /**
     * Consume food at (x, y) if present, triggering a collection burst.
     * @param {number} x
     * @param {number} y
     * @returns {{ points: number, color: string } | null}
     */
    consumeAt(x, y) {
        const idx = this.items.findIndex(f => f.x === x && f.y === y);
        if (idx === -1) return null;

        const [eaten] = this.items.splice(idx, 1);
        this.collectedCount += 1;
        this.bursts.push({
            x: eaten.x,
            y: eaten.y,
            color: eaten.type.color,
            points: eaten.type.points,
            startTime: performance.now()
        });

        return { points: eaten.type.points, color: eaten.type.color };
    }

    /**
     * Render all active food balls and collection animations.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} cellSize
     * @param {number} now - Current timestamp from performance.now().
     */
    draw(ctx, cellSize, now) {
        for (const f of this.items) {
            const age = (now - f.spawnTime) / 1000;
            const pulse = 1 + Math.sin(age * 4.5) * 0.08;
            const cx = f.x * cellSize + cellSize / 2;
            const cy = f.y * cellSize + cellSize / 2;
            const r = f.type.radius * pulse;

            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fillStyle = f.type.color;
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = f.type.stroke;
            ctx.stroke();

            // Specular highlight
            ctx.beginPath();
            ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.28, 0, Math.PI * 2);
            ctx.fillStyle = f.type.highlight;
            ctx.fill();
            ctx.restore();
        }

        // Collection burst animations
        const duration = 380;
        this.bursts = this.bursts.filter(b => now - b.startTime < duration);
        for (const b of this.bursts) {
            const t = (now - b.startTime) / duration;
            const cx = b.x * cellSize + cellSize / 2;
            const cy = b.y * cellSize + cellSize / 2;

            ctx.save();
            ctx.globalAlpha = 1 - t;
            ctx.strokeStyle = b.color;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, 8 + t * 14, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = "#FFFFFF";
            ctx.font = "bold 11px 'JetBrains Mono', monospace";
            ctx.textAlign = "center";
            ctx.fillText(`+${b.points}`, cx, cy - 6 - t * 14);
            ctx.restore();
        }
    }
}
