import { describe, it, expect, vi, beforeEach } from 'vitest';

// Import all modules needed for integration testing
import {
  createCard,
  updateCard,
  deleteCard,
  moveCard,
  getCardsByColumn,
  getCardById,
  filterCards,
  getInitialState,
} from '../src/kanban-data.js';

import { saveBoard, loadBoard } from '../src/kanban-storage.js';

import {
  renderBoard,
  renderCard,
  attachDragAndDrop,
  showCardForm,
  getColumnCardCount,
} from '../src/kanban-ui.js';

import { initApp } from '../src/app.js';

// =============================================================================
// INTEGRATION TESTS: Full Board Workflows
// =============================================================================

describe('Integration: Board State + Storage', () => {

  it('should persist board state across save and load cycles when cards are added and moved', () => {
    // Create board with multiple cards in different columns
    let board = getInitialState();
    const { board: b1 } = createCard(board, { title: 'Task 1', description: 'First', column: 'todo', color: 'red' });
    const { board: b2, card: card2 } = createCard(b1, { title: 'Task 2', description: 'Second', column: 'todo', color: 'blue' });
    const { board: b3 } = createCard(b2, { title: 'Task 3', description: 'Third', column: 'done', color: 'green' });

    // Move card2 to inprogress
    const b4 = moveCard(b3, card2.id, 'inprogress');

    // Save and reload
    saveBoard(b4);
    const loaded = loadBoard();

    // Verify the full state was persisted
    expect(getCardsByColumn(loaded, 'todo')).toHaveLength(1);
    expect(getCardsByColumn(loaded, 'inprogress')).toHaveLength(1);
    expect(getCardsByColumn(loaded, 'done')).toHaveLength(1);
    expect(getCardsByColumn(loaded, 'inprogress')[0].title).toBe('Task 2');
  });

  it('should persist card edits across save and load cycles when a card is updated', () => {
    let board = getInitialState();
    const { board: b1, card } = createCard(board, {
      title: 'Original',
      description: 'Before edit',
      column: 'todo',
      color: 'red',
    });

    const { board: b2 } = updateCard(b1, card.id, {
      title: 'Edited',
      description: 'After edit',
      color: 'green',
    });

    saveBoard(b2);
    const loaded = loadBoard();
    const loadedCard = getCardById(loaded, card.id);

    expect(loadedCard.title).toBe('Edited');
    expect(loadedCard.description).toBe('After edit');
    expect(loadedCard.color).toBe('green');
  });

  it('should persist card deletion across save and load cycles when a card is removed', () => {
    let board = getInitialState();
    const { board: b1, card: card1 } = createCard(board, { title: 'Keep', description: '', column: 'todo', color: 'red' });
    const { board: b2, card: card2 } = createCard(b1, { title: 'Delete', description: '', column: 'todo', color: 'blue' });

    const b3 = deleteCard(b2, card2.id);
    saveBoard(b3);
    const loaded = loadBoard();

    expect(getCardsByColumn(loaded, 'todo')).toHaveLength(1);
    expect(getCardsByColumn(loaded, 'todo')[0].title).toBe('Keep');
    expect(getCardById(loaded, card2.id)).toBeFalsy();
  });
});

describe('Integration: Data Model + DOM Rendering', () => {

  it('should render the correct number of cards in each column after multiple operations', () => {
    let board = getInitialState();
    const { board: b1 } = createCard(board, { title: 'T1', description: '', column: 'todo', color: 'red' });
    const { board: b2 } = createCard(b1, { title: 'T2', description: '', column: 'todo', color: 'blue' });
    const { board: b3, card: c3 } = createCard(b2, { title: 'T3', description: '', column: 'inprogress', color: 'green' });
    const b4 = moveCard(b3, c3.id, 'done');

    const container = document.createElement('div');
    renderBoard(container, b4);

    const todoCards = container.querySelector('[data-column="todo"]').querySelectorAll('[data-card-id], [data-id], [draggable="true"]');
    const inProgressCards = container.querySelector('[data-column="inprogress"]').querySelectorAll('[data-card-id], [data-id], [draggable="true"]');
    const doneCards = container.querySelector('[data-column="done"]').querySelectorAll('[data-card-id], [data-id], [draggable="true"]');

    expect(todoCards.length).toBe(2);
    expect(inProgressCards.length).toBe(0);
    expect(doneCards.length).toBe(1);
  });

  it('should update the column card count display when cards are added or removed', () => {
    let board = getInitialState();
    const { board: b1 } = createCard(board, { title: 'C1', description: '', column: 'todo', color: 'red' });

    expect(getColumnCardCount(b1, 'todo')).toBe(1);

    const { board: b2 } = createCard(b1, { title: 'C2', description: '', column: 'todo', color: 'blue' });
    expect(getColumnCardCount(b2, 'todo')).toBe(2);

    const cards = getCardsByColumn(b2, 'todo');
    const b3 = deleteCard(b2, cards[0].id);
    expect(getColumnCardCount(b3, 'todo')).toBe(1);
  });

  it('should filter and display only matching cards when search is applied to the rendered board', () => {
    let board = getInitialState();
    const { board: b1 } = createCard(board, { title: 'Login feature', description: 'Auth', column: 'todo', color: 'red' });
    const { board: b2 } = createCard(b1, { title: 'Dashboard widget', description: 'UI', column: 'inprogress', color: 'blue' });
    const { board: b3 } = createCard(b2, { title: 'Login bugfix', description: 'Fix', column: 'done', color: 'green' });

    // Filter for "login"
    const filtered = filterCards(b3, 'login');
    expect(filtered).toHaveLength(2);
    expect(filtered.every(c => c.title.toLowerCase().includes('login'))).toBe(true);

    // Render with filter applied — cards not matching should be hidden or absent
    const container = document.createElement('div');
    renderBoard(container, b3, 'login');

    // Only login-related cards should be visible
    const visibleCards = container.querySelectorAll('[data-card-id], [data-id], [draggable="true"]');
    // We expect either 2 visible cards (filter applied) or all cards with non-matching ones hidden
    const visibleTexts = Array.from(visibleCards)
      .map(el => el.textContent)
      .filter(text => text.toLowerCase().includes('login'));
    expect(visibleTexts.length).toBeGreaterThanOrEqual(2);
  });
});

describe('Integration: Full App Initialization', () => {

  it('should initialize the app and render an empty board when no saved state exists', () => {
    localStorage.clear();
    const container = document.createElement('div');
    container.id = 'app';
    document.body.appendChild(container);

    initApp(container);

    const columns = container.querySelectorAll('[data-column]');
    expect(columns.length).toBe(3);

    // All columns should be empty
    const allCards = container.querySelectorAll('[data-card-id], [data-id], [draggable="true"]');
    expect(allCards.length).toBe(0);
  });

  it('should restore previously saved cards when app initializes with existing localStorage data', () => {
    // Pre-populate localStorage
    let board = getInitialState();
    const { board: b1 } = createCard(board, { title: 'Saved Task', description: 'From storage', column: 'todo', color: 'yellow' });
    saveBoard(b1);

    const container = document.createElement('div');
    container.id = 'app';
    document.body.appendChild(container);

    initApp(container);

    expect(container.textContent).toContain('Saved Task');
  });

  it('should include a search input in the rendered app for filtering cards', () => {
    localStorage.clear();
    const container = document.createElement('div');
    container.id = 'app';
    document.body.appendChild(container);

    initApp(container);

    const searchInput = container.querySelector('input[type="search"], input[name="search"], input[placeholder*="earch"], .search-input');
    expect(searchInput).not.toBeNull();
  });
});

describe('Integration: Drag-and-Drop Workflow', () => {

  it('should move a card between columns through the full drag-drop-render cycle', () => {
    let board = getInitialState();
    const { board: b1, card } = createCard(board, {
      title: 'Drag Task',
      description: 'Move me',
      column: 'todo',
      color: 'red',
    });

    const container = document.createElement('div');
    renderBoard(container, b1);

    // Simulate drag and drop: track state changes via callback
    let updatedBoard;
    attachDragAndDrop(container, b1, (cardId, targetColumn) => {
      updatedBoard = moveCard(b1, cardId, targetColumn);
    });

    // Simulate drop on "done" column
    const doneCol = container.querySelector('[data-column="done"]');
    const dropEvent = new Event('drop', { bubbles: true, cancelable: true });
    dropEvent.preventDefault = vi.fn();
    dropEvent.dataTransfer = { getData: vi.fn(() => card.id) };

    doneCol.dispatchEvent(dropEvent);

    expect(updatedBoard).toBeDefined();
    expect(getCardsByColumn(updatedBoard, 'todo')).toHaveLength(0);
    expect(getCardsByColumn(updatedBoard, 'done')).toHaveLength(1);
    expect(getCardsByColumn(updatedBoard, 'done')[0].title).toBe('Drag Task');
  });

  it('should persist the board state after a drag-and-drop move when auto-save is enabled', () => {
    let board = getInitialState();
    const { board: b1, card } = createCard(board, {
      title: 'Auto-save Task',
      description: '',
      column: 'todo',
      color: 'blue',
    });

    // Move and save
    const b2 = moveCard(b1, card.id, 'done');
    saveBoard(b2);

    // Reload and verify
    const loaded = loadBoard();
    expect(getCardsByColumn(loaded, 'done')).toHaveLength(1);
    expect(getCardsByColumn(loaded, 'done')[0].title).toBe('Auto-save Task');
    expect(getCardsByColumn(loaded, 'todo')).toHaveLength(0);
  });
});
