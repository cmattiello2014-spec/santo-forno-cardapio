const $ = id => document.getElementById(id);
const api = window.SantoFornoApi;
const apiBase = 'https://santo-forno-api.santo-forno-cardapio.workers.dev';
const today = () => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p => [p.type,p.value]));
  return parts.year + '-' + parts.month + '-' + parts.day;
};
const money = cents => new Intl.NumberFormat('pt-BR', {style:'currency',currency:'BRL'}).format(cents / 100);
const dateLabel = value => value ? value.split('-').reverse().join('/') : '';
const make = (tag, text) => { const node = document.createElement(tag); if (text) node.textContent = text; return node; };
const dialog = make('dialog');
dialog.id = 'combosDialog';
dialog.setAttribute('aria-labelledby','combosTitle');
dialog.innerHTML = `
  <div class="toolbar top"><div><h2 id="combosTitle">Combos</h2><p class="muted">Envie a arte e programe o período de publicação.</p></div><button type="button" id="combosClose" class="secondary">Fechar</button></div>
  <div class="toolbar top"><h3>Combos cadastrados</h3><button type="button" id="comboNew">＋ Novo combo</button></div>
  <p id="comboStatus" class="muted" role="status"></p><div id="comboList" class="combo-list"></div>
  <form id="comboForm" hidden>
    <h3 id="comboFormTitle">Novo combo</h3>
    <label>Arte do combo<input id="comboFile" type="file" accept="image/jpeg,image/png,image/webp"></label>
    <p class="muted">Use uma imagem JPG, PNG ou WebP. A imagem será ajustada para o cardápio.</p>
    <img id="comboPreview" alt="Prévia da arte do combo" hidden>
    <label>Nome do combo<input id="comboName" maxlength="180" required placeholder="Ex.: Pizza + Coca-Cola"></label>
    <label>Descrição<textarea id="comboDescription" maxlength="500" rows="3" placeholder="O que acompanha o combo"></textarea></label>
    <p class="muted" id="comboOcrStatus" role="status">O texto da arte será sugerido aqui. Você pode editar a descrição.</p>
    <label>Preço (R$)<input id="comboPrice" type="number" min="0.01" max="100000" step="0.01" required></label>
    <div class="form-grid"><label>Data de início<input id="comboDate" type="date" required></label>
    <label>Manter ativo por<select id="comboPeriod"><option value="day">1 dia</option><option value="week">1 semana</option><option value="month">1 mês</option></select></label></div>
    <p class="muted" id="comboSchedule" role="status"></p>
    <label class="product-active"><input id="comboActive" type="checkbox" checked> Publicar automaticamente no período escolhido</label>
    <div class="actions"><button type="submit" id="comboSave">Salvar combo</button><button type="button" id="comboCancel" class="secondary">Cancelar edição</button></div>
    <p id="comboError" role="alert"></p>
  </form>`;
document.body.append(dialog);
const style = make('style');
style.textContent = `#combosDialog{width:min(620px,calc(100vw - 28px));max-height:90vh;overflow:auto}#comboPreview{display:block;max-width:100%;max-height:260px;object-fit:contain;border-radius:12px;margin:12px auto}#comboPreview[hidden],#comboForm[hidden]{display:none}.combo-list{display:grid;gap:8px}.combo-row{display:flex;gap:12px;align-items:center;justify-content:space-between;border:1px solid #66513b;border-radius:12px;padding:12px}.combo-row small{display:block;color:#d6c5af}#comboForm{margin-top:18px;border-top:1px solid #66513b;padding-top:12px}#comboError{color:#ffb3a3}`;
document.head.append(style);
let editing = '', imageData = '', selection = 0, previewUrl = '';
function endDate(start,period) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return '';
  const d = new Date(start + 'T12:00:00Z');
  if (!Number.isFinite(d.getTime())) return '';
  if (period === 'week') d.setUTCDate(d.getUTCDate()+6);
  if (period === 'month') {
    const original=d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth()+1);
    const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
    d.setUTCDate(Math.min(original,last)); d.setUTCDate(d.getUTCDate()-1);
  }
  return d.toISOString().slice(0,10);
}
function showSchedule() {
  const start=$('comboDate').value, end=endDate(start,$('comboPeriod').value);
  $('comboSchedule').textContent = end ? 'Disponível de '+dateLabel(start)+' até '+dateLabel(end)+', inclusive, no horário de Brasília. Ao salvar, a publicação é automática.' : 'Escolha a data de início.';
}
$('comboDate').onchange=showSchedule;
$('comboPeriod').onchange=showSchedule;
function clearPreview() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = '';
  $('comboPreview').removeAttribute('src');
  $('comboPreview').hidden = true;
}
function closeForm() {
  selection++; editing = ''; imageData = ''; clearPreview();
  $('comboForm').reset(); $('comboForm').hidden = true; $('comboError').textContent = '';
}
async function editCombo(p) {
  closeForm(); editing = p?.id || '';
  $('comboFormTitle').textContent = p ? 'Editar combo' : 'Novo combo';
  $('comboName').value = p?.name || '';
  $('comboDescription').value = p?.description || '';
  $('comboPrice').value = p ? (p.cents / 100).toFixed(2) : '';
  $('comboDate').value = p?.availableOn || today();
  $('comboPeriod').value = p?.period || 'day'; showSchedule();
  $('comboOcrStatus').textContent='O texto da arte será sugerido aqui. Você pode editar a descrição.';
  $('comboActive').checked = p ? p.active : true;
  $('comboForm').hidden = false;
  $('comboForm').scrollIntoView({block:'nearest',behavior:'smooth'});
  if (p) {
    const current = selection;
    try {
      const response = await fetch(apiBase + '/api/admin/combos/' + p.id + '/image', {headers:{Authorization:'Bearer ' + api.getToken()},cache:'no-store'});
      if (!response.ok) throw Error();
      const blob = await response.blob();
      if (current !== selection) return;
      previewUrl = URL.createObjectURL(blob); $('comboPreview').src = previewUrl; $('comboPreview').hidden = false;
    } catch { /* A arte atual permanece salva se nenhuma nova for enviada. */ }
  }
}
async function loadList() {
  $('comboStatus').textContent = 'Carregando combos…'; $('comboList').replaceChildren();
  try {
    const data = await api.request('/api/admin/catalog',{auth:true});
    const combos = (data.products || []).filter(p => p.category === 'combos');
    $('comboStatus').textContent = combos.length ? combos.length + ' combo(s) cadastrado(s).' : 'Nenhum combo cadastrado ainda.';
    for (const p of combos) {
      const row = make('div'); row.className = 'combo-row';
      const info = make('div'); info.append(make('strong',p.name),make('small',money(p.cents) + ' · ' + dateLabel(p.availableOn) + (p.availableUntil && p.availableUntil !== p.availableOn ? ' até ' + dateLabel(p.availableUntil) : '') + (p.active ? '' : ' · Desativado')));
      const button = make('button','Editar'); button.type = 'button'; button.className = 'secondary'; button.onclick = () => editCombo(p);
      row.append(info,button); $('comboList').append(row);
    }
  } catch (e) { $('comboStatus').textContent = e.message; }
}
const readData = file => new Promise((resolve,reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
async function prepareImage(file) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 15000000) throw Error('Escolha uma imagem JPG, PNG ou WebP de até 15 MB.');
  if (file.size <= 850000) return readData(file);
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas'), scale = Math.min(1,1600 / Math.max(bitmap.width,bitmap.height));
    canvas.width = Math.max(1,Math.round(bitmap.width * scale)); canvas.height = Math.max(1,Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    for (const quality of [0.88,0.78,0.65,0.5]) {
      const data = canvas.toDataURL('image/jpeg',quality);
      if (data.length <= 1133300) return data;
    }
    throw Error('Não foi possível reduzir a imagem. Escolha uma arte menor.');
  } finally { bitmap.close(); }
}
$('comboFile').onchange = async () => {
  const current = ++selection, file = $('comboFile').files[0];
  imageData = ''; clearPreview(); $('comboError').textContent = '';
  if (!file) return;
  $('comboSave').disabled = true;
  try {
    const data = await prepareImage(file);
    if (current !== selection) return;
    imageData = data; $('comboPreview').src = data; $('comboPreview').hidden = false;
    const descriptionAtStart=$('comboDescription').value;
    $('comboOcrStatus').textContent='Lendo o texto da arte… Você já pode editar a descrição.';
    import('./combo-ocr.js?v=20261215-periodos').then(m=>m.readArtwork(data)).then(text=>{
      if (current !== selection) return;
      if (text && $('comboDescription').value === descriptionAtStart) $('comboDescription').value=text;
      $('comboOcrStatus').textContent=text ? 'Texto sugerido. Confira e edite como desejar.' : 'Não encontramos texto legível na arte. Escreva a descrição do combo.';
    }).catch(()=>{
      if (current === selection) $('comboOcrStatus').textContent='Não foi possível ler a arte. Você pode preencher a descrição manualmente.';
    });
  } catch (e) { if (current === selection) { $('comboError').textContent = e.message || 'Não foi possível ler a imagem.'; $('comboFile').value = ''; } }
  finally { if (current === selection) $('comboSave').disabled = false; }
};
$('comboForm').onsubmit = async e => {
  e.preventDefault(); $('comboError').textContent = '';
  if (!editing && !imageData) { $('comboError').textContent = 'Envie a arte do combo antes de salvar.'; return; }
  const cents = Math.round(Number($('comboPrice').value) * 100);
  if (!Number.isSafeInteger(cents) || cents < 1) { $('comboError').textContent = 'Informe um preço válido.'; return; }
  const payload = {name:$('comboName').value.trim(),description:$('comboDescription').value.trim(),cents,availableOn:$('comboDate').value,period:$('comboPeriod').value,active:$('comboActive').checked};
  if (imageData) payload.image = imageData;
  $('comboSave').disabled = true;
  try {
    await api.request('/api/admin/combos' + (editing ? '/' + editing : ''),{method:editing?'PUT':'POST',auth:true,body:payload,timeout:30000});
    closeForm(); await loadList(); $('comboStatus').textContent = 'Combo salvo e programação publicada automaticamente. ' + $('comboStatus').textContent;
  } catch (error) { $('comboError').textContent = error.message; }
  finally { $('comboSave').disabled = false; }
};
$('combosManage').onclick = async () => { closeForm(); dialog.showModal(); await loadList(); };
$('combosClose').onclick = () => { closeForm(); dialog.close(); };
$('comboNew').onclick = () => editCombo(null);
$('comboCancel').onclick = closeForm;
dialog.addEventListener('cancel',closeForm);
