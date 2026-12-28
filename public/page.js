// Runs on the plain question pages. The page is complete without it.
(function () {
  try {
    var saved = JSON.parse(localStorage.getItem('infinipedia.appearance') || '{}');
    ['text', 'width', 'color'].forEach(function (key) {
      if (/^[a-z]+$/.test(saved[key])) document.documentElement.dataset[key] = saved[key];
    });
  } catch (error) {
    // Site storage can be turned off. The page then follows the system theme.
  }
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-search]').forEach(function (form) {
      form.hidden = false;
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        var title = form.elements.title.value.trim();
        if (title) location.href = form.dataset.search + '#/wiki/' + encodeURIComponent(title.replaceAll(' ', '_'));
      });
    });
    document.querySelectorAll('[data-copy]').forEach(function (button) {
      var label = button.textContent;
      button.hidden = false;
      button.addEventListener('click', function () {
        navigator.clipboard.writeText(location.href.split('#')[0]).then(
          function () {
            button.textContent = 'Link copied';
            setTimeout(function () {
              button.textContent = label;
            }, 1800);
          },
          function () {
            button.textContent = 'Copy the address from your browser';
          },
        );
      });
    });
  });
})();
