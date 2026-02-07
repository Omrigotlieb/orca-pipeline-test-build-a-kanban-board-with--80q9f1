import { describe, it, expect, vi, beforeEach } from 'vitest';
import { initApp } from '../src/app.js';
import { createCard, getInitialState, getCardsByColumn } from '../src/kanban-data.js';
import { saveBoard, loadBoard } from '../src/kanban-storage.js';

// =============================================================================
// UNIT TESTS: App Module (initApp) — Card Actions & Search
// =============================================================================

describe('initApp — card actions', () => {

  let container;

  beforeEach(() => {
    container = document.createElement('div');
    container.id = 'app';
    document.body.appendChild(container);
  });

  it('should add a new card when the add-card button is clicked and form is submitted', () => {
    localStorage.clear();
    initApp(container);

    // Find the "add card" button for the todo column
    const addBtn = container.querySelector('[data-action="add-card"][data-target-column="todo"]');
    expect(addBtn).not.toBeNull();

    // Click to trigger the form
    addBtn.click();

    // The form overlay should now be shown
    const form = container.querySelector('form');
    expect(form).not.toBeNull();

    // Fill in the form fields
    const titleInput = form.querySelector('input[name="title"]');
    const descInput = form.querySelector('textarea[name="description"], input[name="description"]');
    titleInput.value = 'New Task';
    if (descInput) descInput.value = 'A description';

    // Select a color radio button
    const colorRadio = form.querySelector('input[name="color"][value="red"]');
    if (colorRadio) colorRadio.checked = true;

    // Submit the form
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    // After submit, the card should be rendered and saved
    expect(container.textContent).toContain('New Task');

    // Verify saved to localStorage
    const loaded = loadBoard();
    const todoCards = getCardsByColumn(loaded, 'todo');
    expect(todoCards.length).toBeGreaterThanOrEqual(1);
    expect(todoCards.some(c => c.title === 'New Task')).toBe(true);
  });

  it('should edit a card when the edit button is clicked and form is submitted', () => {
    // Pre-populate with a card
    let board = getInitialState();
    const { board: b1, card } = createCard(board, {
      title: 'Original Title',
      description: 'Original Desc',
      column: 'todo',
      color: 'blue',
    });
    saveBoard(b1);

    initApp(container);

    // Find the edit button for this card
    const editBtn = container.querySelector(`[data-action="edit"][data-target-card-id="${card.id}"]`);
    expect(editBtn).not.toBeNull();

    // Click to trigger the edit form
    editBtn.click();

    // The form should now appear pre-filled
    const form = container.querySelector('form');
    expect(form).not.toBeNull();

    const titleInput = form.querySelector('input[name="title"]');
    expect(titleInput.value).toBe('Original Title');

    // Update the title
    titleInput.value = 'Updated Title';

    // Submit the form
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    // Verify the card was updated in the DOM
    expect(container.textContent).toContain('Updated Title');

    // Verify saved to localStorage
    const loaded = loadBoard();
    const todoCards = getCardsByColumn(loaded, 'todo');
    expect(todoCards.some(c => c.title === 'Updated Title')).toBe(true);
  });

  it('should delete a card when the delete button is clicked', () => {
    // Pre-populate with a card
    let board = getInitialState();
    const { board: b1, card } = createCard(board, {
      title: 'Delete Me',
      description: '',
      column: 'todo',
      color: 'red',
    });
    saveBoard(b1);

    initApp(container);

    // Card should be visible
    expect(container.textContent).toContain('Delete Me');

    // Find the delete button
    const deleteBtn = container.querySelector(`[data-action="delete"][data-target-card-id="${card.id}"]`);
    expect(deleteBtn).not.toBeNull();

    // Click delete
    deleteBtn.click();

    // Card should be removed from DOM
    expect(container.textContent).not.toContain('Delete Me');

    // Verify removed from localStorage
    const loaded = loadBoard();
    const todoCards = getCardsByColumn(loaded, 'todo');
    expect(todoCards).toHaveLength(0);
  });

  it('should ignore clicks on elements without data-action', () => {
    localStorage.clear();
    initApp(container);

    // Click on a non-action element (e.g. the board itself)
    const boardEl = container.querySelector('.kanban-board');
    expect(boardEl).not.toBeNull();

    // This should not throw or break anything
    boardEl.click();

    // Board should still be intact
    const columns = container.querySelectorAll('[data-column]');
    expect(columns.length).toBe(3);
  });

  it('should ignore edit action for non-existent card id', () => {
    localStorage.clear();
    initApp(container);

    // Create a fake edit button with a non-existent card id
    const fakeBtn = document.createElement('button');
    fakeBtn.dataset.action = 'edit';
    fakeBtn.dataset.targetCardId = 'non-existent-id';
    container.appendChild(fakeBtn);

    // Click should not throw
    fakeBtn.click();

    // Board should still render correctly
    const columns = container.querySelectorAll('[data-column]');
    expect(columns.length).toBe(3);
  });
});

describe('initApp — search functionality', () => {

  let container;

  beforeEach(() => {
    container = document.createElement('div');
    container.id = 'app';
    document.body.appendChild(container);
  });

  it('should filter displayed cards when search input value changes', () => {
    // Pre-populate with cards
    let board = getInitialState();
    const { board: b1 } = createCard(board, {
      title: 'Login feature',
      description: 'Auth work',
      column: 'todo',
      color: 'red',
    });
    const { board: b2 } = createCard(b1, {
      title: 'Dashboard widget',
      description: 'UI component',
      column: 'inprogress',
      color: 'blue',
    });
    saveBoard(b2);

    initApp(container);

    // Both cards should be visible initially
    expect(container.textContent).toContain('Login feature');
    expect(container.textContent).toContain('Dashboard widget');

    // Find the search input
    const searchInput = container.querySelector('.search-input');
    expect(searchInput).not.toBeNull();

    // Type in the search input to filter
    searchInput.value = 'login';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));

    // Only the matching card should be visible
    const visibleCards = container.querySelectorAll('[draggable="true"]');
    const visibleTitles = Array.from(visibleCards).map(c => c.textContent);
    expect(visibleTitles.some(t => t.includes('Login feature'))).toBe(true);
    expect(visibleTitles.some(t => t.includes('Dashboard widget'))).toBe(false);
  });

  it('should not create duplicate search inputs on re-render', () => {
    localStorage.clear();
    initApp(container);

    // There should be exactly one search input
    const searchInputs = container.querySelectorAll('.search-input');
    expect(searchInputs.length).toBe(1);
  });
});

describe('initApp — drag and drop integration', () => {

  let container;

  beforeEach(() => {
    container = document.createElement('div');
    container.id = 'app';
    document.body.appendChild(container);
  });

  it('should move a card and re-render when a drag-and-drop occurs via handleMove', () => {
    // Pre-populate with a card
    let board = getInitialState();
    const { board: b1, card } = createCard(board, {
      title: 'Drag Me',
      description: '',
      column: 'todo',
      color: 'green',
    });
    saveBoard(b1);

    initApp(container);

    // Card should be in todo column
    const todoCol = container.querySelector('[data-column="todo"]');
    expect(todoCol.textContent).toContain('Drag Me');

    // Simulate a drop on the "done" column
    const doneCol = container.querySelector('[data-column="done"]');
    const dropEvent = new Event('drop', { bubbles: true, cancelable: true });
    dropEvent.preventDefault = vi.fn();
    dropEvent.dataTransfer = {
      getData: vi.fn(() => card.id),
    };

    doneCol.dispatchEvent(dropEvent);

    // After the drop, the card should be in the done column
    const updatedDoneCol = container.querySelector('[data-column="done"]');
    expect(updatedDoneCol.textContent).toContain('Drag Me');

    // Verify persisted to localStorage
    const loaded = loadBoard();
    expect(getCardsByColumn(loaded, 'done')).toHaveLength(1);
    expect(getCardsByColumn(loaded, 'todo')).toHaveLength(0);
  });
});
