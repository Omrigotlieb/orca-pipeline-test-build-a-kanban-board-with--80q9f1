import { getCardsByColumn, filterCards } from './kanban-data.js';

/** Column definitions with their IDs and display names */
const COLUMNS = [
  { id: 'todo', name: 'To Do' },
  { id: 'inprogress', name: 'In Progress' },
  { id: 'done', name: 'Done' },
];

/** Available color options for card labels */
const COLOR_OPTIONS = ['red', 'yellow', 'green', 'blue'];

/**
 * Render a single card as an HTML element.
 * @param {Object} cardData - The card data with id, title, description, column, color.
 * @returns {HTMLElement} The card DOM element.
 */
export function renderCard(cardData) {
  const card = document.createElement('article');
  card.classList.add('kanban-card', `color-${cardData.color}`);
  card.dataset.cardId = cardData.id;
  card.dataset.color = cardData.color;
  card.setAttribute('draggable', 'true');

  const titleEl = document.createElement('h3');
  titleEl.classList.add('card-title');
  titleEl.textContent = cardData.title;

  const descEl = document.createElement('p');
  descEl.classList.add('card-description');
  descEl.textContent = cardData.description;

  const actions = document.createElement('div');
  actions.classList.add('card-actions');

  const editBtn = document.createElement('button');
  editBtn.classList.add('edit-btn');
  editBtn.textContent = 'Edit';
  editBtn.dataset.action = 'edit';
  editBtn.dataset.targetCardId = cardData.id;

  const deleteBtn = document.createElement('button');
  deleteBtn.classList.add('delete-btn');
  deleteBtn.textContent = 'Delete';
  deleteBtn.dataset.action = 'delete';
  deleteBtn.dataset.targetCardId = cardData.id;

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  card.appendChild(titleEl);
  card.appendChild(descEl);
  card.appendChild(actions);

  card.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('text/plain', cardData.id);
    e.dataTransfer.effectAllowed = 'move';
  });

  return card;
}

/**
 * Render a single column with its header, card count, cards, and add button.
 * @param {HTMLElement} container - Parent container (unused but kept for API consistency).
 * @param {{ cards: Array<Object> }} board - The current board state.
 * @param {string} columnId - The column identifier.
 * @param {string} columnName - The display name for the column header.
 * @param {string} [searchQuery] - Optional search filter.
 * @returns {HTMLElement} The column DOM element.
 */
export function renderColumn(container, board, columnId, columnName, searchQuery) {
  const column = document.createElement('section');
  column.classList.add('kanban-column');
  column.dataset.column = columnId;

  const header = document.createElement('div');
  header.classList.add('column-header');

  const title = document.createElement('h2');
  title.textContent = columnName;

  const allColumnCards = getCardsByColumn(board, columnId);
  const count = allColumnCards.length;

  const badge = document.createElement('span');
  badge.classList.add('card-count');
  badge.textContent = count;

  header.appendChild(title);
  header.appendChild(badge);
  column.appendChild(header);

  const cardList = document.createElement('div');
  cardList.classList.add('card-list');

  let visibleCards = allColumnCards;
  if (searchQuery && searchQuery.trim()) {
    const filtered = filterCards(board, searchQuery);
    const filteredIds = new Set(filtered.map(c => c.id));
    visibleCards = allColumnCards.filter(c => filteredIds.has(c.id));
  }

  for (const cardData of visibleCards) {
    cardList.appendChild(renderCard(cardData));
  }

  column.appendChild(cardList);

  const addBtn = document.createElement('button');
  addBtn.classList.add('add-card-btn');
  addBtn.dataset.action = 'add-card';
  addBtn.dataset.targetColumn = columnId;
  addBtn.textContent = '+ Add Card';

  column.appendChild(addBtn);

  return column;
}

/**
 * Render the full kanban board with all three columns into a container.
 * @param {HTMLElement} container - The DOM element to render into.
 * @param {{ cards: Array<Object> }} board - The current board state.
 * @param {string} [searchQuery] - Optional search filter to show only matching cards.
 */
export function renderBoard(container, board, searchQuery) {
  container.innerHTML = '';

  const boardEl = document.createElement('div');
  boardEl.classList.add('kanban-board');

  for (const { id, name } of COLUMNS) {
    const col = renderColumn(container, board, id, name, searchQuery);
    boardEl.appendChild(col);
  }

  container.appendChild(boardEl);
}

/**
 * Attach drag-and-drop event handlers to all columns in the container.
 * @param {HTMLElement} container - The container holding the board columns.
 * @param {{ cards: Array<Object> }} board - The current board state (for reference).
 * @param {Function} moveCallback - Called with (cardId, targetColumn) on successful drop.
 */
export function attachDragAndDrop(container, board, moveCallback) {
  const columns = container.querySelectorAll('[data-column]');

  for (const column of columns) {
    column.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'move';
      }
    });

    column.addEventListener('drop', (e) => {
      e.preventDefault();
      const cardId = e.dataTransfer.getData('text/plain');
      const targetColumn = column.dataset.column;
      if (cardId && targetColumn) {
        moveCallback(cardId, targetColumn);
      }
    });
  }
}

/**
 * Display a card creation/edit form within a container.
 * @param {HTMLElement} container - The DOM element to render the form into.
 * @param {string} column - The target column for the new card.
 * @param {Function} onSubmit - Called with { title, description, color } on form submission.
 * @param {Object} [existingCard] - If provided, pre-fills the form for editing.
 */
export function showCardForm(container, column, onSubmit, existingCard) {
  const overlay = document.createElement('div');
  overlay.classList.add('card-form-overlay');
  overlay.dataset.cardForm = 'true';

  const form = document.createElement('form');
  form.classList.add('card-form');

  const titleLabel = document.createElement('label');
  titleLabel.textContent = 'Title';
  titleLabel.setAttribute('for', 'card-title');

  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.name = 'title';
  titleInput.id = 'card-title';
  titleInput.required = true;
  titleInput.value = existingCard ? existingCard.title : '';

  const descLabel = document.createElement('label');
  descLabel.textContent = 'Description';
  descLabel.setAttribute('for', 'card-description');

  const descInput = document.createElement('textarea');
  descInput.name = 'description';
  descInput.id = 'card-description';
  descInput.value = existingCard ? existingCard.description : '';

  const colorFieldset = document.createElement('fieldset');
  const colorLegend = document.createElement('legend');
  colorLegend.textContent = 'Color';
  colorFieldset.appendChild(colorLegend);

  const selectedColor = existingCard ? existingCard.color : 'blue';

  for (const color of COLOR_OPTIONS) {
    const colorLabel = document.createElement('label');
    colorLabel.classList.add(`color-option-${color}`);

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'color';
    radio.value = color;
    radio.checked = color === selectedColor;

    colorLabel.appendChild(radio);
    colorLabel.appendChild(document.createTextNode(color));
    colorFieldset.appendChild(colorLabel);
  }

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.textContent = existingCard ? 'Update Card' : 'Add Card';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.classList.add('cancel-btn');
  cancelBtn.addEventListener('click', () => {
    overlay.remove();
  });

  form.appendChild(titleLabel);
  form.appendChild(titleInput);
  form.appendChild(descLabel);
  form.appendChild(descInput);
  form.appendChild(colorFieldset);
  form.appendChild(submitBtn);
  form.appendChild(cancelBtn);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    onSubmit({
      title: formData.get('title'),
      description: formData.get('description') || '',
      color: formData.get('color') || 'blue',
    });
    overlay.remove();
  });

  overlay.appendChild(form);
  container.appendChild(overlay);
}

/**
 * Get the number of cards in a specific column.
 * @param {{ cards: Array<Object> }} board - The current board state.
 * @param {string} column - The column identifier.
 * @returns {number} The count of cards in that column.
 */
export function getColumnCardCount(board, column) {
  return getCardsByColumn(board, column).length;
}
