/** R074: the single year selector navigates to a shareable archive URL. */
(function (Drupal, once) {
  'use strict';
  Drupal.behaviors.kelloggArchiveYears = {
    attach(context) {
      once('kellogg-archive-years', '[data-archive-years]', context).forEach((form) => {
        const selects = Array.from(form.querySelectorAll('select')); 
        const submit = form.querySelector('[type="submit"]');
        if (!selects.length || !submit || !form.requestSubmit) return;
        selects.forEach((select) => {
          const initialValue = select.value;
          window.addEventListener('pageshow', () => { select.value = initialValue; });
          select.addEventListener('change', () => { form.requestSubmit(); });
        });
        submit.hidden = true;
        submit.classList.add('hidden');
      });
    }
  };
})(Drupal, once);
