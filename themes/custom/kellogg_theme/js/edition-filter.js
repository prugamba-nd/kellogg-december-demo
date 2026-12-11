// R128. Enhance the server-rendered directory. Without JavaScript every result is visible.
// R152. Radio-button facets and client-side NDT4 pagination (data-page-size) for long lists.
(() => {
  const fold = value => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase().trim();
  for (const root of document.querySelectorAll('[data-edition-directory]')) {
    const list = root.querySelector('[data-results]');
    const form = root.querySelector('form');
    const query = form.elements.namedItem('q');
    const status = root.querySelector('[role="status"]');
    const pager = root.querySelector('[data-pagination]');
    const pageSize = parseInt(root.dataset.pageSize || '0', 10);
    const noun = root.dataset.noun || 'result';
    let page = 1;
    const rows = [...list.children].map(element => ({
      element,
      text: fold(element.textContent + ' ' + (element.dataset.keywords || '')),
      facets: JSON.parse(element.dataset.facets || '{}')
    }));
    const selects = [...form.querySelectorAll('select')];
    for (const select of selects) {
      const terms = new Set(rows.flatMap(row => row.facets[select.name] || []));
      const sorted = [...terms].sort((a, b) => select.dataset.sort === 'desc' ? b.localeCompare(a, undefined, {numeric: true}) : a.localeCompare(b, undefined, {numeric: true}));
      for (const term of sorted) {
        select.add(new Option(term, term));
      }
    }
    const radioNames = [...new Set([...form.querySelectorAll('input[type="radio"]')].map(input => input.name))];
    const facetValue = name => {
      const select = selects.find(field => field.name === name);
      if (select) return select.value;
      const checked = form.querySelector(`input[type="radio"][name="${name}"]:checked`);
      return checked ? checked.value : '';
    };
    const facetNames = [...new Set([...selects.map(field => field.name), ...radioNames])];
    function paginate(matches) {
      if (!pageSize || !pager) {
        return matches;
      }
      const pages = Math.max(1, Math.ceil(matches.length / pageSize));
      page = Math.min(Math.max(1, page), pages);
      const start = (page - 1) * pageSize;
      const shown = matches.slice(start, start + pageSize);
      for (const row of matches) row.element.hidden = !shown.includes(row);
      const link = (number, label, extra = '') => number === page
        ? `<span class="current">${number}</span>`
        : `<a href="#" data-page="${number}" aria-label="${label || 'Page ' + number}"${extra}>${number}</a>`;
      const parts = [];
      parts.push(page > 1 ? `<a class="previous_page" aria-label="Previous page" rel="prev" href="#" data-page="${page - 1}">Previous</a>`
        : '<span class="previous_page disabled" aria-label="Previous page">Previous</span>');
      const numbers = new Set([1, pages, page - 2, page - 1, page, page + 1, page + 2].filter(n => n >= 1 && n <= pages));
      let previous = 0;
      for (const number of [...numbers].sort((a, b) => a - b)) {
        if (number - previous > 1) parts.push('<span class="gap">…</span>');
        parts.push(link(number));
        previous = number;
      }
      parts.push(page < pages ? `<a class="next_page" aria-label="Next page" rel="next" href="#" data-page="${page + 1}">Next</a>`
        : '<span class="next_page disabled" aria-label="Next page">Next</span>');
      pager.innerHTML = pages > 1 ? `<div role="navigation" aria-label="Pagination" class="pagination">${parts.join(' ')}</div>` : '';
      return shown;
    }
    function filter(resetPage = true) {
      if (resetPage) page = 1;
      const words = fold(query.value).split(/\s+/).filter(Boolean);
      const matches = [];
      for (const row of rows) {
        const matched = words.every(word => row.text.includes(word)) &&
          facetNames.every(name => !facetValue(name) || (row.facets[name] || []).includes(facetValue(name)));
        row.element.hidden = !matched;
        if (matched) matches.push(row);
      }
      const shown = paginate(matches);
      const count = matches.length;
      if (!count) {
        status.textContent = 'No matches. Try another search or remove a filter.';
      } else if (pageSize && pager) {
        const start = (page - 1) * pageSize + 1;
        status.textContent = `Displaying ${start}–${start + shown.length - 1} of ${count} ${count === 1 ? noun : noun + 's'}`;
      } else {
        status.textContent = count + ' ' + (count === 1 ? noun : noun + 's');
      }
    }
    query.value = new URLSearchParams(location.search).get('q') || '';
    form.addEventListener('input', () => filter());
    form.addEventListener('change', () => filter());
    form.addEventListener('reset', () => setTimeout(() => filter(), 0));
    form.addEventListener('submit', event => { event.preventDefault(); filter(); });
    if (pager) {
      pager.addEventListener('click', event => {
        const target = event.target.closest('[data-page]');
        if (!target) return;
        event.preventDefault();
        page = parseInt(target.dataset.page, 10);
        filter(false);
        list.scrollIntoView({block: 'start'});
        (list.querySelector('a') || list).focus?.({preventScroll: true});
      });
    }
    form.hidden = false;
    filter();
  }
})();
