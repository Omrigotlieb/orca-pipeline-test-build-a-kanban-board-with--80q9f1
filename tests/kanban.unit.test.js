import { describe, it, expect, vi, beforeEach } from 'vitest';

// Import the modules that will be implemented
// These imports will fail until implementation exists — this is the RED phase
import {
  createCard,
  updateCard,
  deleteCard,
  moveCard,
  getCardsByColumn,
  getCardById,
  filterCards,
  generateId,
} from '../src/kanban-data.js';

import {
  saveBoard,
  loadBoard,
  getInitialState,
} from '../src/kanban-storage.js';

// =============================================================================
// UNIT TESTS: Card Data Model
// =============================================================================

describe('Card Data Model', () => {

  // --- Happy Path Tests ---

  describe('createCard', () => {
    it('should create a card with title, description, column, and color when valid inputs are provided', () => {
      const board = getInitialState();
      const result = createCard(board, {
        title: 'Fix login bug',
        description: 'Users cannot log in with email',
        column: 'todo',
        color: 'red',
      });

      expect(result.card).toBeDefined();
      expect(result.card.title).toBe('Fix login bug');
      expect(result.card.description).toBe('Users cannot log in with email');
      expect(result.card.column).toBe('todo');
      expect(result.card.color).toBe('red');
      expect(result.card.id).toBeDefined();
      expect(typeof result.card.id).toBe('string');
    });

    it('should add the new card to the board state when created', () => {
      const board = getInitialState();
      const { board: updatedBoard } = createCard(board, {
        title: 'New task',
        description: '',
        column: 'todo',
        color: 'green',
      });

      const cards = getCardsByColumn(updatedBoard, 'todo');
      expect(cards).toHaveLength(1);
      expect(cards[0].title).toBe('New task');
    });

    it('should assign a unique id to each new card when multiple cards are created', () => {
      let board = getInitialState();
      const { board: board1, card: card1 } = createCard(board, {
        title: 'Card 1',
        description: '',
        column: 'todo',
        color: 'blue',
      });
      const { board: board2, card: card2 } = createCard(board1, {
        title: 'Card 2',
        description: '',
        column: 'todo',
        color: 'yellow',
      });

      expect(card1.id).not.toBe(card2.id);
    });

    it('should default color to "blue" when no color is specified', () => {
      const board = getInitialState();
      const { card } = createCard(board, {
        title: 'No color card',
        description: 'Test',
        column: 'inprogress',
      });

      expect(card.color).toBe('blue');
    });
  });

  // --- Edge Case Tests ---

  describe('createCard — edge cases', () => {
    it('should handle empty description when creating a card', () => {
      const board = getInitialState();
      const { card } = createCard(board, {
        title: 'Title only',
        description: '',
        column: 'todo',
        color: 'green',
      });

      expect(card.description).toBe('');
      expect(card.title).toBe('Title only');
    });

    it('should trim whitespace from title when title has leading/trailing spaces', () => {
      const board = getInitialState();
      const { card } = createCard(board, {
        title: '  Trimmed Title  ',
        description: 'desc',
        column: 'todo',
        color: 'red',
      });

      expect(card.title).toBe('Trimmed Title');
    });

    it('should handle very long title and description when provided', () => {
      const board = getInitialState();
      const longTitle = 'A'.repeat(500);
      const longDesc = 'B'.repeat(2000);
      const { card } = createCard(board, {
        title: longTitle,
        description: longDesc,
        column: 'done',
        color: 'yellow',
      });

      expect(card.title).toBe(longTitle);
      expect(card.description).toBe(longDesc);
    });
  });

  // --- Error Handling Tests ---

  describe('createCard — error handling', () => {
    it('should throw an error when title is empty or whitespace-only', () => {
      const board = getInitialState();
      expect(() => createCard(board, {
        title: '',
        description: 'desc',
        column: 'todo',
        color: 'red',
      })).toThrow();

      expect(() => createCard(board, {
        title: '   ',
        description: 'desc',
        column: 'todo',
        color: 'red',
      })).toThrow();
    });

    it('should throw an error when column is invalid', () => {
      const board = getInitialState();
      expect(() => createCard(board, {
        title: 'Test',
        description: '',
        column: 'invalid-column',
        color: 'red',
      })).toThrow();
    });

    it('should throw an error when color is not one of the allowed values', () => {
      const board = getInitialState();
      expect(() => createCard(board, {
        title: 'Test',
        description: '',
        column: 'todo',
        color: 'purple',
      })).toThrow();
    });
  });

  // --- Update Card Tests ---

  describe('updateCard', () => {
    it('should update the title and description when valid updates are provided', () => {
      const board = getInitialState();
      const { board: boardWithCard, card } = createCard(board, {
        title: 'Original',
        description: 'Original desc',
        column: 'todo',
        color: 'red',
      });

      const { board: updatedBoard, card: updatedCard } = updateCard(boardWithCard, card.id, {
        title: 'Updated Title',
        description: 'Updated desc',
      });

      expect(updatedCard.title).toBe('Updated Title');
      expect(updatedCard.description).toBe('Updated desc');
      expect(updatedCard.color).toBe('red'); // unchanged
      expect(updatedCard.column).toBe('todo'); // unchanged
    });

    it('should update only the color when only color is provided', () => {
      const board = getInitialState();
      const { board: boardWithCard, card } = createCard(board, {
        title: 'Card',
        description: 'Desc',
        column: 'todo',
        color: 'red',
      });

      const { card: updatedCard } = updateCard(boardWithCard, card.id, {
        color: 'green',
      });

      expect(updatedCard.color).toBe('green');
      expect(updatedCard.title).toBe('Card');
    });

    it('should throw an error when updating a non-existent card', () => {
      const board = getInitialState();
      expect(() => updateCard(board, 'non-existent-id', {
        title: 'Test',
      })).toThrow();
    });
  });

  // --- Delete Card Tests ---

  describe('deleteCard', () => {
    it('should remove the card from the board when a valid card id is provided', () => {
      const board = getInitialState();
      const { board: boardWithCard, card } = createCard(board, {
        title: 'To Delete',
        description: '',
        column: 'todo',
        color: 'red',
      });

      const updatedBoard = deleteCard(boardWithCard, card.id);
      const cards = getCardsByColumn(updatedBoard, 'todo');
      expect(cards).toHaveLength(0);
    });

    it('should throw an error when deleting a non-existent card', () => {
      const board = getInitialState();
      expect(() => deleteCard(board, 'non-existent-id')).toThrow();
    });

    it('should not affect other cards when one card is deleted', () => {
      let board = getInitialState();
      const { board: b1, card: card1 } = createCard(board, {
        title: 'Keep',
        description: '',
        column: 'todo',
        color: 'blue',
      });
      const { board: b2, card: card2 } = createCard(b1, {
        title: 'Delete',
        description: '',
        column: 'todo',
        color: 'red',
      });

      const updatedBoard = deleteCard(b2, card2.id);
      const cards = getCardsByColumn(updatedBoard, 'todo');
      expect(cards).toHaveLength(1);
      expect(cards[0].id).toBe(card1.id);
    });
  });

  // --- Move Card Tests ---

  describe('moveCard', () => {
    it('should move a card from one column to another when valid column is provided', () => {
      const board = getInitialState();
      const { board: boardWithCard, card } = createCard(board, {
        title: 'Move me',
        description: '',
        column: 'todo',
        color: 'blue',
      });

      const updatedBoard = moveCard(boardWithCard, card.id, 'inprogress');
      const todoCards = getCardsByColumn(updatedBoard, 'todo');
      const inProgressCards = getCardsByColumn(updatedBoard, 'inprogress');

      expect(todoCards).toHaveLength(0);
      expect(inProgressCards).toHaveLength(1);
      expect(inProgressCards[0].id).toBe(card.id);
    });

    it('should keep the card in the same column when moved to the same column', () => {
      const board = getInitialState();
      const { board: boardWithCard, card } = createCard(board, {
        title: 'Stay',
        description: '',
        column: 'todo',
        color: 'green',
      });

      const updatedBoard = moveCard(boardWithCard, card.id, 'todo');
      const todoCards = getCardsByColumn(updatedBoard, 'todo');
      expect(todoCards).toHaveLength(1);
    });

    it('should throw an error when moving to an invalid column', () => {
      const board = getInitialState();
      const { board: boardWithCard, card } = createCard(board, {
        title: 'Move me',
        description: '',
        column: 'todo',
        color: 'blue',
      });

      expect(() => moveCard(boardWithCard, card.id, 'invalid')).toThrow();
    });
  });

  // --- Query/Filter Tests ---

  describe('getCardsByColumn', () => {
    it('should return an empty array when column has no cards', () => {
      const board = getInitialState();
      expect(getCardsByColumn(board, 'todo')).toEqual([]);
      expect(getCardsByColumn(board, 'inprogress')).toEqual([]);
      expect(getCardsByColumn(board, 'done')).toEqual([]);
    });

    it('should return only cards belonging to the specified column', () => {
      let board = getInitialState();
      const { board: b1 } = createCard(board, { title: 'Todo 1', description: '', column: 'todo', color: 'red' });
      const { board: b2 } = createCard(b1, { title: 'In Progress 1', description: '', column: 'inprogress', color: 'blue' });
      const { board: b3 } = createCard(b2, { title: 'Todo 2', description: '', column: 'todo', color: 'green' });

      const todoCards = getCardsByColumn(b3, 'todo');
      expect(todoCards).toHaveLength(2);
      expect(todoCards.map(c => c.title)).toContain('Todo 1');
      expect(todoCards.map(c => c.title)).toContain('Todo 2');
    });
  });

  describe('getCardById', () => {
    it('should return the card when a valid id is provided', () => {
      const board = getInitialState();
      const { board: updatedBoard, card } = createCard(board, {
        title: 'Find me',
        description: 'Here',
        column: 'done',
        color: 'yellow',
      });

      const found = getCardById(updatedBoard, card.id);
      expect(found).toBeDefined();
      expect(found.title).toBe('Find me');
    });

    it('should return null or undefined when card id does not exist', () => {
      const board = getInitialState();
      const found = getCardById(board, 'non-existent');
      expect(found).toBeFalsy();
    });
  });

  describe('filterCards', () => {
    it('should return cards matching the search query in title when query matches', () => {
      let board = getInitialState();
      const { board: b1 } = createCard(board, { title: 'Fix login bug', description: 'Auth issue', column: 'todo', color: 'red' });
      const { board: b2 } = createCard(b1, { title: 'Add dashboard', description: 'New feature', column: 'inprogress', color: 'blue' });
      const { board: b3 } = createCard(b2, { title: 'Fix logout bug', description: 'Session issue', column: 'done', color: 'green' });

      const results = filterCards(b3, 'fix');
      expect(results).toHaveLength(2);
      expect(results.map(c => c.title)).toContain('Fix login bug');
      expect(results.map(c => c.title)).toContain('Fix logout bug');
    });

    it('should return cards matching the search query in description when query matches description', () => {
      let board = getInitialState();
      const { board: b1 } = createCard(board, { title: 'Task A', description: 'Database migration needed', column: 'todo', color: 'red' });
      const { board: b2 } = createCard(b1, { title: 'Task B', description: 'UI styling fix', column: 'todo', color: 'blue' });

      const results = filterCards(b2, 'database');
      expect(results).toHaveLength(1);
      expect(results[0].title).toBe('Task A');
    });

    it('should return an empty array when no cards match the query', () => {
      let board = getInitialState();
      const { board: b1 } = createCard(board, { title: 'Card', description: 'Desc', column: 'todo', color: 'red' });

      const results = filterCards(b1, 'zzzznonexistent');
      expect(results).toEqual([]);
    });

    it('should be case-insensitive when filtering cards', () => {
      let board = getInitialState();
      const { board: b1 } = createCard(board, { title: 'UPPERCASE TITLE', description: '', column: 'todo', color: 'red' });

      const results = filterCards(b1, 'uppercase');
      expect(results).toHaveLength(1);
    });

    it('should return all cards when query is empty', () => {
      let board = getInitialState();
      const { board: b1 } = createCard(board, { title: 'A', description: '', column: 'todo', color: 'red' });
      const { board: b2 } = createCard(b1, { title: 'B', description: '', column: 'inprogress', color: 'blue' });

      const results = filterCards(b2, '');
      expect(results).toHaveLength(2);
    });
  });

  // --- generateId ---

  describe('generateId', () => {
    it('should generate a non-empty string id', () => {
      const id = generateId();
      expect(typeof id).toBe('string');
      expect(id.length).toBeGreaterThan(0);
    });

    it('should generate unique ids on successive calls', () => {
      const ids = new Set(Array.from({ length: 100 }, () => generateId()));
      expect(ids.size).toBe(100);
    });
  });
});

// =============================================================================
// UNIT TESTS: Local Storage Persistence
// =============================================================================

describe('Local Storage Persistence', () => {
  it('should save board state to localStorage when saveBoard is called', () => {
    let board = getInitialState();
    const { board: updated } = createCard(board, {
      title: 'Persist me',
      description: 'Test',
      column: 'todo',
      color: 'red',
    });

    saveBoard(updated);
    const raw = localStorage.getItem('kanban-board');
    expect(raw).toBeTruthy();

    const parsed = JSON.parse(raw);
    expect(parsed.cards).toBeDefined();
    expect(parsed.cards.length).toBe(1);
    expect(parsed.cards[0].title).toBe('Persist me');
  });

  it('should restore board state from localStorage when loadBoard is called', () => {
    let board = getInitialState();
    const { board: updated } = createCard(board, {
      title: 'Saved card',
      description: 'Loaded',
      column: 'inprogress',
      color: 'green',
    });

    saveBoard(updated);
    const loaded = loadBoard();
    const cards = getCardsByColumn(loaded, 'inprogress');
    expect(cards).toHaveLength(1);
    expect(cards[0].title).toBe('Saved card');
  });

  it('should return initial state when localStorage is empty', () => {
    localStorage.clear();
    const board = loadBoard();
    expect(board).toBeDefined();
    expect(getCardsByColumn(board, 'todo')).toEqual([]);
    expect(getCardsByColumn(board, 'inprogress')).toEqual([]);
    expect(getCardsByColumn(board, 'done')).toEqual([]);
  });

  it('should return initial state when localStorage contains invalid JSON', () => {
    localStorage.setItem('kanban-board', 'not-valid-json{{{');
    const board = loadBoard();
    expect(board).toBeDefined();
    expect(getCardsByColumn(board, 'todo')).toEqual([]);
  });
});

// =============================================================================
// UNIT TESTS: Initial State
// =============================================================================

describe('getInitialState', () => {
  it('should return a board with empty card arrays for all three columns', () => {
    const board = getInitialState();
    expect(board).toBeDefined();
    expect(getCardsByColumn(board, 'todo')).toEqual([]);
    expect(getCardsByColumn(board, 'inprogress')).toEqual([]);
    expect(getCardsByColumn(board, 'done')).toEqual([]);
  });

  it('should return a new object on each call to prevent shared state', () => {
    const board1 = getInitialState();
    const board2 = getInitialState();
    expect(board1).not.toBe(board2);
  });
});
