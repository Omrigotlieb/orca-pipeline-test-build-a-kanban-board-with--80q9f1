import { getInitialState } from './kanban-data.js';

/** localStorage key for persisting board state */
const STORAGE_KEY = 'kanban-board';

/**
 * Save board state to localStorage.
 * @param {{ cards: Array<Object> }} board - The board state to persist.
 */
export function saveBoard(board) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
}

/**
 * Load board state from localStorage.
 * Returns the initial state if no saved data exists or if the data is invalid.
 * @returns {{ cards: Array<Object> }} The restored board state or initial state.
 */
export function loadBoard() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return getInitialState();
    }

    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.cards)) {
      return getInitialState();
    }

    return parsed;
  } catch {
    return getInitialState();
  }
}

/**
 * Return a fresh initial board state. Re-exported for convenience.
 * @returns {{ cards: Array<Object> }} A new board object.
 */
export { getInitialState } from './kanban-data.js';
