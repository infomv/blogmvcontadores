const search = document.getElementById('busca');
if (search) {
  const cards = [...document.querySelectorAll('#lista-materias .card')];
  search.addEventListener('input', () => {
    const query = search.value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const terms = query.split(/\s+/).filter(Boolean);
    let count = 0;
    for (const card of cards) {
      card.hidden = !terms.every(term => card.dataset.search.includes(term));
      if (!card.hidden) count++;
    }
    document.getElementById('contagem').textContent = count + (count === 1 ? ' matéria' : ' matérias');
    document.getElementById('sem-resultados').hidden = count > 0;
  });
}
const previewPages = [...document.querySelectorAll('[data-page]')];
if (previewPages.length) {
  function showPage() {
    let key;
    try { key = decodeURIComponent(location.hash.slice(1)); } catch { key = ''; }
    if (key === 'contato') {
      document.getElementById('contato').scrollIntoView();
      return;
    }
    const current = previewPages.find(page => page.dataset.page === key) ?? previewPages[0];
    for (const page of previewPages) page.hidden = page !== current;
    const heading = current.querySelector('h1');
    document.title = current === previewPages[0] ? 'Blog da MV Contadores' : heading.textContent + ' | MV Contadores';
    if (key === 'inicio/topicos') document.getElementById('topicos').scrollIntoView();
    else window.scrollTo(0,0);
  }
  addEventListener('hashchange',showPage);
  showPage();
}
