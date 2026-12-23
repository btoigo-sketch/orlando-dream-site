/**
 * hoteis-dados.js — Lista de hotéis e leitura dos preços.
 * Os preços vêm de hoteis_orlando.json, gerado por coletar_hoteis_orlando.py e publicado no
 * repositório orlando-dream-cotacoes. Se o GitHub falhar, usa a cópia que está junto do site.
 * O arquivo guarda o TOTAL da estadia em pontos; a diária é o total convertido em reais ÷ noites.
 */
const HoteisOD = (() => {
  const BASE = 'https://raw.githubusercontent.com/btoigo-sketch/orlando-dream-cotacoes/main/';
  const ANTECEDENCIA_DIAS = 30;   // só mostra entradas a partir de 30 dias depois de hoje
  const CACHE_CONFIG = 'od_config_remoto';  // o mesmo do precos.js
  const PADRAO = { taxa: 0.01575, markup: 0 };

  // ben: [ícone, texto curto do cartão, título, descrição]
  const CATALOGO = [
    {"id": "JP04260Q", "g": "universal", "nome": "Endless Summer Resort: Dockside Inn and Suites", "curto": "Dockside", "local": "Universal Orlando", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/Universal%27s_Endless_Summer_Resort_01.jpg/960px-Universal%27s_Endless_Summer_Resort_01.jpg", "pos": "50% 50%", "cred": "Farragutful, CC BY-SA 4.0", "ben": [["⏰", "Entra no parque até 1h antes", "Entrada antecipada", "até 1 hora antes da abertura. A Universal define a cada dia quais parques participam."]]},
    {"id": "JP25059W", "g": "universal", "nome": "Terra Luna Resort", "curto": "Terra Luna", "local": "Universal Orlando", "foto": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTKrLbYomLcTcSSBDCeApYBfWal0N0Xg_it6oGsojpDilwvnT7fTWwkz5g&s=10", "pos": "50% 50%", "cred": "", "ben": [["⏰", "Entra no parque até 1h antes", "Entrada antecipada", "até 1 hora antes da abertura. A Universal define a cada dia quais parques participam."]]},
    {"id": "JP02868D", "g": "universal", "nome": "Endless Summer Resort: Surfside Inn and Suites", "curto": "Surfside", "local": "Universal Orlando", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2f/Universal%27s_Endless_Summer_Resort_02.jpg/960px-Universal%27s_Endless_Summer_Resort_02.jpg", "pos": "50% 50%", "cred": "Farragutful, CC BY-SA 4.0", "ben": [["⏰", "Entra no parque até 1h antes", "Entrada antecipada", "até 1 hora antes da abertura. A Universal define a cada dia quais parques participam."]]},
    {"id": "JP02668N", "g": "universal", "nome": "Aventura Hotel", "curto": "Aventura", "local": "Universal Orlando", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Universal_Aventura_Hotel_05.jpg/960px-Universal_Aventura_Hotel_05.jpg", "pos": "50% 50%", "cred": "Farragutful, CC BY-SA 4.0", "ben": [["⏰", "Entra no parque até 1h antes", "Entrada antecipada", "até 1 hora antes da abertura. A Universal define a cada dia quais parques participam."]]},
    {"id": "JP786148", "g": "universal", "nome": "Cabana Bay Beach Resort", "curto": "Cabana Bay", "local": "Universal Orlando", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Universal%27s_Cabana_Bay_Beach_Resort_-_51236115272.png/960px-Universal%27s_Cabana_Bay_Beach_Resort_-_51236115272.png", "pos": "50% 50%", "cred": "cvorobek, CC BY 2.0", "ben": [["⏰", "Entra no parque até 1h antes", "Entrada antecipada", "até 1 hora antes da abertura. A Universal define a cada dia quais parques participam."]]},
    {"id": "JP071620", "g": "universal", "nome": "Loews Sapphire Falls Resort", "curto": "Sapphire Falls", "local": "Universal Orlando", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Loews_Sapphire_Falls_Resort_03.jpg/960px-Loews_Sapphire_Falls_Resort_03.jpg", "pos": "50% 50%", "cred": "Farragutful, CC BY-SA 4.0", "ben": [["⏰", "Entra no parque até 1h antes", "Entrada antecipada", "até 1 hora antes da abertura. A Universal define a cada dia quais parques participam."]]},
    {"id": "JP36084V", "g": "universal", "nome": "Helios Grand Hotel", "curto": "Helios Grand", "local": "Universal Orlando, no Epic Universe", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/Helios_Grand_Hotel.jpg/960px-Helios_Grand_Hotel.jpg", "pos": "50% 50%", "cred": "Gfgbeach, CC0", "ben": [["🚪", "Acesso direto ao Epic", "Entrada exclusiva no Epic Universe", "do hotel direto para o parque."], ["⏰", "Entra no parque até 1h antes", "Entrada antecipada", "até 1 hora antes da abertura. A Universal define a cada dia quais parques participam."]]},
    {"id": "JP699316", "g": "universal", "nome": "Loews Royal Pacific Resort", "curto": "Royal Pacific", "local": "Universal Orlando", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/Loews_Royal_Pacific_Resort_04.jpg/960px-Loews_Royal_Pacific_Resort_04.jpg", "pos": "50% 50%", "cred": "Farragutful, CC BY-SA 4.0", "ben": [["⚡", "Fura-fila incluído", "Universal Express Unlimited", "fura-fila para todos do quarto no Universal Studios e no Islands of Adventure. Não vale no Epic Universe nem no Volcano Bay."], ["⏰", "Entra no parque até 1h antes", "Entrada antecipada", "até 1 hora antes da abertura. A Universal define a cada dia quais parques participam."]]},
    {"id": "JP048079", "g": "universal", "nome": "Hard Rock Hotel", "curto": "Hard Rock", "local": "Universal Orlando", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Hard_Rock_Hotel_Orlando.jpg/960px-Hard_Rock_Hotel_Orlando.jpg", "pos": "50% 50%", "cred": "Katy Warner, CC BY-SA 2.0", "ben": [["⚡", "Fura-fila incluído", "Universal Express Unlimited", "fura-fila para todos do quarto no Universal Studios e no Islands of Adventure. Não vale no Epic Universe nem no Volcano Bay."], ["⏰", "Entra no parque até 1h antes", "Entrada antecipada", "até 1 hora antes da abertura. A Universal define a cada dia quais parques participam."]]},
    {"id": "JP780689", "g": "universal", "nome": "Loews Portofino Bay Hotel", "curto": "Portofino Bay", "local": "Universal Orlando", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Portofino_Bay_Hotel%2C_Universal.JPG/960px-Portofino_Bay_Hotel%2C_Universal.JPG", "pos": "50% 50%", "cred": "Miosotis Jade, CC BY-SA 4.0", "ben": [["⚡", "Fura-fila incluído", "Universal Express Unlimited", "fura-fila para todos do quarto no Universal Studios e no Islands of Adventure. Não vale no Epic Universe nem no Volcano Bay."], ["⏰", "Entra no parque até 1h antes", "Entrada antecipada", "até 1 hora antes da abertura. A Universal define a cada dia quais parques participam."]]},
    {"id": "JP224411", "g": "disney", "nome": "Disney's All-Star Movies Resort", "curto": "All-Star Movies", "local": "Walt Disney World", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/63/Disney%27s_All_Star_Movies_-_Fantasia_%285130242052%29.jpg/960px-Disney%27s_All_Star_Movies_-_Fantasia_%285130242052%29.jpg", "pos": "50% 50%", "cred": "Juliana Lopes, CC BY 2.0", "ben": [["⏰", "Entra no parque 30 min antes", "Entrada antecipada", "30 minutos antes da abertura, todos os dias, nos 4 parques da Disney."], ["💦", "", "Parque aquático no dia do check-in", "para chegadas no verão americano de 2027, em datas selecionadas."]]},
    {"id": "JP035701", "g": "disney", "nome": "Disney's All-Star Music Resort", "curto": "All-Star Music", "local": "Walt Disney World", "foto": "https://upload.wikimedia.org/wikipedia/commons/7/76/Disney_Music_All_Star_Hotel_Exterior.jpg", "pos": "50% 46%", "cred": "TMBLover, CC BY-SA 4.0", "ben": [["⏰", "Entra no parque 30 min antes", "Entrada antecipada", "30 minutos antes da abertura, todos os dias, nos 4 parques da Disney."], ["💦", "", "Parque aquático no dia do check-in", "para chegadas no verão americano de 2027, em datas selecionadas."]]},
    {"id": "JP126164", "g": "disney", "nome": "Disney's Pop Century Resort", "curto": "Pop Century", "local": "Walt Disney World", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Orlando2004_PopCenturyWelcome1.jpg/960px-Orlando2004_PopCenturyWelcome1.jpg", "pos": "50% 50%", "cred": "domínio público", "ben": [["⏰", "Entra no parque 30 min antes", "Entrada antecipada", "30 minutos antes da abertura, todos os dias, nos 4 parques da Disney."], ["💦", "", "Parque aquático no dia do check-in", "para chegadas no verão americano de 2027, em datas selecionadas."]]},
    {"id": "JP156766", "g": "disney", "nome": "Disney's Art of Animation Resort", "curto": "Art of Animation", "local": "Walt Disney World", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Art_of_Animation_Resort_%2842346698895%29.jpg/960px-Art_of_Animation_Resort_%2842346698895%29.jpg", "pos": "50% 50%", "cred": "HarshLight, CC BY 2.0", "ben": [["⏰", "Entra no parque 30 min antes", "Entrada antecipada", "30 minutos antes da abertura, todos os dias, nos 4 parques da Disney."], ["💦", "", "Parque aquático no dia do check-in", "para chegadas no verão americano de 2027, em datas selecionadas."]]},
    {"id": "JP335178", "g": "disney", "nome": "Disney's Port Orleans Resort: Riverside", "curto": "Port Orleans Riverside", "local": "Walt Disney World", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Orlando_-_Disney_World_-_Disney%27s_Port_Orleans_Resort_-_Riverside_-_Oak_Manor_%2817011914267%29.jpg/960px-Orlando_-_Disney_World_-_Disney%27s_Port_Orleans_Resort_-_Riverside_-_Oak_Manor_%2817011914267%29.jpg", "pos": "50% 50%", "cred": "Jared, CC BY 2.0", "ben": [["⏰", "Entra no parque 30 min antes", "Entrada antecipada", "30 minutos antes da abertura, todos os dias, nos 4 parques da Disney."], ["💦", "", "Parque aquático no dia do check-in", "para chegadas no verão americano de 2027, em datas selecionadas."]]},
    {"id": "JP134667", "g": "disney", "nome": "Disney's Coronado Springs Resort", "curto": "Coronado Springs", "local": "Walt Disney World", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/Coronado_Springs_Resort.jpg/960px-Coronado_Springs_Resort.jpg", "pos": "50% 50%", "cred": "Michelle Tribe, CC BY 2.0", "ben": [["⏰", "Entra no parque 30 min antes", "Entrada antecipada", "30 minutos antes da abertura, todos os dias, nos 4 parques da Disney."], ["💦", "", "Parque aquático no dia do check-in", "para chegadas no verão americano de 2027, em datas selecionadas."]]},
    {"id": "JP059808", "g": "disney", "nome": "Disney's Caribbean Beach Resort", "curto": "Caribbean Beach", "local": "Walt Disney World", "foto": "https://upload.wikimedia.org/wikipedia/commons/a/ae/Disney%27s_Caribbean_Beach_Martinique.jpg", "pos": "50% 50%", "cred": "disneyworldsecets, CC BY 2.0", "ben": [["⏰", "Entra no parque 30 min antes", "Entrada antecipada", "30 minutos antes da abertura, todos os dias, nos 4 parques da Disney."], ["💦", "", "Parque aquático no dia do check-in", "para chegadas no verão americano de 2027, em datas selecionadas."]]},
    {"id": "JP335630", "g": "disney", "nome": "Disney's Animal Kingdom Lodge", "curto": "Animal Kingdom Lodge", "local": "Walt Disney World", "foto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/82/Animal_Kingdom_Lodge_lobby.jpg/960px-Animal_Kingdom_Lodge_lobby.jpg", "pos": "50% 50%", "cred": "Dunderklumpen, CC BY-SA 3.0", "ben": [["⏰", "Entra no parque 30 min antes", "Entrada antecipada", "30 minutos antes da abertura, todos os dias, nos 4 parques da Disney."], ["🌙", "Parque à noite", "Horário estendido à noite", "depois do fechamento, em parques e noites selecionados."], ["💦", "", "Parque aquático no dia do check-in", "para chegadas no verão americano de 2027, em datas selecionadas."]]},
    {"id": "JP140858", "g": "economico", "nome": "Celebration Suites", "curto": "Celebration Suites", "local": "Kissimmee", "foto": "https://dynamic-media-cdn.tripadvisor.com/media/photo-o/2c/c4/c4/62/registration-and-front.jpg?w=1200&h=1200&s=1", "pos": "50% 50%", "cred": "", "ben": [["🍳", "Cozinha completa", "Suíte com cozinha completa", "boa para famílias. Este hotel não dá entrada antecipada nos parques."]]},
    {"id": "JP833804", "g": "economico", "nome": "Wyndham Garden Lake Buena Vista", "curto": "Wyndham Garden", "local": "Região de Disney Springs", "foto": "https://www.wyndhamhotels.com/adobe/dynamicmedia/deliver/dm-aid--2dc01948-5841-4e26-a763-f8219fc9aabc/49337-pool-view-16.jpg?width=1600&preferwebp=true", "pos": "50% 50%", "cred": "", "ben": [["⏰", "Entra no parque 30 min antes", "Entrada antecipada", "30 minutos antes da abertura, todos os dias, nos 4 parques da Disney."]]}
  ];

  const QUARTOS = {
    "One Bedroom Suite": "Suíte de 1 quarto",
    "2 Double Beds Room": "Quarto com 2 camas de casal",
    "2 Double Beds Standard Room": "Quarto com 2 camas de casal",
    "ROOM, 2 DOUBLE BEDS": "Quarto com 2 camas de casal",
    "STANDARD, 2 DOUBLE BEDS": "Quarto com 2 camas de casal",
    "STANDARD, 2 DOUBLE BEDS, COURTYARD VIEW": "Vista do pátio, 2 camas de casal",
    "Standard 2 Doubles": "Quarto com 2 camas de casal",
    "Standard Room Two Double Beds": "Quarto com 2 camas de casal",
    "Two Double Beds - Non-Smoking": "Quarto com 2 camas de casal",
    "Standard 2 Queen Beds": "Quarto standard, 2 camas queen",
    "2 Queen Beds Standard Room": "Quarto standard, 2 camas queen",
    "Pool View 2 Queen Beds": "Vista da piscina, 2 camas queen",
    "Poolside 2 Queen Beds": "Ao lado da piscina, 2 camas queen",
    "Garden View 2 Queen Beds": "Vista do jardim, 2 camas queen",
    "Lagoon View 2 Queen Beds": "Vista da lagoa, 2 camas queen",
    "Skyline View 2 Queen Beds": "Vista da cidade, 2 camas queen",
    "Deluxe 2 Queen Beds": "Quarto deluxe, 2 camas queen",
    "Standard 1 King Bed": "Quarto standard, 1 cama king",
    "Garden View 1 King Bed": "Vista do jardim, 1 cama king",
    "Water View 1 King Bed": "Vista da água, 1 cama king",
    "Water View - King Bed": "Vista da água, 1 cama king",
    "King Bed": "Quarto com 1 cama king",
    "Standard Room": "Quarto standard",
    "Standard Location": "Quarto standard",
    "Standard Location - 5th Sleeper": "Quarto standard, com cama extra",
    "Preferred Room": "Quarto em localização preferencial",
    "Preferred Location": "Quarto em localização preferencial",
    "Royal Guest Room": "Quarto temático Royal",
    "Family Suite": "Suíte família",
    "Resort View": "Quarto com vista do resort",
    "Resort View - King Bed": "Vista do resort, 1 cama king",
    "Savanna View": "Quarto com vista da savana",
    "Water View": "Quarto com vista da água",
    "Tower - Resort View - King Bed": "Torre, vista do resort, 1 cama king",
    "Village - Standard Location": "Quarto standard, área Village",
    "Village - Standard Location - King Bed": "Quarto standard, área Village, 1 cama king",
    "Village - Preferred Location": "Localização preferencial, área Village",
    "Village - Preferred Location - King Bed": "Localização preferencial, área Village, 1 cama king",
    "The Little Mermaid Standard Room": "Quarto standard A Pequena Sereia",
    "The Lion King Family Suites": "Suíte família O Rei Leão",
    "Cars Family Suites": "Suíte família Carros"
  };

  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const mais = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };

  async function json(url) {
    const r = await fetch(url + '?t=' + Date.now());
    if (!r.ok) throw new Error(url + ': ' + r.status);
    return r.json();
  }

  // Mesmas faixas do precos.js: um erro de digitação no config.json não chega aos preços
  function lerConfig(o) {
    const taxa = Number(o && o.taxa_reais_por_ponto), markup = Number((o && o.markup_percentual) || 0);
    return taxa >= 0.001 && taxa <= 0.2 && markup >= 0 && markup <= 300 ? { taxa, markup } : null;
  }
  async function config() {
    try { const c = lerConfig(await json(BASE + 'config.json')); if (c) return c; } catch {}
    try { const c = lerConfig(JSON.parse(localStorage.getItem(CACHE_CONFIG))); if (c) return c; } catch {}
    return PADRAO;
  }

  const valido = p => p && p._noites > 0 && p.hoteis && Object.keys(p.hoteis).length > 0;
  async function precos() {
    try { const p = await json(BASE + 'hoteis_orlando.json'); if (valido(p)) return p; } catch {}
    const p = await json('hoteis_orlando.json');
    if (!valido(p)) throw new Error('hoteis_orlando.json inválido');
    return p;
  }

  /** Lista de hotéis com a menor diária. Hotel sem preço vem com diaria = null. */
  function montar(p, c) {
    const limite = mais(iso(new Date()), ANTECEDENCIA_DIAS);
    return CATALOGO.map(h => {
      const datas = Object.entries((p.hoteis[h.id] || {}).por_data || {})
        .filter(([d, x]) => d >= limite && x.pontos > 0 && !x.suspeito)
        .sort((a, b) => a[1].pontos - b[1].pontos || (a[0] < b[0] ? -1 : 1));
      if (!datas.length) return { ...h, noites: p._noites, diaria: null };
      const [entrada, x] = datas[0];
      return { ...h, noites: p._noites, entrada, saida: mais(entrada, p._noites), quarto: QUARTOS[x.quarto] || x.quarto,
        diaria: Math.ceil(x.pontos * c.taxa * (1 + c.markup / 100) / p._noites) };
    });
  }

  async function carregar() {
    const [p, c] = await Promise.all([precos(), config()]);
    return { hoteis: montar(p, c), atualizado: String(p._atualizado || '').slice(0, 10) };
  }
  return { carregar, CATALOGO };
})();
