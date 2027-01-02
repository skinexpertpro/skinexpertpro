/* Skin Expert Pro — Financeiro › Relatórios.
   Lê os dados que já existem (comandas, controle financeiro e contas) e monta o resumo do período.
   Não salva nada: é só leitura. Precisa vir depois do financeiro.js no index.html. */
(function iniciarRelatorios(){
  const painel = document.getElementById('finpanel-relatorios');
  if(!painel) return;

  const COR_RECEITA = '#8a3a52', COR_DESPESA = '#c9a046';
  const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Datas ---------- */
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const deISO = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const diasEntre = (a, b) => Math.round((deISO(b) - deISO(a)) / 86400000) + 1;

  function periodoEscolhido(){
    const tipo = $('relPeriodo').value;
    const hoje = new Date(), a = hoje.getFullYear(), m = hoje.getMonth();
    let de, ate, ant;
    if(tipo === 'mespassado'){
      de = new Date(a, m - 1, 1); ate = new Date(a, m, 0);
      ant = [new Date(a, m - 2, 1), new Date(a, m - 1, 0)];
    } else if(tipo === '3meses'){
      de = new Date(a, m - 2, 1); ate = new Date(a, m + 1, 0);
      ant = [new Date(a, m - 5, 1), new Date(a, m - 2, 0)];
    } else if(tipo === 'ano'){
      de = new Date(a, 0, 1); ate = new Date(a, 11, 31);
      ant = [new Date(a - 1, 0, 1), new Date(a - 1, 11, 31)];
    } else if(tipo === 'personalizado'){
      const d1 = $('relDe').value, d2 = $('relAte').value;
      de = d1 ? deISO(d1) : new Date(a, m, 1);
      ate = d2 ? deISO(d2) : new Date(a, m + 1, 0);
      if(ate < de) [de, ate] = [ate, de];
      const n = diasEntre(iso(de), iso(ate));
      ant = [new Date(de.getFullYear(), de.getMonth(), de.getDate() - n), new Date(de.getFullYear(), de.getMonth(), de.getDate() - 1)];
    } else { // este mês
      de = new Date(a, m, 1); ate = new Date(a, m + 1, 0);
      ant = [new Date(a, m - 1, 1), new Date(a, m, 0)];
    }
    return { de: iso(de), ate: iso(ate), antDe: iso(ant[0]), antAte: iso(ant[1]) };
  }

  /* ---------- Contas ---------- */
  const noPeriodo = (d, de, ate) => !!d && d >= de && d <= ate;
  const soma = (lista, f) => lista.reduce((s, x) => s + (Number(f(x)) || 0), 0);

  function numeros(de, ate){
    const mov = (controleData || []).filter(x => x.pago && noPeriodo(x.dataISO, de, ate));
    const receitas = mov.filter(x => x.tipo === 'receita'), despesas = mov.filter(x => x.tipo === 'despesa');
    const comandas = (comandasData || []).filter(c => c.status !== 'Inativa' && noPeriodo(c.dataISO, de, ate));
    const fat = soma(receitas, x => x.valor), desp = soma(despesas, x => x.valor);
    const totalComandas = soma(comandas, c => c.valor);
    return {
      receitas, despesas, comandas, fat, desp, lucro: fat - desp,
      atend: comandas.length, ticket: comandas.length ? totalComandas / comandas.length : 0,
      descontos: soma(comandas, c => c.descontoAplicado),
      clientes: new Set(comandas.map(c => (c.cliente || '').trim().toLowerCase()).filter(Boolean)).size,
    };
  }

  function agrupar(lista, chave, valor){
    const mapa = new Map();
    lista.forEach(x => {
      const k = chave(x) || '—';
      const g = mapa.get(k) || { nome: k, valor: 0, qtd: 0 };
      g.valor += Number(valor(x)) || 0; g.qtd++;
      mapa.set(k, g);
    });
    return [...mapa.values()].sort((a, b) => b.valor - a.valor || b.qtd - a.qtd);
  }

  /* ---------- Desenho ---------- */
  function variacao(atual, anterior, inverter){
    if(!anterior){
      return atual ? '<span class="rel-var">sem dados do período anterior</span>' : '<span class="rel-var">&nbsp;</span>';
    }
    const pct = Math.round((atual - anterior) / Math.abs(anterior) * 100);
    if(pct === 0) return '<span class="rel-var">igual ao período anterior</span>';
    const bom = inverter ? pct < 0 : pct > 0;
    return `<span class="rel-var ${bom ? 'bom' : 'ruim'}">${pct > 0 ? '▲' : '▼'} ${Math.abs(pct)}% vs anterior</span>`;
  }

  function cartao(rotulo, valor, sub, classe){
    return `<div class="fin-summary-card ${classe || ''}"><div class="fin-summary-label">${rotulo}</div><div class="fin-summary-value">${valor}</div><div class="fin-summary-sub">${sub || '&nbsp;'}</div></div>`;
  }

  function listaComBarras(itens, cor, opts = {}){
    if(!itens.length) return `<div class="rel-vazio">${opts.vazio || 'Nada neste período.'}</div>`;
    const max = Math.max(...itens.map(i => i.valor), 0.01), total = soma(itens, i => i.valor);
    const mostrar = itens.slice(0, opts.limite || 8);
    const resto = itens.slice(opts.limite || 8);
    if(resto.length) mostrar.push({ nome: `Outros (${resto.length})`, valor: soma(resto, i => i.valor), qtd: soma(resto, i => i.qtd), outros: true });
    return '<div class="rel-barras">' + mostrar.map(i => {
      const pct = total ? Math.round(i.valor / total * 100) : 0;
      const detalhe = opts.detalhe ? opts.detalhe(i) : `${pct}%`;
      return `<div class="rel-barra-linha" title="${esc(i.nome)}: ${fmtMoeda(i.valor)} (${pct}%)">
        <div class="rel-barra-topo"><span class="rel-barra-nome">${esc(i.nome)}</span><span class="rel-barra-valor">${fmtMoeda(i.valor)}</span></div>
        <div class="rel-barra-trilho"><div class="rel-barra" style="width:${Math.max(2, i.valor / max * 100)}%;background:${i.outros ? 'var(--text-muted)' : cor};"></div></div>
        <div class="rel-barra-det">${detalhe}</div>
      </div>`;
    }).join('') + '</div>';
  }

  function graficoMensal(ateISO){
    const fim = deISO(ateISO);
    const meses = [];
    for(let k = 5; k >= 0; k--){
      const ini = new Date(fim.getFullYear(), fim.getMonth() - k, 1), ult = new Date(fim.getFullYear(), fim.getMonth() - k + 1, 0);
      const n = numeros(iso(ini), iso(ult));
      meses.push({ rotulo: MESES_CURTOS[ini.getMonth()] + (ini.getMonth() === 0 || k === 5 ? '/' + String(ini.getFullYear()).slice(2) : ''), nomeLongo: `${MESES_CURTOS[ini.getMonth()]} de ${ini.getFullYear()}`, rec: n.fat, desp: n.desp });
    }
    const max = Math.max(...meses.map(m => Math.max(m.rec, m.desp)), 0);
    if(!max) return '<div class="rel-vazio">Ainda não há receitas ou despesas pagas nos últimos 6 meses.</div>';
    const h = (v) => v > 0 ? Math.max(2, v / max * 100) : 0;
    const colunas = meses.map(m => `
      <div class="rel-mes" tabindex="0" data-rec="${m.rec}" data-desp="${m.desp}" data-nome="${esc(m.nomeLongo)}">
        <div class="rel-mes-barras">
          <div class="rel-col" style="height:${h(m.rec)}%;background:${COR_RECEITA};"></div>
          <div class="rel-col" style="height:${h(m.desp)}%;background:${COR_DESPESA};"></div>
        </div>
        <div class="rel-mes-rotulo">${m.rotulo}</div>
      </div>`).join('');
    const tabela = `<table class="rel-tabela-mensal"><thead><tr><th>Mês</th><th class="num">Receitas</th><th class="num">Despesas</th><th class="num">Lucro</th></tr></thead><tbody>${
      meses.map(m => `<tr><td>${esc(m.nomeLongo)}</td><td class="num">${fmtMoeda(m.rec)}</td><td class="num">${fmtMoeda(m.desp)}</td><td class="num">${fmtMoeda(m.rec - m.desp)}</td></tr>`).join('')}</tbody></table>`;
    return `<div class="rel-legenda"><span><i style="background:${COR_RECEITA}"></i>Receitas</span><span><i style="background:${COR_DESPESA}"></i>Despesas</span></div>
      <div class="rel-grafico">${colunas}<div class="rel-tooltip" role="status"></div></div>
      <details class="rel-ver-tabela"><summary>Ver em tabela</summary>${tabela}</details>`;
  }

  function ligarTooltip(){
    const graf = painel.querySelector('.rel-grafico');
    if(!graf) return;
    const tip = graf.querySelector('.rel-tooltip');
    const mostrar = (col) => {
      const rec = Number(col.dataset.rec), desp = Number(col.dataset.desp);
      tip.innerHTML = `<strong>${col.dataset.nome}</strong>
        <div><i style="background:${COR_RECEITA}"></i>Receitas <b>${fmtMoeda(rec)}</b></div>
        <div><i style="background:${COR_DESPESA}"></i>Despesas <b>${fmtMoeda(desp)}</b></div>
        <div class="lucro">Lucro <b>${fmtMoeda(rec - desp)}</b></div>`;
      const g = graf.getBoundingClientRect(), c = col.getBoundingClientRect();
      tip.classList.add('on');
      let x = c.left - g.left + c.width / 2 - tip.offsetWidth / 2;
      x = Math.max(0, Math.min(x, g.width - tip.offsetWidth));
      tip.style.left = x + 'px';
      graf.querySelectorAll('.rel-mes').forEach(m => m.classList.toggle('foco', m === col));
    };
    const esconder = () => { tip.classList.remove('on'); graf.querySelectorAll('.rel-mes').forEach(m => m.classList.remove('foco')); };
    graf.querySelectorAll('.rel-mes').forEach(col => {
      col.addEventListener('mouseenter', () => mostrar(col));
      col.addEventListener('focus', () => mostrar(col));
      col.addEventListener('click', () => mostrar(col));
      col.addEventListener('blur', esconder);
    });
    graf.addEventListener('mouseleave', esconder);
  }

  /* ---------- Lucro por serviço (contas em js/custos.js) ---------- */
  function lucroPorServico(comandas){
    const mapa = new Map();
    const taxaMedia = typeof taxaMediaPagamentos === 'function' ? taxaMediaPagamentos() : 0;
    comandas.forEach(c => {
      const fator = c.subtotal > 0 ? c.valor / c.subtotal : 1;
      const pags = c.pagamentos || [], totPag = soma(pags, x => x.valor);
      const taxaPct = totPag > 0 ? soma(pags, x => (Number(x.valor) || 0) * taxaDaForma(x.forma)) / totPag : taxaMedia;
      (c.itens || []).forEach(i => {
        if(i.origem === 'pacote') return; // sessão de pacote não tem preço na comanda
        const sv = (servicosData || []).find(s => semAcento(s.nome) === semAcento(i.nome));
        if(!sv) return; // produtos e itens avulsos ficam de fora
        const dur = duracaoServicoParaMinutos(sv.duracao) || 0;
        const r = calcularLucroServico((Number(i.preco) || 0) * fator, dur, sv.custoMaterial || 0, taxaPct);
        const g = mapa.get(sv.nome) || { nome: sv.nome, valor: 0, custos: 0, lucro: 0, qtd: 0, minutos: 0 };
        g.valor += r.preco; g.custos += r.material + r.tempo + r.taxa; g.lucro += r.lucro; g.qtd++; g.minutos += dur;
        mapa.set(sv.nome, g);
      });
    });
    return [...mapa.values()].map(g => ({ ...g, porHora: g.minutos ? g.lucro / (g.minutos / 60) : null })).sort((a, b) => b.lucro - a.lucro);
  }
  function renderLucroServicos(n){
    const lista = lucroPorServico(n.comandas);
    const el = $('relLucroServicos');
    if(!lista.length){ el.innerHTML = '<div class="rel-vazio">Nenhum serviço vendido em comanda neste período.</div>'; return; }
    const fat = soma(lista, g => g.valor), custos = soma(lista, g => g.custos), lucro = soma(lista, g => g.lucro);
    const ch = typeof custoHoraAtual === 'function' ? custoHoraAtual().valor : 0;
    const semMaterial = !(servicosData || []).some(s => s.custoMaterial > 0);
    const aviso = (!ch || semMaterial)
      ? `<div class="rel-lucro-aviso">Para o lucro ficar certo, preencha ${!ch ? '<b>Financeiro › Custo da sua hora</b>' : ''}${!ch && semMaterial ? ' e ' : ''}${semMaterial ? 'o <b>material por sessão</b> dos serviços (Meu Negócio › Serviços)' : ''}.</div>` : '';
    const max = Math.max(...lista.map(g => Math.abs(g.lucro)), 0.01);
    const mostrar = lista.slice(0, 8);
    const horaTxt = (g) => g.porHora === null ? '' : ` · ${fmtMoeda(g.porHora)}/h`;
    let dica = '';
    const comHora = lista.filter(g => g.porHora !== null && g.qtd >= 1);
    if(comHora.length >= 2){
      const melhor = comHora.reduce((a, b) => b.porHora > a.porHora ? b : a), pior = comHora.reduce((a, b) => b.porHora < a.porHora ? b : a);
      if(melhor !== pior) dica = `<div class="rel-lucro-dica">Por hora de cabine, <b>${esc(melhor.nome)}</b> é o que mais rende (${fmtMoeda(melhor.porHora)}/h). <b>${esc(pior.nome)}</b> é o que menos rende (${fmtMoeda(pior.porHora)}/h).</div>`;
    }
    el.innerHTML = aviso + `<div class="rel-lucro-cards">
        <div><span>Faturamento dos serviços</span><b>${fmtMoeda(fat)}</b></div>
        <div><span>Custos dos serviços</span><b>${fmtMoeda(custos)}</b></div>
        <div class="destaque"><span>Lucro</span><b>${fmtMoeda(lucro)}</b></div>
        <div><span>Margem média</span><b>${fat ? Math.round(lucro / fat * 100) + '%' : '—'}</b></div>
      </div>
      <div class="rel-lucro-lista">` + mostrar.map(g => {
        const m = g.valor ? g.lucro / g.valor * 100 : null;
        const nv = nivelMargem(m);
        return `<div class="rel-lucro-linha" title="${esc(g.nome)}: lucro ${fmtMoeda(g.lucro)} em ${g.qtd} ${g.qtd === 1 ? 'sessão' : 'sessões'}">
          <span class="nome">${esc(g.nome)}</span>
          <span class="trilho"><span class="barra ${nv.classe}" style="width:${Math.max(2, Math.abs(g.lucro) / max * 100)}%"></span></span>
          <span class="num"><b>${fmtMoeda(g.lucro)}</b> · ${g.qtd} ${g.qtd === 1 ? 'sessão' : 'sessões'}${horaTxt(g)}</span>
        </div>`;
      }).join('') + '</div>' + dica;
  }

  function renderRelatorio(){
    if(!painel.classList.contains('active')) return; // só desenha quando a aba está aberta
    const p = periodoEscolhido();
    const n = numeros(p.de, p.ate), a = numeros(p.antDe, p.antAte);
    $('relPeriodoTexto').textContent = `${isoParaBR(p.de)} a ${isoParaBR(p.ate)}`;

    // Pendências (de qualquer data)
    const hoje = iso(new Date());
    const comandasAbertas = (comandasData || []).filter(c => c.status !== 'Inativa' && c.saldo > 0);
    const contasReceber = (contasData || []).filter(c => c.tipo === 'receber' && !c.pago);
    const contasPagar = (contasData || []).filter(c => c.tipo === 'pagar' && !c.pago);
    const movPend = (controleData || []).filter(x => !x.pago);
    const aReceber = soma(comandasAbertas, c => c.saldo) + soma(contasReceber, c => c.valor) + soma(movPend.filter(x => x.tipo === 'receita'), x => x.valor);
    const aPagar = soma(contasPagar, c => c.valor) + soma(movPend.filter(x => x.tipo === 'despesa'), x => x.valor);
    const vencidas = contasPagar.filter(c => c.vencISO && c.vencISO < hoje);
    const margem = n.fat ? Math.round(n.lucro / n.fat * 100) : null;

    $('relResumo').innerHTML =
      cartao('Faturamento', fmtMoeda(n.fat), variacao(n.fat, a.fat), 'in') +
      cartao('Despesas', fmtMoeda(n.desp), variacao(n.desp, a.desp, true), 'out') +
      cartao('Lucro', fmtMoeda(n.lucro), margem === null ? variacao(n.lucro, a.lucro) : `Margem de ${margem}% · ` + variacao(n.lucro, a.lucro), n.lucro < 0 ? 'out' : '') +
      cartao('Ticket médio', fmtMoeda(n.ticket), `${n.atend} ${n.atend === 1 ? 'atendimento' : 'atendimentos'}`);
    $('relResumo2').innerHTML =
      cartao('A receber', fmtMoeda(aReceber), `${comandasAbertas.length} ${comandasAbertas.length === 1 ? 'comanda aberta' : 'comandas abertas'} · ${contasReceber.length} ${contasReceber.length === 1 ? 'conta' : 'contas'}`, 'pending') +
      cartao('A pagar', fmtMoeda(aPagar), vencidas.length ? `<span class="rel-var ruim">${vencidas.length} ${vencidas.length === 1 ? 'conta vencida' : 'contas vencidas'}</span>` : `${contasPagar.length} ${contasPagar.length === 1 ? 'conta pendente' : 'contas pendentes'}`, 'pending') +
      cartao('Clientes atendidas', String(n.clientes), variacao(n.clientes, a.clientes)) +
      cartao('Descontos concedidos', fmtMoeda(n.descontos), n.atend ? `em ${n.comandas.filter(c => c.descontoAplicado > 0).length} de ${n.atend} comandas` : '');

    $('relMensal').innerHTML = graficoMensal(p.ate);
    ligarTooltip();
    try{ renderLucroServicos(n); }catch(e){ console.warn('Lucro por serviço:', e); }

    // Serviços e produtos vendidos (o desconto da comanda é dividido entre os itens)
    const itens = [];
    n.comandas.forEach(c => {
      const fator = c.subtotal > 0 ? c.valor / c.subtotal : 1;
      (c.itens || []).forEach(i => itens.push({ nome: i.nome, origem: i.origem, valor: (Number(i.preco) || 0) * fator }));
    });
    // Faturamento por categoria de serviço (Meu Negócio › Categorias)
    const categoriaDoItem = (i) => {
      const sv = (servicosData || []).find(s => semAcento(s.nome) === semAcento(i.nome));
      if(sv) return String(sv.categoria || '').trim() || 'Sem categoria';
      return i.origem === 'pacote' ? 'Pacotes' : 'Produtos e outros';
    };
    $('relCategorias').innerHTML = listaComBarras(agrupar(itens, categoriaDoItem, i => i.valor), COR_RECEITA, {
      vazio: 'Nenhuma comanda neste período.',
      detalhe: (i) => `${i.qtd} ${i.qtd === 1 ? 'item' : 'itens'}`,
    });
    $('relServicos').innerHTML = listaComBarras(agrupar(itens, i => i.nome, i => i.valor), COR_RECEITA, {
      vazio: 'Nenhuma comanda neste período.',
      detalhe: (i) => `${i.qtd} ${i.qtd === 1 ? 'vez' : 'vezes'}`,
    });
    $('relFormas').innerHTML = listaComBarras(agrupar(n.receitas, x => x.forma || 'Não informada', x => x.valor), COR_RECEITA, { vazio: 'Nenhuma receita paga neste período.' });
    $('relDespesas').innerHTML = listaComBarras(agrupar(n.despesas, x => x.categoria || 'Outros', x => x.valor), COR_DESPESA, { vazio: 'Nenhuma despesa paga neste período.' });
    $('relClientes').innerHTML = listaComBarras(agrupar(n.comandas, c => c.cliente || 'Sem nome', c => c.valor), COR_RECEITA, {
      vazio: 'Nenhuma comanda neste período.', limite: 5,
      detalhe: (i) => `${i.qtd} ${i.qtd === 1 ? 'comanda' : 'comandas'}`,
    });
  }

  /* ---------- Baixar planilha (Excel .xlsx) ----------
     Mesmo período e mesmas contas da tela; cada relatório numa aba. A biblioteca (SheetJS) só carrega no clique. */
  function carregarSheetJS(){
    if(window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise((ok, erro) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
      s.onload = () => window.XLSX ? ok(window.XLSX) : erro(new Error('biblioteca'));
      s.onerror = () => erro(new Error('rede'));
      document.head.appendChild(s);
    });
  }
  async function baixarRelatorio(){
    const btn = $('btnBaixarRelatorio');
    btn.disabled = true;
    try{
      const XLSX = await carregarSheetJS();
      const p = periodoEscolhido();
      const n = numeros(p.de, p.ate);
      const simb = (typeof simboloMoeda === 'function' ? simboloMoeda() : '€').replace(/"/g, '');
      const FMT = `"${simb}" #,##0.00;-"${simb}" #,##0.00`;
      const periodo = `${isoParaBR(p.de)} a ${isoParaBR(p.ate)}`;
      // monta uma aba: título, período, cabeçalho e linhas; colunas de dinheiro com formato de moeda
      const aba = (titulo, cab, linhas, colsDinheiro, larguras) => {
        const dados = [[titulo], ['Período: ' + periodo], [], cab, ...linhas];
        const ws = XLSX.utils.aoa_to_sheet(dados);
        linhas.forEach((_, r) => colsDinheiro.forEach(c => {
          const cel = ws[XLSX.utils.encode_cell({ r: r + 4, c })];
          if(cel && typeof cel.v === 'number') cel.z = FMT;
        }));
        ws['!cols'] = (larguras || cab.map(() => 18)).map(w => ({ wch: w }));
        return ws;
      };
      const pct = (v, t) => t ? Math.round(v / t * 1000) / 10 : 0;
      const wb = XLSX.utils.book_new();

      // 1. Resumo
      const hoje = iso(new Date());
      const comandasAbertas = (comandasData || []).filter(c => c.status !== 'Inativa' && c.saldo > 0);
      const contasReceber = (contasData || []).filter(c => c.tipo === 'receber' && !c.pago);
      const contasPagar = (contasData || []).filter(c => c.tipo === 'pagar' && !c.pago);
      const movPend = (controleData || []).filter(x => !x.pago);
      const aReceber = soma(comandasAbertas, c => c.saldo) + soma(contasReceber, c => c.valor) + soma(movPend.filter(x => x.tipo === 'receita'), x => x.valor);
      const aPagar = soma(contasPagar, c => c.valor) + soma(movPend.filter(x => x.tipo === 'despesa'), x => x.valor);
      const resumo = aba('Resumo do período', ['Indicador', 'Valor'], [
        ['Faturamento', n.fat], ['Despesas', n.desp], ['Lucro', n.lucro],
        ['Margem de lucro (%)', n.fat ? Math.round(n.lucro / n.fat * 1000) / 10 : 0],
        ['Atendimentos (comandas)', n.atend], ['Ticket médio', n.ticket],
        ['Clientes atendidas', n.clientes], ['Descontos concedidos', n.descontos],
        ['A receber (hoje, de qualquer data)', aReceber], ['A pagar (hoje, de qualquer data)', aPagar],
        ['Contas a pagar vencidas', contasPagar.filter(c => c.vencISO && c.vencISO < hoje).length],
      ], [], [36, 18]);
      [0, 1, 2, 5, 7, 8, 9].forEach(r => { const c = resumo[XLSX.utils.encode_cell({ r: r + 4, c: 1 })]; if(c) c.z = FMT; });
      XLSX.utils.book_append_sheet(wb, resumo, 'Resumo');

      // 2. Receitas x Despesas (6 meses até o fim do período)
      const fim = deISO(p.ate), mensal = [];
      for(let k = 5; k >= 0; k--){
        const ini = new Date(fim.getFullYear(), fim.getMonth() - k, 1), ult = new Date(fim.getFullYear(), fim.getMonth() - k + 1, 0);
        const m = numeros(iso(ini), iso(ult));
        mensal.push([`${MESES_CURTOS[ini.getMonth()]}/${ini.getFullYear()}`, m.fat, m.desp, m.fat - m.desp]);
      }
      const wsM = XLSX.utils.aoa_to_sheet([['Receitas x Despesas'], ['Últimos 6 meses até ' + isoParaBR(p.ate)], [], ['Mês', 'Receitas', 'Despesas', 'Lucro'], ...mensal]);
      mensal.forEach((_, r) => [1, 2, 3].forEach(c => { const cel = wsM[XLSX.utils.encode_cell({ r: r + 4, c })]; if(cel) cel.z = FMT; }));
      wsM['!cols'] = [{ wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 16 }];
      XLSX.utils.book_append_sheet(wb, wsM, 'Receitas x Despesas');

      // itens vendidos (desconto da comanda dividido entre os itens), igual à tela
      const itens = [];
      n.comandas.forEach(c => {
        const fator = c.subtotal > 0 ? c.valor / c.subtotal : 1;
        (c.itens || []).forEach(i => itens.push({ nome: i.nome, origem: i.origem, valor: (Number(i.preco) || 0) * fator }));
      });
      const categoriaDoItem = (i) => {
        const sv = (servicosData || []).find(s => semAcento(s.nome) === semAcento(i.nome));
        if(sv) return String(sv.categoria || '').trim() || 'Sem categoria';
        return i.origem === 'pacote' ? 'Pacotes' : 'Produtos e outros';
      };
      const tabela = (lista, colQtd) => { const t = soma(lista, i => i.valor); return lista.map(i => [i.nome, i.qtd, i.valor, pct(i.valor, t)]); };

      // 3 a 7
      const vendidos = agrupar(itens, i => i.nome, i => i.valor);
      const lucroSv = lucroPorServico(n.comandas);
      XLSX.utils.book_append_sheet(wb, aba('Lucro por serviço', ['Serviço', 'Sessões', 'Faturamento', 'Custos', 'Lucro', 'Lucro por hora'], lucroSv.map(g => [g.nome, g.qtd, g.valor, g.custos, g.lucro, g.porHora === null ? '' : g.porHora]), [2, 3, 4, 5], [40, 10, 16, 16, 16, 16]), 'Lucro por serviço');
      XLSX.utils.book_append_sheet(wb, aba('Serviços e produtos vendidos', ['Serviço ou produto', 'Quantidade', 'Valor', '% do total'], tabela(vendidos), [2], [40, 12, 16, 12]), 'Serviços e produtos');
      XLSX.utils.book_append_sheet(wb, aba('Faturamento por categoria', ['Categoria', 'Itens', 'Valor', '% do total'], tabela(agrupar(itens, categoriaDoItem, i => i.valor)), [2], [30, 10, 16, 12]), 'Por categoria');
      XLSX.utils.book_append_sheet(wb, aba('Recebimentos por forma de pagamento', ['Forma de pagamento', 'Lançamentos', 'Valor', '% do total'], tabela(agrupar(n.receitas, x => x.forma || 'Não informada', x => x.valor)), [2], [28, 13, 16, 12]), 'Formas de pagamento');
      XLSX.utils.book_append_sheet(wb, aba('Despesas por categoria', ['Categoria', 'Lançamentos', 'Valor', '% do total'], tabela(agrupar(n.despesas, x => x.categoria || 'Outros', x => x.valor)), [2], [28, 13, 16, 12]), 'Despesas');
      XLSX.utils.book_append_sheet(wb, aba('Clientes que mais compraram', ['Cliente', 'Comandas', 'Valor', '% do total'], tabela(agrupar(n.comandas, c => c.cliente || 'Sem nome', c => c.valor)), [2], [32, 11, 16, 12]), 'Clientes');

      XLSX.writeFile(wb, `relatorio-financeiro-${p.de}-a-${p.ate}.xlsx`);
      showToast('Planilha do relatório baixada!');
    }catch(e){
      showToast('Não foi possível gerar a planilha. Verifique a internet e tente de novo.');
    }finally{ btn.disabled = false; }
  }
  $('btnBaixarRelatorio').addEventListener('click', baixarRelatorio);

  /* ---------- Ligações ---------- */
  function trocarPeriodo(){
    const pers = $('relPeriodo').value === 'personalizado';
    painel.querySelectorAll('.rel-datas').forEach(el => { el.style.display = pers ? '' : 'none'; });
    if(pers && !$('relDe').value){
      const h = new Date();
      $('relDe').value = iso(new Date(h.getFullYear(), h.getMonth(), 1));
      $('relAte').value = iso(h);
    }
    renderRelatorio();
  }
  $('relPeriodo').addEventListener('change', trocarPeriodo);
  $('relDe').addEventListener('change', renderRelatorio);
  $('relAte').addEventListener('change', renderRelatorio);

  // Sempre que o Financeiro se redesenha (troca de aba, pagamento, nova conta...), o relatório acompanha
  const renderFinanceiroOriginal = renderFinanceiro;
  renderFinanceiro = function(){ renderFinanceiroOriginal.apply(this, arguments); renderRelatorio(); };

  trocarPeriodo();
})();
