/* =========================================================
   ACOMPANHAMENTO E EVOLUÇÃO — comparação Antes x Depois
   Junta as fotos de evolução e as avaliações cutâneas salvas
   da cliente e mostra duas datas lado a lado.
   Só lê dados: não grava nada.
   ========================================================= */
(function(){
  const painel = document.getElementById('panel-fotos');
  if(!painel) return;

  const $ = (id) => document.getElementById(id);
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const dataCurta = (iso) => { const [a, m, d] = iso.split('-'); return `${d}/${m}/${a}`; };
  const dataLonga = (iso) => { const [a, m, d] = iso.split('-'); return `${+d} ${MESES[+m - 1]} ${a}`; };
  const diaLocal = (ts) => { const d = new Date(ts); if(isNaN(d)) return null; const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt; return e; };

  let fotos = [];          // fotos da cliente aberta (com foto_url)
  let avaliacoes = [];     // avaliações da cliente aberta, mais recente primeiro
  let preferirAvaliacoes = false; // veio do "Comparar" da Avaliação Cutânea
  let seq = 0;
  const escolhaFoto = { antes: 0, depois: 0 };

  // ---------- Formulário "+ Adicionar fotos" ----------
  const form = $('evoFormAdicionar'), btnAdd = $('evoBtnAdicionar');
  function mostrarForm(abrir){
    form.hidden = !abrir;
    btnAdd.setAttribute('aria-expanded', String(abrir));
    btnAdd.hidden = abrir;
    if(abrir){ const d = $('fotoEvolucaoData'); if(d && !d.value) d.value = diaLocal(Date.now()); }
  }
  btnAdd.addEventListener('click', () => mostrarForm(true));
  $('evoBtnCancelar').addEventListener('click', () => mostrarForm(false));

  // ---------- Como mostrar cada item da avaliação ----------
  const ROMANO = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6 };
  const HIDRA = { hidratada: ['Hidratada', 0], leve: ['Levemente desidratada', 1], moderada: ['Moderadamente desidratada', 2], intensa: ['Intensamente desidratada', 3] };
  const TEXTURA = ['Superfície uniforme', 'Aspereza tátil', 'Irregularidade superficial'];
  const POROS = ['Não aparentes', 'Localizados', 'Difusos'];
  const INTENS = { leve: 1, moderada: 2, intensa: 3 };
  const OLHEIRA = { vascular: 'Vascular', pigmentar: 'Pigmentar', bolsa: 'Edematosa', estrutural: 'Estrutural' };
  const BAUMANN = { O: 'Oleosa', D: 'Seca', S: 'Sensível', R: 'Resistente', P: 'Pigmentada', N: 'Não pigmentada', W: 'Enrugada', T: 'Firme' };
  const cap = (t) => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;

  // cada item: texto para mostrar e "nota" (menor = melhor; null = só compara se mudou)
  const ITENS = [
    ['Fototipo', a => a.fitzpatrick ? { t: 'Tipo ' + a.fitzpatrick } : null],
    ['Tipo de pele', a => a.baumann ? { t: a.baumann, d: a.baumann.split('').map(l => BAUMANN[l] || l).join(' · ') } : null],
    ['Hidratação', a => HIDRA[a.hidratacao] ? { t: HIDRA[a.hidratacao][0], n: HIDRA[a.hidratacao][1] } : null],
    ['Barreira', a => Array.isArray(a.integridade) ? { t: a.integridade.length ? a.integridade.join(' · ') : 'Nada marcado', n: a.integridade.length } : null],
    ['Envelhecimento', a => a.glogau ? { t: 'Glogau ' + a.glogau, n: ROMANO[a.glogau] } : null],
    ['Textura', a => a.textura ? { t: a.textura, n: TEXTURA.indexOf(a.textura) < 0 ? null : TEXTURA.indexOf(a.textura) } : null],
    ['Poros', a => a.poros ? { t: a.poros, n: POROS.indexOf(a.poros) < 0 ? null : POROS.indexOf(a.poros) } : null],
    ['Oleosidade', a => { const o = a.oleosidade || {}; if(!o.presente) return { t: 'Não', n: 0 };
      return { t: 'Sim' + (o.intensidade ? ' · ' + o.intensidade : ''), d: (o.areas || []).join(', '), n: INTENS[o.intensidade] || 1 }; }],
    ['Acne', a => { const o = a.acne || {}; return o.presente ? { t: o.grau ? 'Grau ' + o.grau : 'Sim', n: ROMANO[o.grau] || 1 } : { t: 'Não', n: 0 }; }],
    ['Rosácea', a => { const o = a.rosacea || {}; return o.presente ? { t: o.subtipo ? 'Subtipo ' + o.subtipo : 'Sim', n: 1, k: o.subtipo } : { t: 'Não', n: 0 }; }],
    ['Discromias', a => { const o = a.discromias || {}; const l = o.presente ? (o.tipos || []) : [];
      return o.presente ? { t: l.length ? l.join(' · ') : 'Sim', n: Math.max(1, l.length) } : { t: 'Não', n: 0 }; }],
    ['Olheiras', a => { const o = a.olheiras || {}; return o.presente ? { t: OLHEIRA[o.tipo] || 'Sim', n: 1, k: o.tipo } : { t: 'Não', n: 0 }; }],
  ];
  function mudanca(x, y){
    if(!x || !y) return null;
    if(x.t === y.t) return ['Igual', 'igual'];
    if(x.n == null || y.n == null || (x.n === y.n)) return ['Mudou', 'mudou'];
    return y.n < x.n ? ['Melhorou', 'melhor'] : ['Atenção', 'atencao'];
  }

  // ---------- Datas disponíveis ----------
  function datas(){
    const m = new Map();
    fotos.forEach(f => { const d = f.data_foto; if(!m.has(d)) m.set(d, { fotos: [], aval: null }); m.get(d).fotos.push(f); });
    avaliacoes.forEach(a => { const d = diaLocal(a.data_avaliacao); if(!d) return; if(!m.has(d)) m.set(d, { fotos: [], aval: null }); if(!m.get(d).aval) m.get(d).aval = a; });
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])); // mais antiga primeiro
  }
  function rotuloData(d, info){
    const partes = [];
    if(info.aval) partes.push('avaliação');
    if(info.fotos.length) partes.push(info.fotos.length === 1 ? '1 foto' : info.fotos.length + ' fotos');
    const norm = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
    const vistas = new Set();
    const etq = info.fotos.map(f => (f.etiqueta || '').trim()).filter(t => t && !vistas.has(norm(t)) && vistas.add(norm(t))).join(', ');
    return `${dataCurta(d)} · ${partes.join(' + ')}${etq ? ' · ' + etq : ''}`;
  }

  function preencherSeletores(){
    const lista = datas();
    const sa = $('evoAntes'), sd = $('evoDepois');
    const antesAtual = sa.value, depoisAtual = sd.value;
    [sa, sd].forEach(s => { s.textContent = ''; lista.slice().reverse().forEach(([d, info]) => { const o = el('option', null, rotuloData(d, info)); o.value = d; s.appendChild(o); }); });
    if(lista.length < 2){
      $('evoCompCorpo').hidden = true;
      const aviso = $('evoCompVazio');
      aviso.hidden = false;
      aviso.textContent = lista.length
        ? 'Para comparar, é preciso ter pelo menos duas datas com fotos ou avaliação. Na próxima sessão, adicione novas fotos ou salve uma nova avaliação.'
        : 'Ainda não há fotos nem avaliações salvas para esta cliente. Adicione as primeiras fotos na Linha do tempo ou salve uma avaliação cutânea.';
      sa.disabled = sd.disabled = true;
      return false;
    }
    sa.disabled = sd.disabled = false;
    $('evoCompVazio').hidden = true;
    const existe = (v) => lista.some(([d]) => d === v);
    let antes = existe(antesAtual) ? antesAtual : lista[0][0];
    let depois = existe(depoisAtual) ? depoisAtual : lista[lista.length - 1][0];
    if(preferirAvaliacoes){
      const comAval = lista.filter(([, i]) => i.aval).map(([d]) => d);
      if(comAval.length >= 2){ antes = comAval[comAval.length - 2]; depois = comAval[comAval.length - 1]; }
      preferirAvaliacoes = false;
    }
    sa.value = antes; sd.value = depois;
    return true;
  }

  // ---------- Fotos lado a lado ----------
  function desenharLado(caixa, chave, d, info, titulo){
    caixa.textContent = '';
    const lista = info ? info.fotos : [];
    if(escolhaFoto[chave] >= lista.length) escolhaFoto[chave] = 0;
    if(lista.length){
      const f = lista[escolhaFoto[chave]];
      const b = el('button', 'evo-foto-grande'); b.type = 'button'; b.setAttribute('aria-label', `Ampliar foto de ${dataCurta(d)}`);
      const img = el('img'); img.src = f.foto_url || ''; img.alt = `Foto ${titulo.toLowerCase()}, ${dataCurta(d)}`;
      b.appendChild(img);
      b.addEventListener('click', () => { try{ openFotoEvolucaoLightbox(f, dataLonga(d)); }catch(e){} });
      caixa.appendChild(b);
      if(lista.length > 1){
        const tira = el('div', 'evo-miniaturas');
        lista.forEach((g, i) => {
          const t = el('button', 'evo-mini' + (i === escolhaFoto[chave] ? ' ativa' : '')); t.type = 'button';
          t.setAttribute('aria-label', `Foto ${i + 1} de ${lista.length}`); t.setAttribute('aria-pressed', String(i === escolhaFoto[chave]));
          const im = el('img'); im.src = g.foto_url || ''; im.alt = ''; t.appendChild(im);
          t.addEventListener('click', () => { escolhaFoto[chave] = i; desenhar(); });
          tira.appendChild(t);
        });
        caixa.appendChild(tira);
      }
    } else {
      caixa.appendChild(el('div', 'evo-sem-foto', 'Sem fotos nesta data'));
    }
    const leg = el('figcaption');
    leg.appendChild(el('b', null, titulo));
    const etq = lista.length ? lista[escolhaFoto[chave]].etiqueta : '';
    leg.appendChild(document.createTextNode(` · ${dataLonga(d)}${etq ? ' · ' + etq : ''}`));
    caixa.appendChild(leg);
  }

  // ---------- Tabela da avaliação ----------
  function desenharTabela(antes, depois, da, dd){
    const caixa = $('evoTabela'), cont = $('evoContagem');
    caixa.textContent = ''; cont.textContent = '';
    if(!antes || !depois){
      const falta = !antes && !depois ? 'nas duas datas escolhidas' : (!antes ? 'na data "Antes"' : 'na data "Depois"');
      caixa.appendChild(el('p', 'evo-aviso', `Não há avaliação cutânea salva ${falta}. Para comparar a pele, escolha datas marcadas com "avaliação".`));
      return;
    }
    const tab = el('table', 'evo-tabela');
    const cab = el('thead'); const trc = el('tr');
    ['Item', 'Antes · ' + dataCurta(da), 'Depois · ' + dataCurta(dd), 'Mudança'].forEach(t => { const th = el('th', null, t); th.scope = 'col'; trc.appendChild(th); });
    cab.appendChild(trc); tab.appendChild(cab);
    const corpo = el('tbody');
    const conta = { melhor: 0, atencao: 0, igual: 0, mudou: 0 };
    ITENS.forEach(([nome, ler]) => {
      const x = ler(antes), y = ler(depois);
      if(!x && !y) return;
      const m = mudanca(x, y);
      if(m) conta[m[1]]++;
      const tr = el('tr');
      const th = el('th', null, nome); th.scope = 'row'; tr.appendChild(th);
      [x, y].forEach((v, i) => {
        const td = el('td', i ? 'evo-depois' : 'evo-antes', v ? cap(v.t) : '—');
        if(v && v.d){ td.appendChild(el('span', 'evo-det', v.d)); }
        tr.appendChild(td);
      });
      const tdm = el('td'); if(m) tdm.appendChild(el('span', 'evo-chip ' + m[1], m[0])); else tdm.textContent = '—';
      tr.appendChild(tdm);
      corpo.appendChild(tr);
    });
    tab.appendChild(corpo);
    const envolve = el('div', 'evo-tabela-caixa'); envolve.appendChild(tab); caixa.appendChild(envolve);
    const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
    if(conta.melhor) cont.appendChild(el('span', 'evo-chip melhor', plural(conta.melhor, 'melhorou', 'melhoraram')));
    if(conta.atencao) cont.appendChild(el('span', 'evo-chip atencao', plural(conta.atencao, 'ponto de atenção', 'pontos de atenção')));
    if(conta.mudou) cont.appendChild(el('span', 'evo-chip mudou', plural(conta.mudou, 'mudou', 'mudaram')));
    if(conta.igual) cont.appendChild(el('span', 'evo-chip igual', plural(conta.igual, 'igual', 'iguais')));
  }

  function desenhar(){
    if(!preencherSeletores()) return;
    const mapa = new Map(datas());
    const da = $('evoAntes').value, dd = $('evoDepois').value;
    $('evoCompCorpo').hidden = false;
    desenharLado($('evoLadoAntes'), 'antes', da, mapa.get(da), 'Antes');
    desenharLado($('evoLadoDepois'), 'depois', dd, mapa.get(dd), 'Depois');
    desenharTabela((mapa.get(da) || {}).aval, (mapa.get(dd) || {}).aval, da, dd);
    // "Com avaliação cutânea" nas datas da linha do tempo
    painel.querySelectorAll('.evo-dia').forEach(dia => { const b = dia.querySelector('.evo-dia-aval'); if(b) b.hidden = !(mapa.get(dia.dataset.data) || {}).aval; });
  }
  ['evoAntes', 'evoDepois'].forEach(id => $(id).addEventListener('change', () => { escolhaFoto[id === 'evoAntes' ? 'antes' : 'depois'] = 0; desenhar(); }));

  // ---------- "Baixar antes e depois em PDF" ----------
  // Monta uma folha só para impressão (fotos lado a lado + tabela) e abre a janela
  // de imprimir do navegador, onde a profissional escolhe "Salvar como PDF".
  function fotoEscolhida(info, chave){
    const lista = info ? info.fotos : [];
    return lista.length ? lista[Math.min(escolhaFoto[chave], lista.length - 1)] : null;
  }
  function carregarImagens(raiz){
    const imgs = [...raiz.querySelectorAll('img')];
    return Promise.all(imgs.map(im => im.complete && im.naturalWidth ? null :
      new Promise(ok => { const fim = () => ok(); im.addEventListener('load', fim, { once: true }); im.addEventListener('error', fim, { once: true }); setTimeout(fim, 8000); })));
  }
  async function baixarPdf(){
    const btn = $('evoBtnPdf');
    const mapa = new Map(datas());
    const da = $('evoAntes').value, dd = $('evoDepois').value;
    if(!da || !dd) return;
    const prof = (typeof perfilProfissional !== 'undefined' && perfilProfissional) || {};
    const cli = (typeof currentPatient !== 'undefined' && currentPatient) ? currentPatient.name : '';

    let folha = $('evoPdfFolha');
    if(folha) folha.remove();
    folha = el('div'); folha.id = 'evoPdfFolha';

    // Cabeçalho
    const topo = el('div', 'epf-topo');
    const esq = el('div', 'epf-id');
    if(prof.logo){ const lg = el('img', 'epf-logo'); lg.src = prof.logo; lg.alt = ''; esq.appendChild(lg); }
    const txt = el('div'); esq.appendChild(txt);
    txt.appendChild(el('div', 'epf-marca', prof.nome || 'Skin Expert Pro'));
    if(prof.titulo) txt.appendChild(el('div', 'epf-cargo', prof.titulo));
    const contato = [prof.email, prof.telefone].filter(Boolean).join(' · ');
    if(contato) txt.appendChild(el('div', 'epf-contato', contato));
    const dir = el('div', 'epf-titulo');
    dir.appendChild(el('h1', null, 'Antes e depois'));
    if(cli) dir.appendChild(el('p', null, 'Cliente: ' + cli));
    dir.appendChild(el('p', null, `${dataCurta(da)} → ${dataCurta(dd)}`));
    topo.append(esq, dir); folha.appendChild(topo);

    // Fotos
    // Se a profissional ajustou o enquadramento (Ajustar fotos), o PDF usa o mesmo corte.
    const temTabela = !!document.querySelector('#evoTabela table');
    const usarAjuste = $('evoAjNoPdf') ? $('evoAjNoPdf').checked : true;
    const proporcao = temTabela ? 71.6 / 138 : 137.2 / 124; // largura ÷ altura da foto na folha
    async function fontePdf(f){
      if(!f || !f.foto_url) return '';
      if(!usarAjuste || !ajustes[f.id]) return f.foto_url;
      const im = await carregarParaCanvas(f.foto_url);
      if(!im) return f.foto_url;
      const c = document.createElement('canvas'); c.height = 1100; c.width = Math.round(1100 * proporcao);
      desenharFoto(c.getContext('2d'), im, 0, 0, c.width, c.height, ajustes[f.id]);
      try{ return c.toDataURL('image/jpeg', 0.9); }catch(e){ return f.foto_url; }
    }
    const fotosPdf = { antes: fotoEscolhida(mapa.get(da), 'antes'), depois: fotoEscolhida(mapa.get(dd), 'depois') };
    const fontes = { antes: await fontePdf(fotosPdf.antes), depois: await fontePdf(fotosPdf.depois) };
    const fotosBox = el('div', 'epf-fotos');
    [['Antes', da, 'antes'], ['Depois', dd, 'depois']].forEach(([titulo, d, chave]) => {
      const fig = el('figure', 'epf-foto');
      const f = fotosPdf[chave];
      if(f && fontes[chave]){ const im = el('img'); im.src = fontes[chave]; im.alt = `${titulo}, ${dataCurta(d)}`; fig.appendChild(im); }
      else fig.appendChild(el('div', 'epf-sem', 'Sem foto nesta data'));
      const leg = el('figcaption'); leg.appendChild(el('b', null, titulo));
      leg.appendChild(document.createTextNode(` · ${dataLonga(d)}${f && f.etiqueta ? ' · ' + f.etiqueta : ''}`));
      fig.appendChild(leg); fotosBox.appendChild(fig);
    });
    const corpoPdf = el('div', 'epf-corpo'); folha.appendChild(corpoPdf);
    corpoPdf.appendChild(fotosBox);
    const avalBox = el('div', 'epf-aval'); corpoPdf.appendChild(avalBox);

    // Avaliação da pele (copia a tabela e o resumo que já estão na tela)
    avalBox.appendChild(el('h2', null, 'Avaliação da pele'));
    const tabela = document.querySelector('#evoTabela table');
    if(tabela){
      const resumo = el('div', 'epf-resumo');
      $('evoContagem').querySelectorAll('.evo-chip').forEach(c => resumo.appendChild(c.cloneNode(true)));
      if(resumo.children.length) avalBox.appendChild(resumo);
      const copia = tabela.cloneNode(true); copia.removeAttribute('class'); avalBox.appendChild(copia);
    } else {
      corpoPdf.classList.add('so-fotos');
      avalBox.appendChild(el('p', 'epf-aviso', 'Não há avaliação cutânea salva nas duas datas escolhidas. Esta folha mostra só as fotos.'));
    }

    const rod = el('div', 'epf-rodape');
    const hoje = new Date();
    rod.appendChild(el('span', null, 'Gerado em ' + dataCurta(diaLocal(hoje))));
    rod.appendChild(el('span', null, 'Skin Expert Pro'));
    folha.appendChild(rod);
    document.body.appendChild(folha);

    if(btn){ btn.disabled = true; }
    await carregarImagens(folha);
    if(btn){ btn.disabled = false; }
    const raiz = document.documentElement;
    const tituloAntes = document.title;
    document.title = `Antes e depois${cli ? ' - ' + cli : ''} - ${dataCurta(da).replace(/\//g, '-')} a ${dataCurta(dd).replace(/\//g, '-')}`;
    raiz.classList.add('evo-imprimindo');
    let pagina = document.getElementById('evoPaginaHorizontal');
    if(!pagina){ pagina = document.createElement('style'); pagina.id = 'evoPaginaHorizontal'; document.head.appendChild(pagina); }
    pagina.textContent = '@page{ size: A4 landscape; margin: 10mm; @top-left{ content: "\\00a0"; } @bottom-right{ content: ""; } }';
    const limpar = () => { raiz.classList.remove('evo-imprimindo'); document.title = tituloAntes; pagina.remove(); window.removeEventListener('afterprint', limpar); };
    window.addEventListener('afterprint', limpar);
    window.print();
  }
  if($('evoBtnPdf')) $('evoBtnPdf').addEventListener('click', baixarPdf);

  // ---------- "Baixar imagem para stories" (1080×1920, Antes em cima e Depois embaixo, etiquetas à direita) ----------
  function carregarParaCanvas(url){
    return new Promise(ok => {
      if(!url) return ok(null);
      const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
      const t = setTimeout(() => ok(null), 15000);
      im.onload = () => { clearTimeout(t); ok(im); };
      im.onerror = () => { clearTimeout(t); ok(null); };
      im.src = url;
    });
  }
  // Ajustes de enquadramento por foto (id da foto): zoom 1–3, posição (-1 a 1) e giro em graus.
  const ajustes = {};
  const AJ_PADRAO = () => ({ z: 1, fx: 0, fy: 0.23, r: 0 }); // fy > 0 mostra um pouco mais de cima (rosto)
  const ajusteDe = (f) => (f && ajustes[f.id]) || AJ_PADRAO();
  // Desenha a foto cobrindo a caixa (como object-fit: cover), com zoom, posição e giro.
  function desenharFoto(ctx, im, x, y, w, h, aj){
    aj = aj || AJ_PADRAO();
    const gira = aj.r % 180 !== 0;
    const iw = gira ? im.naturalHeight : im.naturalWidth, ih = gira ? im.naturalWidth : im.naturalHeight;
    const esc = Math.max(w / iw, h / ih) * aj.z;
    const folgaX = (iw * esc - w) / 2, folgaY = (ih * esc - h) / 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.translate(x + w / 2 + aj.fx * folgaX, y + h / 2 + aj.fy * folgaY);
    ctx.rotate(aj.r * Math.PI / 180);
    ctx.drawImage(im, -im.naturalWidth * esc / 2, -im.naturalHeight * esc / 2, im.naturalWidth * esc, im.naturalHeight * esc);
    ctx.restore();
    return { folgaX, folgaY };
  }
  // Etiqueta escura no canto direito, encostada na divisão entre as fotos.
  // topo = true → etiqueta acaba em "y"; topo = false → etiqueta começa em "y".
  function larguraRotulo(ctx, texto, sub){
    ctx.font = '600 64px Inter, Arial, sans-serif';
    const w1 = ctx.measureText(texto).width;
    ctx.font = '500 30px Inter, Arial, sans-serif';
    const w2 = sub ? ctx.measureText(sub).width : 0;
    return Math.max(w1, w2) + 104;
  }
  // larguraFixa: as duas etiquetas (Antes e Depois) saem com a mesma largura
  function rotulo(ctx, texto, sub, W, y, topo, larguraFixa){
    const w = larguraFixa || larguraRotulo(ctx, texto, sub), h = sub ? 150 : 110;
    const x = W - 56 - w, yy = topo ? y - h : y, cx = x + w / 2;
    ctx.fillStyle = 'rgba(28, 12, 18, .86)';
    ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(x, yy, w, h, 22); else ctx.rect(x, yy, w, h); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = '600 64px Inter, Arial, sans-serif'; ctx.fillText(texto, cx, yy + (sub ? 78 : 76));
    if(sub){ ctx.font = '500 30px Inter, Arial, sans-serif'; ctx.fillStyle = '#f0dcc0'; ctx.fillText(sub, cx, yy + 124); }
  }
  // Monta a imagem 1080×1920 (ou a prévia, em escala menor) num canvas.
  function montarStories(c, ia, idp, fa, fd, da, dd, escala, invertido){
    const W = Math.round(1080 * escala), H = Math.round(1920 * escala), meio = H / 2, gap = Math.max(2, Math.round(4 * escala));
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    const caixas = {
      antes: desenharFoto(ctx, ia, 0, invertido ? meio + gap : 0, W, meio - gap, ajusteDe(fa)),
      depois: desenharFoto(ctx, idp, 0, invertido ? 0 : meio + gap, W, meio - gap, ajusteDe(fd))
    };
    ctx.save(); ctx.scale(escala, escala);
    const lw = Math.max(larguraRotulo(ctx, 'Antes', dataCurta(da)), larguraRotulo(ctx, 'Depois', dataCurta(dd)));
    rotulo(ctx, 'Antes', dataCurta(da), 1080, invertido ? 960 + 44 : 960 - 44, !invertido, lw);
    rotulo(ctx, 'Depois', dataCurta(dd), 1080, invertido ? 960 - 44 : 960 + 44, !!invertido, lw);
    ctx.restore();
    return { W, H, meio, caixas };
  }

  // ---------- Janela "Ajustar fotos" ----------
  const aj = { aberto: false, lado: 'antes', ia: null, idp: null, fa: null, fd: null, da: '', dd: '', info: null, toques: new Map(), dist0: 0, z0: 1, invertido: false };
  const ajCanvas = $('evoAjCanvas');
  function ajFotoAtual(){ return aj.lado === 'antes' ? aj.fa : aj.fd; }
  function ajGarantir(f){ if(f && !ajustes[f.id]) ajustes[f.id] = AJ_PADRAO(); return f ? ajustes[f.id] : AJ_PADRAO(); }
  function ajDesenhar(){
    if(!aj.aberto || !ajCanvas) return;
    const larg = ajCanvas.clientWidth || 270;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const escala = (larg * dpr) / 1080;
    aj.info = montarStories(ajCanvas, aj.ia, aj.idp, aj.fa, aj.fd, aj.da, aj.dd, escala, aj.invertido);
    aj.info.escalaCss = larg / aj.info.W; // px na tela por px do canvas
    // contorno dourado na foto escolhida
    const ctx = ajCanvas.getContext('2d'), m = aj.info.meio, W = aj.info.W, lw = Math.max(3, 3 * dpr);
    ctx.save(); ctx.strokeStyle = '#c9a063'; ctx.lineWidth = lw;
    const emCima = (aj.lado === 'antes') !== aj.invertido;
    if(emCima) ctx.strokeRect(lw / 2, lw / 2, W - lw, m - lw - 2); else ctx.strokeRect(lw / 2, m + 2 + lw / 2, W - lw, m - lw - 2);
    ctx.restore();
    const a = ajGarantir(ajFotoAtual());
    $('evoAjZoom').value = Math.round(a.z * 100);
    $('evoAjZoomValor').textContent = Math.round(a.z * 100) + '%';
    $('evoAjDica').classList.toggle('depois', !emCima);
    const inv = $('evoAjInverter');
    if(inv){ inv.setAttribute('aria-pressed', String(aj.invertido)); inv.lastChild.textContent = aj.invertido ? ' Colocar Antes em cima' : ' Colocar Depois em cima'; }
    document.querySelectorAll('.evo-aj-abas [role="tab"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.lado === aj.lado)));
  }
  function ajEscolherLado(lado){ aj.lado = lado; ajDesenhar(); }
  async function abrirAjuste(){
    const btn = $('evoBtnImagem');
    const mapa = new Map(datas());
    const da = $('evoAntes').value, dd = $('evoDepois').value;
    if(!da || !dd) return;
    const fa = fotoEscolhida(mapa.get(da), 'antes'), fd = fotoEscolhida(mapa.get(dd), 'depois');
    if(!fa || !fd){ try{ showToast('Para a imagem, as duas datas precisam ter foto.'); }catch(e){} return; }
    const textoOriginal = btn.lastChild.textContent;
    btn.disabled = true; btn.lastChild.textContent = ' Carregando fotos…';
    try{
      try{ await document.fonts.load('600 64px Inter'); }catch(e){}
      const [ia, idp] = await Promise.all([carregarParaCanvas(fa.foto_url), carregarParaCanvas(fd.foto_url)]);
      if(!ia || !idp) throw new Error('foto');
      Object.assign(aj, { ia, idp, fa, fd, da, dd, lado: 'antes', aberto: true });
      $('evoAjFundo').hidden = false;
      document.documentElement.style.overflow = 'hidden';
      $('evoAjDica').classList.remove('some');
      requestAnimationFrame(ajDesenhar);
      setTimeout(() => { const f = $('evoAjFechar'); if(f) f.focus(); }, 50);
    }catch(err){
      try{ showToast('Não foi possível carregar as fotos. Tente de novo em alguns segundos.'); }catch(e){}
    }finally{
      btn.disabled = false; btn.lastChild.textContent = textoOriginal;
    }
  }
  function fecharAjuste(){
    aj.aberto = false; aj.toques.clear();
    $('evoAjFundo').hidden = true;
    document.documentElement.style.overflow = '';
    const b = $('evoBtnImagem'); if(b) b.focus();
  }
  async function baixarDoAjuste(){
    const btn = $('evoAjBaixar');
    btn.disabled = true;
    try{
      const c = document.createElement('canvas');
      montarStories(c, aj.ia, aj.idp, aj.fa, aj.fd, aj.da, aj.dd, 1, aj.invertido);
      const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.92));
      if(!blob) throw new Error('blob');
      const cli = (typeof currentPatient !== 'undefined' && currentPatient) ? currentPatient.name : '';
      const nomeArq = `antes-e-depois${cli ? '-' + cli : ''}-${aj.da}-a-${aj.dd}.jpg`.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '-').toLowerCase();
      const arquivo = new File([blob], nomeArq, { type: 'image/jpeg' });
      const ehCel = window.matchMedia('(max-width: 760px)').matches;
      if(ehCel && navigator.canShare && navigator.canShare({ files: [arquivo] })){
        try{ await navigator.share({ files: [arquivo], title: 'Antes e depois' }); fecharAjuste(); return; }
        catch(e){ if(e && e.name === 'AbortError') return; }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = nomeArq; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      fecharAjuste();
    }catch(err){
      try{ showToast('Não foi possível gerar a imagem. Tente de novo.'); }catch(e){}
    }finally{ btn.disabled = false; }
  }
  if(ajCanvas){
    // Qual foto está sob o dedo (em cima = Antes, embaixo = Depois)
    const ladoNoPonto = (ev) => { const r = ajCanvas.getBoundingClientRect(); const cima = (ev.clientY - r.top) < r.height / 2; return (cima !== aj.invertido) ? 'antes' : 'depois'; };
    ajCanvas.addEventListener('pointerdown', (ev) => {
      if(!aj.aberto) return;
      ajCanvas.setPointerCapture(ev.pointerId);
      if(aj.toques.size === 0){ const lado = ladoNoPonto(ev); if(lado !== aj.lado) ajEscolherLado(lado); }
      aj.toques.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if(aj.toques.size === 2){ const [p, q] = [...aj.toques.values()]; aj.dist0 = Math.hypot(p.x - q.x, p.y - q.y); aj.z0 = ajGarantir(ajFotoAtual()).z; }
      ajCanvas.classList.add('arrastando');
      $('evoAjDica').classList.add('some');
    });
    ajCanvas.addEventListener('pointermove', (ev) => {
      if(!aj.aberto || !aj.toques.has(ev.pointerId)) return;
      const ant = aj.toques.get(ev.pointerId);
      aj.toques.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      const a = ajGarantir(ajFotoAtual());
      if(aj.toques.size >= 2){
        const [p, q] = [...aj.toques.values()];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if(aj.dist0 > 0) a.z = Math.min(3, Math.max(1, aj.z0 * d / aj.dist0));
      } else {
        const cx = aj.info.caixas[aj.lado], k = 1 / aj.info.escalaCss; // px da tela → px do canvas
        const dx = (ev.clientX - ant.x) * k, dy = (ev.clientY - ant.y) * k;
        if(cx.folgaX > 0) a.fx = Math.min(1, Math.max(-1, a.fx + dx / cx.folgaX));
        if(cx.folgaY > 0) a.fy = Math.min(1, Math.max(-1, a.fy + dy / cx.folgaY));
      }
      ajDesenhar();
    });
    const soltar = (ev) => { aj.toques.delete(ev.pointerId); if(aj.toques.size < 2) aj.dist0 = 0; if(!aj.toques.size) ajCanvas.classList.remove('arrastando'); };
    ajCanvas.addEventListener('pointerup', soltar);
    ajCanvas.addEventListener('pointercancel', soltar);
    ajCanvas.addEventListener('wheel', (ev) => {
      if(!aj.aberto) return; ev.preventDefault();
      const lado = ladoNoPonto(ev); if(lado !== aj.lado) aj.lado = lado;
      const a = ajGarantir(ajFotoAtual());
      a.z = Math.min(3, Math.max(1, a.z * (ev.deltaY < 0 ? 1.06 : 1 / 1.06)));
      ajDesenhar();
    }, { passive: false });
    document.querySelectorAll('.evo-aj-abas [role="tab"]').forEach(b => b.addEventListener('click', () => ajEscolherLado(b.dataset.lado)));
    $('evoAjZoom').addEventListener('input', (e) => { ajGarantir(ajFotoAtual()).z = (+e.target.value) / 100; ajDesenhar(); });
    $('evoAjGirar').addEventListener('click', () => { const a = ajGarantir(ajFotoAtual()); a.r = (a.r + 90) % 360; a.fx = 0; a.fy = 0; ajDesenhar(); });
    if($('evoAjInverter')) $('evoAjInverter').addEventListener('click', () => { aj.invertido = !aj.invertido; ajDesenhar(); });
    $('evoAjRecomecar').addEventListener('click', () => { const f = ajFotoAtual(); if(f) ajustes[f.id] = AJ_PADRAO(); ajDesenhar(); });
    $('evoAjFechar').addEventListener('click', fecharAjuste);
    $('evoAjCancelar').addEventListener('click', fecharAjuste);
    $('evoAjBaixar').addEventListener('click', baixarDoAjuste);
    $('evoAjFundo').addEventListener('click', (e) => { if(e.target === $('evoAjFundo')) fecharAjuste(); });
    document.addEventListener('keydown', (e) => { if(aj.aberto && e.key === 'Escape') fecharAjuste(); });
    window.addEventListener('resize', () => { if(aj.aberto) ajDesenhar(); });
  }
  if($('evoBtnImagem')) $('evoBtnImagem').addEventListener('click', abrirAjuste);

  // ---------- Chamado sempre que as fotos da cliente são carregadas ----------
  window.evoAoCarregarFotos = async function(lista){
    const minhaVez = ++seq;
    fotos = (lista || []).slice();
    mostrarForm(!fotos.length);
    const p = (typeof currentPatient !== 'undefined') ? currentPatient : null;
    let av = [];
    if(p && typeof isPacienteReal === 'function' && isPacienteReal(p)){
      try{
        const { data, error } = await supabaseClient.from('avaliacoes_cutaneas').select('*')
          .eq('paciente_id', p.id).order('data_avaliacao', { ascending: false });
        if(!error && data) av = data;
      }catch(e){}
    }
    if(minhaVez !== seq) return; // abriu outra cliente no meio do caminho
    avaliacoes = av;
    desenhar();
  };

  // "Comparar" no Resumo da pele: abre esta aba já com as duas últimas avaliações
  window.evoAbrirComparacao = function(){
    preferirAvaliacoes = true;
    if(typeof switchRegistroTab === 'function') switchRegistroTab('fotos');
    setTimeout(() => { const alvo = $('evoComparar'); if(alvo) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 400);
  };
})();
