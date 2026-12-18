/*
 * app.js - the user interface logic of the Full Control application.
 */
(function () {
  'use strict';

  // The fixed categories the user can choose from
  const CATEGORIES = ['Food', 'Transport', 'Housing', 'Health', 'Education', 'Shopping', 'Other'];
  // The supported currencies
  const CURRENCIES = ['USD', 'ILS', 'GBP', 'EURO'];

  let statusTimer = null;

  /* Shorthand for getElementById */
  function $(id) { return document.getElementById(id); }

  /* Shows a status message; type is "ok" or "error" */
  function showStatus(text, type) {
    const el = $('status');
    el.textContent = text;
    el.className = type || '';
    clearTimeout(statusTimer);
    statusTimer = setTimeout(function () { el.textContent = ''; }, 3500);
  }

  /* Shows one screen, hides all the others, and marks the active menu button */
  function showView(name) {
    document.querySelectorAll('.view').forEach(function (view) {
      view.hidden = view.id !== 'view-' + name;
    });
    document.querySelectorAll('#nav button').forEach(function (button) {
      button.classList.toggle('active', button.dataset.view === name);
    });
  }

  /* Fills a select element with options */
  function fillSelect(select, values, selected) {
    select.replaceChildren();
    values.forEach(function (value) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      option.selected = value === selected;
      select.appendChild(option);
    });
  }

  /* Fills the currency and category lists of the Add cost form */
  function initAddForm() {
    fillSelect($('add-currency'), CURRENCIES, 'USD');
    fillSelect($('add-category'), CATEGORIES, null);
    // The first option is a disabled placeholder, so the user must pick a category
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Choose Category';
    placeholder.disabled = true;
    placeholder.defaultSelected = true; // keeps it selected after form.reset()
    $('add-category').insertBefore(placeholder, $('add-category').firstChild);
    $('add-category').value = '';
  }

  /* Saves a cost. For now it only logs it; the real saving to db.js is added in task 4 */
  function saveCost(cost) {
    console.log('Cost to save:', cost);
  }

  /* Handles the submit of the Add cost form */
  function onAddSubmit(event) {
    event.preventDefault();
    const sum = parseFloat($('add-sum').value);
    if (!(sum > 0)) {
      showStatus('Please enter a sum greater than zero.', 'error');
      return;
    }
    saveCost({
      sum: sum,
      currency: $('add-currency').value,
      category: $('add-category').value,
      description: $('add-description').value.trim()
    });
    $('add-form').reset();
    showStatus('Cost added.', 'ok');
  }

  // Any element with a data-view attribute (menu, logo, buttons, cards) opens that screen
  document.addEventListener('click', function (event) {
    const target = event.target.closest('[data-view]');
    if (target) {
      event.preventDefault();
      showView(target.dataset.view);
      window.scrollTo(0, 0);
    }
  });

  initAddForm();
  $('add-form').addEventListener('submit', onAddSubmit);
  showView('home');
})();