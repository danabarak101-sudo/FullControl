/*
 * app.js - the user interface logic of the Full Control application.
 */
(function () {
  'use strict';

  /* Shows one screen, hides all the others, and marks the active menu button */
  function showView(name) {
    document.querySelectorAll('.view').forEach(function (view) {
      view.hidden = view.id !== 'view-' + name;
    });
    document.querySelectorAll('#nav button').forEach(function (button) {
      button.classList.toggle('active', button.dataset.view === name);
    });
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

  showView('home');
})();