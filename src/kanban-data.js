/** Valid column identifiers for the kanban board */
const VALID_COLUMNS = ['todo', 'inprogress', 'done'];

/** Valid color labels for cards */
const VALID_COLORS = ['red', 'yellow', 'green', 'blue'];

/** Default color assigned to new cards when none is specified */
const DEFAULT_COLOR = 'blue';

/**
 * Generate a unique identifier string.
 * @returns {string} A unique ID combining timestamp and random component.
 */
export function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Return a fresh initial board state with an empty cards array.
 * @returns {{ cards: Array<Object> }} A new board object.
 */
export function getInitialState() {
  return { cards: [] };
}

/**
 * Create a new card and add it to the board.
 * @param {{ cards: Array<Object> }} board - The current board state.
 * @param {{ title: string, description: string, column: string, color?: string }} cardData - Card properties.
 * @returns {{ board: { cards: Array<Object> }, card: Object }} Updated board and the created card.
 * @throws {Error} If title is empty/whitespace, column is invalid, or color is invalid.
 */
export function createCard(board, { title, description, column, color }) {
  const trimmedTitle = (title || '').trim();
  if (!trimmedTitle) {
    throw new Error('Card title cannot be empty');
  }

  if (!VALID_COLUMNS.includes(column)) {
    throw new Error(`Invalid column: ${column}. Must be one of: ${VALID_COLUMNS.join(', ')}`);
  }

  const resolvedColor = color === undefined || color === null ? DEFAULT_COLOR : color;
  if (!VALID_COLORS.includes(resolvedColor)) {
    throw new Error(`Invalid color: ${resolvedColor}. Must be one of: ${VALID_COLORS.join(', ')}`);
  }

  const card = {
    id: generateId(),
    title: trimmedTitle,
    description: description ?? '',
    column,
    color: resolvedColor,
  };

  const updatedBoard = {
    ...board,
    cards: [...board.cards, card],
  };

  return { board: updatedBoard, card };
}

/**
 * Update an existing card's properties.
 * @param {{ cards: Array<Object> }} board - The current board state.
 * @param {string} cardId - The ID of the card to update.
 * @param {Object} updates - Properties to update (title, description, color).
 * @returns {{ board: { cards: Array<Object> }, card: Object }} Updated board and card.
 * @throws {Error} If the card is not found.
 */
export function updateCard(board, cardId, updates) {
  const index = board.cards.findIndex(c => c.id === cardId);
  if (index === -1) {
    throw new Error(`Card not found: ${cardId}`);
  }

  const existingCard = board.cards[index];
  const updatedCard = { ...existingCard, ...updates };

  const updatedCards = [...board.cards];
  updatedCards[index] = updatedCard;

  const updatedBoard = { ...board, cards: updatedCards };
  return { board: updatedBoard, card: updatedCard };
}

/**
 * Delete a card from the board.
 * @param {{ cards: Array<Object> }} board - The current board state.
 * @param {string} cardId - The ID of the card to delete.
 * @returns {{ cards: Array<Object> }} Updated board without the deleted card.
 * @throws {Error} If the card is not found.
 */
export function deleteCard(board, cardId) {
  const index = board.cards.findIndex(c => c.id === cardId);
  if (index === -1) {
    throw new Error(`Card not found: ${cardId}`);
  }

  return {
    ...board,
    cards: board.cards.filter(c => c.id !== cardId),
  };
}

/**
 * Move a card to a different column.
 * @param {{ cards: Array<Object> }} board - The current board state.
 * @param {string} cardId - The ID of the card to move.
 * @param {string} targetColumn - The destination column.
 * @returns {{ cards: Array<Object> }} Updated board with the card in the new column.
 * @throws {Error} If the card is not found or column is invalid.
 */
export function moveCard(board, cardId, targetColumn) {
  if (!VALID_COLUMNS.includes(targetColumn)) {
    throw new Error(`Invalid column: ${targetColumn}. Must be one of: ${VALID_COLUMNS.join(', ')}`);
  }

  const index = board.cards.findIndex(c => c.id === cardId);
  if (index === -1) {
    throw new Error(`Card not found: ${cardId}`);
  }

  const updatedCards = [...board.cards];
  updatedCards[index] = { ...updatedCards[index], column: targetColumn };

  return { ...board, cards: updatedCards };
}

/**
 * Get all cards belonging to a specific column.
 * @param {{ cards: Array<Object> }} board - The current board state.
 * @param {string} column - The column identifier.
 * @returns {Array<Object>} Cards in the specified column.
 */
export function getCardsByColumn(board, column) {
  return board.cards.filter(c => c.column === column);
}

/**
 * Find a card by its ID.
 * @param {{ cards: Array<Object> }} board - The current board state.
 * @param {string} cardId - The card ID to search for.
 * @returns {Object|undefined} The card if found, or undefined.
 */
export function getCardById(board, cardId) {
  return board.cards.find(c => c.id === cardId);
}

/**
 * Filter cards by a search query matching title or description (case-insensitive).
 * @param {{ cards: Array<Object> }} board - The current board state.
 * @param {string} query - The search query.
 * @returns {Array<Object>} Cards matching the query.
 */
export function filterCards(board, query) {
  if (!query || query.trim() === '') {
    return [...board.cards];
  }

  const lowerQuery = query.toLowerCase();
  return board.cards.filter(c =>
    c.title.toLowerCase().includes(lowerQuery) ||
    c.description.toLowerCase().includes(lowerQuery)
  );
}
