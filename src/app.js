import { createCard, updateCard, deleteCard, moveCard, getCardById } from './kanban-data.js';
import { saveBoard, loadBoard } from './kanban-storage.js';
import { renderBoard, attachDragAndDrop, showCardForm } from './kanban-ui.js';

/**
 * Initialize the kanban board application.
 * Loads saved state from localStorage, renders the board, and wires up
 * all event handlers for drag-and-drop, card CRUD, and search/filter.
 * @param {HTMLElement} container - The root DOM element for the app.
 */
export function initApp(container) {
  let board = loadBoard();
  let searchQuery = '';

  /** Re-render the board and reattach event handlers. */
  function render() {
    renderBoard(container, board, searchQuery);
    attachDragAndDrop(container, board, handleMove);
    attachCardActions();
    attachSearchIfNeeded();
  }

  /** Handle moving a card to a different column via drag-and-drop. */
  function handleMove(cardId, targetColumn) {
    board = moveCard(board, cardId, targetColumn);
    saveBoard(board);
    render();
  }

  /** Attach click handlers for add/edit/delete card actions. */
  function attachCardActions() {
    container.addEventListener('click', (e) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;

      const action = target.dataset.action;
      if (!action) return;

      if (action === 'add-card') {
        const column = target.dataset.targetColumn;
        showCardForm(container, column, (formData) => {
          const { board: updated } = createCard(board, {
            title: formData.title,
            description: formData.description,
            column,
            color: formData.color,
          });
          board = updated;
          saveBoard(board);
          render();
        });
      }

      if (action === 'edit') {
        const cardId = target.dataset.targetCardId;
        const card = getCardById(board, cardId);
        if (!card) return;

        showCardForm(container, card.column, (formData) => {
          const { board: updated } = updateCard(board, cardId, {
            title: formData.title,
            description: formData.description,
            color: formData.color,
          });
          board = updated;
          saveBoard(board);
          render();
        }, card);
      }

      if (action === 'delete') {
        const cardId = target.dataset.targetCardId;
        board = deleteCard(board, cardId);
        saveBoard(board);
        render();
      }
    }, { once: true });
  }

  /** Ensure search input is present and attach filter handler. */
  function attachSearchIfNeeded() {
    let searchInput = container.querySelector('.search-input');
    if (!searchInput) {
      const searchContainer = document.createElement('div');
      searchContainer.classList.add('search-container');

      searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.name = 'search';
      searchInput.classList.add('search-input');
      searchInput.placeholder = 'Search cards...';
      searchInput.value = searchQuery;

      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        render();
      });

      searchContainer.appendChild(searchInput);
      container.insertBefore(searchContainer, container.firstChild);
    }
  }

  render();
}
