/**
 * precos.js — Motor de preços + cotação Orlando Dream
 * Fluxo: ver preço → escolher data → adicionar ingressos ao formulário de cotação
 * (múltiplas linhas de parque+data, cada uma com preço estimado e um total somado) → WhatsApp.
 */

// ── Configuração ──────────────────────────────────────────────────────────────
const CONFIG_KEY    = 'od_config';
// cotacoes.json fica num repositório GitHub separado (btoigo-sketch/orlando-dream-cotacoes),
// atualizado independentemente do deploy do site principal na Netlify.
const COTACAO_FILE  = 'https://raw.githubusercontent.com/btoigo-sketch/orlando-dream-cotacoes/main/cotacoes.json';
const CAL_MAX_MESES = 6;

// Número de WhatsApp da agência (somente dígitos, com DDI)
const WHATSAPP_NUM = '5551980585594';

// Fator de conversão PADRÃO (plano B): R$ 15,75 a cada 1.000 milhas Azul = R$ 0,01575 por ponto.
// O valor em vigor vem do config.json no GitHub (ver carregarConfigRemota). Este só é usado
// se o GitHub estiver fora do ar e não houver nenhum valor lido antes neste navegador.
const DEFAULT_CONFIG = {
  taxa_reais_por_ponto: 0.01575,  // R$ 15,75 / 1.000 pts
  markup_percentual: 0,           // margem aplicada internamente pela agência
};

// config.json fica no mesmo repositório do cotacoes.json. Formato:
//   { "taxa_reais_por_ponto": 0.01575, "markup_percentual": 0 }
const CONFIG_REMOTO_URL   = 'https://raw.githubusercontent.com/btoigo-sketch/orlando-dream-cotacoes/main/config.json';
const CONFIG_REMOTO_CACHE = 'od_config_remoto';  // último valor válido lido do GitHub
// Faixas aceitas: barram erro de digitação (ex.: 15.75 no lugar de 0.01575 multiplicaria os preços por 1000)
const TAXA_MIN   = 0.001;  // R$ 1 por milheiro
const TAXA_MAX   = 0.2;    // R$ 200 por milheiro
const MARKUP_MAX = 300;    // %

// ── Catálogo de produtos ───────────────────────────────────────────────────────
const PRODUTOS = [
  // Combos
  { id: 'disney_all',   nome: 'Disney 4-Park Magic',      parque: 'disney',    emoji: '✨', pontos_key: 'disney_all',    form_value: 'Disney 4-Park Magic'   },
  { id: 'universal_all',nome: 'Universal All Parks — 4 Parques',     parque: 'universal', emoji: '🎢', pontos_key: 'universal_all', form_value: 'Universal All Parks — 4 Parques' },
  // Parques individuais Disney
  { id: 'mk',   nome: 'Magic Kingdom — 1 dia',       parque: 'disney', emoji: '🏰', pontos_key: 'mk',   form_value: 'Magic Kingdom — 1 dia'       },
  { id: 'epcot',nome: 'EPCOT — 1 dia',               parque: 'disney', emoji: '🌍', pontos_key: 'epcot',form_value: 'EPCOT — 1 dia'               },
  { id: 'hs',   nome: 'Hollywood Studios — 1 dia',   parque: 'disney', emoji: '🎬', pontos_key: 'hs',   form_value: 'Hollywood Studios — 1 dia'   },
  { id: 'ak',   nome: 'Animal Kingdom — 1 dia',      parque: 'disney', emoji: '🦁', pontos_key: 'ak',   form_value: 'Animal Kingdom — 1 dia'      },
  // Parques individuais Universal
  { id: 'eu',   nome: 'Epic Universe — 1 dia',             parque: 'universal', emoji: '🚀', pontos_key: 'eu',  form_value: 'Epic Universe — 1 dia'             },
  { id: 'ioa',  nome: 'Islands of Adventure — 1 dia',      parque: 'universal', emoji: '⚡', pontos_key: 'ioa', form_value: 'Islands of Adventure — 1 dia'      },
  { id: 'usf',     nome: 'Universal Studios Florida — 1 dia',  parque: 'universal', emoji: '🎥', pontos_key: 'usf',    form_value: 'Universal Studios Florida — 1 dia'  },
  { id: 'u2park',  nome: 'Universal 2 Parques — Parque a Parque', parque: 'universal', emoji: '🎡', pontos_key: 'u2park', form_value: 'Universal 2 Parques — Parque a Parque' },
  // Outros parques
  { id: 'seaworld', nome: 'SeaWorld Orlando — 1 dia',        parque: 'outros', emoji: '🐬', pontos_key: 'seaworld', form_value: 'SeaWorld Orlando — 1 dia'        },
  { id: 'busch',    nome: 'Busch Gardens Tampa Bay — 1 dia', parque: 'outros', emoji: '🦒', pontos_key: 'busch',    form_value: 'Busch Gardens Tampa Bay — 1 dia' },
  { id: 'sw_bg_2p', nome: 'SeaWorld/Busch Gardens — 2 parques com refeições', parque: 'outros', emoji: '🍽️', pontos_key: 'sw_bg_2p', form_value: 'SeaWorld/Busch Gardens — 2 parques com refeições' },
  { id: 'kennedy',  nome: 'Kennedy Space Center — 1 dia',    parque: 'outros', emoji: '🚀', pontos_key: 'kennedy',  form_value: 'Kennedy Space Center — 1 dia'    },
  { id: 'legoland', nome: 'Legoland Florida + Sea Life — 1 dia', parque: 'outros', emoji: '🧱', pontos_key: 'legoland', form_value: 'Legoland Florida + Sea Life — 1 dia' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function lerJSONLocal(chave) {
  try {
    const raw = localStorage.getItem(chave);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

/**
 * Valida o config.json: tudo ou nada. A taxa é obrigatória e precisa estar na faixa; o markup é opcional
 * (ausente = padrão), mas se vier fora da faixa o arquivo inteiro é recusado. Assim um erro de digitação
 * não zera nem multiplica os preços, e nunca se aplica só metade de uma configuração.
 */
function extrairConfigPreco(o) {
  if (!o || typeof o !== 'object') return null;
  const t = Number(o.taxa_reais_por_ponto);
  if (!(Number.isFinite(t) && t >= TAXA_MIN && t <= TAXA_MAX)) return null;
  let m = DEFAULT_CONFIG.markup_percentual;
  if (o.markup_percentual !== undefined && o.markup_percentual !== null && o.markup_percentual !== '') {
    m = Number(o.markup_percentual);
    if (!(Number.isFinite(m) && m >= 0 && m <= MARKUP_MAX)) return null;
  }
  return { taxa_reais_por_ponto: t, markup_percentual: m };
}

let _configRemoto = null;      // valores de preço lidos do GitHub nesta sessão
let _fonteConfig  = 'padrao';  // 'github' | 'cache' | 'padrao'

/** Lê o config.json do GitHub. Se falhar, usa o último valor válido guardado no navegador. */
async function carregarConfigRemota() {
  try {
    const r = await fetch(CONFIG_REMOTO_URL + '?t=' + Date.now());
    if (!r.ok) throw new Error('config.json não encontrado');
    const cfg = extrairConfigPreco(await r.json());
    if (!cfg) throw new Error('config.json com valores inválidos');
    _configRemoto = cfg;
    _fonteConfig  = 'github';
    try { localStorage.setItem(CONFIG_REMOTO_CACHE, JSON.stringify(cfg)); } catch {}
    return true;
  } catch (e) {
    console.warn('[precos] config.json remoto indisponível:', e.message);
    _configRemoto = extrairConfigPreco(lerJSONLocal(CONFIG_REMOTO_CACHE));
    _fonteConfig  = _configRemoto ? 'cache' : 'padrao';
    return false;
  }
}

function getFonteConfig() { return _fonteConfig; }

/** Taxa e markup vêm SEMPRE do GitHub (ou do último valor lido); gateway etc. ficam no navegador. */
function getConfig() {
  const local = { ...(lerJSONLocal(CONFIG_KEY) || {}) };
  delete local.taxa_reais_por_ponto;
  delete local.markup_percentual;
  const remoto = _configRemoto || extrairConfigPreco(lerJSONLocal(CONFIG_REMOTO_CACHE)) || {};
  return { ...DEFAULT_CONFIG, ...local, ...remoto };
}

function formatBRL(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function calcularPreco(pontos, config) {
  const custo = pontos * config.taxa_reais_por_ponto;
  return custo * (1 + config.markup_percentual / 100);
}

function formatarDataBR(dateStr) {
  const [a, m, d] = dateStr.split('-');
  return `${d}/${m}/${a}`;
}

function formatarPrecoMin(valor) {
  return 'R$' + Math.round(valor).toLocaleString('pt-BR');
}

// ── Cotações (cache em memória) ────────────────────────────────────────────────
let _cotacoes    = null;
let _calCotacoes = null;
let _calConfig   = null;

async function getCotacoes() {
  if (_cotacoes) return _cotacoes;
  try {
    const r = await fetch(COTACAO_FILE + '?t=' + Date.now());
    if (!r.ok) throw new Error('not found');
    _cotacoes = await r.json();
  } catch {
    _cotacoes = {
      mk: {pontos_base:24500}, hs: {pontos_base:22000}, epcot: {pontos_base:22000},
      ak: {pontos_base:20000}, disney_all: {pontos_base:65000},
      eu: {pontos_base:28000}, ioa: {pontos_base:21000},
      usf: {pontos_base:21000}, universal_all: {pontos_base:55000},
      u2park: {pontos_base:79314},
    };
  }
  return _cotacoes;
}

function getPrecoById(id, cotacoes, config) {
  const prod = PRODUTOS.find(p => p.id === id);
  if (!prod) return null;
  const cot = cotacoes[prod.pontos_key];
  if (!cot) return null;
  const pontos = parseInt(cot.pontos_base || cot.pontos || 0);
  if (!pontos) return null;
  return { pontos, preco: calcularPreco(pontos, config) };
}

function getPontosParaData(prodId, dateStr) {
  if (!_calCotacoes) return null;
  const prod = PRODUTOS.find(p => p.id === prodId);
  if (!prod) return null;
  const cot = _calCotacoes[prod.pontos_key];
  if (!cot) return null;
  // Usa somente valores reais do cotacoes.json — sem simulação
  if (cot.por_data && cot.por_data[dateStr]) return parseInt(cot.por_data[dateStr]);
  return null;
}

// ── Filtro de tabs ─────────────────────────────────────────────────────────────
function filtrarParque(parque) {
  document.querySelectorAll('.tab-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.parque === parque || parque === 'todos')
  );
  document.querySelectorAll('.product-card').forEach(card => {
    card.style.display = (parque === 'todos' || card.dataset.parque === parque) ? '' : 'none';
  });
}

// ── Inicialização dos cards ────────────────────────────────────────────────────
async function initIngressos() {
  const [cotacoes] = await Promise.all([getCotacoes(), carregarConfigRemota()]);
  const config     = getConfig();
  _calCotacoes = cotacoes;
  _calConfig   = config;

  PRODUTOS.forEach(prod => {
    const info     = getPrecoById(prod.id, cotacoes, config);
    const elPreco  = document.getElementById('preco-' + prod.id);
    const elPontos = document.getElementById('pontos-' + prod.id);
    const btn      = document.getElementById('btn-' + prod.id);

    if (elPreco) {
      elPreco.textContent = info ? 'a partir de ' + formatBRL(info.preco) : 'Consulte';
    }
    if (elPontos) {
      elPontos.textContent = ''; // pontos internos — não exibir ao usuário
    }
    if (btn) {
      btn.onclick = info
        ? () => abrirCalendario(prod.id)
        : () => document.getElementById('cotacao')?.scrollIntoView({ behavior: 'smooth' });
      btn.disabled = false;
    }
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// CALENDÁRIO DE PREÇOS (agora abre fluxo de cotação, não carrinho)
// ══════════════════════════════════════════════════════════════════════════════

let _calProdId    = null;
let _calDataSel   = null;
let _calAnoMes    = null;
let _calPrimMes   = null;  // { ano, mes } — primeiro mês com dados (navegação mínima)
let _calUltimoMes = null;  // { ano, mes } — último mês com dados reais

/** Classifica tier de temporada pelo valor em reais (referência Disney all) */
function getTemporadaTier(pontos, pontosBase) {
  if (!pontosBase) return 'baixa';
  const mult = pontos / pontosBase;
  if (mult >= 1.25) return 'alta';
  if (mult >= 1.10) return 'media';
  return 'baixa';
}

async function abrirCalendario(prodId) {
  _calProdId  = prodId;
  _calDataSel = null;
  if (!_calCotacoes) _calCotacoes = await getCotacoes();
  if (!_calConfig)   _calConfig   = getConfig();

  const prod = PRODUTOS.find(p => p.id === prodId);
  const hoje = new Date(); hoje.setHours(0,0,0,0);

  // Encontra primeiro e último mês com dados reais disponíveis (>= hoje)
  const cot = _calCotacoes?.[prod?.pontos_key];
  const datas = cot?.por_data ? Object.keys(cot.por_data).sort() : [];
  const primeiraFutura = datas.find(d => new Date(d + 'T12:00:00') >= hoje);
  const ultimaData     = datas[datas.length - 1];

  if (primeiraFutura) {
    const [a, m] = primeiraFutura.split('-');
    _calAnoMes  = { ano: parseInt(a), mes: parseInt(m) - 1 };
    _calPrimMes = { ano: parseInt(a), mes: parseInt(m) - 1 };
  } else {
    _calAnoMes  = { ano: hoje.getFullYear(), mes: hoje.getMonth() };
    _calPrimMes = { ano: hoje.getFullYear(), mes: hoje.getMonth() };
  }

  if (ultimaData) {
    const [ua, um] = ultimaData.split('-');
    _calUltimoMes = { ano: parseInt(ua), mes: parseInt(um) - 1 };
  } else {
    _calUltimoMes = { ano: _calAnoMes.ano, mes: _calAnoMes.mes + 5 };
  }

  const elEmoji = document.getElementById('cal-emoji');
  const elNome  = document.getElementById('cal-nome');
  if (elEmoji) elEmoji.textContent = prod?.emoji || '🎟️';
  if (elNome)  elNome.textContent  = prod?.nome  || '';

  const modal = document.getElementById('cal-modal');
  if (modal) {
    modal.className = 'cal-modal open ' +
      ({ disney: 'cal-tema-disney', outros: 'cal-tema-outros' }[prod?.parque] || 'cal-tema-universal');
  }
  document.getElementById('cal-overlay')?.classList.add('open');
  document.body.style.overflow = 'hidden';
  renderizarCalendario();
}

function fecharCalendario() {
  document.getElementById('cal-modal')?.classList.remove('open');
  document.getElementById('cal-overlay')?.classList.remove('open');
  document.body.style.overflow = '';
}

function navegarMes(delta) {
  const mesAtual  = _calAnoMes.ano * 12 + _calAnoMes.mes;
  const mesMin    = _calPrimMes ? (_calPrimMes.ano * 12 + _calPrimMes.mes) : mesAtual;
  const mesMax    = _calUltimoMes ? (_calUltimoMes.ano * 12 + _calUltimoMes.mes) : (mesAtual + 5);
  const novoMes   = mesAtual + delta;
  if (novoMes < mesMin || novoMes > mesMax) return;
  _calAnoMes = { ano: Math.floor(novoMes / 12), mes: novoMes % 12 };
  renderizarCalendario();
}

function renderizarCalendario() {
  const { ano, mes } = _calAnoMes;
  const hoje = new Date(); hoje.setHours(0,0,0,0);
  const maxData = new Date(hoje);
  maxData.setMonth(maxData.getMonth() + CAL_MAX_MESES);

  const label = new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const elLabel = document.getElementById('cal-mes-label');
  if (elLabel) elLabel.textContent = label.charAt(0).toUpperCase() + label.slice(1);

  // Botões de navegação — limitados ao range de dados reais
  const mesAtual  = ano * 12 + mes;
  const mesInicio = _calPrimMes ? (_calPrimMes.ano * 12 + _calPrimMes.mes) : mesAtual;
  const mesFim    = _calUltimoMes ? (_calUltimoMes.ano * 12 + _calUltimoMes.mes) : (mesAtual + 5);
  const btnPrev   = document.getElementById('cal-prev-btn');
  const btnNext   = document.getElementById('cal-next-btn');
  if (btnPrev) btnPrev.disabled = (mesAtual <= mesInicio);
  if (btnNext) btnNext.disabled = (mesAtual >= mesFim);

  const prodAtual  = PRODUTOS.find(p => p.id === _calProdId);
  const chave      = prodAtual?.pontos_key;
  const pontosBase = parseInt(_calCotacoes?.[chave]?.pontos_base || _calCotacoes?.[chave]?.pontos || 0);
  const nomeParque = prodAtual?.parque === 'universal' ? 'A Universal'
                   : prodAtual?.parque === 'outros'    ? 'O parque' : 'A Disney';

  const primeiroDia = new Date(ano, mes, 1).getDay();
  const diasNoMes   = new Date(ano, mes + 1, 0).getDate();
  let html = '';
  for (let i = 0; i < primeiroDia; i++) html += '<div class="cal-day vazio"></div>';

  let temDiaFuturo  = false;
  let diasComPreco  = 0;

  for (let d = 1; d <= diasNoMes; d++) {
    const pad     = n => String(n).padStart(2,'0');
    const dateStr = `${ano}-${pad(mes+1)}-${pad(d)}`;
    const dataDia = new Date(ano, mes, d); dataDia.setHours(0,0,0,0);

    if (dataDia < hoje) {
      html += `<div class="cal-day passado"><span class="cal-day-num">${d}</span></div>`;
      continue;
    }

    temDiaFuturo = true;
    const pontosData = getPontosParaData(_calProdId, dateStr);
    const tier = pontosData ? getTemporadaTier(pontosData, pontosBase) : 'sem-preco';
    const preco = pontosData ? calcularPreco(pontosData, _calConfig) : null;
    const sel  = dateStr === _calDataSel ? ' selecionado' : '';

    if (!pontosData) {
      // Dia sem cotação disponível — exibe apagado, não clicável
      html += `<div class="cal-day passado"><span class="cal-day-num" style="opacity:.4">${d}</span></div>`;
    } else {
      diasComPreco++;
      html += `<div class="cal-day ${tier}${sel}" onclick="selecionarDataCal('${dateStr}')">
        <span class="cal-day-num">${d}</span>
        <span class="cal-day-preco">${formatarPrecoMin(preco)}</span>
      </div>`;
    }
  }

  const grid = document.getElementById('cal-grid');
  if (grid) {
    if (temDiaFuturo && diasComPreco === 0) {
      // Mês inteiro sem disponibilidade cadastrada — explica em vez de mostrar grade vazia
      grid.innerHTML = `
        <div class="cal-mes-vazio">
          <span class="cal-mes-vazio-icon">📅</span>
          <p class="cal-mes-vazio-titulo">${nomeParque} ainda não liberou ingressos para ${label.charAt(0).toUpperCase()}${label.slice(1)}</p>
          <p class="cal-mes-vazio-texto">Os parques costumam abrir a venda de ingressos com alguns meses de antecedência. Fale com a gente pelo WhatsApp para saber quando essas datas forem liberadas.</p>
        </div>`;
    } else {
      grid.innerHTML = html;
    }
  }
  _atualizarFooterCalendario();
}

function selecionarDataCal(dateStr) {
  _calDataSel = dateStr;
  renderizarCalendario();
}

function _atualizarFooterCalendario() {
  const btnCot  = document.getElementById('cal-add-btn');
  const txtData = document.getElementById('cal-sel-date-text');
  const txtPreco = document.getElementById('cal-sel-preco-text');

  if (!_calDataSel) {
    if (txtData)  txtData.textContent  = 'Selecione uma data acima';
    if (txtPreco) txtPreco.textContent = '';
    if (btnCot)   btnCot.disabled = true;
    return;
  }

  const pontosData = getPontosParaData(_calProdId, _calDataSel);
  const preco      = pontosData ? calcularPreco(pontosData, _calConfig) : null;
  if (txtData)  txtData.textContent  = '📅 ' + formatarDataBR(_calDataSel);
  if (txtPreco) txtPreco.textContent = preco ? 'Estimativa de referência: ' + formatBRL(preco) : '';
  if (btnCot)   btnCot.disabled = false;
}

/**
 * Ao confirmar data no calendário:
 * Preenche uma linha do formulário de cotação (a primeira vazia, ou uma nova)
 * e rola até ele.
 */
function confirmarDataEAdicionar() {
  if (!_calDataSel || !_calProdId) return;
  const prod = PRODUTOS.find(p => p.id === _calProdId);
  fecharCalendario();

  // Procura uma linha de item ainda vazia (parque e data em branco)
  const linhas = Array.from(document.querySelectorAll('#itens-ingresso-wrap .item-ingresso'));
  let alvo = linhas.find(li => {
    const p = li.querySelector('.item-parque')?.value;
    const d = li.querySelector('.item-data')?.value;
    return !p && !d;
  });

  // Nenhuma linha vazia disponível: cria uma nova
  if (!alvo) alvo = adicionarItemIngresso();

  const fParque = alvo?.querySelector('.item-parque');
  const fData   = alvo?.querySelector('.item-data');
  if (fParque) fParque.value = prod?.form_value || '';
  if (fData)   fData.value  = _calDataSel;
  if (alvo) atualizarPrecoItem(alvo);

  // Rola até o formulário
  setTimeout(() => {
    document.getElementById('cotacao')?.scrollIntoView({ behavior: 'smooth' });
  }, 100);
}

// ── WhatsApp direto (com ou sem data pré-selecionada) ─────────────────────────
function abrirWhatsApp(parqueNome, dataStr) {
  let msg = `Olá! Gostaria de uma cotação de ingresso para *${parqueNome || 'Orlando'}*`;
  if (dataStr) msg += ` para o dia *${formatarDataBR(dataStr)}*`;
  msg += '.\n\nPoderia me enviar os detalhes e formas de pagamento?';
  const url = `https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank');
}

// ── Itens repetíveis do formulário (múltiplos ingressos/datas) ────────────────
let _itemIngressoSeq = 0;

function adicionarItemIngresso() {
  const wrap    = document.getElementById('itens-ingresso-wrap');
  const primeira = wrap?.querySelector('.item-ingresso');
  if (!wrap || !primeira) return null;

  _itemIngressoSeq++;
  const nova = primeira.cloneNode(true);
  nova.querySelectorAll('select, input').forEach(el => { el.value = ''; });
  const novaData = nova.querySelector('.item-data');
  if (novaData) {
    novaData.min = new Date().toISOString().split('T')[0];
    novaData.classList.remove('item-data-invalida');
    novaData.setCustomValidity('');
  }
  const novoPreco = nova.querySelector('.item-preco');
  if (novoPreco) { novoPreco.textContent = ''; novoPreco.className = 'item-preco'; }
  wrap.appendChild(nova);

  _atualizarBotoesRemoverItem();
  return nova;
}

function removerItemIngresso(btn) {
  const linha = btn.closest('.item-ingresso');
  const wrap  = document.getElementById('itens-ingresso-wrap');
  if (!linha || !wrap) return;
  // Nunca remove a última linha restante
  if (wrap.querySelectorAll('.item-ingresso').length <= 1) return;
  linha.remove();
  _atualizarBotoesRemoverItem();
  atualizarTotalCotacao();
}

function _atualizarBotoesRemoverItem() {
  const linhas = document.querySelectorAll('#itens-ingresso-wrap .item-ingresso');
  linhas.forEach(li => {
    const btn = li.querySelector('.item-remove-btn');
    if (btn) btn.style.visibility = linhas.length > 1 ? 'visible' : 'hidden';
  });
}

function _resetItensIngresso() {
  const wrap = document.getElementById('itens-ingresso-wrap');
  if (!wrap) return;
  const linhas = wrap.querySelectorAll('.item-ingresso');
  // Remove todas menos a primeira, e limpa os valores dela
  linhas.forEach((li, i) => { if (i > 0) li.remove(); });
  const primeira = wrap.querySelector('.item-ingresso');
  primeira?.querySelectorAll('select, input').forEach(el => { el.value = ''; });
  const dataEl = primeira?.querySelector('.item-data');
  if (dataEl) { dataEl.classList.remove('item-data-invalida'); dataEl.setCustomValidity(''); }
  const precoEl = primeira?.querySelector('.item-preco');
  if (precoEl) { precoEl.textContent = ''; precoEl.className = 'item-preco'; }
  _atualizarBotoesRemoverItem();
  atualizarTotalCotacao();
}

// ── Preço estimado por item + total somado ─────────────────────────────────────
/** Recalcula e exibe o preço estimado de uma linha (parque + data) e atualiza o total. */
function atualizarPrecoItem(linha) {
  const selParque = linha?.querySelector('.item-parque');
  const selData   = linha?.querySelector('.item-data');
  const elPreco   = linha?.querySelector('.item-preco');
  if (!selParque || !selData || !elPreco) return;

  const formValue = selParque.value;
  const dataStr    = selData.value;

  elPreco.className = 'item-preco';
  delete elPreco.dataset.valor;
  selData.classList.remove('item-data-invalida');
  selData.setCustomValidity('');

  if (!formValue || !dataStr) {
    elPreco.textContent = '';
    atualizarTotalCotacao();
    return;
  }

  const prod = PRODUTOS.find(p => p.form_value === formValue);
  if (!prod) {
    // Ex.: combo "Disney + Universal (ambos)", sem preço por data no catálogo
    elPreco.textContent = 'Preço sob consulta';
    elPreco.classList.add('item-preco-consulta');
    atualizarTotalCotacao();
    return;
  }

  const pontos = getPontosParaData(prod.id, dataStr);
  if (pontos) {
    const preco = calcularPreco(pontos, _calConfig || getConfig());
    elPreco.textContent = '≈ ' + formatBRL(preco);
    elPreco.classList.add('item-preco-ok');
    elPreco.dataset.valor = String(preco);
  } else {
    // Sem cotação cadastrada para essa combinação parque+data: avisa com destaque
    // e impede o envio do formulário (via setCustomValidity + reportValidity)
    elPreco.textContent = `⚠️ Sem disponibilidade cadastrada para ${prod.nome} nesta data — escolha outra data`;
    elPreco.classList.add('item-preco-indisponivel');
    selData.classList.add('item-data-invalida');
    selData.setCustomValidity(`Não há cotação disponível para ${prod.nome} nesta data. Escolha outra data.`);
  }
  atualizarTotalCotacao();
}

/** Lê o nº de visitantes do formulário. "5+" conta como 5 para fins de cálculo. */
function _qtdVisitantesNumero() {
  const raw = document.getElementById('form-qtd')?.value || '1';
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

/** Soma os preços de todas as linhas preenchidas, multiplica pelo nº de visitantes e mostra (ou esconde) o total. */
function atualizarTotalCotacao() {
  const elWrap  = document.getElementById('cotacao-total-wrap');
  const elValor = document.getElementById('cotacao-total-valor');
  const elCount = document.getElementById('cotacao-total-count');
  const elNota  = document.getElementById('cotacao-total-nota');
  if (!elWrap || !elValor) return;

  const valores = Array.from(document.querySelectorAll('#itens-ingresso-wrap .item-preco[data-valor]'))
    .map(el => parseFloat(el.dataset.valor))
    .filter(v => Number.isFinite(v));

  if (valores.length === 0) {
    elWrap.style.display = 'none';
    if (elNota) elNota.style.display = 'none';
    return;
  }

  const qtd    = _qtdVisitantesNumero();
  const somaUn = valores.reduce((a, b) => a + b, 0);
  const total  = somaUn * qtd;

  elValor.textContent = formatBRL(total);
  if (elCount) {
    const txtItens = valores.length + (valores.length === 1 ? ' ingresso' : ' ingressos');
    const txtQtd   = qtd + (qtd === 1 ? ' visitante' : ' visitantes');
    elCount.textContent = `${txtItens} × ${txtQtd}`;
  }
  elWrap.style.display = 'flex';
  if (elNota) elNota.style.display = 'block';
}

// ── Formulário de cotação ──────────────────────────────────────────────────────
function enviarFormularioCotacao(evt) {
  evt.preventDefault();

  // Bloqueia envio se campos obrigatórios (nome, e-mail) não estiverem preenchidos/válidos
  const form = evt.target || document.getElementById('cotacao-form');
  if (form && typeof form.reportValidity === 'function' && !form.reportValidity()) {
    return;
  }

  const nome  = document.getElementById('form-nome')?.value.trim();
  const email = document.getElementById('form-email')?.value.trim();
  const qtd   = document.getElementById('form-qtd')?.value || '1';
  const obs   = document.getElementById('form-obs')?.value.trim();

  // Coleta todos os itens de ingresso preenchidos (parque e/ou data)
  const itens = Array.from(document.querySelectorAll('#itens-ingresso-wrap .item-ingresso'))
    .map(li => ({
      parque: li.querySelector('.item-parque')?.value.trim(),
      data:   li.querySelector('.item-data')?.value,
    }))
    .filter(it => it.parque || it.data);

  let msg = `Olá! Gostaria de solicitar uma cotação de ingresso.\n\n`;
  msg += `*Nome:* ${nome}\n`;
  msg += `*E-mail:* ${email}\n`;

  if (itens.length === 1) {
    const it = itens[0];
    if (it.parque) msg += `*Parque:* ${it.parque}\n`;
    if (it.data)   msg += `*Data de visita:* ${formatarDataBR(it.data)}\n`;
  } else if (itens.length > 1) {
    msg += `*Ingressos de interesse:*\n`;
    itens.forEach((it, i) => {
      const partes = [];
      if (it.parque) partes.push(it.parque);
      if (it.data)   partes.push(formatarDataBR(it.data));
      msg += `${i + 1}. ${partes.join(' — ') || 'A definir'}\n`;
    });
  }

  // Soma os preços de referência já calculados nas linhas (quando houver), x nº de visitantes
  const totalValores = Array.from(document.querySelectorAll('#itens-ingresso-wrap .item-preco[data-valor]'))
    .map(el => parseFloat(el.dataset.valor))
    .filter(v => Number.isFinite(v));
  if (totalValores.length > 0) {
    const somaUn = totalValores.reduce((a, b) => a + b, 0);
    const total  = somaUn * _qtdVisitantesNumero();
    msg += `*Total estimado (referência):* ${formatBRL(total)}\n`;
  }

  msg += `*Qtd. visitantes:* ${qtd}\n`;
  if (obs) msg += `*Observações:* ${obs}\n`;

  const url = `https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank');

  // Mostra confirmação
  const conf = document.getElementById('cotacao-confirm');
  if (form) form.style.display = 'none';
  if (conf) conf.style.display = 'block';
}

function novaCotacao() {
  const form = document.getElementById('cotacao-form');
  const conf = document.getElementById('cotacao-confirm');
  if (form) { form.reset(); form.style.display = ''; }
  if (conf) conf.style.display = 'none';
  _resetItensIngresso();
}

// ── Inicialização ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initIngressos();

  // Fecha modal do calendário ao clicar no overlay
  document.getElementById('cal-overlay')?.addEventListener('click', fecharCalendario);

  // Formulário de cotação
  document.getElementById('cotacao-form')?.addEventListener('submit', enviarFormularioCotacao);

  // Preço por item + total, recalculado a cada mudança de parque/data em qualquer linha
  document.getElementById('itens-ingresso-wrap')?.addEventListener('change', (evt) => {
    if (evt.target.matches?.('.item-parque, .item-data')) {
      const linha = evt.target.closest('.item-ingresso');
      if (linha) atualizarPrecoItem(linha);
    }
  });

  // Total recalculado também ao mudar o nº de visitantes
  document.getElementById('form-qtd')?.addEventListener('change', atualizarTotalCotacao);
});
