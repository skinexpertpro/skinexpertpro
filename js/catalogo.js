/* Skin Expert Pro — Catálogo de Produtos.
   Arquivo 5 de 17: a ordem dos arquivos no index.html importa. */

  /* ================= CATÁLOGO DE PRODUTOS MODULE ================= */

  /* Lista de ingredientes com os ativos marcados no produto (os mesmos dos chips) sublinhados.
     Cada ingrediente é comparado inteiro com os INCI do ativo no dicionário (inci, grupos e compostos)
     e com o nome do ativo em português, para os INCI cadastrados em português.
     Os grupos "Não confundir" (detectar:false) nunca são destacados (ex.: Betaine Salicylate não é betaína). */
  function inciNormalizado(t){ // nomes comuns entre parênteses saem: "Avena Sativa (Oat) Kernel Flour" → "avena sativa kernel flour"
    return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/\s*\([^)]*\)/g, ' ').replace(/[-‐–]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s.;]+|[\s.;]+$/g, '');
  }
  function termosDestaqueDoAtivo(a){
    const inclui = [], exclui = [];
    const semParenteses = t => String(t || '').split(' (')[0];
    if(a.inci && !String(a.inci).trim().startsWith('(')) inclui.push(a.inci);
    if(a.nome) inclui.push(semParenteses(a.nome)); // "Niacinamida (Vitamina B3)" → "Niacinamida"
    (Array.isArray(a.compostos) ? a.compostos : []).forEach(c => inclui.push(semParenteses(c)));
    (Array.isArray(a.inciGrupos) ? a.inciGrupos : []).forEach(g => (g.itens || []).forEach(it => {
      if(it && it.inci) (g.detectar === false ? exclui : inclui).push(it.inci);
    }));
    const norm = l => [...new Set(l.map(inciNormalizado).filter(t => t.length >= 4))];
    return { inclui: norm(inclui), exclui: norm(exclui) };
  }
  function separarInci(texto){
    // separa nas vírgulas, mas não dentro de parênteses nem em nomes como "1,2-Hexanediol"
    const partes = []; let atual = '', nivel = 0; const s = String(texto || '');
    for(let i = 0; i < s.length; i++){
      const ch = s[i];
      if(ch === '(') nivel++;
      if(ch === ')' && nivel > 0) nivel--;
      if(ch === ',' && nivel === 0 && !/[0-9]/.test(s[i + 1] || '')){ partes.push(atual); atual = ''; continue; }
      atual += ch;
    }
    partes.push(atual);
    return partes.map(x => x.trim()).filter(Boolean);
  }
  function inciComAtivosDestacados(texto, ativosIds){
    const partes = separarInci(texto);
    if(!partes.length) return '—';
    const esc = t => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const dic = (typeof ativosData !== 'undefined' && Array.isArray(ativosData)) ? ativosData : [];
    const ativos = (ativosIds || []).map(id => dic.find(a => a.id === id)).filter(Boolean)
      .map(a => Object.assign({ nome: a.nome }, termosDestaqueDoAtivo(a)));
    const comeca = (item, t) => item === t || (item.startsWith(t) && /^[ (\/*]/.test(item.slice(t.length)));
    return partes.map(parte => {
      const item = inciNormalizado(parte);
      const ativo = ativos.find(a => !a.exclui.some(t => comeca(item, t)) && a.inclui.some(t => comeca(item, t)));
      return ativo ? `<span class="inci-destaque" title="${esc(ativo.nome)}">${esc(parte)}</span>` : esc(parte);
    }).join(', ');
  }
  /* Categorias do catálogo: o cadastro às vezes usa nomes diferentes para a mesma coisa
     ("Protetor Solar" x "Filtro Solar", "Limpeza" x "Limpador"...). Tudo é convertido para o
     mesmo nome usado nos filtros da rotina, senão o produto não aparece ao filtrar. */
  function categoriaCanonica(cat){
    const t = String(cat || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    if(!t) return 'Tratamento';
    if(/protetor|filtro solar|fotoprote|fps|solar|sunscreen|spf/.test(t)) return 'Protetor Solar';
    if(/demaquil|micelar|cleansing (oil|balm)|oleo de limpeza/.test(t)) return 'Demaquilante';
    if(/limp|sabonete|cleanser|espuma/.test(t)) return 'Limpador';
    if(/tonic|toner|loção tonica|essencia/.test(t)) return 'Tônico';
    if(/esfolia|peeling|scrub|exfolia/.test(t)) return 'Esfoliante';
    if(/olho|olheira|eye/.test(t)) return 'Área dos Olhos';
    if(/hidrat|moistur|creme facial/.test(t)) return 'Hidratante';
    return 'Tratamento'; // sérum, ampola, antiacne, máscara etc.
  }

  /* products: em js/dados.js */
  products.forEach(p => { p.category = categoriaCanonica(p.category); });

  function formatPrice(v){ return fmtMoeda(v); } // segue a moeda escolhida em Configurações

  const faixasPrecoBRL = ['Até R$ 50', 'R$ 50 – R$ 100', 'R$ 100 – R$ 200', 'R$ 200 – R$ 500', 'Acima de R$ 500'];
  const faixasPrecoUSD = ['Até $ 10', '$ 10 – $ 20', '$ 20 – $ 40', '$ 40 – $ 100', 'Acima de $ 100'];
  const faixasPrecoEUR = ['Até € 10', '€ 10 – € 20', '€ 20 – € 40', '€ 40 – € 90', 'Acima de € 90'];

  function faixaIndex(v){
    if(v < 50) return 0;
    if(v < 100) return 1;
    if(v < 200) return 2;
    if(v < 500) return 3;
    return 4;
  }
  function faixaDePreco(v){
    const i = faixaIndex(v);
    return `${faixasPrecoBRL[i]} · ${faixasPrecoUSD[i]} · ${faixasPrecoEUR[i]}`;
  }

  function moedaPreferidaAtual(){
    let escolhida = '';
    try{ escolhida = localStorage.getItem('skinExpertMoeda') || ''; }catch(e){}
    if(escolhida === 'BRL' || escolhida === 'EUR' || escolhida === 'USD') return escolhida;
    let pais = 'BR';
    try{ pais = localStorage.getItem('skinExpertPaisAtuacao') || 'BR'; }catch(e){}
    if(pais === 'US') return 'USD';
    if(pais === 'BR') return 'BRL';
    return 'EUR'; // PT, ES, FR, IT, DE, EU
  }
  // Deduz a moeda a partir do país escrito/selecionado no cadastro da paciente.
  const PAISES_UNIAO_EUROPEIA = [
    'alemanha', 'austria', 'áustria', 'belgica', 'bélgica', 'bulgaria', 'bulgária', 'chipre',
    'croacia', 'croácia', 'dinamarca', 'eslovaquia', 'eslováquia', 'eslovenia', 'eslovênia',
    'espanha', 'spain', 'estonia', 'estônia', 'finlandia', 'finlândia', 'franca', 'frança', 'france',
    'grecia', 'grécia', 'hungria', 'irlanda', 'ireland', 'italia', 'itália', 'italy', 'letonia', 'letônia',
    'lituania', 'lituânia', 'luxemburgo', 'malta', 'paises baixos', 'países baixos', 'holanda', 'netherlands',
    'polonia', 'polônia', 'portugal', 'republica tcheca', 'república tcheca', 'romenia', 'romênia', 'suecia', 'suécia',
    'europa', 'europe',
  ];
  function moedaPorPais(pais){
    if(!pais) return null;
    const p = pais.trim().toLowerCase();
    if(!p) return null;
    if(p.includes('brasil') || p.includes('brazil')) return 'BRL';
    if(p.includes('united states') || p.includes('estados unidos') || p === 'eua' || p === 'usa') return 'USD';
    if(PAISES_UNIAO_EUROPEIA.some(pais2 => p.includes(pais2))) return 'EUR';
    return null;
  }

  // Moeda a usar para a paciente atual: o PAÍS DE RESIDÊNCIA (aba Dados) manda.
  // Sem país no cadastro: usa a moeda da anamnese (campo "Investimento") e,
  // por último, a moeda padrão do profissional.
  function moedaAnamnesePaciente(){
    const moedaPais = currentPatient ? moedaPorPais(currentPatient.pais) : null;
    if(moedaPais) return moedaPais;
    if(currentPatient && currentPatient.moedaAnamnese) return currentPatient.moedaAnamnese;
    return moedaPreferidaAtual();
  }
  function faixasOrdenadasPorMoeda(i){
    const todas = { BRL: faixasPrecoBRL[i], USD: faixasPrecoUSD[i], EUR: faixasPrecoEUR[i] };
    const principal = moedaPreferidaAtual();
    const outras = ['BRL', 'USD', 'EUR'].filter(m => m !== principal);
    return { principal: todas[principal], secundarias: outras.map(m => todas[m]) };
  }
  function faixaDePrecoLinhas(v, apenasBrasil, apenasEuropa){
    const i = faixaIndex(v);
    if(apenasBrasil) return `${faixasPrecoBRL[i]}<br><span style="font-size:11px; color:var(--text-muted);">Venda somente no Brasil</span>`;
    if(apenasEuropa) return `${faixasPrecoEUR[i]}<br><span style="font-size:11px; color:var(--text-muted);">Venda somente na Europa</span>`;
    const { principal, secundarias } = faixasOrdenadasPorMoeda(i);
    return `${principal}<br>${secundarias.join('<br>')}`;
  }
  function faixaDePrecoCompacta(v, apenasBrasil, apenasEuropa){
    const i = faixaIndex(v);
    if(apenasBrasil){
      return `<div class="faixa-preco-compacta">
        <div class="faixa-preco-principal">${faixasPrecoBRL[i]}</div>
        <div class="faixa-preco-secundaria">Venda somente no Brasil</div>
      </div>`;
    }
    if(apenasEuropa){
      return `<div class="faixa-preco-compacta">
        <div class="faixa-preco-principal">${faixasPrecoEUR[i]}</div>
        <div class="faixa-preco-secundaria">Venda somente na Europa</div>
      </div>`;
    }
    const { principal, secundarias } = faixasOrdenadasPorMoeda(i);
    return `<div class="faixa-preco-compacta">
      <div class="faixa-preco-principal">${principal}</div>
      <div class="faixa-preco-secundaria">${secundarias.join(' · ')}</div>
    </div>`;
  }

  // Mostra apenas a faixa de preço na moeda definida na anamnese clínica da paciente
  // (sem as outras moedas), para os cards do Plano de SkinCare.
  function faixaDePrecoUnica(v, apenasBrasil, apenasEuropa){
    const i = faixaIndex(v);
    if(apenasBrasil){
      return `<div class="faixa-preco-compacta">
        <div class="faixa-preco-principal">${faixasPrecoBRL[i]}</div>
        <div class="faixa-preco-secundaria">Venda somente no Brasil</div>
      </div>`;
    }
    if(apenasEuropa){
      return `<div class="faixa-preco-compacta">
        <div class="faixa-preco-principal">${faixasPrecoEUR[i]}</div>
        <div class="faixa-preco-secundaria">Venda somente na Europa</div>
      </div>`;
    }
    const todas = { BRL: faixasPrecoBRL[i], USD: faixasPrecoUSD[i], EUR: faixasPrecoEUR[i] };
    const moeda = moedaAnamnesePaciente();
    return `<div class="faixa-preco-compacta">
      <div class="faixa-preco-principal">${todas[moeda] || todas.BRL}</div>
    </div>`;
  }

  // Catálogo no mesmo formato do Dicionário de Ativos: barra A–Z + cartões por letra.
  let catalogoLetra = 'A';
  let catalogoMarca = ''; // marca escolhida na faixa de marcas ('' = todas)
  const CATALOGO_LETRAS = ['#'].concat('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));
  const escCat = (t) => String(t == null ? '' : t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const semAcentoCat = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  function letraDoProduto(nome){
    const l = String(nome || '').trim().charAt(0).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
    return /^[A-Z]$/.test(l) ? l : '#';
  }


  // Faixa de marcas: cada marca do catálogo vira um botão (com a quantidade de produtos). Clicar filtra pela marca.
  // Logos das marcas (img/marcas). "cheio": o logo tem fundo próprio e ocupa a caixa toda.
  // Logos das marcas (img/marcas). "proporcao" = largura/altura da imagem: serve para todos os logos
  // ficarem com o mesmo "peso" visual, centralizados na caixa. "fundo": a caixa leva a cor da marca.
  const LOGOS_MARCAS = {
    'svr':      { src: 'img/marcas/svr.png',      proporcao: 179 / 96 },
    'medicube': { src: 'img/marcas/medicube.png', proporcao: 423 / 96 },
    'creamy':   { src: 'img/marcas/creamy.png',   proporcao: 312 / 96 },
    'sallve':   { src: 'img/marcas/sallve.png',   proporcao: 340 / 96, fundo: '#ff5b35' },
    'anua':             { src: 'img/marcas/anua.png',             proporcao: 360 / 96, escala: 0.82 },
    'beauty of joseon': { src: 'img/marcas/beauty-of-joseon.png', proporcao: 213 / 96, escala: 1.3 },
    'celimax':          { src: 'img/marcas/celimax.png',          proporcao: 421 / 96, escala: 0.85 },
    'la roche-posay':   { src: 'img/marcas/la-roche-posay.png',   proporcao: 228 / 96 },
    'haruharu wonder':  { src: 'img/marcas/haruharu-wonder.png',  proporcao: 255 / 96 },
    'the ordinary':     { src: 'img/marcas/the-ordinary.png',     proporcao: 255 / 96 },
    'numbuzin':         { src: 'img/marcas/numbuzin.png',         proporcao: 580 / 96 },
    'purito':           { src: 'img/marcas/purito.png',           proporcao: 201 / 96 },
    'arencia':          { src: 'img/marcas/arencia.png',          proporcao: 407 / 96, escala: 1.05 },
    'cerave':           { src: 'img/marcas/cerave.png',           proporcao: 267 / 96 },
    'eucerin':          { src: 'img/marcas/eucerin.png',          proporcao: 230 / 96, escala: 0.9 },
    'dr. althea': { src: 'img/marcas/dr-althea.png', proporcao: 317 / 96, escala: 1.15 },
    'round lab': { src: 'img/marcas/round-lab.png', proporcao: 834 / 96, escala: 0.95 },
    'mixsoon': { src: 'img/marcas/mixsoon.png', proporcao: 430 / 96 },
    'mary&may': { src: 'img/marcas/mary-may.png', proporcao: 537 / 96 },
    'avene': { src: 'img/marcas/avene.png', proporcao: 227 / 96, escala: 1.05 },
    'skin1004': { src: 'img/marcas/skin1004.png', proporcao: 999 / 96 },
    'cosrx': { src: 'img/marcas/cosrx.png', proporcao: 425 / 96, escala: 0.82 },
    'axis-y': { src: 'img/marcas/axis-y.png', proporcao: 644 / 96, escala: 1.05 },
    'some by mi': { src: 'img/marcas/some-by-mi.png', proporcao: 637 / 96, escala: 0.95 },
    'iunik': { src: 'img/marcas/iunik.png', proporcao: 300 / 96 },
    'etude house': { src: 'img/marcas/etude-house.png', proporcao: 413 / 96, escala: 0.95, fundo: '#ffa0c8' },
    'isntree': { src: 'img/marcas/isntree.png', proporcao: 296 / 96, escala: 1.05 },
    'k-secret': { src: 'img/marcas/k-secret.png', proporcao: 404 / 96 },
    'tulipia': { src: 'img/marcas/tulipia.png', proporcao: 468 / 96, escala: 0.9 },
    'extratos da terra': { src: 'img/marcas/extratos-da-terra.png', proporcao: 204 / 96, escala: 1.1, fundo: '#54255b' },
    'simple organic': { src: 'img/marcas/simple-organic.png', proporcao: 305 / 96 },
  };
  // País de origem de cada marca: bandeira pequena no canto do cartão. É desenhada em SVG porque o
  // Windows não mostra emoji de bandeira (aparece "BR", "KR" em letras).
  const PAIS_MARCAS = {
    'tulipia': 'br', 'creamy': 'br', 'sallve': 'br', 'simple organic': 'br', 'extratos da terra': 'br',
    'svr': 'fr', 'la roche-posay': 'fr', 'avene': 'fr',
    'cerave': 'us', 'the ordinary': 'ca', 'eucerin': 'de',
    'medicube': 'kr', 'anua': 'kr', 'beauty of joseon': 'kr', 'skin1004': 'kr', 'purito': 'kr', 'cosrx': 'kr',
    'dr. althea': 'kr', 'haruharu wonder': 'kr', 'celimax': 'kr', 'some by mi': 'kr', 'round lab': 'kr',
    'arencia': 'kr', 'mixsoon': 'kr', 'iunik': 'kr', 'axis-y': 'kr', 'k-secret': 'kr', 'numbuzin': 'kr',
    'isntree': 'kr', 'etude house': 'kr', 'mary&may': 'kr',
  };
  const NOME_PAIS = { br: 'Brasil', kr: 'Coreia do Sul', fr: 'França', us: 'Estados Unidos', ca: 'Canadá', de: 'Alemanha' };
  const BANDEIRAS = {
    br: '<rect width="30" height="20" fill="#009c3b"/><path d="M15 2.5 27.5 10 15 17.5 2.5 10z" fill="#ffdf00"/><circle cx="15" cy="10" r="4.3" fill="#002776"/><path d="M10.9 9.2c2.8-.4 5.8.2 8.1 1.6" stroke="#fff" stroke-width=".9" fill="none"/>',
    kr: '<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="4.6" fill="#0047a0"/><path d="M10.4 10a4.6 4.6 0 019.2 0 2.3 2.3 0 01-4.6 0 2.3 2.3 0 00-4.6 0z" fill="#cd2e3a"/>'
      + '<g stroke="#000" stroke-width="1"><path d="M4.4 4.9l2.6-1.7M5 5.8l2.6-1.7M5.6 6.7l2.6-1.7"/><path d="M22 3.2l2.6 1.7M21.4 4.1l2.6 1.7M20.8 5l2.6 1.7"/><path d="M4.4 15.1l2.6 1.7M5 14.2l2.6 1.7M5.6 13.3l2.6 1.7"/><path d="M22 16.8l2.6-1.7M21.4 15.9l2.6-1.7M20.8 15l2.6-1.7"/></g>',
    fr: '<rect width="10" height="20" fill="#0055a4"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ef4135"/>',
    us: '<rect width="30" height="20" fill="#fff"/>' + [0,2,4,6,8,10,12].map(i => `<rect y="${i * 20 / 13}" width="30" height="${20 / 13}" fill="#b22234"/>`).join('') + '<rect width="13" height="10.8" fill="#3c3b6e"/>',
    ca: '<rect width="30" height="20" fill="#fff"/><rect width="7.5" height="20" fill="#d52b1e"/><rect x="22.5" width="7.5" height="20" fill="#d52b1e"/><path d="M15 4.5l1 2 1.6-.6-.6 3 1.8-1.4.4 1.2 1.6-.3-.9 2 .8.5-3.4 2.4.3 1.3-2.2-.3V16h-.8v-1.7l-2.2.3.3-1.3-3.4-2.4.8-.5-.9-2 1.6.3.4-1.2 1.8 1.4-.6-3 1.6.6z" fill="#d52b1e"/>',
    de: '<rect width="30" height="6.67" fill="#000"/><rect y="6.67" width="30" height="6.67" fill="#dd0000"/><rect y="13.33" width="30" height="6.67" fill="#ffce00"/>',
  };
  function bandeiraMarcaHTML(k){
    const pais = PAIS_MARCAS[k];
    if(!pais || !BANDEIRAS[pais]) return '';
    return `<span class="marca-bandeira" title="Marca de ${NOME_PAIS[pais]}"><svg viewBox="0 0 30 20" width="21" height="14" role="img" aria-label="${NOME_PAIS[pais]}">${BANDEIRAS[pais]}</svg></span>`;
  }

  // "escala" corrige o peso visual de cada logo (letras grossas parecem maiores; emblema com texto fino, menor)
  function tamanhoDoLogo(proporcao, escala){
    const AREA = 2500 * Math.pow(escala || 1, 2); // px² que cada logo ocupa, mais ou menos
    let h = Math.sqrt(AREA / proporcao), w = h * proporcao;
    if(h > 48){ h = 48; w = h * proporcao; }
    if(w > 112){ w = 112; h = w / proporcao; }
    return { w: Math.round(w), h: Math.round(h) };
  }

  // Rolagem da faixa: anda sozinha, devagar, e as setas levam para o lado. A lista aparece duas vezes
  // para o giro não ter emenda. Para com o mouse por cima; quem pede "menos movimento" vê parada.
  const marcasRolagem = { pausada: false, ultimo: 0, pos: 0, iniciada: false };
  const MARCAS_VELOCIDADE = 22; // px por segundo
  const semMovimento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function metadeDaFaixa(faixa){ const t = faixa.querySelector('.marcas-trilho'); return t ? t.scrollWidth / 2 : 0; }
  // Poucas marcas (ex.: durante uma busca): se todas cabem na tela, a faixa fica parada, sem a cópia e sem as setas.
  function ajustarFaixaCurta(faixa){
    const linha = faixa.closest('.marcas-faixa-linha');
    if(!linha || !linha.clientWidth) return; // catálogo fechado: confere quando abrir
    const originais = faixa.querySelectorAll('.marca-tile:not([aria-hidden])');
    if(!originais.length) return;
    const ultima = originais[originais.length - 1];
    const largura = ultima.offsetLeft + ultima.offsetWidth - originais[0].offsetLeft;
    const curta = largura <= linha.clientWidth - 8; // sem as setas, a faixa usa a linha toda
    linha.classList.toggle('curta', curta);
    if(curta) marcasRolagem.pos = 0;
  }
  function ajustarVolta(faixa){
    const linha = faixa.closest('.marcas-faixa-linha');
    if(linha && linha.classList.contains('curta')){ marcasRolagem.pos = 0; faixa.scrollLeft = 0; return; }
    const meio = metadeDaFaixa(faixa);
    if(meio > 0){
      while(marcasRolagem.pos >= meio) marcasRolagem.pos -= meio;
      while(marcasRolagem.pos < 0) marcasRolagem.pos += meio;
    }
    faixa.scrollLeft = marcasRolagem.pos;
  }
  function passoDaRolagem(agora){
    const faixa = document.getElementById('catalogoMarcas');
    const dt = marcasRolagem.ultimo ? Math.min(0.1, (agora - marcasRolagem.ultimo) / 1000) : 0;
    marcasRolagem.ultimo = agora;
    const visivel = faixa && faixa.offsetParent !== null && document.visibilityState === 'visible';
    if(visivel) ajustarFaixaCurta(faixa);
    if(visivel && !marcasRolagem.pausada && !semMovimento && !faixa.classList.contains('deslizando')){
      marcasRolagem.pos += MARCAS_VELOCIDADE * dt;
      ajustarVolta(faixa);
    }
    requestAnimationFrame(passoDaRolagem);
  }
  function moverMarcas(sentido){
    const faixa = document.getElementById('catalogoMarcas');
    if(!faixa) return;
    const alvo = marcasRolagem.pos + sentido * Math.max(220, faixa.clientWidth * 0.6);
    const inicio = marcasRolagem.pos, t0 = performance.now(), dur = 450;
    faixa.classList.add('deslizando');
    const anima = (agora) => {
      const k = Math.min(1, (agora - t0) / dur), suave = 1 - Math.pow(1 - k, 3);
      marcasRolagem.pos = inicio + (alvo - inicio) * suave;
      ajustarVolta(faixa);
      if(k < 1) requestAnimationFrame(anima); else faixa.classList.remove('deslizando');
    };
    requestAnimationFrame(anima);
  }

  function renderFaixaMarcas(lista){
    const faixa = document.getElementById('catalogoMarcas');
    if(!faixa) return;
    const porMarca = {};
    lista.forEach(p => {
      const k = semAcentoCat(p.brand).trim();
      if(!k) return;
      if(!porMarca[k]) porMarca[k] = { nome: p.brand, qtd: 0 };
      porMarca[k].qtd++;
    });
    if(catalogoMarca && !porMarca[catalogoMarca]) catalogoMarca = '';
    const marcas = Object.entries(porMarca).sort((a, b) => b[1].qtd - a[1].qtd || a[1].nome.localeCompare(b[1].nome, 'pt-BR'));
    const tiles = marcas.map(([k, m]) => {
      const logo = LOGOS_MARCAS[k];
      const cls = 'marca-tile' + (catalogoMarca === k ? ' active' : '') + (logo ? ' com-logo' : '');
      const estilo = logo && logo.fundo ? ` style="background:${logo.fundo}; border-color:${logo.fundo}"` : '';
      let miolo;
      if(logo){
        const t = tamanhoDoLogo(logo.proporcao, logo.escala);
        miolo = `<img class="marca-tile-logo" src="${logo.src}?v=20261123j" alt="${escCat(m.nome)}" width="${t.w}" height="${t.h}" style="width:${t.w}px; height:${t.h}px" loading="lazy">`;
      } else {
        miolo = `<span class="marca-tile-nome">${escCat(m.nome)}</span>`;
      }
      return `<button type="button" class="${cls}"${estilo} data-marca="${escCat(k)}" aria-pressed="${catalogoMarca === k}" title="${escCat(m.nome)} · ${m.qtd} produto(s)${PAIS_MARCAS[k] ? ' · ' + NOME_PAIS[PAIS_MARCAS[k]] : ''}">${miolo}${bandeiraMarcaHTML(k)}</button>`;
    }).join('');
    const copia = tiles.replace(/<button /g, '<button tabindex="-1" aria-hidden="true" ');
    faixa.innerHTML = `<div class="marcas-trilho">${tiles}${semMovimento ? '' : copia}</div>`;
    ajustarFaixaCurta(faixa);
    ajustarVolta(faixa);
    faixa.querySelectorAll('.marca-tile').forEach(b => b.addEventListener('click', () => {
      catalogoMarca = catalogoMarca === b.dataset.marca ? '' : b.dataset.marca;
      renderCatalogo();
    }));
    if(!marcasRolagem.iniciada){
      marcasRolagem.iniciada = true;
      const wrap = faixa.closest('.marcas-faixa-wrap');
      wrap.addEventListener('mouseenter', () => { marcasRolagem.pausada = true; });
      wrap.addEventListener('mouseleave', () => { marcasRolagem.pausada = false; });
      faixa.addEventListener('focusin', () => { marcasRolagem.pausada = true; });
      faixa.addEventListener('focusout', () => { marcasRolagem.pausada = false; });
      // arrastar com o dedo no celular/tablet
      faixa.addEventListener('scroll', () => { if(Math.abs(faixa.scrollLeft - marcasRolagem.pos) > 2) marcasRolagem.pos = faixa.scrollLeft; }, { passive: true });
      document.getElementById('marcasAnterior').addEventListener('click', () => moverMarcas(-1));
      document.getElementById('marcasProxima').addEventListener('click', () => moverMarcas(1));
      requestAnimationFrame(passoDaRolagem);
    }
  }

  function renderCatalogo(){
    const termoBruto = document.getElementById('catalogoSearch').value.trim();
    const termo = semAcentoCat(termoBruto);
    const termoAtivo = termo.replace(/\s+/g, '-');
    const categoryFilter = document.getElementById('catalogoCategoria').value;
    const filtered = products.filter(p => {
      const matchesSearch = !termo || semAcentoCat(p.name).includes(termo) || semAcentoCat(p.brand).includes(termo)
        || (p.ativos || []).some(a => semAcentoCat(a).includes(termoAtivo));
      const matchesCategory = !categoryFilter || p.category === categoryFilter;
      const notaMin = parseFloat((document.getElementById('catalogoNota') || {}).value || '0') || 0;
      const matchesNota = !notaMin || (p.nota != null && p.nota >= notaMin);
      return matchesSearch && matchesCategory && matchesNota;
    }).sort((x, y) => String(x.name).localeCompare(String(y.name), 'pt-BR'));
    if(((document.getElementById('catalogoOrdenar') || {}).value) === 'nota'){
      filtered.sort((x, y) => (y.nota || 0) - (x.nota || 0) || String(x.name).localeCompare(String(y.name), 'pt-BR'));
    }
    renderFaixaMarcas(filtered);
    if(catalogoMarca){
      const soDaMarca = filtered.filter(p => semAcentoCat(p.brand) === catalogoMarca);
      filtered.length = 0; soDaMarca.forEach(p => filtered.push(p));
    }

    document.getElementById('catalogoCount').textContent = filtered.length;

    const container = document.getElementById('catalogoCards');
    const azNav = document.getElementById('catalogoAzNav');
    container.innerHTML = '';
    if(!filtered.length){
      container.innerHTML = '<div class="registro-card empty-state">Nenhum produto encontrado.</div>';
      azNav.innerHTML = '';
      return;
    }

    const grupos = {};
    filtered.forEach(p => { const l = letraDoProduto(p.name); (grupos[l] = grupos[l] || []).push(p); });
    const letrasCom = CATALOGO_LETRAS.filter(l => grupos[l]);
    const buscando = !!termo;
    if(!buscando && catalogoLetra !== 'TODAS' && !grupos[catalogoLetra]) catalogoLetra = letrasCom[0];
    const visiveis = (buscando || catalogoLetra === 'TODAS') ? letrasCom : [catalogoLetra];

    azNav.innerHTML = CATALOGO_LETRAS.map(l => {
      const tem = !!grupos[l];
      const ativa = !buscando && catalogoLetra === l;
      const rotulo = l === '#' ? 'começando com número' : 'com a letra ' + l;
      return `<button type="button" class="az-nav-letter ${tem ? '' : 'disabled'} ${ativa ? 'active' : ''}" data-letra="${l}" ${tem ? '' : 'disabled'} aria-pressed="${ativa}" title="${tem ? grupos[l].length + ' produto(s) ' + rotulo : 'Nenhum produto ' + rotulo}">${l}</button>`;
    }).join('');
    azNav.querySelectorAll('.az-nav-letter:not(.disabled)').forEach(btn => btn.addEventListener('click', () => {
      catalogoLetra = btn.dataset.letra;
      const busca = document.getElementById('catalogoSearch');
      if(busca.value) busca.value = '';
      renderCatalogo();
    }));

    if(buscando || catalogoMarca){
      const info = document.createElement('div');
      info.className = 'ativo-busca-info';
      const marcaNome = catalogoMarca ? (filtered[0] ? filtered[0].brand : '') : '';
      info.textContent = termo
        ? `${filtered.length} produto(s) encontrado(s) para "${termoBruto}"${marcaNome ? ' da ' + marcaNome : ''} em todas as letras`
        : `${filtered.length} produto(s) da ${marcaNome} · clique na marca de novo para ver todas`;
      container.appendChild(info);
    }

    visiveis.forEach(l => {
      const grupo = document.createElement('div');
      grupo.className = 'ativo-letter-group';
      grupo.innerHTML = `<div class="ativo-letter-heading">${l === '#' ? 'Produtos que começam com número' : 'Produtos com letra ' + l} (${grupos[l].length})</div>`;
      const grid = document.createElement('div');
      grid.className = 'ativo-card-grid';
      grupos[l].forEach(p => {
        const card = document.createElement('div');
        card.className = 'ativo-card produto-card';
        card.innerHTML = `
          <div class="produto-card-topo">
            ${p.image
              ? `<span class="img-zoomavel mini cat-thumb produto-card-foto" role="button" tabindex="0" title="Ver imagem maior"><img src="${p.image}" alt="${escCat(p.name)}"><span class="img-zoom-hint">${ICONE_LUPA}</span></span>`
              : `<div class="produto-card-foto vazio"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 2h6v3.5l2 2V20a2 2 0 01-2 2H9a2 2 0 01-2-2V7.5l2-2z"/></svg></div>`}
            <div class="produto-card-id"><div class="ativo-card-name">${escCat(p.name)}</div><div class="produto-card-marca">${escCat(p.brand)}</div>${p.nota != null ? notaLinhaHTML(p.nota) : ''}</div>
          </div>
          <div class="ativo-card-desc produto-card-desc">${escCat(p.func || '')}</div>
          <div class="produto-card-preco">${faixaDePrecoCompacta(p.price, p.apenasBrasil, p.apenasEuropa)}</div>
          <div class="ativo-card-footer">
            <span class="category-chip">${escCat(p.category || '')}</span>
            <button type="button" class="ativo-card-ler-mais">Ver produto ›</button>
          </div>`;
        card.querySelector('.ativo-card-ler-mais').addEventListener('click', () => openProduto(p.id));
        card.querySelector('.ativo-card-name').addEventListener('click', () => openProduto(p.id));
        const thumb = card.querySelector('.cat-thumb');
        if(thumb){
          const abrir = (e) => { e.stopPropagation(); abrirImagemTelaCheia(p.image, p.name, p.brand); };
          thumb.addEventListener('click', abrir);
          thumb.addEventListener('keydown', (e) => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); abrir(e); } });
        }
        grid.appendChild(card);
      });
      grupo.appendChild(grid);
      container.appendChild(grupo);
    });
  }

  document.getElementById('catalogoSearch').addEventListener('input', () => renderCatalogo());

  document.querySelectorAll('#view-catalogo .fin-tab[data-catalogosubview]').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#view-catalogo .fin-tab[data-catalogosubview]').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      document.querySelectorAll('.catalogo-subpanel').forEach(p => p.classList.remove('active'));
      document.getElementById('catalogo-subpanel-' + tab.dataset.catalogosubview).classList.add('active');
    });
  });
  document.getElementById('catalogoCategoria').addEventListener('change', () => renderCatalogo());
  ['catalogoNota', 'catalogoOrdenar'].forEach(id => { const el = document.getElementById(id); if(el) el.addEventListener('change', () => renderCatalogo()); });

  /* ---------- Visualizar imagem em tela cheia (produtos do catálogo) ---------- */
  function abrirImagemTelaCheia(src, titulo, subtitulo){
    if(!src) return;
    document.querySelectorAll('.img-viewer').forEach(v => v.remove());
    const anteriorFoco = document.activeElement;
    const v = document.createElement('div');
    v.className = 'img-viewer';
    v.setAttribute('role', 'dialog');
    v.setAttribute('aria-modal', 'true');
    v.setAttribute('aria-label', titulo ? 'Imagem de ' + titulo : 'Imagem ampliada');
    v.innerHTML = `
      <button class="img-viewer-fechar" aria-label="Fechar">&times;</button>
      <div class="img-viewer-palco"><img alt=""></div>
      <div class="img-viewer-info"></div>
      <div class="img-viewer-dica">Clique na imagem para ampliar · Esc para fechar</div>
    `;
    const img = v.querySelector('img');
    img.src = src;
    img.alt = titulo || 'Imagem';
    const info = v.querySelector('.img-viewer-info');
    if(titulo){
      const t = document.createElement('strong'); t.textContent = titulo; info.appendChild(t);
    }
    if(subtitulo){
      const st = document.createElement('span'); st.textContent = subtitulo; info.appendChild(st);
    }
    const palco = v.querySelector('.img-viewer-palco');
    img.addEventListener('click', (e) => {
      e.stopPropagation();
      const ligando = !palco.classList.contains('zoom');
      palco.classList.toggle('zoom', ligando);
      if(ligando){
        // mostra a imagem no tamanho original (ou 2x, se ela for pequena) e centraliza no ponto clicado
        const larguraAlvo = Math.max(img.naturalWidth, (img.getBoundingClientRect().width || 0) * 2);
        img.style.width = larguraAlvo + 'px';
        requestAnimationFrame(() => {
          palco.scrollLeft = (palco.scrollWidth - palco.clientWidth) / 2;
          palco.scrollTop = (palco.scrollHeight - palco.clientHeight) / 2;
        });
      } else {
        img.style.width = '';
      }
    });
    function fechar(){
      v.remove();
      document.removeEventListener('keydown', onKey);
      if(anteriorFoco && anteriorFoco.focus) anteriorFoco.focus();
    }
    function onKey(e){ if(e.key === 'Escape') fechar(); }
    v.addEventListener('click', (e) => { if(e.target === v) fechar(); });
    v.querySelector('.img-viewer-fechar').addEventListener('click', fechar);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(v);
    v.querySelector('.img-viewer-fechar').focus();
  }

  const ICONE_LUPA = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>';

  /* ---------- Nota Skin Expert ----------
     A nota (1 a 5) é igual para todas as clientes: eficácia da fórmula 50% + sinergia dos ativos 25% + custo-benefício 25%.
     É calculada no cadastro do produto (skill cadastrar-produto-catalogo) e fica nas colunas nota*, nota_motivos.
     Os pontos de atenção (fragrância, alérgenos etc.) são detectados aqui pela lista de ingredientes e NÃO mudam a nota. */
  const ESTRELA_PATH = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';
  function estrelasHTML(n, tam){
    tam = tam || 14;
    let out = '';
    for(let i = 0; i < 5; i++){
      const r = n - i;
      const pct = r >= 1 ? 100 : (r >= 0.5 ? 50 : 0);
      out += `<span class="nota-estrela" style="width:${tam}px;height:${tam}px"><svg viewBox="0 0 24 24" width="${tam}" height="${tam}"><path d="${ESTRELA_PATH}" fill="#e3d6c3"/></svg><span class="nota-estrela-cheia" style="width:${pct}%"><svg viewBox="0 0 24 24" width="${tam}" height="${tam}"><path d="${ESTRELA_PATH}" fill="currentColor"/></svg></span></span>`;
    }
    return `<span class="nota-estrelas" role="img" aria-label="${notaTexto(n)} de 5 estrelas">${out}</span>`;
  }
  function notaTexto(n){ return Number(n).toFixed(1).replace('.', ','); }
  function notaLinhaHTML(n){
    return `<div class="nota-linha">${estrelasHTML(n)}<span class="nota-valor">${notaTexto(n)}</span></div>`;
  }

  const PONTOS_ATENCAO = [
    { id: 'fragrancia', sem: 'Sem fragrância', rotulo: 'Fragrância',
      termos: ['parfum', 'fragrance', 'aroma', 'perfume'] },
    { id: 'alergenos', sem: 'Sem alérgenos', rotulo: 'Alérgenos de fragrância',
      termos: ['limonene', 'linalool', 'citronellol', 'geraniol', 'citral', 'eugenol', 'isoeugenol', 'coumarin', 'benzyl alcohol',
        'benzyl salicylate', 'benzyl benzoate', 'benzyl cinnamate', 'hexyl cinnamal', 'butylphenyl methylpropional',
        'alpha isomethyl ionone', 'hydroxycitronellal', 'cinnamal', 'cinnamyl alcohol', 'farnesol', 'amyl cinnamal',
        'amylcinnamyl alcohol', 'anise alcohol', 'methyl 2 octynoate', 'evernia prunastri', 'evernia furfuracea',
        'hydroxyisohexyl 3 cyclohexene carboxaldehyde'] },
    { id: 'alcool', sem: 'Sem álcool secante', rotulo: 'Álcool secante',
      termos: ['alcohol denat', 'sd alcohol', 'isopropyl alcohol', 'ethanol'], exatos: ['alcohol'] },
    { id: 'conservantes', sem: 'Sem conservantes sensibilizantes', rotulo: 'Conservantes sensibilizantes',
      termos: ['methylisothiazolinone', 'methylchloroisothiazolinone', 'dmdm hydantoin', 'imidazolidinyl urea', 'diazolidinyl urea',
        'quaternium 15', 'formaldehyde', 'sodium hydroxymethylglycinate', '2 bromo 2 nitropropane', 'iodopropynyl butylcarbamate'] },
    { id: 'oleos', sem: 'Sem óleos essenciais', rotulo: 'Óleos essenciais', oleoEssencial: true,
      termos: ['lavandula', 'citrus', 'mentha', 'eucalyptus', 'melaleuca', 'rosmarinus', 'pelargonium', 'cymbopogon', 'cananga',
        'origanum', 'cinnamomum', 'eugenia caryophyllus', 'salvia', 'juniperus', 'cupressus', 'ocimum', 'rosa damascena',
        'boswellia', 'pogostemon', 'thymus', 'litsea', 'chamomilla recutita flower oil', 'santalum'] },
    { id: 'comedogenicos', sem: 'Sem comedogênicos', rotulo: 'Comedogênicos', soRelevante: true,
      termos: ['isopropyl myristate', 'isopropyl palmitate', 'isopropyl isostearate', 'cocos nucifera oil', 'theobroma cacao seed butter',
        'ethylhexyl palmitate', 'myristyl myristate', 'laureth 4', 'acetylated lanolin', 'triticum vulgare germ oil', 'octyl palmitate'] },
  ];
  function pontosDeAtencao(inciTexto){
    const partes = separarInci(inciTexto);
    const itens = partes.map(inciNormalizado);
    const n = itens.length;
    return PONTOS_ATENCAO.map(regra => {
      const achados = [];
      itens.forEach((item, idx) => {
        const bate = (regra.exatos || []).some(t => item === t)
          || regra.termos.some(t => item === t || (item.startsWith(t) && /^[ (\/*]/.test(item.slice(t.length))));
        if(!bate) return;
        if(regra.oleoEssencial && !/\boil\b/.test(item)) return;              // só óleos (não extratos)
        if(regra.oleoEssencial && /seed oil|kernel oil|fruit oil/.test(item)) return; // óleos vegetais, não essenciais
        const noFim = n >= 6 && (idx + 1) / n > 2 / 3;
        if(regra.soRelevante && noFim) return;                               // comedogênico em traço não conta
        achados.push({ nome: partes[idx], noFim });
      });
      return Object.assign({}, regra, { achados });
    });
  }

  function fecharNotaPopover(){
    const pop = document.querySelector('.nota-popover');
    if(pop) pop.hidden = true;
    const btn = document.querySelector('.nota-botao');
    if(btn) btn.setAttribute('aria-expanded', 'false');
  }
  function renderNotaProduto(p){
    const wrap = document.getElementById('produtoNotaWrap');
    if(!wrap) return;
    if(p.nota == null){ wrap.innerHTML = ''; wrap.hidden = true; return; }
    wrap.hidden = false;
    const m = p.notaMotivos || {};
    const barra = (rot, peso, v, motivo) => v == null ? '' : `
      <div class="nota-pop-barra">
        <div class="nota-pop-barra-topo"><span>${rot} <span class="nota-pop-peso">· peso ${peso}</span></span><span>${notaTexto(v)}</span></div>
        <div class="nota-barra"><div style="width:${Math.round(v / 5 * 100)}%"></div></div>
        ${motivo ? `<div class="nota-pop-motivo">${escCat(motivo)}</div>` : ''}
      </div>`;
    const pontos = pontosDeAtencao(p.outrosIngredientes).map(r => r.achados.length
      ? `<span class="nota-ponto atencao" title="${escCat(r.achados.map(a => a.nome + (a.noFim ? ' (fim da lista)' : '')).join(', '))}">! ${escCat(r.rotulo)}: ${escCat(r.achados.map(a => a.nome).join(', '))}</span>`
      : `<span class="nota-ponto">✓ ${escCat(r.sem)}</span>`).join('');
    const revisada = p.notaRevisadaEm ? new Date(p.notaRevisadaEm + 'T12:00:00').toLocaleDateString('pt-BR') : '';
    wrap.innerHTML = `
      <button type="button" class="nota-linha nota-botao" aria-expanded="false" aria-haspopup="dialog">
        ${estrelasHTML(p.nota)}<span class="nota-valor">${notaTexto(p.nota)}</span><span class="nota-fonte">Nota Skin Expert</span>
        <svg class="nota-seta" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      <div class="nota-popover" role="dialog" aria-label="Por que essa nota" hidden>
        <div class="nota-pop-topo">
          <div class="nota-pop-resumo"><div class="nota-pop-num">${notaTexto(p.nota)}</div><div>${estrelasHTML(p.nota, 16)}<div class="nota-pop-sub">Por que essa nota</div></div></div>
          <button type="button" class="nota-pop-fechar" aria-label="Fechar">×</button>
        </div>
        <div class="nota-pop-barras">
          ${barra('Eficácia da fórmula', '50%', p.notaEficacia, m.eficacia)}
          ${barra('Sinergia dos ativos', '25%', p.notaSinergia, m.sinergia)}
          ${barra('Custo-benefício', '25%', p.notaCusto, m.custo)}
        </div>
        <div class="nota-pop-pontos">
          <div class="nota-pop-titulo">Pontos de atenção</div>
          <div class="nota-pop-chips">${pontos}</div>
        </div>
        <div class="nota-pop-rodape">Os pontos de atenção não mudam a nota. Média: eficácia 50%, sinergia 25%, custo-benefício 25%.${revisada ? ' Revisada em ' + revisada + '.' : ''}</div>
      </div>`;
    const btn = wrap.querySelector('.nota-botao');
    const pop = wrap.querySelector('.nota-popover');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const abrir = pop.hidden;
      pop.hidden = !abrir;
      btn.setAttribute('aria-expanded', String(abrir));
    });
    pop.addEventListener('click', (e) => e.stopPropagation());
    wrap.querySelector('.nota-pop-fechar').addEventListener('click', fecharNotaPopover);
  }
  document.addEventListener('click', fecharNotaPopover);
  document.addEventListener('keydown', (e) => { if(e.key === 'Escape') fecharNotaPopover(); });

  function openProduto(productId){
    const p = products.find(x => x.id === productId);
    if(!p) return;
    pushNavHistory();

    document.getElementById('produtoBreadcrumbName').textContent = p.name;
    document.getElementById('produtoNome').textContent = p.name;
    document.getElementById('produtoMarca').textContent = p.brand;
    document.getElementById('produtoCategoria').textContent = p.category;
    document.getElementById('produtoPreco').innerHTML = faixaDePrecoLinhas(p.price, p.apenasBrasil, p.apenasEuropa);
    renderNotaProduto(p);
    document.getElementById('produtoDescricao').textContent = p.func;
    document.getElementById('produtoInstrucoes').textContent = p.usage;

    const thumbEl = document.getElementById('produtoThumbLg');
    thumbEl.onclick = null; thumbEl.onkeydown = null;
    thumbEl.classList.remove('img-zoomavel');
    thumbEl.removeAttribute('tabindex'); thumbEl.removeAttribute('role'); thumbEl.removeAttribute('title');
    if(p.image){
      thumbEl.innerHTML = `<img src="${p.image}" alt="${p.name}" style="width:100%; height:100%; object-fit:contain; border-radius:14px;"><span class="img-zoom-hint">${ICONE_LUPA}</span>`;
      thumbEl.classList.add('img-zoomavel');
      thumbEl.setAttribute('tabindex', '0');
      thumbEl.setAttribute('role', 'button');
      thumbEl.setAttribute('title', 'Clique para ver a imagem em tamanho maior');
      const abrir = () => abrirImagemTelaCheia(p.image, p.name, p.brand);
      thumbEl.onclick = abrir;
      thumbEl.onkeydown = (e) => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); abrir(); } };
    } else {
      thumbEl.innerHTML = `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 2h6v3.5l2 2V20a2 2 0 01-2 2H9a2 2 0 01-2-2V7.5l2-2z"/></svg>`;
    }

    const chipsWrap = document.getElementById('produtoAtivosChips');
    chipsWrap.innerHTML = '';
    (p.ativos || []).forEach(ativoId => {
      const ativoIdx = ativosData.findIndex(a => a.id === ativoId);
      if(ativoIdx < 0) return;
      const chip = document.createElement('div');
      chip.className = 'ativo-link-chip';
      chip.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 3l1.9 4.6L18 9l-4.1 1.4L12 15l-1.9-4.6L6 9l4.1-1.4z"/></svg> ${ativosData[ativoIdx].nome}`;
      chip.addEventListener('click', () => openAtivoDetail(ativoIdx));
      chipsWrap.appendChild(chip);
    });
    document.getElementById('produtoOutrosIngredientes').innerHTML = inciComAtivosDestacados(p.outrosIngredientes, p.ativos);

    navItems.forEach(i => i.classList.remove('active'));
    const catalogoNavForProduto = document.querySelector('.nav-item[data-view="catalogo"]');
    if(catalogoNavForProduto) catalogoNavForProduto.classList.add('active');
    views.forEach(v => v.classList.remove('active'));
    document.getElementById('view-produto').classList.add('active');
    pageTitle.textContent = 'Visualizar Produto';
    pageSubtitle.style.display = 'none';
  }

  document.getElementById('breadcrumbCatalogo').addEventListener('click', () => {
    navItems.forEach(i => i.classList.remove('active'));
    views.forEach(v => v.classList.remove('active'));
    document.getElementById('view-catalogo').classList.add('active');
    const catalogoNav = document.querySelector('.nav-item[data-view="catalogo"]');
    if(catalogoNav) catalogoNav.classList.add('active');
    pageTitle.textContent = 'Catálogo de Produtos';
    pageSubtitle.textContent = 'Gerencie sua lista de produtos e recomendações';
    pageSubtitle.style.display = 'block';
  });

  renderCatalogo();

  renderJornada();

  /* ---------- Carrega Catálogo de Produtos do Supabase (com fallback ao mock) ---------- */
  async function loadProdutosFromSupabase(){
    try{
      const { data: userData } = await supabaseClient.auth.getUser();
      if(!userData || !userData.user) return; // não logado: mantém o mock local

      const { data, error } = await supabaseClient.from('produtos').select('*');
      if(error || !data || data.length === 0) return; // erro ou tabela vazia: mantém o mock

      products = data.map(p => ({
        id: p.id,
        name: p.nome,
        image: p.imagem_url || '',
        brand: p.marca,
        apenasBrasil: !!p.apenas_brasil,
        apenasEuropa: !!p.apenas_europa,
        category: categoriaCanonica(p.categoria),
        func: p.funcao,
        price: p.preco != null ? parseFloat(p.preco) : null,
        usage: p.modo_uso,
        ativos: p.ativos || [],
        outrosIngredientes: p.outros_ingredientes,
        nota: p.nota != null ? parseFloat(p.nota) : null,
        notaEficacia: p.nota_eficacia != null ? parseFloat(p.nota_eficacia) : null,
        notaSinergia: p.nota_sinergia != null ? parseFloat(p.nota_sinergia) : null,
        notaCusto: p.nota_custo != null ? parseFloat(p.nota_custo) : null,
        notaMotivos: p.nota_motivos || {},
        notaRevisadaEm: p.nota_revisada_em || null,
      }));

      produtosCarregadosEm = Date.now();
      renderCatalogo();
      renderSkcProdutosEncontrados();
    } catch(e){
      // qualquer falha de rede/consulta: segue com o mock local, sem travar o app
    }
  }
  // Busca o Catálogo de novo (ex.: produtos novos cadastrados no Supabase com o app já aberto).
  // Roda ao abrir o Plano de SkinCare e o Assistente; no máximo 1 vez a cada 30 segundos.
  let produtosCarregadosEm = 0;
  function atualizarProdutosSeAntigo(){
    if(Date.now() - produtosCarregadosEm < 30000) return;
    produtosCarregadosEm = Date.now();
    loadProdutosFromSupabase();
  }
  // (loadProdutosFromSupabase roda no enterApp, depois do login — aqui só duplicava o carregamento)
