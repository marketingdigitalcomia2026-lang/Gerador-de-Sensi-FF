(() => {
  const $ = selector => document.querySelector(selector);
  const key = 'sensipro-unlimited-history', favoriteKey = 'sensipro-favorites';
  const label = {low:'Baixa',medium:'Média',high:'Alta'};
  window.sensiGeneration = Number(sessionStorage.getItem('sensipro-generation') || 0);
  $('.loading').insertAdjacentHTML('beforeend','<div class="generation-progress"><i></i></div><small>CRIANDO UMA NOVA CONFIGURAÇÃO</small>');

  document.addEventListener('click', event => {
    if (event.target.closest('#generate, #again, #generate-another')) {
      window.sensiGeneration += 1;
      sessionStorage.setItem('sensipro-generation', window.sensiGeneration);
    }
  }, true);

  const readValues = () => Object.fromEntries([...document.querySelectorAll('#result .sensi-item')].map(item => [item.children[0].textContent.trim(), item.children[1].textContent.trim()]));
  const currentRecord = () => ({
    id: `${Date.now()}-${window.sensiGeneration}`, date: new Date().toLocaleString('pt-BR'), brand: $('#brand').value,
    model: $('#model').value, player: $('#player').value, level: [...document.querySelectorAll('.pill.active')][0]?.dataset.level || 'medium',
    values: readValues(), seed: window.sensiGeneration
  });
  const get = store => JSON.parse(localStorage.getItem(store) || '[]');
  const put = (store, items) => localStorage.setItem(store, JSON.stringify(items));
  const toast = message => { const box = $('#toast'); box.textContent = message; box.classList.add('show'); setTimeout(() => box.classList.remove('show'), 2600); };

  function renderCollection(target, records, favorite) {
    target.innerHTML = records.length ? records.map((item, index) => `<button class="saved-config" data-${favorite?'favorite':'history'}="${index}"><span>${item.model}</span><small>${item.date} · ${item.player} · ${label[item.level]}</small><b>${item.values?.Geral || '—'}</b></button>`).join('') : '<p class="empty">Nenhuma configuração salva ainda.</p>';
  }
  function renderSaved() {
    renderCollection($('#history'), get(key), false);
    const favoritePanel = $('#favorites'); if (favoritePanel) renderCollection(favoritePanel, get(favoriteKey), true);
  }
  function addHistory(record) { const items = get(key); items.unshift(record); put(key, items.slice(0, 10)); renderSaved(); }
  function injectActions() {
    const actions = $('#result .result-actions');
    if (!actions || actions.dataset.enhanced) return;
    actions.dataset.enhanced = 'true';
    actions.insertAdjacentHTML('afterbegin', '<button class="button primary regenerate" id="generate-another">↻ GERAR OUTRA SENSI</button><button class="button ghost mini" id="save-favorite">⭐ Favoritar</button><button class="button ghost mini" id="export-json">Exportar JSON</button><button class="button ghost mini" id="download-pdf">Baixar PDF</button>');
  }
  function glowAndCount() {
    document.querySelectorAll('#result .sensi-item b').forEach(node => {
      const end = Number(node.textContent.replace(/[^0-9]/g,'')); if (!Number.isFinite(end)) return;
      const unit = node.textContent.includes('%') ? '%' : '', started = performance.now();
      node.classList.add('value-glow');
      const tick = now => { const p = Math.min(1, (now-started)/430); node.textContent = `${Math.round(end*(1-Math.pow(1-p,3)))}${unit}`; if (p<1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }
  let recordedGeneration = -1;
  const observer = new MutationObserver(() => {
    if (!$('#result .sensi-item')) return;
    injectActions();
    if (recordedGeneration === window.sensiGeneration) return;
    recordedGeneration = window.sensiGeneration;
    glowAndCount(); addHistory(currentRecord()); toast('Nova sensibilidade personalizada gerada com sucesso!');
  });
  observer.observe($('#result'), {childList:true, subtree:true});

  document.addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button) return;
    if (button.id === 'generate-another') { $('#generate').onclick(); return; }
    if (button.id === 'save-favorite') { const record = currentRecord(), items = get(favoriteKey); if (!items.some(item => JSON.stringify(item.values) === JSON.stringify(record.values))) { items.unshift(record); put(favoriteKey, items); renderSaved(); toast('Sensibilidade salva nos favoritos.'); } else toast('Esta sensibilidade já está nos favoritos.'); }
    if (button.id === 'export-json') { const data = JSON.stringify(currentRecord(), null, 2), blob = new Blob([data], {type:'application/json'}), link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `sensipro-${$('#model').value.replace(/\s+/g,'-').toLowerCase()}.json`; link.click(); URL.revokeObjectURL(link.href); toast('Arquivo JSON exportado.'); }
    if (button.id === 'download-pdf') { document.body.classList.add('printing-sensi'); setTimeout(() => { window.print(); document.body.classList.remove('printing-sensi'); }, 100); }
    const type = button.dataset.history !== undefined ? 'history' : button.dataset.favorite !== undefined ? 'favorite' : null;
    if (type) { const record = get(type === 'history' ? key : favoriteKey)[Number(button.dataset[type])]; if (!record) return; $('#brand').value = record.brand; $('#brand').dispatchEvent(new Event('change')); $('#model').value = record.model; $('#model').dispatchEvent(new Event('change')); document.querySelector(`.pill[data-level="${record.level}"]`)?.click(); const values = record.values; const result = $('#result'); result.innerHTML = `<div class="result-head"><div><span class="step">CONFIGURAÇÃO RECUPERADA</span><h3>${record.model}</h3><small>${record.date} · ${label[record.level]} · ${record.player}</small></div><span class="tag">SALVA</span></div><div class="sensi-list restored-list">${Object.entries(values).map(([name,value])=>`<div class="sensi-item"><span>${name}</span><b>${value}</b></div>`).join('')}</div><div class="recommendation"><b>CONFIGURAÇÃO REUTILIZADA</b><p class="personalized-note">Esta sensibilidade foi recuperada do seu ${type === 'history' ? 'histórico' : 'favoritos'}.</p></div><div class="result-actions"></div>`; result.classList.remove('hidden'); result.scrollIntoView({behavior:'smooth',block:'center'}); }
  });

  const section = document.createElement('section'); section.className = 'history-section favorites-section'; section.innerHTML = '<div class="section-title"><div><span class="step">FAVORITOS</span><h2>Configurações <em>favoritas.</em></h2></div></div><div id="favorites" class="history"></div>';
  $('.history-section').after(section); $('.history-section .section-title h2').innerHTML = 'Histórico de <em>Sensibilidades.</em>';
  $('#clear-history').onclick = () => { localStorage.removeItem(key); localStorage.removeItem('sensi-history'); renderSaved(); toast('Histórico de sensibilidades removido.'); };
  renderSaved();
})();
