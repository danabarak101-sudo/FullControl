/*
 * app.js - the user interface logic of the Full Control application.
 */
(function () {
  'use strict';

    // The fixed categories the user can choose from
    const CATEGORIES = ['Food', 'Transport', 'Housing', 'Health', 'Education', 'Shopping', 'Other'];
    // The supported currencies
    const CURRENCIES = ['USD', 'ILS', 'GBP', 'EURO'];

    const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
      'August', 'September', 'October', 'November', 'December'];
    // The localStorage key that holds the exchange rates URL chosen in Settings
    const URL_KEY = 'ratesUrl';

    const now = new Date();
    // The database connection (the library db.js)
    const costsDb = db.openCostsDB('costsdb', 1);
    let statusTimer = null;
    // The name of the screen that is open now
    let currentView = 'home';
    // Functions that refresh a screen each time it is opened (every task adds its own)
    const refreshers = {};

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
        currentView = name;
        document.querySelectorAll('.view').forEach(function (view) {
          view.hidden = view.id !== 'view-' + name;
        });
        document.querySelectorAll('#nav button').forEach(function (button) {
          button.classList.toggle('active', button.dataset.view === name);
        });
        // Refresh the data of the screen that was opened
        if (refreshers[name]) refreshers[name]();
    }

    /* Fills a select element. An item is a plain value or an object {value, label} */
    function fillSelect(select, items, selected) {
        select.replaceChildren();
        items.forEach(function (item) {
          const value = typeof item === 'object' ? item.value : item;
          const label = typeof item === 'object' ? item.label : item;
          const option = document.createElement('option');
          option.value = value;
          option.textContent = label;
          option.selected = String(value) === String(selected);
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

    /* Saves a cost */
    function saveCost(cost) {
        costsDb.addCost(cost);
    }

    /* Returns the report of a month: {year, month, costs, total} */
    function readReport(currency, year, month) {
        return costsDb.getReport(currency, year, month);
    }

    /* Returns the total of each category in a month: [{category, sum}] */
    function readCategoryTotals(currency, year, month) {
        return costsDb.getCategoryTotals(currency, year, month);
    }

    /* Returns the total of each month in a year: [{month, sum}] */
    function readYearlyTotals(currency, year) {
        return costsDb.getYearlyTotals(currency, year);
    }

    /* Loads the exchange rates from a URL (an empty URL means the default file). Returns a Promise */
    function fetchRates(url) {
        return costsDb.loadRates(url || undefined);
    }

    /* Returns the exchange rates that are in use now: {USD, ILS, GBP, EURO} */
    function readRates() {
        return costsDb.getRates();
    }

    /* Handles the submit of the Add cost form */
    function onAddSubmit(event) {
        event.preventDefault();
        const sum = parseFloat($('add-sum').value);
        if (!(sum > 0)) {
          showStatus('Please enter a sum greater than zero.', 'error');
          return;
        }
        try {
          saveCost({
            sum: sum,
            currency: $('add-currency').value,
            category: $('add-category').value,
            description: $('add-description').value.trim()
          });
        } catch (error) {
          showStatus('Could not save the cost: ' + error.message, 'error');
          return;
        }
        $('add-form').reset();
        showStatus('Cost added.', 'ok');
    }

    /* ---------- Monthly report screen ---------- */

    /* The lists of years and months, used by the report and the charts */
    function yearItems() {
        const years = [];
        for (let y = now.getFullYear() - 5; y <= now.getFullYear() + 1; y++) years.push(y);
        return years;
    }
    function monthItems() {
        return MONTH_NAMES.map(function (name, i) { return { value: i + 1, label: name }; });
    }

    /* Returns a date as DD/MM/YYYY */
    function formatDate(day, month, year) {
        return String(day).padStart(2, '0') + '/' + String(month).padStart(2, '0') + '/' + year;
    }

    /* Adds a table cell with text (textContent keeps the text safe) */
    function addCell(row, text, className) {
        const cell = document.createElement('td');
        cell.textContent = text;
        if (className) cell.className = className;
            row.appendChild(cell);
        return cell;
    }

    /* Fills the lists of the report screen */
    function initReport() {
        fillSelect($('report-year'), yearItems(), now.getFullYear());
        fillSelect($('report-month'), monthItems(), now.getMonth() + 1);
        fillSelect($('report-currency'), CURRENCIES, 'USD');
        ['report-year', 'report-month', 'report-currency'].forEach(function (id) {
          $(id).addEventListener('change', renderReport);
        });
        refreshers.report = renderReport;
    }

    /* Shows the report of the selected month in the table */
    function renderReport() {
        const report = readReport($('report-currency').value, Number($('report-year').value), Number($('report-month').value));
        const body = document.querySelector('#report-table tbody');
        body.replaceChildren();
        if (report.costs.length === 0) {
          const row = document.createElement('tr');
          addCell(row, 'No costs for this month.', 'empty').colSpan = 5;
          body.appendChild(row);
        }
        report.costs.forEach(function (cost) {
          const row = document.createElement('tr');
          addCell(row, formatDate(cost.date.day, report.month, report.year));
          const category = addCell(row, '');
          const badge = document.createElement('span');
          badge.className = 'badge';
          badge.textContent = cost.category;
          category.appendChild(badge);
          addCell(row, cost.description);
          addCell(row, cost.sum.toFixed(2), 'num');
          addCell(row, cost.currency);
          body.appendChild(row);
        });
        $('report-total').textContent = report.total.sum.toFixed(2) + ' ' + report.total.currency;
    }


    /* ---------- Charts screen ---------- */

    /* Fills the lists of the charts screen */
    function initCharts() {
        fillSelect($('chart-year'), yearItems(), now.getFullYear());
        fillSelect($('chart-month'), monthItems(), now.getMonth() + 1);
        fillSelect($('chart-currency'), CURRENCIES, 'USD');
        ['chart-year', 'chart-month', 'chart-currency'].forEach(function (id) {
          $(id).addEventListener('change', renderCharts);
        });
        refreshers.charts = renderCharts;
    }

    /* Draws the pie chart (selected month) and the bar chart (selected year) */
    function renderCharts() {
        const currency = $('chart-currency').value;
        const year = Number($('chart-year').value);
        const month = Number($('chart-month').value);
        charts.drawPie($('pie-chart'), readCategoryTotals(currency, year, month), currency);
        charts.drawBars($('bar-chart'), readYearlyTotals(currency, year), currency);
    }

    /* ---------- Settings screen ---------- */

    /* Loads the exchange rates from the saved URL (or the default one) */
    function loadRates(announce) {
        const savedUrl = localStorage.getItem(URL_KEY) || '';
        return fetchRates(savedUrl)
          .then(function () {
              // The open screen was drawn with the initial rates, so draw it again with the loaded ones
              if (refreshers[currentView]) refreshers[currentView]();
              if (announce) showStatus('Exchange rates loaded.', 'ok');
          })
          .catch(function () {
            showStatus('Could not load exchange rates, using the built-in default rates.', 'error');
          });
    }

    /* Handles the submit of the Settings form: the URL is saved only if the rates load */
    function onSettingsSubmit(event) {
        event.preventDefault();
        const url = $('settings-url').value.trim();
        fetchRates(url)
        .then(function () {
            if (url) localStorage.setItem(URL_KEY, url); else localStorage.removeItem(URL_KEY);
            renderRates();
            showStatus('Exchange rates loaded.', 'ok');
            })
        .catch(function () {
            showStatus('Could not load rates from this URL. The previous setting was kept.', 'error');
        });
    }

    /* Goes back to the default rates: clears the field and the saved URL */
    function onSettingsReset() {
        fetchRates('')
        .then(function () {
            localStorage.removeItem(URL_KEY);
            $('settings-url').value = '';
            renderRates();
            showStatus('Default exchange rates restored.', 'ok');
        })
        .catch(function () {
            showStatus('Could not load the default rates.', 'error');
        });
    }

    /* Shows the rates that are in use now, as one tile for each currency */
    function renderRates() {
        const rates = readRates();
        const savedUrl = localStorage.getItem(URL_KEY);
        $('rates-source').textContent = savedUrl ? 'Source: ' + savedUrl : 'Source: the default rates file';
        const grid = $('rates-grid');
        grid.replaceChildren();
        CURRENCIES.forEach(function (currency) {
          const tile = document.createElement('div');
          tile.className = 'rate-tile';
          const name = document.createElement('span');
          name.textContent = currency;
          const value = document.createElement('strong');
          value.textContent = rates[currency].toFixed(2);
          const note = document.createElement('small');
          note.textContent = currency === 'USD' ? 'base currency' : 'for 1 USD';
          tile.append(name, value, note);
          grid.appendChild(tile);
        });
    }

    /* Shows the saved URL in the Settings field and the rates in use */
    function initSettings() {
        $('settings-form').addEventListener('submit', onSettingsSubmit);
        $('settings-reset').addEventListener('click', onSettingsReset);
        refreshers.settings = function () {
          $('settings-url').value = localStorage.getItem(URL_KEY) || '';
          renderRates();
        };
    }
      /* ---------- Home screen ---------- */

    /* Shows the total of the current month in the card of the home page */
    function renderHome() {
        const report = readReport('USD', now.getFullYear(), now.getMonth() + 1);
        const count = report.costs.length;
        $('home-total').textContent = report.total.sum.toFixed(2) + ' ' + report.total.currency;
        $('home-count').textContent = count === 0 ? 'No costs yet' : count + (count === 1 ? ' cost' : ' costs') + ' this month';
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

    refreshers.home = renderHome;
    initAddForm();
    initReport();
    initCharts();
    initSettings();
    $('add-form').addEventListener('submit', onAddSubmit);
    loadRates(false);
    showView('home');
})();