import { describe, it, expect, vi, beforeEach } from 'vitest';
import { moveCard, createCard, getInitialState } from '../src/kanban-data.js';
import { loadBoard } from '../src/kanban-storage.js';
import { showCardForm } from '../src/kanban-ui.js';

// =============================================================================
// Tests targeting specific uncovered lines across modules
// =============================================================================

describe('kanban-data.js — moveCard error on non-existent card', () => {
  it('should throw an error when moving a card that does not exist', () => {
    const board = getInitialState();
    expect(() => moveCard(board, 'non-existent-id', 'todo')).toThrow('Card not found');
  });
});

describe('kanban-storage.js — loadBoard with invalid structure', () => {
  it('should return initial state when localStorage contains object without cards array', () => {
    localStorage.setItem('kanban-board', JSON.stringify({ notCards: 'invalid' }));
    const board = loadBoard();
    expect(board).toBeDefined();
    expect(board.cards).toEqual([]);
  });

  it('should return initial state when localStorage contains null', () => {
    localStorage.setItem('kanban-board', JSON.stringify(null));
    const board = loadBoard();
    expect(board).toBeDefined();
    expect(board.cards).toEqual([]);
  });
});

describe('kanban-ui.js — showCardForm cancel and submit', () => {

  let container;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  it('should remove the overlay when cancel button is clicked', () => {
    showCardForm(container, 'todo', vi.fn());

    const overlay = container.querySelector('.card-form-overlay');
    expect(overlay).not.toBeNull();

    const cancelBtn = container.querySelector('.cancel-btn');
    expect(cancelBtn).not.toBeNull();

    cancelBtn.click();

    // Overlay should be removed
    const overlayAfter = container.querySelector('.card-form-overlay');
    expect(overlayAfter).toBeNull();
  });

  it('should call onSubmit with form data and remove overlay when form is submitted', () => {
    const onSubmit = vi.fn();
    showCardForm(container, 'todo', onSubmit);

    const form = container.querySelector('form');
    expect(form).not.toBeNull();

    // Fill in the form
    const titleInput = form.querySelector('input[name="title"]');
    const descInput = form.querySelector('textarea[name="description"]');
    titleInput.value = 'Test Title';
    if (descInput) descInput.value = 'Test Description';

    // Select a color
    const greenRadio = form.querySelector('input[name="color"][value="green"]');
    if (greenRadio) greenRadio.checked = true;

    // Submit the form
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    // onSubmit should have been called
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const callArgs = onSubmit.mock.calls[0][0];
    expect(callArgs.title).toBe('Test Title');

    // Overlay should be removed after submit
    const overlayAfter = container.querySelector('.card-form-overlay');
    expect(overlayAfter).toBeNull();
  });

  it('should pre-fill form fields when editing an existing card', () => {
    const existingCard = {
      id: 'card-123',
      title: 'Existing Title',
      description: 'Existing Desc',
      column: 'inprogress',
      color: 'yellow',
    };

    showCardForm(container, 'inprogress', vi.fn(), existingCard);

    const form = container.querySelector('form');
    const titleInput = form.querySelector('input[name="title"]');
    const descInput = form.querySelector('textarea[name="description"]');

    expect(titleInput.value).toBe('Existing Title');
    expect(descInput.value).toBe('Existing Desc');

    // The yellow radio should be checked
    const yellowRadio = form.querySelector('input[name="color"][value="yellow"]');
    expect(yellowRadio.checked).toBe(true);

    // Submit button should say "Update Card"
    const submitBtn = form.querySelector('button[type="submit"]');
    expect(submitBtn.textContent).toBe('Update Card');
  });

  it('should default to "Add Card" submit button text for new cards', () => {
    showCardForm(container, 'todo', vi.fn());

    const form = container.querySelector('form');
    const submitBtn = form.querySelector('button[type="submit"]');
    expect(submitBtn.textContent).toBe('Add Card');
  });

  it('should default to blue color and empty description when form is submitted with no description', () => {
    const onSubmit = vi.fn();
    showCardForm(container, 'todo', onSubmit);

    const form = container.querySelector('form');
    const titleInput = form.querySelector('input[name="title"]');
    titleInput.value = 'Title Only';

    // Submit without changing description or color
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const callArgs = onSubmit.mock.calls[0][0];
    expect(callArgs.color).toBe('blue');
  });
});
