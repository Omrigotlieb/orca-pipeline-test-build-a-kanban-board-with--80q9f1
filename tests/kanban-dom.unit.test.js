import { describe, it, expect, vi, beforeEach } from 'vitest';

// Import DOM rendering and interaction modules
// These imports will fail until implementation exists — this is the RED phase
import {
  renderBoard,
  renderCard,
  renderColumn,
  attachDragAndDrop,
  showCardForm,
  getColumnCardCount,
} from '../src/kanban-ui.js';

import { getInitialState, createCard } from '../src/kanban-data.js';

// =============================================================================
// UNIT TESTS: DOM Rendering
// =============================================================================

describe('DOM Rendering', () => {

  describe('renderBoard', () => {
    it('should render three columns (To Do, In Progress, Done) when board is initialized', () => {
      const board = getInitialState();
      const container = document.createElement('div');
      renderBoard(container, board);

      const columns = container.querySelectorAll('[data-column]');
      expect(columns.length).toBe(3);

      const columnIds = Array.from(columns).map(col => col.dataset.column);
      expect(columnIds).toContain('todo');
      expect(columnIds).toContain('inprogress');
      expect(columnIds).toContain('done');
    });

    it('should display column headers with correct names when rendered', () => {
      const board = getInitialState();
      const container = document.createElement('div');
      renderBoard(container, board);

      const html = container.innerHTML;
      expect(html).toContain('To Do');
      expect(html).toContain('In Progress');
      expect(html).toContain('Done');
    });

    it('should render cards inside their respective columns when board has cards', () => {
      let board = getInitialState();
      const { board: b1 } = createCard(board, { title: 'Todo Card', description: 'A', column: 'todo', color: 'red' });
      const { board: b2 } = createCard(b1, { title: 'Progress Card', description: 'B', column: 'inprogress', color: 'blue' });

      const container = document.createElement('div');
      renderBoard(container, b2);

      const todoCol = container.querySelector('[data-column="todo"]');
      const inProgressCol = container.querySelector('[data-column="inprogress"]');

      expect(todoCol.textContent).toContain('Todo Card');
      expect(inProgressCol.textContent).toContain('Progress Card');
    });
  });

  describe('renderCard', () => {
    it('should create a card element with title and description when given card data', () => {
      const cardData = {
        id: 'card-1',
        title: 'Test Card',
        description: 'Test description',
        column: 'todo',
        color: 'red',
      };

      const element = renderCard(cardData);
      expect(element).toBeInstanceOf(HTMLElement);
      expect(element.textContent).toContain('Test Card');
      expect(element.textContent).toContain('Test description');
    });

    it('should set the draggable attribute to true on the card element', () => {
      const cardData = {
        id: 'card-2',
        title: 'Draggable',
        description: '',
        column: 'todo',
        color: 'blue',
      };

      const element = renderCard(cardData);
      expect(element.getAttribute('draggable')).toBe('true');
    });

    it('should apply the correct color label class when card has a color', () => {
      const colors = ['red', 'yellow', 'green', 'blue'];

      for (const color of colors) {
        const cardData = {
          id: `card-${color}`,
          title: `${color} card`,
          description: '',
          column: 'todo',
          color,
        };

        const element = renderCard(cardData);
        // The element or a child should indicate the color (via class or data attribute)
        const hasColor = element.classList.contains(`color-${color}`) ||
          element.dataset.color === color ||
          element.querySelector(`[class*="${color}"]`) !== null ||
          element.querySelector(`[data-color="${color}"]`) !== null;
        expect(hasColor).toBe(true);
      }
    });

    it('should include the card id as a data attribute for drag identification', () => {
      const cardData = {
        id: 'card-abc-123',
        title: 'ID card',
        description: '',
        column: 'todo',
        color: 'green',
      };

      const element = renderCard(cardData);
      expect(element.dataset.cardId || element.dataset.id).toBe('card-abc-123');
    });

    it('should include edit and delete buttons on the card element', () => {
      const cardData = {
        id: 'card-btns',
        title: 'Buttons card',
        description: '',
        column: 'todo',
        color: 'blue',
      };

      const element = renderCard(cardData);
      const buttons = element.querySelectorAll('button');
      expect(buttons.length).toBeGreaterThanOrEqual(2);

      const buttonTexts = Array.from(buttons).map(b => b.textContent.toLowerCase());
      const hasEdit = buttonTexts.some(t => t.includes('edit') || t.includes('✏') || t.includes('pencil'));
      const hasDelete = buttonTexts.some(t => t.includes('delete') || t.includes('🗑') || t.includes('×') || t.includes('remove'));
      expect(hasEdit || hasDelete).toBe(true);
    });
  });

  describe('renderColumn', () => {
    it('should display the card count badge showing the number of cards', () => {
      let board = getInitialState();
      const { board: b1 } = createCard(board, { title: 'C1', description: '', column: 'todo', color: 'red' });
      const { board: b2 } = createCard(b1, { title: 'C2', description: '', column: 'todo', color: 'blue' });

      const container = document.createElement('div');
      const column = renderColumn(container, b2, 'todo', 'To Do');

      // The column should show count of 2
      expect(column.textContent).toContain('2');
    });

    it('should include an add-card button in each column', () => {
      const board = getInitialState();
      const container = document.createElement('div');
      const column = renderColumn(container, board, 'todo', 'To Do');

      const addBtn = column.querySelector('[data-action="add-card"], .add-card-btn, button');
      expect(addBtn).not.toBeNull();
    });
  });

  describe('getColumnCardCount', () => {
    it('should return 0 when column is empty', () => {
      const board = getInitialState();
      expect(getColumnCardCount(board, 'todo')).toBe(0);
    });

    it('should return the correct count when column has multiple cards', () => {
      let board = getInitialState();
      const { board: b1 } = createCard(board, { title: 'A', description: '', column: 'done', color: 'red' });
      const { board: b2 } = createCard(b1, { title: 'B', description: '', column: 'done', color: 'blue' });
      const { board: b3 } = createCard(b2, { title: 'C', description: '', column: 'done', color: 'green' });

      expect(getColumnCardCount(b3, 'done')).toBe(3);
    });
  });
});

// =============================================================================
// UNIT TESTS: Drag and Drop
// =============================================================================

describe('Drag and Drop', () => {
  it('should set the card id in dataTransfer when dragstart fires on a card', () => {
    const cardData = {
      id: 'drag-card-1',
      title: 'Drag me',
      description: '',
      column: 'todo',
      color: 'red',
    };

    const element = renderCard(cardData);
    document.body.appendChild(element);

    // Create a mock drag event
    const dataTransferData = {};
    const dragEvent = new Event('dragstart', { bubbles: true });
    dragEvent.dataTransfer = {
      setData: vi.fn((key, value) => { dataTransferData[key] = value; }),
      getData: vi.fn((key) => dataTransferData[key]),
      effectAllowed: '',
    };

    element.dispatchEvent(dragEvent);
    expect(dragEvent.dataTransfer.setData).toHaveBeenCalledWith(
      'text/plain',
      'drag-card-1'
    );
  });

  it('should prevent default on dragover to allow dropping when dragover fires on a column', () => {
    const board = getInitialState();
    const container = document.createElement('div');
    renderBoard(container, board);
    attachDragAndDrop(container, board, vi.fn());

    const column = container.querySelector('[data-column="todo"]');
    const dragOverEvent = new Event('dragover', { bubbles: true, cancelable: true });
    dragOverEvent.preventDefault = vi.fn();
    dragOverEvent.dataTransfer = { dropEffect: '' };

    column.dispatchEvent(dragOverEvent);
    expect(dragOverEvent.preventDefault).toHaveBeenCalled();
  });

  it('should invoke the move callback with card id and target column when drop fires', () => {
    let board = getInitialState();
    const { board: b1, card } = createCard(board, {
      title: 'Drop me',
      description: '',
      column: 'todo',
      color: 'blue',
    });

    const container = document.createElement('div');
    renderBoard(container, b1);

    const moveCallback = vi.fn();
    attachDragAndDrop(container, b1, moveCallback);

    const inProgressCol = container.querySelector('[data-column="inprogress"]');
    const dropEvent = new Event('drop', { bubbles: true, cancelable: true });
    dropEvent.preventDefault = vi.fn();
    dropEvent.dataTransfer = {
      getData: vi.fn(() => card.id),
    };

    inProgressCol.dispatchEvent(dropEvent);
    expect(moveCallback).toHaveBeenCalledWith(card.id, 'inprogress');
  });
});

// =============================================================================
// UNIT TESTS: Card Form / Search UI
// =============================================================================

describe('Card Form', () => {
  it('should display a form with title, description, and color inputs when showCardForm is called', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    showCardForm(container, 'todo', vi.fn());

    const form = container.querySelector('form') || container.querySelector('[data-card-form]');
    expect(form).not.toBeNull();

    const titleInput = container.querySelector('input[name="title"], #card-title');
    const descInput = container.querySelector('textarea[name="description"], input[name="description"], #card-description');
    expect(titleInput).not.toBeNull();
    expect(descInput).not.toBeNull();
  });

  it('should include color selection options for red, yellow, green, and blue', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    showCardForm(container, 'todo', vi.fn());

    const html = container.innerHTML.toLowerCase();
    expect(html).toContain('red');
    expect(html).toContain('yellow');
    expect(html).toContain('green');
    expect(html).toContain('blue');
  });
});
