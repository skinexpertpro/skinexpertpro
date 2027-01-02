/* Skin Expert Pro — Custo e lucro por serviço.
   - Financeiro › Custo da sua hora: custos fixos do mês ÷ horas de atendimento = custo de cada hora de cabine.
   - Contas usadas no cadastro do serviço (Meu Negócio) e no relatório "Lucro por serviço".
   Precisa vir depois do financeiro.js (usa lerConfig, salvarConfig, fmtMoeda, controleData, listaFormas). */

  var custoHoraCfg = { modo: 'manual', itens: [], horas: 80 };

  async function carregarCustoHora(){
    try{
      const c = await lerConfig('custo_hora');
      if(c && typeof c === 'object'){
        custoHoraCfg = {
          modo: c.modo === 'despesas' ? 'despesas' : 'manual',
          itens: Array.isArray(c.itens) ? c.itens.filter(i => i && i.nome).map(i => ({ nome: String(i.nome), valor: Number(i.valor) || 0 })) : [],
          horas: Number(c.horas) > 0 ? Number(c.horas) : 80,
        };
      }
    }catch(e){}
    renderCustoHora();
  }

  // Média mensal das despesas pagas nos 3 meses completos anteriores ao mês atual.
  function mediaDespesasMensal(){
    const hoje = new Date();
    const ini = new Date(hoje.getFullYear(), hoje.getMonth() - 3, 1), fim = new Date(hoje.getFullYear(), hoje.getMonth(), 0);
    const de = dateKey(ini), ate = dateKey(fim);
    const lista = (typeof controleData !== 'undefined' ? controleData : []).filter(x => x.pago && x.tipo === 'despesa' && x.dataISO >= de && x.dataISO <= ate);
    return lista.reduce((s, x) => s + (Number(x.valor) || 0), 0) / 3;
  }

  function custoHoraAtual(){
    const fixos = custoHoraCfg.modo === 'despesas'
      ? mediaDespesasMensal()
      : custoHoraCfg.itens.reduce((s, i) => s + (Number(i.valor) || 0), 0);
    const horas = Number(custoHoraCfg.horas) > 0 ? Number(custoHoraCfg.horas) : 0;
    return { fixos, horas, valor: horas ? fixos / horas : 0 };
  }

  /* Taxas das formas de pagamento (Formas de Pagamento) */
  function taxaDaForma(nome){
    const f = (typeof listaFormas === 'function' ? listaFormas() : []).find(x => x.nome === nome);
    return f && Number(f.taxa) > 0 ? Number(f.taxa) : 0;
  }
  // Taxa média: pesada pelo que entrou em cada forma nos últimos 90 dias; sem recebimentos, a média das formas ativas.
  function taxaMediaPagamentos(){
    const limite = dateKey(new Date(Date.now() - 90 * 86400000));
    const rec = (typeof controleData !== 'undefined' ? controleData : []).filter(x => x.pago && x.tipo === 'receita' && x.dataISO >= limite);
    const total = rec.reduce((s, x) => s + (Number(x.valor) || 0), 0);
    if(total > 0) return rec.reduce((s, x) => s + (Number(x.valor) || 0) * taxaDaForma(x.forma), 0) / total;
    const ativas = (typeof listaFormas === 'function' ? listaFormas() : []).filter(f => f.ativa);
    return ativas.length ? ativas.reduce((s, f) => s + (Number(f.taxa) || 0), 0) / ativas.length : 0;
  }

  // Lucro de uma sessão: preço − material − (custo da hora × duração) − taxa de pagamento.
  function calcularLucroServico(preco, duracaoMin, material, taxaPct){
    preco = Number(preco) || 0;
    const tempo = custoHoraAtual().valor * (Number(duracaoMin) || 0) / 60;
    const taxa = preco * (taxaPct == null ? taxaMediaPagamentos() : taxaPct) / 100;
    const mat = Number(material) || 0;
    const lucro = preco - mat - tempo - taxa;
    return { preco, material: mat, tempo, taxa, lucro, margem: preco > 0 ? lucro / preco * 100 : null };
  }
  function nivelMargem(m){
    if(m === null) return { classe: 'neutra', texto: 'cortesia' };
    if(m >= 60) return { classe: 'boa', texto: 'boa' };
    if(m >= 30) return { classe: 'media', texto: 'média' };
    return { classe: 'baixa', texto: 'baixa' };
  }

  /* ---------- Tela: Financeiro › Custo da sua hora ---------- */
  function renderCustoHora(){
    const painel = document.getElementById('finpanel-custos');
    if(!painel) return;
    const cfg = custoHoraCfg, ch = custoHoraAtual();
    const manual = cfg.modo !== 'despesas';
    document.querySelectorAll('#chModo button').forEach(b => {
      const ativo = b.dataset.modo === cfg.modo;
      b.classList.toggle('ativo', ativo); b.setAttribute('aria-pressed', ativo ? 'true' : 'false');
    });
    document.getElementById('chManual').hidden = !manual;
    document.getElementById('chDespesas').hidden = manual;
    const lista = document.getElementById('chItens');
    lista.innerHTML = cfg.itens.length ? '' : '<div class="ch-vazio">Nenhum custo ainda. Adicione o aluguel da sala, luz, internet, sistema, contabilista…</div>';
    cfg.itens.forEach((it, i) => {
      const row = document.createElement('div');
      row.className = 'ch-item';
      row.innerHTML = `<span class="ch-item-nome">${escHTML(it.nome)}</span><span class="ch-item-val">${fmtMoeda(it.valor)}</span><button type="button" aria-label="Remover ${escHTML(it.nome)}">&times;</button>`;
      row.querySelector('button').addEventListener('click', () => {
        cfg.itens.splice(i, 1);
        salvarCustoHora();
      });
      lista.appendChild(row);
    });
    document.getElementById('chTotalItens').textContent = fmtMoeda(cfg.itens.reduce((s, i) => s + i.valor, 0));
    document.getElementById('chMediaDespesas').textContent = fmtMoeda(mediaDespesasMensal());
    const inpH = document.getElementById('chHoras');
    if(document.activeElement !== inpH) inpH.value = String(cfg.horas).replace('.', ',');
    document.getElementById('chValor').textContent = fmtMoeda(ch.valor);
    document.getElementById('chConta').textContent = `${fmtMoeda(ch.fixos)} ÷ ${String(Math.round(ch.horas * 10) / 10).replace('.', ',')} h`;
    const taxas = (typeof listaFormas === 'function' ? listaFormas() : []).filter(f => f.ativa);
    document.getElementById('chTaxas').innerHTML = taxas.map(f => `<div class="ch-taxa"><span>${escHTML(f.nome)}</span><b>${String(Number(f.taxa) || 0).replace('.', ',')}%</b></div>`).join('') || '<div class="ch-vazio">Nenhuma forma ativa.</div>';
  }

  async function salvarCustoHora(){
    renderCustoHora();
    if(typeof modoDemonstracao !== 'undefined' && modoDemonstracao) return;
    await salvarConfig('custo_hora', custoHoraCfg);
  }

  (function ligarCustoHora(){
    if(!document.getElementById('finpanel-custos')) return;
    document.getElementById('chModo').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if(!b || b.dataset.modo === custoHoraCfg.modo) return;
      custoHoraCfg.modo = b.dataset.modo;
      salvarCustoHora();
    });
    const addCusto = () => {
      const nome = document.getElementById('chNovoNome').value.trim();
      const valor = lerValor(document.getElementById('chNovoValor').value);
      if(!nome){ showToast('Informe o nome do custo.'); return; }
      if(!(valor > 0)){ showToast('Informe o valor do mês.'); return; }
      custoHoraCfg.itens.push({ nome, valor });
      document.getElementById('chNovoNome').value = '';
      document.getElementById('chNovoValor').value = '';
      salvarCustoHora();
      document.getElementById('chNovoNome').focus();
    };
    document.getElementById('chBtnAdd').addEventListener('click', addCusto);
    ['chNovoNome', 'chNovoValor'].forEach(id => document.getElementById(id).addEventListener('keydown', (e) => { if(e.key === 'Enter'){ e.preventDefault(); addCusto(); } }));
    const inpH = document.getElementById('chHoras');
    inpH.addEventListener('change', () => {
      const h = lerValor(inpH.value);
      if(!(h > 0)){ showToast('Informe as horas de atendimento do mês.'); inpH.value = String(custoHoraCfg.horas).replace('.', ','); return; }
      custoHoraCfg.horas = h;
      salvarCustoHora();
    });
    renderCustoHora();
  })();
