/**
 * Genuine FIFO (First-In, First-Out) Queue data structure.
 *
 * Uses a head-index pointer to achieve O(1) enqueue and O(1) amortized dequeue
 * without copying or shifting the underlying array on every worm movement.
 *
 * In Wormsurve:
 * - FRONT = oldest tail segment (first in, first out on dequeue)
 * - REAR  = newest head segment (last in via enqueue)
 */
export class Queue {
    #items = [];
    #head = 0;

    /**
     * Add an element to the REAR of the queue.
     * @template T
     * @param {T} item - Element to enqueue.
     * @returns {number} Updated size of the queue.
     */
    enqueue(item) {
        this.#items.push(item);
        return this.size();
    }

    /**
     * Remove and return the element at the FRONT of the queue.
     * Compacts storage only when unused prefix exceeds half the buffer.
     * @returns {*} The dequeued front element, or undefined if empty.
     */
    dequeue() {
        if (this.isEmpty()) {
            return undefined;
        }

        const item = this.#items[this.#head];
        this.#items[this.#head] = undefined;
        this.#head += 1;

        if (this.#head > 64 && this.#head * 2 >= this.#items.length) {
            this.#items = this.#items.slice(this.#head);
            this.#head = 0;
        }

        return item;
    }

    /**
     * Return the element at the FRONT of the queue without removing it.
     * @returns {*} Front element (oldest tail), or undefined if empty.
     */
    peek() {
        return this.isEmpty() ? undefined : this.#items[this.#head];
    }

    /**
     * Return the element at the REAR of the queue without removing it.
     * @returns {*} Rear element (newest head), or undefined if empty.
     */
    peekRear() {
        return this.isEmpty() ? undefined : this.#items[this.#items.length - 1];
    }

    /**
     * Return the number of elements currently in the queue.
     * @returns {number}
     */
    size() {
        return this.#items.length - this.#head;
    }

    /**
     * Check whether the queue has no elements.
     * @returns {boolean}
     */
    isEmpty() {
        return this.size() === 0;
    }

    /**
     * Remove all elements from the queue.
     */
    clear() {
        this.#items = [];
        this.#head = 0;
    }

    /**
     * Iterate over elements from FRONT (index 0) to REAR (index size - 1)
     * without copying the underlying array.
     * @param {(item: *, index: number, length: number) => void} callback
     */
    forEach(callback) {
        const len = this.size();
        for (let i = 0; i < len; i++) {
            callback(this.#items[this.#head + i], i, len);
        }
    }

    /**
     * Test whether at least one element from FRONT + skipFront to REAR
     * satisfies the predicate, without allocating a sliced copy.
     * @param {(item: *, index: number) => boolean} predicate
     * @param {number} [skipFront=0] - Number of front elements to skip.
     * @returns {boolean}
     */
    some(predicate, skipFront = 0) {
        const len = this.size();
        for (let i = skipFront; i < len; i++) {
            if (predicate(this.#items[this.#head + i], i)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Standard iterator from FRONT to REAR.
     */
    *[Symbol.iterator]() {
        for (let i = this.#head; i < this.#items.length; i++) {
            yield this.#items[i];
        }
    }
}
