/** R070: compact filters progressively enhance the existing Drupal GET form. */
(function (Drupal, once) {
  'use strict';
  Drupal.behaviors.kelloggPeopleFilters = {
    attach(context) {
      once('kellogg-people-filters', '[data-people-filter-form]', context).forEach((form) => {
        const results = document.querySelector('[data-people-results]');
        const count = form.querySelector('.records-found');
        const submit = form.querySelector('[type="submit"]');
        const reset = form.querySelector('[data-people-reset]');
        const query = form.querySelector('[name="q"]');
        const toggle = form.querySelector('[data-people-filter-toggle]');
        const panel = form.querySelector('[data-people-filter-panel]');
        const selected = form.querySelector('[data-people-selected-filters]');
        const selects = [...form.querySelectorAll('select')];
        const checkboxes = [...form.querySelectorAll('input[type="checkbox"]')];
        if (!results || !count || !submit || !reset || !query || !toggle || !panel || !selected || !window.fetch || !window.AbortController) return;
        let timer;
        let pending;
        let sequence = 0;
        const setSubmit = (visible) => {
          submit.hidden = !visible;
          submit.classList.toggle('hidden', !visible);
        };
        const setExpanded = (expanded) => {
          panel.hidden = !expanded;
          panel.classList.toggle('hidden', !expanded);
          toggle.setAttribute('aria-expanded', String(expanded));
        };
        const renderSelected = () => {
          selected.replaceChildren();
          checkboxes.filter((input) => input.checked).forEach((input) => {
            const label = input.closest('label').textContent.trim();
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn btn-inline m-0';
            button.textContent = `${label} ×`;
            button.setAttribute('aria-label', Drupal.t('Remove @filter', { '@filter': label }));
            button.addEventListener('click', () => {
              input.checked = false;
              toggle.focus();
              load();
            });
            item.append(button);
            selected.append(item);
          });
        };
        const load = async () => {
          clearTimeout(timer);
          if (pending) pending.abort();
          const current = ++sequence;
          pending = new AbortController();
          const url = new URL(form.action, window.location.href);
          new FormData(form).forEach((value, key) => { if (value) url.searchParams.append(key, value); });
          renderSelected();
          results.setAttribute('aria-busy', 'true');
          try {
            const response = await fetch(url, { signal: pending.signal, credentials: 'same-origin' });
            if (!response.ok) throw new Error('Filter request failed');
            const page = new DOMParser().parseFromString(await response.text(), 'text/html');
            const replacement = page.querySelector('[data-people-results]');
            const replacementCount = page.querySelector('[data-people-filter-form] .records-found');
            if (!replacement || !replacementCount) throw new Error('Missing filter response');
            if (current !== sequence) return;
            Drupal.detachBehaviors(results, {}, 'unload');
            results.replaceChildren(...replacement.childNodes);
            count.textContent = replacementCount.textContent;
            history.replaceState(history.state, '', url);
            Drupal.attachBehaviors(results);
            setSubmit(false);
          } catch (error) {
            if (error.name !== 'AbortError' && current === sequence) {
              setSubmit(true);
              count.classList.remove('visually-hidden');
              count.textContent = Drupal.t('Automatic filtering is unavailable. Use Submit to search.');
            }
          } finally {
            if (current === sequence) results.removeAttribute('aria-busy');
          }
        };
        const invalidate = () => {
          clearTimeout(timer);
          sequence += 1;
          if (pending) pending.abort();
          results.removeAttribute('aria-busy');
        };
        query.addEventListener('input', (event) => {
          invalidate();
          if (!event.isComposing) timer = setTimeout(load, 300);
        });
        query.addEventListener('compositionend', () => { invalidate(); timer = setTimeout(load, 300); });
        checkboxes.forEach((input) => input.addEventListener('change', load));
        selects.forEach((input) => input.addEventListener('change', load));
        toggle.addEventListener('click', () => setExpanded(panel.hidden));
        form.addEventListener('submit', (event) => {
          if (submit.hidden) { event.preventDefault(); load(); }
        });
        reset.addEventListener('click', (event) => {
          event.preventDefault();
          query.value = '';
          checkboxes.forEach((input) => { input.checked = false; });
          selects.forEach((input) => { input.value = input.name === 'year' ? '2025' : ''; });
          load();
        });
        toggle.hidden = false;
        toggle.classList.remove('hidden');
        setExpanded(checkboxes.some((input) => input.checked));
        renderSelected();
        setSubmit(false);
      });
    }
  };
})(Drupal, once);
