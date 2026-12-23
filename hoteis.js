/** hoteis.js — página de hotéis: cartões, filtros, janela do hotel e cotação por WhatsApp. */
(() => {
let HOTEIS = HoteisOD.CATALOGO;
const ZAP = '5551980585594';
const $ = id => document.getElementById(id);
const GRUPOS = { universal: ['Universal','badge-universal'], disney: ['Disney','badge-disney'], economico: ['Econômico','badge-outros'] };
const brl = v => 'R$ ' + v.toLocaleString('pt-BR');
const dia = s => new Date(s + 'T12:00:00');
const br = s => dia(s).toLocaleDateString('pt-BR');
const curta = s => dia(s).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '') + ', ' + br(s);
const mes = s => dia(s).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
const noites = (a, b) => Math.round((dia(b) - dia(a)) / 864e5);
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const mais = (s, n) => { const d = dia(s); d.setDate(d.getDate() + n); return iso(d); };
let filtro = 'todos', atual = null;

const foto = h => `<div class="hotel-foto ${h.g}"><div class="hotel-sem"><b>🏨</b>Foto em breve</div>${h.foto ? `<img src="${h.foto}" alt="${h.nome}" style="object-position:${h.pos}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" />` : ''}<span class="card-park-badge ${GRUPOS[h.g][1]}">${GRUPOS[h.g][0]}</span></div>`;

function desenhar() {
  const l = HOTEIS.filter(h => filtro === 'todos' || h.g === filtro)
    .sort((a, b) => $('ordem').value === 'nome' ? a.nome.localeCompare(b.nome) : (a.diaria || 1e9) - (b.diaria || 1e9));
  $('grade').innerHTML = l.map(h => `<li><button class="hotel-card" data-id="${h.id}" aria-haspopup="dialog">${foto(h)}
    <div class="hotel-corpo"><div class="hotel-nome">${h.nome}</div><div class="hotel-local">${h.local}</div><ul class="hotel-ben">${h.ben.filter(b => b[1]).map(b => `<li class="${b[0] === '⚡' ? 'forte' : ''}">${b[0]} ${b[1]}</li>`).join('')}</ul>
    <div class="hotel-preco"><small>${h.diaria ? 'Diária a partir de' : 'Diária'}</small><strong>${h.diaria ? brl(h.diaria) : 'Consulte'}</strong><small>${h.diaria ? `para 1 adulto, em ${h.noites} noites` : 'preço sob cotação'}</small></div>
    <div class="hotel-ver">${h.diaria ? 'Ver data e cotar' : 'Pedir cotação'}</div></div></button></li>`).join('');
  $('filtros').innerHTML = [['todos', 'Todos'], ['universal', 'Universal'], ['disney', 'Disney'], ['economico', 'Econômicos']]
    .map(([k, n]) => `<button aria-pressed="${k === filtro}" data-f="${k}">${n} (${k === 'todos' ? HOTEIS.length : HOTEIS.filter(h => h.g === k).length})</button>`).join('');
}
function abrir(id) {
  const h = atual = HOTEIS.find(x => x.id === id);
  $('hd-foto').innerHTML = foto(h); $('hd-nome').textContent = h.nome; $('hd-local').textContent = h.local;
  document.querySelectorAll('.hd-diaria,.hd-datas,.hd-lista,#usar').forEach(e => e.hidden = !h.diaria);
  if (h.diaria) {
    $('hd-preco').textContent = brl(h.diaria); $('hd-ent').textContent = curta(h.entrada); $('hd-sai').textContent = curta(h.saida);
    $('hd-n').textContent = h.noites + ' noites'; $('hd-quarto').textContent = h.quarto;
    $('usar').textContent = 'Usar a data da menor diária (' + mes(h.entrada) + ')';
  }
  const parque = h.id !== 'JP140858';
  $('hd-bt').textContent = parque ? 'Benefícios nos parques' : 'Destaque do hotel'; $('hd-bp').hidden = !parque;
  $('hd-bl').innerHTML = h.ben.map(b => `<li><span>${b[0]}</span><span><b>${b[2]}:</b> ${b[3]}</span></li>`).join('');
  $('f-erro').textContent = ''; $('f-ent').value = ''; $('f-sai').value = ''; contar();
  $('hd').showModal(); $('hd').scrollTop = 0;
}
function contar() {
  const a = $('f-ent').value, b = $('f-sai').value;
  $('f-sai').min = a ? mais(a, 1) : mais(iso(new Date()), 1);
  const n = a && b ? noites(a, b) : 0;
  $('f-noites').textContent = n > 0 ? n + (n === 1 ? ' noite' : ' noites') : '';
}
function idades() {
  const n = +$('f-cr').value, v = [...document.querySelectorAll('.idade')].map(e => e.value);
  $('f-idades').innerHTML = Array.from({ length: n }, (_, i) => `<div class="hd-campo"><label for="id${i}">Idade ${i + 1}</label><select class="idade" id="id${i}"><option value="">Escolha</option>${Array.from({ length: 18 }, (_, k) => `<option ${v[i] === String(k) ? 'selected' : ''}>${k}</option>`).join('')}</select></div>`).join('');
}
$('grade').onclick = e => { const c = e.target.closest('.hotel-card'); if (c) abrir(c.dataset.id); };
$('filtros').onclick = e => { const b = e.target.closest('button'); if (!b) return; filtro = b.dataset.f; desenhar(); document.querySelector(`[data-f=${filtro}]`).focus(); };
$('ordem').onchange = desenhar;
$('hd-x').onclick = () => $('hd').close();
$('hd').onclick = e => { if (e.target === $('hd')) $('hd').close(); };
$('menu').onclick = () => $('menu').setAttribute('aria-expanded', $('nav').classList.toggle('aberto'));
$('f-ent').min = iso(new Date());
$('f-ent').onchange = () => { if ($('f-ent').value && (!$('f-sai').value || $('f-sai').value <= $('f-ent').value)) $('f-sai').value = mais($('f-ent').value, 7); contar(); };
$('f-sai').onchange = contar;
$('usar').onclick = () => { $('f-ent').value = atual.entrada; $('f-sai').value = atual.saida; contar(); };
$('f-ad').innerHTML = [1, 2, 3, 4, 5, 6].map(n => `<option ${n === 2 ? 'selected' : ''}>${n}</option>`).join('');
$('f-cr').innerHTML = [0, 1, 2, 3, 4].map(n => `<option>${n}</option>`).join('');
$('f-cr').onchange = idades;
$('form').onsubmit = e => {
  e.preventDefault();
  const a = $('f-ent').value, b = $('f-sai').value, id = [...document.querySelectorAll('.idade')].map(x => x.value), nome = $('f-nome').value.trim();
  const erro = (m, el) => { $('f-erro').textContent = m; el.focus(); };
  if (!a) return erro('Escolha a data de entrada.', $('f-ent'));
  if (a < iso(new Date())) return erro('A entrada precisa ser a partir de hoje.', $('f-ent'));
  if (!b || b <= a) return erro('Escolha uma saída depois da entrada.', $('f-sai'));
  if (id.includes('')) return erro('Informe a idade de cada criança.', document.querySelectorAll('.idade')[id.indexOf('')]);
  if (!nome) return erro('Informe seu nome.', $('f-nome'));
  $('f-erro').textContent = '';
  const n = noites(a, b);
  const msg = `Olá! Quero uma cotação de hotel em Orlando.\n\nHotel: ${atual.nome}\nEntrada: ${br(a)}\nSaída: ${br(b)} (${n} ${n === 1 ? 'noite' : 'noites'})\nAdultos: ${$('f-ad').value}\nCrianças: ${id.length ? id.length + ' (idades: ' + id.join(', ') + ')' : '0'}\nNome: ${nome}` + (atual.diaria ? `\n\nVi no site a diária a partir de ${brl(atual.diaria)} (1 adulto, entrada em ${br(atual.entrada)}).` : '');
  window.open(`https://wa.me/${ZAP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
};
$('creditos').textContent = HOTEIS.filter(h => h.foto && h.cred).map(h => h.nome + ': ' + h.cred).join('; ') + '. Fotos do Wikimedia Commons.';
const porHash = () => { const id = location.hash.slice(1); if (HOTEIS.some(h => h.id === id)) abrir(id); };
HoteisOD.carregar()
  .then(r => { HOTEIS = r.hoteis; if (r.atualizado) $('consulta').textContent = 'Preços consultados em ' + br(r.atualizado) + '.'; })
  .catch(e => console.warn('[hoteis] preços indisponíveis:', e.message))
  .finally(() => { desenhar(); porHash(); });
})();
