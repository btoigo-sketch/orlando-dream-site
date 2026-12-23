/** hoteis-carrossel.js — chamada de hotéis da página inicial, do mais barato ao mais caro. */
HoteisOD.carregar().then(({ hoteis }) => {
  const L = hoteis.filter(h => h.diaria).sort((a, b) => a.diaria - b.diaria), $ = i => document.getElementById(i), sec = $('hoteis');
  const G = { universal: ['Universal', '#7B2FBE'], disney: ['Disney', '#1A3A6B'], economico: ['Econômico', '#00708A'] };
  const brl = v => 'R$ ' + v.toLocaleString('pt-BR');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!L.length) { sec.remove(); return; }
  $('hv-min').textContent = ' a partir de ' + brl(L[0].diaria) + ' por noite';
  $('hv-todos').textContent = 'Ver os ' + hoteis.length + ' hotéis';
  let i = 0, t = null, pausado = calmo, sobre = false, visivel = false;
  $('hv-fotos').innerHTML = L.map((h, k) => `<img data-src="${h.foto}" alt="${h.nome}" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'" style="object-position:${h.pos}" />`).join('');
  $('hv-tira').innerHTML = L.map((h, k) => `<button data-k="${k}" aria-label="${h.nome}, ${brl(h.diaria)}"><img src="${h.foto}" alt="" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'" style="object-position:${h.pos}" loading="lazy" /><span>${h.curto}<b>${brl(h.diaria)}</b></span><i></i></button>`).join('');
  const fotos = [...$('hv-fotos').children], mini = [...$('hv-tira').children];
  const carregar = k => { const f = fotos[k]; if (!f.src) f.src = f.dataset.src; };
  function ir(k) {
    i = (k + L.length) % L.length; const h = L[i];
    carregar(i); carregar((i + 1) % L.length);
    fotos.forEach((f, n) => { f.classList.toggle('on', n === i); f.setAttribute('aria-hidden', n !== i); });
    mini.forEach((m, n) => n === i ? m.setAttribute('aria-current', 'true') : m.removeAttribute('aria-current'));
    const tira = $('hv-tira'), m = mini[i]; if (m.offsetLeft < tira.scrollLeft || m.offsetLeft + m.offsetWidth > tira.scrollLeft + tira.clientWidth) tira.scrollTo({ left: m.offsetLeft, behavior: calmo ? 'auto' : 'smooth' });
    $('hv-painel').innerHTML = `<span class="g" style="background:${G[h.g][1]}">${G[h.g][0]}</span><h3>${h.nome}</h3>
      <ul>${h.ben.filter(b => b[1]).map(b => `<li>${b[0]} ${b[1]}</li>`).join('')}</ul>
      <div class="hv-preco"><span>Diária a partir de</span><strong>${brl(h.diaria)}</strong><span>para 1 adulto, em ${h.noites} noites</span></div>
      <a class="btn btn-gold btn-lg" href="hoteis.html#${h.id}">Ver data e cotar</a>`;
    $('hv-cred').textContent = h.cred ? 'Foto: ' + h.cred : ''; $('hv-cred').hidden = !h.cred;
    $('hv-num').textContent = (i + 1) + ' de ' + L.length;
    ligar();
  }
  function ligar() {
    clearTimeout(t); sec.classList.remove('anda');
    if (pausado || sobre || !visivel || document.hidden) return;
    void sec.offsetWidth; sec.classList.add('anda'); t = setTimeout(() => ir(i + 1), 3000);
  }
  function botao() { $('hv-pausa').textContent = pausado ? '▶' : '❚❚'; $('hv-pausa').setAttribute('aria-label', pausado ? 'Continuar' : 'Pausar'); }
  $('hv-ant').onclick = () => ir(i - 1); $('hv-prox').onclick = () => ir(i + 1);
  $('hv-pausa').onclick = () => { pausado = !pausado; botao(); ligar(); };
  $('hv-tira').onclick = e => { const b = e.target.closest('button'); if (b) ir(+b.dataset.k); };
  const tiraEl = $('hv-tira');
  const pagina = d => tiraEl.scrollBy({ left: d * tiraEl.clientWidth * .9, behavior: calmo ? 'auto' : 'smooth' });
  $('hv-volta').onclick = () => pagina(-1); $('hv-mais').onclick = () => pagina(1);
  const setas = () => { $('hv-volta').disabled = tiraEl.scrollLeft < 4; $('hv-mais').disabled = tiraEl.scrollLeft + tiraEl.clientWidth > tiraEl.scrollWidth - 4; };
  tiraEl.addEventListener('scroll', setas, { passive: true }); addEventListener('resize', setas); setas();
  const car = $('hv'), faixa = $('hv-faixa');
  faixa.onpointerenter = e => { if (e.pointerType === 'mouse') { sobre = true; ligar(); } };
  faixa.onpointerleave = e => { if (e.pointerType === 'mouse') { sobre = false; ligar(); } };
  let toque = null;
  tiraEl.addEventListener('touchstart', () => { clearTimeout(toque); sobre = true; ligar(); }, { passive: true });
  tiraEl.addEventListener('touchend', () => { toque = setTimeout(() => { sobre = false; ligar(); }, 6000); });
  car.onpointerenter = e => { if (e.pointerType === 'mouse') { sobre = true; ligar(); } };
  car.onpointerleave = () => { sobre = false; ligar(); };
  sec.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { sobre = true; ligar(); } });
  sec.addEventListener('focusout', () => { sobre = false; ligar(); });
  let x0 = null; const p = document.querySelector('.hv-palco');
  p.addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true });
  p.addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 40) ir(i + (d < 0 ? 1 : -1)); });
  document.addEventListener('visibilitychange', ligar);
  new IntersectionObserver(e => { visivel = e[0].isIntersecting; ligar(); }, { threshold: .3 }).observe(car);
  botao(); ir(0);
}).catch(e => { console.warn('[hoteis] carrossel sem preços:', e.message); document.getElementById('hoteis').remove(); });
