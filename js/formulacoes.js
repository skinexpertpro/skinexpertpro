/* Skin Expert Pro — Formulações Cosméticas: dicionário de ativos e busca guiada.
   Arquivo 12 de 17: a ordem dos arquivos no index.html importa. */

  /* ================= FORMULAÇÕES COSMÉTICAS MODULE ================= */
  /* INCI_GRUPOS_CENTELLA: em js/dados.js */
  /* ativosData: em js/dados.js */
  /* ===== Dicionário de ativos: conteúdo revisado (lotes) ===== */
  /* ATIVOS_REVISADOS: em js/dados.js */
  ativosData.forEach(a => { if(ATIVOS_REVISADOS[a.id]) Object.assign(a, ATIVOS_REVISADOS[a.id]); });
  /* ===== fim lotes ===== */

  function classeTagsHTML(classes){
    return classes.map(c => `<span class="category-chip">${c}</span>`).join(' ');
  }

  /* ---------- Assistente de Busca Guiada (fábrica reutilizável) ---------- */
  const classesDisponiveis = ['Antiacneicos', 'Antiglicantes', 'Anti-inflamatórios', 'Antimicrobianos', 'Antioxidantes', 'Antipoluição', 'Antipruriginosos', 'Calmantes', 'Cicatrizantes', 'Clareadores', 'Conservantes', 'Despigmentantes', 'Detoxificantes', 'Emolientes', 'Enzimáticos', 'Esfoliantes', 'Filmógenos', 'Firmadores', 'Fotoprotetores', 'Fragrâncias', 'Oclusivos', 'Peptídeos', 'Prebióticos', 'Probióticos', 'Quelantes', 'Queratolíticos', 'Regeneradores', 'Reparadores de barreira', 'Retinoides', 'Seborreguladores', 'Tensoativos', 'Tensores', 'Umectantes', 'Vasoprotetores'];
  const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  let renderAll;

  function letraInicial(nome){
    return nome.charAt(0).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  }

  function createAtivosBrowser(cfg){
    const classesContainer = cfg.classesContainer ? document.getElementById(cfg.classesContainer) : null;
    const temAssistente = !!(cfg.toggleBtn && document.getElementById(cfg.toggleBtn));

    if(classesContainer){
      classesDisponiveis.forEach(c => {
        const chip = document.createElement('div');
        chip.className = 'chip';
        chip.dataset.classe = c;
        chip.textContent = c;
        chip.addEventListener('click', () => { chip.classList.toggle('selected'); render(); });
        classesContainer.appendChild(chip);
      });
    }

    if(temAssistente){
      document.getElementById(cfg.toggleBtn).addEventListener('click', () => {
        const panel = document.getElementById(cfg.panel);
        panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      });

      [cfg.gestante, cfg.vegano, cfg.organico].forEach(id => {
        document.getElementById(id).addEventListener('change', render);
      });
      document.getElementById(cfg.periodo).addEventListener('change', render);

      document.getElementById(cfg.limpar).addEventListener('click', () => {
        document.getElementById(cfg.gestante).checked = false;
        document.getElementById(cfg.vegano).checked = false;
        document.getElementById(cfg.organico).checked = false;
        document.getElementById(cfg.periodo).value = '';
        classesContainer.querySelectorAll('.chip').forEach(c => c.classList.remove('selected'));
        render();
        showToast('Filtros limpos');
      });
      document.getElementById(cfg.aplicar).addEventListener('click', () => {
        render();
        document.getElementById(cfg.panel).style.display = 'none';
        showToast('Filtros aplicados!');
      });
    }

    let viewMode = 'todos';
    // Letra exibida no dicionário: mostra um grupo por vez para a página não ficar enorme.
    // null = escolhe automaticamente a primeira letra com ativos; 'TODAS' = lista completa.
    let letraSelecionada = null;
    document.querySelectorAll(cfg.tabSelector).forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll(cfg.tabSelector).forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        viewMode = tab.dataset[cfg.tabDataKey];
        render();
      });
    });

    // Botão "Favoritos": mostra só os ativos com estrela (liga e desliga)
    const btnFav = cfg.favBtn && document.getElementById(cfg.favBtn);
    if(btnFav) btnFav.addEventListener('click', () => {
      viewMode = viewMode === 'favoritos' ? 'todos' : 'favoritos';
      btnFav.classList.toggle('active', viewMode === 'favoritos');
      btnFav.setAttribute('aria-pressed', String(viewMode === 'favoritos'));
      render();
    });

    function render(){
      const term = document.getElementById(cfg.search).value.trim().toLowerCase();
      const gestante = temAssistente && document.getElementById(cfg.gestante).checked;
      const vegano = temAssistente && document.getElementById(cfg.vegano).checked;
      const organico = temAssistente && document.getElementById(cfg.organico).checked;
      const periodo = temAssistente ? document.getElementById(cfg.periodo).value : '';
      const classesAtivas = classesContainer ? Array.from(classesContainer.querySelectorAll('.chip.selected')).map(c => c.dataset.classe) : [];

      const container = document.getElementById(cfg.cardsContainer);
      const azNavEl = document.getElementById(cfg.azNav);
      container.innerHTML = '';

      let filtered = ativosData.filter(a => {
        if(term && !a.nome.toLowerCase().includes(term)) return false;
        if(gestante && nivelGestantes(a) === 'nao') return false; // "sem estudos" aparece, com aviso
        if(vegano && !a.vegano) return false;
        if(organico && !a.organico) return false;
        if(periodo && a.periodo !== periodo && a.periodo !== 'Ambos') return false;
        if(classesAtivas.length > 0 && !classesAtivas.some(c => a.classe.includes(c))) return false;
        if(viewMode === 'favoritos' && !a.favorito) return false;
        return true;
      });

      if(filtered.length === 0){
        container.innerHTML = viewMode === 'favoritos' && !ativosData.some(a => a.favorito)
          ? '<div class="registro-card empty-state">Você ainda não tem ativos favoritos. Toque na estrelinha de um ativo para guardá-lo aqui.</div>'
          : '<div class="registro-card empty-state">Nenhum ativo encontrado com esses critérios.</div>';
        azNavEl.innerHTML = '';
        return;
      }

      filtered.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      const grupos = {};
      filtered.forEach(a => {
        const letra = letraInicial(a.nome);
        if(!grupos[letra]) grupos[letra] = [];
        grupos[letra].push(a);
      });

      const letrasComAtivos = Object.keys(grupos).sort((a, b) => a.localeCompare(b, 'pt-BR'));
      const buscando = !!term;
      // Se a letra escolhida ficou sem resultados (por causa de filtros), vai para a primeira disponível.
      if(!buscando && letraSelecionada !== 'TODAS' && !grupos[letraSelecionada]) letraSelecionada = letrasComAtivos[0];
      const letrasVisiveis = (buscando || viewMode === 'favoritos' || letraSelecionada === 'TODAS') ? letrasComAtivos : [letraSelecionada];

      azNavEl.innerHTML = alfabeto.map(letra => {
        const temAtivo = !!grupos[letra];
        const ativa = !buscando && letraSelecionada === letra;
        return `<button type="button" class="az-nav-letter ${temAtivo ? '' : 'disabled'} ${ativa ? 'active' : ''}" data-letra="${letra}" ${temAtivo ? '' : 'disabled'} aria-pressed="${ativa}" title="${temAtivo ? grupos[letra].length + ' ativo(s) com a letra ' + letra : 'Nenhum ativo com a letra ' + letra}">${letra}</button>`;
      }).join('') + `<button type="button" class="az-nav-letter todas ${!buscando && letraSelecionada === 'TODAS' ? 'active' : ''}" data-letra="TODAS" aria-pressed="${!buscando && letraSelecionada === 'TODAS'}">Todas</button>`;
      azNavEl.querySelectorAll('.az-nav-letter:not(.disabled)').forEach(btn => {
        btn.addEventListener('click', () => {
          letraSelecionada = btn.dataset.letra;
          const busca = document.getElementById(cfg.search);
          if(busca.value){ busca.value = ''; }
          render();
        });
      });

      if(buscando){
        const info = document.createElement('div');
        info.className = 'ativo-busca-info';
        info.textContent = `${filtered.length} ativo(s) encontrado(s) para "${document.getElementById(cfg.search).value.trim()}" em todas as letras`;
        container.appendChild(info);
      }

      letrasVisiveis.forEach(letra => {
        const grupoDiv = document.createElement('div');
        grupoDiv.className = 'ativo-letter-group';
        grupoDiv.id = cfg.cardsContainer + '-' + letra;
        grupoDiv.innerHTML = `<div class="ativo-letter-heading">Ativos com letra ${letra} (${grupos[letra].length})</div>`;

        const grid = document.createElement('div');
        grid.className = 'ativo-card-grid';

        grupos[letra].forEach(a => {
          const realIdx = ativosData.indexOf(a);
          const card = document.createElement('div');
          card.className = 'ativo-card';
          card.innerHTML = `
            <div class="ativo-card-head">
              <div class="ativo-card-name">${a.nome}</div>
              <button class="fav-star-btn ${a.favorito ? 'active' : ''}" title="Favoritar">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="${a.favorito ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              </button>
            </div>
            <div class="ativo-card-desc">${a.mecanismo}</div>
            <div class="ativo-card-footer">
              <div class="ativo-classe-tags">${classeTagsHTML(a.classe.slice(0,1))}</div>
              <button class="ativo-card-ler-mais">Ler mais ›</button>
            </div>
          `;
          card.querySelector('.ativo-card-ler-mais').addEventListener('click', () => openAtivoDetail(realIdx));
          card.querySelector('.fav-star-btn').addEventListener('click', () => {
            a.favorito = !a.favorito;
            renderAll();
            salvarConfig('ativos_anotacoes', anotacoesAtivosParaSalvar());
          });
          grid.appendChild(card);
        });

        grupoDiv.appendChild(grid);
        container.appendChild(grupoDiv);
      });
    }

    return render;
  }

  const renderAtivosFormulacoes = createAtivosBrowser({
    search:'ativosSearch', cardsContainer:'ativosCardsContainer', azNav:'azNav', classesContainer:'assistClasses', toggleBtn:'btnToggleAssistente',
    panel:'assistentePanel', gestante:'assistGestante', vegano:'assistVegano', organico:'assistOrganico', periodo:'assistPeriodo',
    limpar:'btnLimparFiltros', aplicar:'btnAplicarFiltros', tabSelector:'#catalogo-subpanel-ativos .fin-tab[data-ativoview]',
    tabDataKey:'ativoview', favBtn:'btnAtivosFavoritos'
  });

  renderAll = () => { renderAtivosFormulacoes(); };
  renderAll();

  /* ---------- Carrega Dicionário de Ativos do Supabase (com fallback ao mock) ---------- */
  async function loadAtivosFromSupabase(){
    try{
      const { data: userData } = await supabaseClient.auth.getUser();
      if(!userData || !userData.user) return; // não logado: mantém o mock local

      const { data, error } = await supabaseClient.from('ativos').select('*');
      if(error || !data || data.length === 0) return; // erro ou tabela vazia: mantém o mock

      ativosData = data.map(a => ({
        id: a.id,
        nome: a.nome,
        classe: a.classe || [],
        mecanismo: a.mecanismo,
        ph: a.ph,
        incompatibilidade: a.incompatibilidade,
        dosagem: a.dosagem,
        fonte: a.fonte,
        periodo: a.periodo,
        vegano: !!a.vegano,
        organico: !!a.organico,
        gestantes: !!a.gestantes,
        gestantesNivel: a.gestantes_nivel || (a.gestantes ? 'sim' : 'nao'), // sim | sem_estudos | nao
        favorito: !!a.favorito,
        anotacao: a.anotacao || '',
        inci: a.inci || '',
        inciNota: a.inci_nota || '',
        compostos: Array.isArray(a.compostos) ? a.compostos : [],
        veganoTexto: a.vegano_texto || '',
        organicoTexto: a.organico_texto || '',
        gestantesTexto: a.gestantes_texto || '',
        nota: a.nota || '',
        inciGrupos: Array.isArray(a.inci_grupos) ? a.inci_grupos : [],
        buscaInci: a.busca_inci !== false,
        // fração máxima da lista de ingredientes em que o INCI conta (ex.: 0.25 = só no primeiro quarto)
        buscaInciPosicaoMax: (a.busca_inci_posicao_max != null && Number(a.busca_inci_posicao_max) > 0) ? Number(a.busca_inci_posicao_max) : null,
      }));

      renderAll();
    } catch(e){
      // qualquer falha de rede/consulta: segue com o mock local, sem travar o app
    }
  }
  // (loadAtivosFromSupabase roda no enterApp, depois do login — aqui só duplicava o carregamento)

  document.getElementById('ativosSearch').addEventListener('input', renderAtivosFormulacoes);

  /* ---------- Assistente de Busca Guiada por Ativos (Plano de SkinCare) ----------
     Abre numa janela, em 4 passos: cliente e queixas → classes → ativos (até 3 por classe) → revisão.
     As queixas vêm da avaliação e do objetivo; a profissional ajusta. */
  const skcAtivosDesejados = new Set();   // todos os ativos escolhidos (usado pelos Produtos Encontrados)
  const skcSelPorClasse = new Map();      // classe -> [ids de ativos], até 3 por classe
  const SKC_POR_CLASSE = 3;
  const SKC_QUEIXAS = [
    { id:'acne', nome:'Acne', classes:['Antiacneicos','Seborreguladores'],
      termos:['acne','acneica','cravo','cravos','espinha','espinhas','comedao','comedoes','foliculite'] },
    { id:'oleosidade', nome:'Oleosidade', classes:['Seborreguladores','Queratolíticos'], termos:['oleosidade','oleosa','oleoso','brilho excessivo'] },
    { id:'poros', nome:'Poros dilatados', classes:['Queratolíticos','Esfoliantes'], termos:['poro','poros','textura irregular'] },
    { id:'manchas', nome:'Manchas', classes:['Despigmentantes','Antioxidantes'],
      prior:['niacinamida','vitamina-c','alfa-arbutina'], apoio:['vitamina-e'],
      termos:['mancha','manchas','hiperpigmentacao','melanose','tom desigual','uniformizar o tom'] },
    { id:'melasma', nome:'Melasma', classes:['Despigmentantes','Antioxidantes'], termos:['melasma'],
      prior:['acido-tranexamico','acido-azelaico','niacinamida','alfa-arbutina'], apoio:['vitamina-c','acido-kojico'],
      nota:'Melasma: evitar ácidos fortes e irritação, porque podem piorar a mancha.' },
    { id:'hpi', nome:'Hiperpigmentação pós-inflamatória', classes:['Despigmentantes','Anti-inflamatórios'], termos:['pos-acne','pos acne','marca de acne','marcas de acne','pos-inflamatoria'],
      prior:['acido-azelaico','niacinamida','n-acetil-d-glucosamina','alfa-arbutina'], apoio:['extrato-alcacuz','acido-tranexamico'],
      nota:'Pós-inflamatória: tratar junto a inflamação (acne). Em fototipos altos, prefira Ácido Mandélico ao Glicólico.' },
    { id:'manchas-sol', nome:'Lentigos solares', classes:['Despigmentantes','Antioxidantes'], termos:['lentigo','lentigos','mancha solar','manchas solares','manchas de sol'],
      prior:['vitamina-c','acido-glicolico','alfa-arbutina'], apoio:['acido-ferulico','vitamina-e','acido-kojico'],
      nota:'Lentigos solares: renovação mais intensa pode entrar, sempre com protetor solar.' },
    { id:'efelides', nome:'Efélides (sardas)', classes:['Despigmentantes','Antioxidantes'], termos:['efelide','efelides','sarda','sardas'],
      prior:['niacinamida','vitamina-c'], apoio:['alfa-arbutina'],
      nota:'Efélides: são genéticas, o foco é o protetor solar. Os despigmentantes só suavizam.' },
    { id:'sensibilidade', nome:'Sensibilidade', classes:['Calmantes','Reparadores de barreira'],
      termos:['sensivel','sensibilizada','sensibilidade','vermelhidao','irritacao','irritada','reativa'] },
    { id:'rosacea', nome:'Rosácea', classes:['Calmantes','Vasoprotetores'], termos:['rosacea','couperose'] },
    { id:'desidratacao', nome:'Desidratação', classes:['Umectantes','Reparadores de barreira'],
      termos:['desidratada','desidratacao','ressecamento','ressecada','pele seca','hidratacao','hidratar'] },
    { id:'rugas', nome:'Rugas e linhas', classes:['Retinoides','Antioxidantes'],
      termos:['ruga','rugas','linha fina','linhas finas','linhas de expressao','envelhecimento','anti-idade','antiidade','pele madura','rejuvenescimento'] },
    { id:'flacidez', nome:'Flacidez', classes:['Firmadores','Peptídeos'], termos:['flacidez','firmeza','colageno','elasticidade','sustentacao'] },
    { id:'olheiras', nome:'Olheiras', classes:['Vasoprotetores','Despigmentantes'], termos:['olheira','olheiras'] },
    { id:'olheiras-vasc', nome:'Olheiras vasculares', classes:['Vasoprotetores','Antioxidantes'], termos:[] },
    { id:'olheiras-pigm', nome:'Olheiras pigmentares', classes:['Despigmentantes','Vasoprotetores'], termos:[] },
    { id:'olheiras-edem', nome:'Olheiras com bolsas', classes:['Vasoprotetores','Firmadores'], termos:['bolsa','bolsas'] },
    { id:'olheiras-estr', nome:'Olheiras estruturais', classes:['Firmadores','Umectantes'], termos:[] },
  ];
  const SKC_DETALHE_MANCHA = { 'Melasma':'melasma', 'Hiperpigmentação Pós-Inflamatória':'hpi', 'Efélides':'efelides', 'Lentigos Solares':'manchas-sol' };
  const SKC_DETALHE_OLHEIRA = { vascular:'olheiras-vasc', pigmentar:'olheiras-pigm', bolsa:'olheiras-edem', estrutural:'olheiras-estr' };
  const skcQueixas = new Set();
  const skcRotuloQueixa = {};            // rótulo com detalhe da avaliação (ex.: "Acne grau III")
  const skcClassesOff = new Set(), skcClassesExtra = new Set();
  let skcVerQueixas = false, skcVerOutrasClasses = false, skcQueixasEditadas = false, skcAutoSelPara = null;
  let skcPasso = 1;
  const skcQueixaPorId = id => SKC_QUEIXAS.find(q => q.id === id);
  const skcNomeQueixa = id => skcRotuloQueixa[id] || (skcQueixaPorId(id) || {}).nome || id;

  function skcSyncAtivos(){
    skcAtivosDesejados.clear();
    skcClassesMarcadas().forEach(c => (skcSelPorClasse.get(c) || []).forEach(id => skcAtivosDesejados.add(id)));
  }
  function skcModalAberto(){ return !document.getElementById('skcModal').hidden; }
  function skcAtualizarBotaoAssistente(){
    skcSyncAtivos();
    const n = skcAtivosDesejados.size;
    const btn = document.getElementById('skcBtnToggleAssistente');
    btn.querySelector('span').textContent = n ? 'Editar a busca' : 'Abrir o assistente';
    const sub = document.getElementById('skcAssistenteSub');
    const nomes = [...skcAtivosDesejados].map(id => ativosData.find(a => a.id === id)).filter(Boolean).map(a => nomeCurtoAtivo(a));
    sub.textContent = n ? `${n} ${n === 1 ? 'ativo escolhido' : 'ativos escolhidos'}: ${nomes.join(', ')}.` : 'Opcional. Abre uma janela que guia a escolha de classes e ativos, passo a passo.';
  }

  function skcAbrirAssistente(passo){
    skcPasso = passo || 1;
    skcAutoSelecionar();
    document.getElementById('skcModal').hidden = false;
    document.body.classList.add('skc-modal-aberto');
    renderSkcAtivosDesejadosChips();
    setTimeout(() => { const b = document.getElementById('skcModalFechar'); if(b) b.focus(); }, 30);
  }
  function skcFecharAssistente(){
    document.getElementById('skcModal').hidden = true;
    document.body.classList.remove('skc-modal-aberto');
    skcAtualizarBotaoAssistente();
    renderSkcProdutosEncontrados();
    document.getElementById('skcBtnToggleAssistente').focus();
  }
  document.getElementById('skcBtnToggleAssistente').addEventListener('click', () => skcAbrirAssistente(skcAtivosDesejados.size ? 4 : 1));
  document.getElementById('skcModalFechar').addEventListener('click', skcFecharAssistente);
  document.getElementById('skcModal').addEventListener('click', e => { if(e.target.id === 'skcModal') skcFecharAssistente(); });
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && skcModalAberto()) skcFecharAssistente(); });
  document.getElementById('skcBtnVoltar').addEventListener('click', () => { skcPasso = Math.max(1, skcPasso - 1); renderSkcAtivosDesejadosChips(); });
  document.getElementById('skcBtnProximo').addEventListener('click', () => {
    if(skcPasso < 4){ skcPasso++; renderSkcAtivosDesejadosChips(); }
    else skcFecharAssistente();
  });

  // Queixas que já se sabem da cliente: avaliação (com o detalhe: grau, tipo de mancha, tipo de olheira),
  // tipo de pele e o objetivo escrito. Atualiza sozinho até a profissional mexer nas queixas.
  function skcQueixasDoTexto(texto){
    const t = prepararParaBusca(texto || '');
    return SKC_QUEIXAS.filter(q => q.termos.some(termo => t.includes(prepararParaBusca(termo)))).map(q => q.id);
  }
  function skcPreencherQueixas(pid, av){
    if(skcQueixasEditadas) return;
    const achadas = [];
    const por = (id, rotulo) => { if(!achadas.includes(id)) achadas.push(id); if(rotulo) skcRotuloQueixa[id] = rotulo; };
    const det = av.detalhes || {};
    (av.condicoes || []).forEach(c => {
      if(/^Acne/.test(c)) por('acne', c);
      else if(c === 'Rosácea') por('rosacea', det.rosacea ? 'Rosácea ' + det.rosacea.toLowerCase() : '');
      else if(c === 'Manchas'){
        const tipos = (det.manchas || []).map(t => SKC_DETALHE_MANCHA[t]).filter(Boolean);
        if(tipos.length) tipos.forEach(id => por(id)); else por('manchas');
      }
      else if(c === 'Olheiras'){ const id = SKC_DETALHE_OLHEIRA[det.olheiras]; por(id || 'olheiras'); }
    });
    skcQueixasDoTexto((document.getElementById('skincareObjetivo') || {}).value).forEach(id => por(id));
    if(/sens[ií]vel/i.test(av.tipoPele || '')) por('sensibilidade');
    if(/oleosa/i.test(av.tipoPele || '')) por('oleosidade');
    if(/desidrat/i.test(av.hidratacao || '')) por('desidratacao');
    const antes = [...skcQueixas].join(',');
    skcQueixas.clear();
    achadas.forEach(id => skcQueixas.add(id));
    skcTirarGenericas();
    [...skcQueixas].slice(4).forEach(id => skcQueixas.delete(id));
    if(antes !== [...skcQueixas].join(',')){
      skcSelPorClasse.clear(); skcAutoSelPara = null;
    }
  }

  // Não repete a queixa genérica quando já há a detalhada (ex.: "Manchas" + "Melasma")
  function skcTirarGenericas(){
    if(['melasma', 'hpi', 'manchas-sol', 'efelides'].some(id => skcQueixas.has(id))) skcQueixas.delete('manchas');
    if(['olheiras-vasc', 'olheiras-pigm', 'olheiras-edem', 'olheiras-estr'].some(id => skcQueixas.has(id))) skcQueixas.delete('olheiras');
  }

  function skcClassesSugeridas(){
    const prim = new Map(), sec = new Map();
    const curto = id => skcNomeQueixa(id).split(/[ (:]/)[0];
    skcQueixas.forEach(id => {
      const q = skcQueixaPorId(id); if(!q) return;
      const [c1, c2] = q.classes;
      if(c1) prim.set(c1, [...new Set((prim.get(c1) || []).concat(curto(id)))]);
      if(c2) sec.set(c2, [...new Set((sec.get(c2) || []).concat(curto(id)))]);
    });
    sec.forEach((v, c) => { if(prim.has(c)){ prim.set(c, [...new Set(prim.get(c).concat(v))]); sec.delete(c); } });
    return { prim, sec };
  }
  function skcClassesMarcadas(){
    const { prim } = skcClassesSugeridas();
    const lista = [...prim.keys()].filter(c => !skcClassesOff.has(c));
    skcClassesExtra.forEach(c => { if(!lista.includes(c)) lista.push(c); });
    return lista.filter(c => ativosData.some(a => (a.classe || []).includes(c)));
  }

  // Quantos produtos do Catálogo (vendidos no país da cliente) têm cada ativo
  let skcProdPorAtivoCache = { ref: null, mapa: new Map() };
  function skcProdutosComAtivo(a){
    if(skcProdPorAtivoCache.ref !== ativosData){ skcProdPorAtivoCache = { ref: ativosData, mapa: new Map() }; }
    if(!skcProdPorAtivoCache.mapa.has(a.id)) skcProdPorAtivoCache.mapa.set(a.id, produtosQueContemAtivo(a));
    const noBrasil = skcClienteNoBrasil();
    return skcProdPorAtivoCache.mapa.get(a.id).filter(p => noBrasil ? !p.apenasEuropa : !p.apenasBrasil);
  }
  function skcClienteNoBrasil(){
    const pais = String((currentPatient && currentPatient.pais) || '').trim();
    return pais ? /brasil|brazil/i.test(pais) : moedaAnamnesePaciente() === 'BRL';
  }
  function skcClienteHomem(){ return /^m(asc)?/i.test(String((currentPatient && currentPatient.gender) || '').trim()); }

  // Compatibilidade do ATIVO com a cliente (a dos produtos fica em compatibilidadeComCliente)
  function skcCompatAtivo(a){
    const perf = perfilDaClienteAtual();
    const gest = document.getElementById('skcAssistGestante').checked || !!(perf && (perf.gestante || perf.lactante));
    const nivel = nivelGestantes(a);
    if(gest && nivel === 'nao') return { nivel:'evitar', ordem:3, texto:'Contraindicado na gestação/lactação' };
    if(gest && nivel === 'sem_estudos') return { nivel:'atencao', ordem:1, texto:'Sem estudos na gestação' };
    if(perf && (perf.sensivel || perf.rosacea) && ATIVOS_IRRITANTES.includes(a.id))
      return { nivel:'atencao', ordem:1, texto: perf.rosacea ? 'Usar com atenção na rosácea' : 'Usar com atenção na pele sensível' };
    return { nivel:'ok', ordem:0, texto:'Combina com a cliente' };
  }

  // Todos os ativos de uma classe, dos que mais combinam com a cliente para os que menos
  // Ativos indicados por tipo de queixa (tabela revisada pela Bruna): prioritários primeiro, depois os de apoio
  function skcPrioMapa(){
    const m = new Map();
    skcQueixas.forEach(qid => {
      const q = skcQueixaPorId(qid); if(!q) return;
      const curto = skcNomeQueixa(qid).split(' (')[0];
      (q.prior || []).forEach((id, i) => { const b = 30 - i; const v = m.get(id); if(!v || v.bonus < b) m.set(id, { bonus: b, prior: true, queixa: curto }); });
      (q.apoio || []).forEach(id => { if(!m.has(id)) m.set(id, { bonus: 8, prior: false, queixa: curto }); });
    });
    return m;
  }
  function skcAtivosDaClasse(c, marcadas){
    const prio = skcPrioMapa();
    return ativosData.filter(a => (a.classe || []).includes(c)).map(a => {
      const compat = skcCompatAtivo(a);
      const nProd = skcProdutosComAtivo(a).length;
      const outras = (a.classe || []).filter(x => x !== c && marcadas.includes(x)).length;
      const pr = prio.get(a.id) || null;
      return { a, compat, nProd, pr, peso: compat.ordem * 3 + (nProd ? 0 : 8) - outras * 1.5 - Math.min(nProd, 40) / 4 - (pr ? pr.bonus : 0) };
    }).filter(x => x.compat.nivel !== 'evitar')
      .sort((x, y) => (x.peso - y.peso) || x.a.nome.localeCompare(y.a.nome, 'pt-BR'));
  }

  // 1.ª vez que abre para a cliente, sem nada escolhido: já marca os 2 primeiros de cada classe
  function skcAutoSelecionar(){
    const pid = currentPatient ? currentPatient.id : null;
    skcSyncAtivos();
    if(skcAutoSelPara === pid || skcAtivosDesejados.size) return;
    skcAutoSelPara = pid;
    const marcadas = skcClassesMarcadas(), usados = new Set();
    marcadas.forEach(c => {
      const cand = skcAtivosDaClasse(c, marcadas).filter(x => x.compat.nivel === 'ok' && x.nProd && !usados.has(x.a.id));
      const nPrior = cand.filter(x => x.pr && x.pr.prior).length;
      const ids = cand.slice(0, Math.min(SKC_POR_CLASSE, Math.max(2, nPrior))).map(x => x.a.id);
      ids.forEach(id => usados.add(id));
      if(ids.length) skcSelPorClasse.set(c, ids);
    });
    skcSyncAtivos();
  }

  function skcResetAssistente(){
    skcAtivosDesejados.clear(); skcSelPorClasse.clear(); skcQueixas.clear(); skcClassesOff.clear(); skcClassesExtra.clear();
    Object.keys(skcRotuloQueixa).forEach(k => delete skcRotuloQueixa[k]);
    skcVerQueixas = false; skcVerOutrasClasses = false; skcQueixasEditadas = false; skcAutoSelPara = null; skcPasso = 1;
    document.getElementById('skcModal').hidden = true;
    document.body.classList.remove('skc-modal-aberto');
    try{ skcSugestaoReset(); }catch(e){}
    skcAtualizarBotaoAssistente();
  }

  const escSkc = t => String(t == null ? '' : t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const nomeCurtoAtivo = a => String(a.nome || '').split(' (')[0];
  function resumoMecanismo(a){
    const t = String(a.mecanismo || '').replace(/\s+/g, ' ').trim();
    if(!t) return '';
    const m = t.match(/^.*?[.!?](?=\s|$)/); const frase = m ? m[0] : t;
    return frase.length > 100 ? frase.slice(0, 97).replace(/\s+\S*$/, '') + '…' : frase;
  }

  // Queixas: no passo 1, logo abaixo dos dados da cliente
  function renderSkcQueixas(){
    const box = document.getElementById('skcQueixas');
    if(!box) return;
    const on = [...skcQueixas];
    const off = SKC_QUEIXAS.filter(q => !skcQueixas.has(q.id));
    box.innerHTML = `
      <div class="skc-passo-pergunta">O que a cliente quer tratar?</div>
      <div class="skc-queixas-linha">
        ${on.map(id => `<button type="button" class="skc-queixa-chip" data-tirar="${id}" aria-label="Tirar a queixa ${escSkc(skcNomeQueixa(id))}">${escSkc(skcNomeQueixa(id))} <span aria-hidden="true">✕</span></button>`).join('')}
        <button type="button" class="skc-queixa-mais" data-abrir aria-expanded="${skcVerQueixas}">+ queixa</button>
      </div>
      ${skcVerQueixas ? `<div class="skc-queixas-opcoes">${off.map(q => `<button type="button" class="chip" data-por="${q.id}">+ ${escSkc(q.nome)}</button>`).join('')}</div>` : ''}
      <div class="skc-resumo-nota">${on.length ? 'Vêm da avaliação e do objetivo. Tire ou some uma queixa se a cliente falar de outra coisa na consulta.' : 'Nenhuma queixa ainda: some as queixas da cliente para o assistente sugerir as classes.'}</div>`;
    const mexeu = () => { skcQueixasEditadas = true; skcAutoSelPara = null; };
    box.querySelectorAll('[data-tirar]').forEach(b => b.addEventListener('click', () => { skcQueixas.delete(b.dataset.tirar); mexeu(); renderSkcAtivosDesejadosChips(); }));
    box.querySelectorAll('[data-por]').forEach(b => b.addEventListener('click', () => { skcQueixas.add(b.dataset.por); skcTirarGenericas(); skcVerQueixas = false; mexeu(); renderSkcAtivosDesejadosChips(); }));
    box.querySelector('[data-abrir]').addEventListener('click', () => { skcVerQueixas = !skcVerQueixas; renderSkcQueixas(); });
  }

  const SKC_PASSOS = [
    { nome:'Cliente e queixas', robo:'acena', fala: n => `Oi! Vamos ver o que ${n} quer tratar?`, dica:'Confira os dados da cliente e escolha o que ela quer tratar.' },
    { nome:'Classes', robo:'lupa', fala: () => 'Separei as classes que tratam essas queixas.', dica:'As classes que tratam as queixas já vêm marcadas. Desmarque ou some outras.' },
    { nome:'Ativos', robo:'frasco', fala: () => 'Agora escolha até 3 ativos de cada classe.', dica:'Todos os ativos de cada classe, primeiro os que mais combinam com a cliente.' },
    { nome:'Revisão', robo:'prancheta', fala: (n, np) => `Tudo certo! Encontrei ${np} ${np === 1 ? 'produto' : 'produtos'} para ${n}.`, dica:'Confira tudo antes de ver os produtos.' },
  ];

  // Produtos do Catálogo (do país da cliente) com pelo menos um dos ativos escolhidos
  function skcQtdProdutosComEscolhidos(){
    const ids = new Set();
    skcAtivosDesejados.forEach(aid => { const a = ativosData.find(x => x.id === aid); if(a) skcProdutosComAtivo(a).forEach(p => ids.add(p.id)); });
    return ids.size;
  }

  // Desenha a janela do assistente (passo atual) e depois os produtos
  function renderSkcAtivosDesejadosChips(){
    const modal = document.getElementById('skcModal');
    skcSyncAtivos();
    if(!modal.hidden){
      const nome = currentPatient ? String(currentPatient.name || 'a cliente').trim().split(/\s+/)[0] : 'a cliente';
      const p = SKC_PASSOS[skcPasso - 1];
      const nProd = skcQtdProdutosComEscolhidos();
      document.getElementById('skcRoboImg').src = 'img/robo/' + p.robo + '.png';
      document.getElementById('skcRoboFala').textContent = p.fala(nome, nProd);
      document.getElementById('skcPassoTitulo').textContent = p.nome;
      document.getElementById('skcPassoDica').textContent = p.dica;
      document.getElementById('skcModalCliente').textContent = currentPatient ? currentPatient.name || '' : '';
      document.getElementById('skcPassos').innerHTML = SKC_PASSOS.map((x, i) => {
        const n = i + 1, cls = n === skcPasso ? 'atual' : n < skcPasso ? 'feito' : '';
        return `<button type="button" class="skc-passo-btn ${cls}" data-ir="${n}" ${n === skcPasso ? 'aria-current="step"' : ''}><span class="skc-passo-bola">${n < skcPasso ? '✓' : n}</span>${x.nome}</button>`;
      }).join('');
      document.querySelectorAll('#skcPassos [data-ir]').forEach(b => b.addEventListener('click', () => { skcPasso = +b.dataset.ir; renderSkcAtivosDesejadosChips(); }));
      [1, 2, 3, 4].forEach(n => { document.getElementById('skcP' + n).hidden = n !== skcPasso; });
      document.getElementById('skcPassoNum').textContent = `Passo ${skcPasso} de 4`;
      document.getElementById('skcBtnVoltar').style.visibility = skcPasso === 1 ? 'hidden' : 'visible';
      document.getElementById('skcBtnProximo').textContent = skcPasso < 4 ? 'Próximo →' : (nProd ? `Ver ${nProd} ${nProd === 1 ? 'produto' : 'produtos'}` : 'Concluir');
      document.getElementById('skcGestanteLinha').hidden = skcClienteHomem();
      if(skcPasso === 1) renderSkcQueixas();
      if(skcPasso === 2) renderSkcClasses();
      if(skcPasso === 3) renderSkcAtivos();
      if(skcPasso === 4) renderSkcRevisao(nProd);
      document.getElementById('skcPassoCorpo').scrollTop = 0;
    }
    skcAtualizarBotaoAssistente();
    renderSkcProdutosEncontrados();
  }

  function renderSkcClasses(){
    const { prim, sec } = skcClassesSugeridas();
    const marcadas = skcClassesMarcadas();
    const sugeridas = [...prim.keys(), ...sec.keys()].filter(c => ativosData.some(a => (a.classe || []).includes(c)));
    const cls = document.getElementById('skcAssistClasses');
    const chipClasse = (c, tag) => {
      const on = marcadas.includes(c);
      return `<button type="button" class="skc-classe-chip${on ? ' on' : ''}" data-classe="${escSkc(c)}" aria-pressed="${on}">${on ? '✓' : '+'} ${escSkc(c)}${tag ? ` <span class="skc-classe-tag">${escSkc(tag)}</span>` : ''}</button>`;
    };
    const outras = classesDisponiveis.filter(c => !sugeridas.includes(c) && ativosData.some(a => (a.classe || []).includes(c)));
    cls.innerHTML = `
      <div class="skc-classes-linha">
        ${sugeridas.length ? sugeridas.map(c => chipClasse(c, (prim.get(c) || sec.get(c) || []).join(' + '))).join('') : '<span class="skc-vazio">Sem queixas, não há classes sugeridas. Escolha nas outras classes.</span>'}
        <button type="button" class="skc-classe-mais" data-outras aria-expanded="${skcVerOutrasClasses}">${skcVerOutrasClasses ? '− Menos classes' : `+ Outras ${outras.length} classes`}</button>
      </div>
      ${skcVerOutrasClasses ? `<div class="skc-classes-outras">${outras.map(c => chipClasse(c, '')).join('')}</div>` : ''}`;
    cls.querySelectorAll('[data-classe]').forEach(b => b.addEventListener('click', () => {
      const c = b.dataset.classe, on = marcadas.includes(c);
      if(prim.has(c)){ if(on) skcClassesOff.add(c); else skcClassesOff.delete(c); }
      else { if(on) skcClassesExtra.delete(c); else skcClassesExtra.add(c); }
      renderSkcAtivosDesejadosChips();
    }));
    cls.querySelector('[data-outras]').addEventListener('click', () => { skcVerOutrasClasses = !skcVerOutrasClasses; renderSkcAtivosDesejadosChips(); });
  }

  function renderSkcAtivos(){
    const marcadas = skcClassesMarcadas();
    const escolhidos = [...skcAtivosDesejados].map(id => ativosData.find(a => a.id === id)).filter(Boolean);
    const esc = document.getElementById('skcAtivosEscolhidos');
    esc.innerHTML = `
      <span class="skc-escolhidos-rot">Escolhidos · ${escolhidos.length}</span>
      ${escolhidos.length ? escolhidos.map(a => `<button type="button" class="skc-escolhido" data-tirar="${escSkc(a.id)}" aria-label="Tirar ${escSkc(nomeCurtoAtivo(a))}">${escSkc(nomeCurtoAtivo(a))} <span aria-hidden="true">✕</span></button>`).join('')
        : '<span class="skc-escolhidos-vazio">Toque nos ativos abaixo para escolher.</span>'}
      ${escolhidos.length ? '<button type="button" class="skc-limpar-ativos" data-limpar>Limpar</button>' : ''}`;
    esc.querySelectorAll('[data-tirar]').forEach(b => b.addEventListener('click', () => {
      skcSelPorClasse.forEach((ids, c) => skcSelPorClasse.set(c, ids.filter(x => x !== b.dataset.tirar)));
      renderSkcAtivosDesejadosChips();
    }));
    const limpar = esc.querySelector('[data-limpar]');
    if(limpar) limpar.addEventListener('click', () => { skcSelPorClasse.clear(); renderSkcAtivosDesejadosChips(); });

    const grupos = document.getElementById('skcAtivosDesejadosChips');
    if(!marcadas.length){ grupos.innerHTML = '<div class="skc-vazio">Marque uma classe no passo anterior para ver os ativos.</div>'; return; }
    const emQual = id => marcadas.find(c => (skcSelPorClasse.get(c) || []).includes(id));
    const notas = [...skcQueixas].map(id => (skcQueixaPorId(id) || {}).nota).filter(Boolean);
    grupos.innerHTML = (notas.length ? `<div class="skc-notas-queixa">${notas.map(n => `<div>⚠ ${escSkc(n)}</div>`).join('')}</div>` : '') + marcadas.map(c => {
      const lista = skcAtivosDaClasse(c, marcadas);
      if(!lista.length) return '';
      const sel = skcSelPorClasse.get(c) || [], cheio = sel.length >= SKC_POR_CLASSE;
      return `<div class="skc-grupo">
        <div class="skc-grupo-topo"><span class="skc-grupo-nome">${escSkc(c)}</span><span class="skc-grupo-conta${cheio ? ' cheio' : ''}">${sel.length} de ${SKC_POR_CLASSE} escolhidos</span><span class="skc-grupo-total">${lista.length} ${lista.length === 1 ? 'ativo' : 'ativos'} nesta classe</span></div>
        <div class="skc-ativos-grade">
          ${lista.map(({ a, compat, nProd, pr }) => {
            const on = sel.includes(a.id), outra = on ? null : emQual(a.id), bloq = !on && (cheio || !!outra);
            return `<button type="button" class="skc-ativo-card${on ? ' on' : ''}${bloq ? ' bloq' : ''}" data-classe="${escSkc(c)}" data-ativo="${escSkc(a.id)}" aria-pressed="${on}" ${bloq ? 'aria-disabled="true"' : ''}>
              <span class="skc-ativo-nome">${on || outra ? '✓' : '+'} ${escSkc(nomeCurtoAtivo(a))}</span>
              ${pr ? `<span class="skc-ativo-indicado${pr.prior ? '' : ' apoio'}">${pr.prior ? 'Indicado' : 'Apoio'} · ${escSkc(pr.queixa)}</span>` : ''}
              ${resumoMecanismo(a) ? `<span class="skc-ativo-desc">${escSkc(resumoMecanismo(a))}</span>` : ''}
              <span class="skc-ativo-rodape">${outra ? `<span class="skc-ativo-compat outra">Já escolhido em ${escSkc(outra)}</span>` : `<span class="skc-ativo-compat ${compat.nivel}">${escSkc(compat.texto)}</span>`}<span class="skc-ativo-nprod">${nProd ? nProd + ' produto' + (nProd > 1 ? 's' : '') : 'Sem produto no Catálogo'}</span></span>
            </button>`;
          }).join('')}
        </div>
      </div>`;
    }).join('') || '<div class="skc-vazio">Nenhum ativo nessas classes combina com a cliente.</div>';
    grupos.querySelectorAll('[data-ativo]').forEach(b => b.addEventListener('click', () => {
      const c = b.dataset.classe, id = b.dataset.ativo;
      const sel = skcSelPorClasse.get(c) || [];
      if(sel.includes(id)) skcSelPorClasse.set(c, sel.filter(x => x !== id));
      else if(b.getAttribute('aria-disabled') === 'true'){
        showToast(emQual(id) ? 'Esse ativo já foi escolhido em ' + emQual(id) + '.' : 'Até 3 ativos por classe. Tire um para escolher outro.');
        return;
      }
      else skcSelPorClasse.set(c, sel.concat(id));
      renderSkcAtivosDesejadosChips();
    }));
  }

  function renderSkcRevisao(nProd){
    const marcadas = skcClassesMarcadas();
    const nomes = [...skcAtivosDesejados].map(id => ativosData.find(a => a.id === id)).filter(Boolean).map(nomeCurtoAtivo);
    const pais = String((currentPatient && currentPatient.pais) || '').trim();
    const bloco = (rot, txt, passo) => `<div class="skc-rev-bloco"><div class="skc-rev-rot">${rot}</div><div class="skc-rev-txt">${escSkc(txt || '—')}</div><button type="button" class="skc-rev-alterar" data-ir="${passo}">Alterar</button></div>`;
    const box = document.getElementById('skcRevisao');
    box.innerHTML = `
      <div class="skc-rev-grade">
        ${bloco('Queixas', [...skcQueixas].map(skcNomeQueixa).join(', '), 1)}
        ${bloco('Classes', marcadas.join(', '), 2)}
        ${bloco('Ativos', nomes.join(', '), 3)}
      </div>
      <div class="skc-rev-produtos">${nomes.length
        ? `<b>${nProd} ${nProd === 1 ? 'produto' : 'produtos'}</b> do Catálogo ${nProd === 1 ? 'tem' : 'têm'} pelo menos um desses ativos${pais ? ' e ' + (nProd === 1 ? 'é vendido' : 'são vendidos') + (/brasil|brazil/i.test(pais) ? ' no Brasil' : ' em ' + escSkc(pais)) : ''}. ${nProd === 1 ? 'Ele aparece' : 'Eles aparecem'} primeiro na lista de produtos do plano.`
        : 'Nenhum ativo escolhido: os produtos aparecem só pela etapa da rotina.'}</div>`;
    box.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => { skcPasso = +b.dataset.ir; renderSkcAtivosDesejadosChips(); }));
  }

  const skcFuncaoContainer = document.getElementById('skcFuncaoExterno');
  skincareCategories.forEach(cat => {
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.dataset.funcao = cat;
    chip.textContent = cat;
    chip.addEventListener('click', () => { chip.classList.toggle('selected'); renderSkcProdutosEncontrados(); });
    skcFuncaoContainer.appendChild(chip);
  });

  document.getElementById('skcAssistGestante').addEventListener('change', renderSkcAtivosDesejadosChips);
  skcAtualizarBotaoAssistente();

  /* ---------- Alerta de contraindicações (medicamentos/suplementos e outras doenças) ---------- */
  const mapaContraindicacoes = [
    { termos:['isotretinoina','roacutan','accutane','isotretinoína'], aviso:'Uso de isotretinoína (Roacutan): contraindica peeling/limpeza de pele por até 6 meses.' },
    { termos:['corticoide','corticosteroide','corticóide'], aviso:'Uso de corticoide: pode afetar a drenagem linfática e procedimentos com agulha/extração.' },
    { termos:['anticoagulante','warfarina','marevan','xarelto','eliquis','aas ', 'aspirina'], aviso:'Uso de anticoagulante: risco de sangramento/hematoma em procedimentos com agulha/extração.' },
    { termos:['marca-passo','marcapasso','implante metalico','protese metalica','pino metalico'], aviso:'Marca-passo ou implante metálico: contraindica alguns aparelhos de eletroterapia usados na drenagem.' },
    { termos:['cancer','tumor','linfedema','linfonodo','quimioterapia','oncologico'], aviso:'Histórico de câncer/linfedema ou remoção de linfonodos: contraindicação forte para drenagem linfática.' },
    { termos:['acido','retinoide','tretinoina','adapaleno','acido salicilico','acido glicolico'], aviso:'Uso atual de ácidos/retinoides tópicos: pode causar reação em limpeza de pele.' },
  ];

  function checarContraindicacoes(texto){
    const t = normalizarTexto(texto || '');
    if(!t.trim()) return [];
    const avisos = new Set();
    mapaContraindicacoes.forEach(regra => {
      if(regra.termos.some(termo => t.includes(normalizarTexto(termo)))){
        avisos.add(regra.aviso);
      }
    });
    return Array.from(avisos);
  }

  function bindContraindicacaoCheck(inputId, alertId){
    const input = document.getElementById(inputId);
    const alertBox = document.getElementById(alertId);
    if(!input || !alertBox) return;
    const verificar = () => {
      const avisos = checarContraindicacoes(input.value);
      if(avisos.length === 0){
        alertBox.style.display = 'none';
        alertBox.innerHTML = '';
        return;
      }
      alertBox.style.display = 'block';
      alertBox.innerHTML = '<strong>⚠ Possível contraindicação identificada:</strong><ul>' +
        avisos.map(a => `<li>${a}</li>`).join('') + '</ul>';
    };
    input.addEventListener('input', verificar);
    input.addEventListener('blur', verificar);
  }

  bindContraindicacaoCheck('paMedicamentos', 'paMedicamentosAlert');
  bindContraindicacaoCheck('paOutrasDoencas', 'paOutrasDoencasAlert');
  bindContraindicacaoCheck('pubMedicamentos', 'pubMedicamentosAlert');
  bindContraindicacaoCheck('pubOutrasDoencas', 'pubOutrasDoencasAlert');

  /* ---------- Mostra o campo "Qual tipo de alergia?" só quando Alergias = Sim ---------- */
  function bindAlergiaTipoToggle(selectId, wrapId){
    const select = document.getElementById(selectId);
    const wrap = document.getElementById(wrapId);
    if(!select || !wrap) return;
    const atualizar = () => {
      wrap.style.display = select.value === 'Sim' ? 'block' : 'none';
      if(select.value !== 'Sim'){
        const input = wrap.querySelector('input');
        if(input) input.value = '';
        const innerSelect = wrap.querySelector('select');
        if(innerSelect) innerSelect.value = 'Selecionar';
      }
    };
    select.addEventListener('change', atualizar);
    atualizar();
  }

  bindAlergiaTipoToggle('paAlergias', 'paAlergiaTipoWrap');
  bindAlergiaTipoToggle('pubAlergias', 'pubAlergiaTipoWrap');
  bindAlergiaTipoToggle('paDermatite', 'paDermatiteFrequenciaWrap');
  bindAlergiaTipoToggle('pubDermatite', 'pubDermatiteFrequenciaWrap');
  bindAlergiaTipoToggle('paAsma', 'paAsmaFrequenciaWrap');
  bindAlergiaTipoToggle('pubAsma', 'pubAsmaFrequenciaWrap');
  bindAlergiaTipoToggle('paDiabetico', 'paDiabeticoTipoWrap');
  bindAlergiaTipoToggle('pubDiabetico', 'pubDiabeticoTipoWrap');
  bindAlergiaTipoToggle('paTireoide', 'paTireoideTipoWrap');
  bindAlergiaTipoToggle('pubTireoide', 'pubTireoideTipoWrap');

  /* ---------- Sugestão automática de ativos a partir do texto do Objetivo ---------- */
  function normalizarTexto(s){
    return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  const skcMapaObjetivoClasse = [
    { termos:['limpeza profunda','higienizar','higienizacao','sujeira','impureza','impurezas','poros sujos'], classes:['Higienizantes'] },
    { termos:['oleosidade','oleosa','oleoso','brilho excessivo','pele mista','pele oleosa'], classes:['Seborreguladores'] },
    { termos:['acne','acneica','cravo','cravos','espinha','espinhas','cisto','comedao','comedoes','poros obstruidos','foliculite'], classes:['Antiacneicos'] },
    { termos:['mancha','manchas','manchada','hiperpigmentacao','melasma','melanose','uniformizar o tom','tom desigual','manchas de sol','manchas solares'], classes:['Despigmentantes','Clareadores'] },
    { termos:['ruga','rugas','linha fina','linhas finas','linhas de expressao','marcas de expressao','pes de galinha','bigode chines','envelhecimento','envelhecida','envelhecer','antienvelhecimento','anti-idade','antiidade','antiaging','anti-aging','sinais de idade','sinais da idade','pele madura','rejuvenescimento','rejuvenescer','rejuvenescedor'], classes:['Retinoides','Regeneradores','Antioxidantes'] },
    { termos:['flacidez','firmeza','sustentacao','lifting','perda de firmeza','flacida','elasticidade','perda de elasticidade','contorno facial'], classes:['Firmadores','Tensores','Peptídeos'] },
    { termos:['colageno','estimulo do colageno','estimular colageno','producao de colageno','bioestimulo','bioestimulacao','elastina','densidade da pele','espessura da pele'], classes:['Firmadores','Peptídeos','Retinoides','Regeneradores','Antioxidantes'] },
    { termos:['sensivel','sensiveis','sensibilizada','sensibilidade','vermelhidao','rosacea','irritacao','irritada','alergia','reativa'], classes:['Calmantes','Anti-inflamatórios'] },
    { termos:['ressecamento','ressecada','seca','desidratada','desidratacao','falta de hidratacao','pele repuxando'], classes:['Umectantes','Emolientes'] },
    { termos:['hidratacao','hidratar','sede da pele','hidratada'], classes:['Umectantes'] },
    { termos:['aspereza','pele aspera','maciez','suavizar','textura aspera'], classes:['Emolientes'] },
    { termos:['perda de agua','tewl','protecao da barreira','pele rachada','descamacao severa'], classes:['Oclusivos'] },
    { termos:['poro','poros','textura irregular','celulas mortas','renovacao celular','opacidade da pele'], classes:['Esfoliantes','Queratolíticos'] },
    { termos:['peeling suave','esfoliacao suave','renovacao gentil'], classes:['Enzimáticos','Esfoliantes'] },
    { termos:['barreira','barreira cutanea','barreira da pele','protecao cutanea'], classes:['Reparadores de barreira'] },
    { termos:['cicatriz','cicatrizes','marca de acne','pos-procedimento','pos procedimento','ferida'], classes:['Cicatrizantes','Regeneradores'] },
    { termos:['coceira','prurido','coca','pele que coca'], classes:['Antipruriginosos'] },
    { termos:['poluicao','cidade grande','smog','residuos ambientais'], classes:['Antipoluição'] },
    { termos:['toxinas','desintoxicar','detox','pele cansada'], classes:['Detoxificantes'] },
    { termos:['protecao solar','fotoenvelhecimento','sol','fps','queimadura solar'], classes:['Antioxidantes'] },
    { termos:['glicacao','acucar','envelhecimento por acucar'], classes:['Antiglicantes'] },
    { termos:['vaso','vasos','capilar','capilares','couperose','olheiras','circulacao','vasinhos'], classes:['Vasoprotetores'] },
    { termos:['bacteria','fungo','fungos','microbiana','infeccao de pele'], classes:['Antimicrobianos'] },
    { termos:['luminosidade','vico','opacidade','radicais livres','antioxidante','pele cansada e opaca'], classes:['Antioxidantes'] },
    { termos:['microbioma','flora cutanea','equilibrio da pele','ph da pele'], classes:['Prebióticos','Probióticos'] },
    { termos:['pelicula protetora','filme protetor'], classes:['Filmógenos'] },
  ];

  // Compara o objetivo com os termos de forma tolerante: ignora acentos, hífens,
  // pontuação e singular/plural (ex.: "colágeno", "Colagenos", "anti-idade" → mesmo termo)
  function prepararParaBusca(s){
    return ' ' + normalizarTexto(s)
      .replace(/[^a-z0-9]+/g, ' ')
      .split(' ').filter(Boolean)
      .map(p => (p.length > 3 && p.endsWith('s')) ? p.slice(0, -1) : p)
      .join(' ') + ' ';
  }

  function sugerirClassesPorObjetivo(texto){
    const t = prepararParaBusca(texto);
    const classes = new Set();
    skcMapaObjetivoClasse.forEach(regra => {
      if(regra.termos.some(termo => t.includes(prepararParaBusca(termo)))){
        regra.classes.forEach(c => classes.add(c));
      }
    });
    return classes;
  }

  /* ---------- Sugerir rotina pelo objetivo ----------
     Lê o objetivo e as queixas, escolhe os ativos e monta uma rotina com até 3 opções por etapa,
     dentro do investimento da cliente. É uma sugestão: a profissional tira o que não quiser e usa. */
  const SKC_ETAPAS_SUG = {
    limpeza:   { nome:'Limpeza', sub:'Remove a oleosidade sem ressecar', cat:['Limpador'], fatia:0.16 },
    tratM:     { nome:'Tratamento', sub:'Ativos para o dia, sem ácido forte', cat:['Tratamento'], fatia:0.22 },
    protetor:  { nome:'Protetor solar', sub:'Obrigatório de manhã', cat:['Protetor Solar'], fatia:0.18 },
    tratN:     { nome:'Tratamento', sub:'Ativos mais fortes, à noite', cat:['Tratamento'], fatia:0.24 },
    hidratante:{ nome:'Hidratante', sub:'Protege a barreira à noite', cat:['Hidratante'], fatia:0.20 },
  };
  const SKC_SUG_PERIODOS = [
    { id:'manha', titulo:'☀ Manhã', etapas:['limpeza', 'tratM', 'protetor'] },
    { id:'noite', titulo:'☾ Noite', etapas:['limpeza', 'tratN', 'hidratante'] },
  ];
  let skcSugestao = null;          // { opcoes: { etapa: [produtos] }, avisos: { etapa: texto } }
  const skcSugFora = new Set();    // "etapa:idProduto" tirados pela profissional
  let skcSugUsada = false;

  // Faixa de investimento → teto no mesmo valor dos preços do Catálogo (base em reais: € x 5,4; $ x 5)
  function skcTetoInvestimento(){
    const t = String((document.getElementById('skcInvestimento') || {}).value || '');
    if(!t || /selecionar/i.test(t) || /acima/i.test(t)) return Infinity;
    const nums = (t.match(/\d+(?:[.,]\d+)?/g) || []).map(n => Number(n.replace(',', '.')));
    if(!nums.length) return Infinity;
    const max = Math.max(...nums);
    return /€/.test(t) ? max * 5.4 : /\$/.test(t) && !/R\$/.test(t) ? max * 5 : max;
  }
  function skcPreencherInvestimento(valor, moeda){
    const sel = document.getElementById('skcInvestimento');
    if(!sel) return;
    const m = moeda || ((typeof moedaAnamnesePaciente === 'function') ? moedaAnamnesePaciente() : 'BRL');
    const faixas = (typeof faixasInvestimentoPorMoeda !== 'undefined' && faixasInvestimentoPorMoeda[m]) || ['Selecionar...'];
    sel.innerHTML = faixas.map(f => `<option${f === valor ? ' selected' : ''}>${/selecionar/i.test(f) ? 'Sem limite' : f}</option>`).join('');
    const dica = document.getElementById('skcInvestimentoDica');
    if(dica) dica.textContent = valor && !/selecionar/i.test(valor) ? 'Veio da anamnese. Você pode trocar antes de sugerir.' : 'A anamnese não tem o investimento: escolha uma faixa ou deixe sem limite.';
  }

  function skcSugestaoReset(){
    skcSugestao = null; skcSugFora.clear(); skcSugUsada = false;
    const box = document.getElementById('skcSugestao');
    if(box){ box.hidden = true; box.innerHTML = ''; }
  }

  function skcGerarSugestao(){
    skcSyncAtivos();
    const ativos = new Set(skcAtivosDesejados);
    const teto = skcTetoInvestimento();
    const noBrasil = skcClienteNoBrasil();
    // produtos que têm cada ativo escolhido (marcado no cadastro ou pela lista de ingredientes)
    const comAtivo = new Map();
    ativos.forEach(aid => { const a = ativosData.find(x => x.id === aid); if(a) skcProdutosComAtivo(a).forEach(p => comAtivo.set(p.id, (comAtivo.get(p.id) || []).concat(aid))); });
    const usados = new Set();
    const perf = perfilDaClienteAtual();
    const peleDelicada = !!(perf && (perf.sensivel || perf.rosacea));
    const opcoes = {}, avisos = {};
    ['limpeza', 'tratM', 'protetor', 'tratN', 'hidratante'].forEach(et => {
      const cfg = SKC_ETAPAS_SUG[et];
      const cap = teto * cfg.fatia;
      const base = products.filter(p => cfg.cat.includes(p.category) && (noBrasil ? !p.apenasEuropa : !p.apenasBrasil) && Number(p.price) > 0);
      const candidatos = base.filter(p => {
        if(usados.has(p.id)) return false;
        if(et === 'tratM' && produtoTemAtivoNoturno(p)) return false;
        const c = compatibilidadeComCliente(p);
        return !(c && c.nivel === 'evitar');
      });
      const dentro = candidatos.filter(p => Number(p.price) <= cap + 0.01);
      const pont = p => {
        const n = (comAtivo.get(p.id) || []).length;
        const c = compatibilidadeComCliente(p);
        return n * 3 - (c ? c.ordem : 0) * 2 + (p.nota || 0) * 0.5 + (et === 'tratN' && produtoTemAtivoNoturno(p) && !peleDelicada ? 1 : 0);
      };
      const escolhidos = dentro.sort((x, y) => pont(y) - pont(x) || Number(x.price) - Number(y.price)).slice(0, 3);
      escolhidos.forEach(p => { if(et === 'tratM' || et === 'tratN') usados.add(p.id); });
      opcoes[et] = escolhidos;
      if(!escolhidos.length) avisos[et] = candidatos.length ? 'Nenhum produto desta etapa cabe nessa faixa de investimento. Vale subir a faixa ou escolher à mão.' : 'Não há produto desta etapa no Catálogo para essa cliente.';
      else if(escolhidos.length < 3) avisos[et] = candidatos.length > escolhidos.length ? `Só ${escolhidos.length} ${escolhidos.length === 1 ? 'opção cabe' : 'opções cabem'} nessa faixa de investimento.` : `Só ${escolhidos.length} ${escolhidos.length === 1 ? 'opção combina' : 'opções combinam'} com a cliente no Catálogo.`;
    });
    skcSugestao = { opcoes, avisos, comAtivo };
    skcSugFora.clear(); skcSugUsada = false;
  }

  function skcOpcoesSug(et){ return ((skcSugestao && skcSugestao.opcoes[et]) || []).filter(p => !skcSugFora.has(et + ':' + p.id)); }

  function renderSkcSugestao(){
    const box = document.getElementById('skcSugestao');
    if(!box || !skcSugestao){ if(box) box.hidden = true; return; }
    box.hidden = false;
    const nome = currentPatient ? String(currentPatient.name || 'a cliente').trim().split(/\s+/)[0] : 'a cliente';
    const faixa = (document.getElementById('skcInvestimento') || {}).value || '';
    const semLimite = !faixa || /sem limite/i.test(faixa);
    const moeda = (typeof moedaAnamnesePaciente === 'function') ? moedaAnamnesePaciente() : 'BRL';
    const conv = v => moeda === 'EUR' ? v / 5.4 : moeda === 'USD' ? v / 5 : v;
    const fmt = v => moeda === 'EUR' ? conv(v).toFixed(2).replace('.', ',') + ' €' : moeda === 'USD' ? '$ ' + conv(v).toFixed(2) : 'R$ ' + conv(v).toFixed(2).replace('.', ',');
    let min = 0, max = 0, total = 0;
    ['limpeza', 'tratM', 'protetor', 'tratN', 'hidratante'].forEach(et => {
      const v = skcOpcoesSug(et).map(p => Number(p.price)); total += v.length;
      if(v.length){ min += Math.min(...v); max += Math.max(...v); }
    });
    const teto = skcTetoInvestimento();
    const cabe = max <= teto + 0.01;
    const ativos = [...skcAtivosDesejados].map(id => ativosData.find(a => a.id === id)).filter(Boolean).map(nomeCurtoAtivo);
    const cardProd = (et, p, i) => {
      const at = ((skcSugestao.comAtivo.get(p.id) || []).map(id => ativosData.find(a => a.id === id)).filter(Boolean)).map(nomeCurtoAtivo);
      const c = compatibilidadeComCliente(p);
      const img = p.image ? `<img src="${escSkc(p.image)}" alt="${escSkc(p.brand + ' ' + p.name)}">` : '<span class="skc-sug-semfoto" aria-hidden="true"></span>';
      return `<div class="skc-sug-op">
        ${img}
        <div class="skc-sug-info">
          <span class="skc-sug-n">Opção ${i + 1}</span>
          <span class="skc-sug-nome">${escSkc(p.name)}</span>
          <span class="skc-sug-marca">${escSkc(p.brand)} · <b>≈ ${fmt(Number(p.price))}</b></span>
          ${at.length ? `<span class="skc-sug-ativos">Tem ${escSkc(at.join(', '))}</span>` : ''}
          ${c ? `<span class="skc-sug-compat ${c.nivel}">${c.nivel === 'ok' ? 'Combina com a cliente' : 'Usar com atenção'}</span>` : ''}
        </div>
        <button type="button" class="skc-sug-tirar" data-tirar="${et}:${escSkc(p.id)}" aria-label="Tirar ${escSkc(p.name)}">✕</button>
      </div>`;
    };
    box.innerHTML = `
      <div class="skc-sug-topo">
        <div class="skc-sug-robo">
          <img src="img/robo/prancheta.png" alt="">
          <div>
            <div class="skc-robo-fala">Montei a rotina de ${escSkc(nome)} com até 3 opções por etapa${semLimite ? '' : ', dentro de ' + escSkc(faixa)}.</div>
            <div class="anamnese-title" style="margin:8px 0 0;">Rotina sugerida</div>
          </div>
        </div>
        <div class="skc-sug-acoes">
          <button type="button" class="skc-btn-sec" data-ajustar>Ajustar no assistente</button>
          <button type="button" class="skc-btn-sec" data-denovo>↻ Sugerir de novo</button>
        </div>
      </div>
      <div class="skc-sug-base">
        <div><span class="skc-sug-rot">Sugestão baseada em</span>${[...skcQueixas].map(id => `<span class="skc-sug-queixa">${escSkc(skcNomeQueixa(id))}</span>`).join('') || '<span class="skc-vazio">só no objetivo</span>'}</div>
        <div><span class="skc-sug-rot">Ativos sugeridos</span>${ativos.map(n => `<span class="skc-sug-ativo">${escSkc(n)}</span>`).join('') || '<span class="skc-vazio">nenhum</span>'}</div>
      </div>
      <div class="skc-sug-orc ${cabe ? 'ok' : 'passa'}">
        <span><b>Orçamento:</b> ${total ? `a rotina sai entre ${fmt(min)} e ${fmt(max)}, conforme as opções que a cliente escolher.` : 'sem produtos sugeridos.'}</span>
        ${semLimite ? '' : `<span>${cabe ? '✓ Dentro de ' + escSkc(faixa) : '! A opção mais cara passa da faixa'}</span>`}
      </div>
      ${SKC_SUG_PERIODOS.map(per => `
        <div class="skc-sug-periodo ${per.id}">
          <div class="skc-sug-per-titulo">${per.titulo}</div>
          ${per.etapas.map(et => {
            const ops = skcOpcoesSug(et), cfg = SKC_ETAPAS_SUG[et];
            return `<div class="skc-sug-etapa">
              <div class="skc-sug-etapa-nome"><b>${cfg.nome}</b><span>${cfg.sub}</span></div>
              <div>
                <div class="skc-sug-ops">${ops.map((p, i) => cardProd(et, p, i)).join('')}</div>
                ${skcSugestao.avisos[et] ? `<div class="skc-sug-aviso">${escSkc(skcSugestao.avisos[et])}</div>` : ''}
              </div>
            </div>`;
          }).join('')}
        </div>`).join('')}
      <div class="skc-sug-rodape">
        <span>É uma sugestão: tire o que não quiser (✕). Ao usar, a rotina vai para a Jornada, onde você ajusta frequência, modo de uso e link.</span>
        <button type="button" class="skc-btn-assistente" data-usar ${skcSugUsada || !total ? 'disabled' : ''}>${skcSugUsada ? '✓ Rotina enviada para a Jornada' : `Usar esta rotina (${total} ${total === 1 ? 'produto' : 'produtos'})`}</button>
      </div>`;
    box.querySelectorAll('[data-tirar]').forEach(b => b.addEventListener('click', () => { skcSugFora.add(b.dataset.tirar); skcSugUsada = false; renderSkcSugestao(); }));
    box.querySelector('[data-ajustar]').addEventListener('click', () => skcAbrirAssistente(1));
    box.querySelector('[data-denovo]').addEventListener('click', () => { skcGerarSugestao(); renderSkcSugestao(); });
    box.querySelector('[data-usar]').addEventListener('click', skcUsarSugestao);
  }

  function skcUsarSugestao(){
    if(!skcSugestao) return;
    let n = 0;
    SKC_SUG_PERIODOS.forEach(per => per.etapas.forEach(et => skcOpcoesSug(et).forEach(p => {
      if(routineEntries.some(e => e.product.id === p.id && e.period === per.id)) return;
      const etapa = etapaDoProduto(p.category);
      if(routineEntries.filter(e => e.period === per.id && etapaDoProduto(e.category) === etapa).length >= MAX_OPCOES_POR_ETAPA) return;
      const why = (skcSugestao.comAtivo.get(p.id) || []).map(id => ativosData.find(a => a.id === id)).filter(Boolean).map(a => ({ nome: a.nome, mecanismo: a.mecanismo || '' }));
      routineEntries.push({ id: 'r' + Date.now() + Math.random().toString(36).slice(2, 6), category: p.category || 'Outros', product: p, period: per.id,
        frequency: 'diario', selectedDays: [], usage: p.usage || '', link: '', cupom: '', expanded: false, why });
      n++;
    })));
    skcSugUsada = true;
    renderJornada(); renderSkcProdutosEncontrados(); renderSkcSugestao();
    showToast(n ? `${n} ${n === 1 ? 'produto foi' : 'produtos foram'} para a Jornada da Rotina.` : 'Esses produtos já estavam na Jornada.');
    const j = document.getElementById('jornadaContainer'); if(j) j.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // "Sugerir rotina": lê o objetivo, soma as queixas que ele cita, escolhe os ativos e monta a rotina
  document.getElementById('btnSugerirAtivosObjetivo').addEventListener('click', () => {
    const texto = document.getElementById('skincareObjetivo').value.trim();
    const achadas = skcQueixasDoTexto(texto);
    if(!texto && !skcQueixas.size){ showToast('Descreva o objetivo do plano primeiro.'); return; }
    achadas.forEach(id => skcQueixas.add(id));
    skcTirarGenericas();
    if(!skcQueixas.size){
      showToast('Não encontrei queixas nesse objetivo. Tente outras palavras (ex: acne, manchas, oleosidade, rugas).');
      return;
    }
    if(achadas.length) skcQueixasEditadas = true;
    skcClassesOff.clear();
    skcAutoSelPara = null;
    skcAutoSelecionar();
    skcGerarSugestao();
    skcAtualizarBotaoAssistente();
    renderSkcProdutosEncontrados();
    renderSkcSugestao();
    const box = document.getElementById('skcSugestao'); if(box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- Compatibilidade do produto com a cliente (Plano de SkinCare) ----------
     Vem da anamnese e da avaliação (skcPerfilCliente, em plano-skincare.js) e dos pontos de atenção
     da lista de ingredientes (pontosDeAtencao, em catalogo.js). Não julga o produto: diz se serve
     para ESTA cliente agora. Evitar agora > Usar com atenção > Combina. */
  const ATIVOS_IRRITANTES = ['retinol', 'retinal', 'acido-glicolico', 'acido-salicilico', 'acido-latico', 'acido-mandelico', 'acido-azelaico', 'vitamina-c', 'lha', 'peroxido-benzoila', 'enxofre', 'acido-piruvico', 'acido-kojico'];
  function nivelGestantes(a){ return a.gestantesNivel || (a.gestantes ? 'sim' : 'nao'); }
  function perfilDaClienteAtual(){
    const perf = (typeof skcPerfilCliente !== 'undefined') ? skcPerfilCliente : null;
    return (perf && currentPatient && perf.pid === currentPatient.id) ? perf : null;
  }
  function compatibilidadeComCliente(prod){
    const perf = perfilDaClienteAtual();
    if(!perf) return null;
    const esc = t => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const nomeAtivo = a => String(a.nome || '').split(' (')[0];
    const ativos = (prod.ativos || []).map(id => ativosData.find(a => a.id === id)).filter(Boolean);
    const pontos = (typeof pontosDeAtencao === 'function') ? pontosDeAtencao(prod.outrosIngredientes) : [];
    const achou = id => { const r = pontos.find(x => x.id === id); return r && r.achados.length ? r : null; };
    const lista = r => r.achados.map(a => a.nome).slice(0, 3).join(', ');
    const evitar = t => ({ nivel: 'evitar', ordem: 2, icone: '✕', texto: '<b>Evitar agora:</b> ' + t });
    const atencao = t => ({ nivel: 'atencao', ordem: 1, icone: '!', texto: '<b>Usar com atenção:</b> ' + t });

    const fase = perf.gestante ? 'na gestação' : 'na lactação';
    const semEstudos = (perf.gestante || perf.lactante) ? ativos.filter(a => nivelGestantes(a) === 'sem_estudos') : [];
    if(perf.gestante || perf.lactante){
      const proibidos = ativos.filter(a => nivelGestantes(a) === 'nao');
      if(proibidos.length) return evitar(`tem ${esc(proibidos.map(nomeAtivo).join(', '))}, contraindicado ${fase} no Dicionário de Ativos.`);
    }
    if(perf.alergia){
      const al = perf.alergia.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      if(/fragr|perfum|parfum|cheiro/.test(al)){
        const r = achou('fragrancia') || achou('alergenos');
        if(r) return evitar(`contém ${esc(lista(r))}, e ${esc(perf.nome)} tem alergia declarada a fragrância.`);
      } else {
        const palavras = al.split(/[^a-z0-9]+/).filter(w => w.length >= 4);
        const itens = (typeof separarInci === 'function') ? separarInci(prod.outrosIngredientes) : [];
        const hit = itens.find(it => { const n = inciNormalizado(it); return palavras.some(w => n.includes(w)); })
          || ativos.map(nomeAtivo).find(n => palavras.some(w => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(w)));
        if(hit) return evitar(`contém ${esc(hit)}, e ${esc(perf.nome)} tem alergia declarada (${esc(perf.alergia)}).`);
      }
    }
    if(semEstudos.length) return atencao(`tem ${esc(semEstudos.map(nomeAtivo).join(', '))}, sem estudos de segurança ${fase}. Usar com orientação médica.`);
    if(perf.sensivel || perf.rosacea){
      const pele = perf.rosacea ? 'com rosácea' : 'sensível';
      for(const id of ['fragrancia', 'alergenos', 'alcool', 'oleos', 'conservantes']){
        const r = achou(id);
        if(r && !(id === 'alcool' && r.achados.every(a => a.noFim))) return atencao(`contém ${esc(r.rotulo.toLowerCase())} (${esc(lista(r))}), pode sensibilizar pele ${pele}. Fazer teste antes.`);
      }
      const fortes = ativos.filter(a => ATIVOS_IRRITANTES.includes(a.id));
      if(fortes.length) return atencao(`tem ${esc(fortes.map(nomeAtivo).join(', '))}: em pele ${pele}, começar 2 a 3 vezes por semana e observar.`);
    }
    if(perf.acne || perf.oleosa){
      const r = achou('comedogenicos');
      if(r) return atencao(`contém ${esc(lista(r))}, que pode obstruir poros em pele ${perf.acne ? 'com acne' : 'oleosa'}.`);
    }
    const porque = [];
    if(perf.gestante) porque.push('liberado na gestação');
    else if(perf.lactante) porque.push('liberado na lactação');
    if(perf.sensivel || perf.rosacea) porque.push('sem fragrância nem álcool secante');
    return { nivel: 'ok', ordem: 0, icone: '✓', texto: `<b>Combina com ${esc(perf.nome)}</b>${porque.length ? ': ' + porque.join(', ') : ''}.` };
  }

  function renderSkcProdutosEncontrados(){
    const container = document.getElementById('skcProdutosEncontrados');
    container.innerHTML = '';
    // Resumo ("27 produto(s) de Hidratante") fica acima da faixa de produtos, não dentro dela.
    let resumo = document.getElementById('skcProdutosResumo');
    if(!resumo){
      resumo = document.createElement('div');
      resumo.id = 'skcProdutosResumo';
      resumo.style.cssText = 'font-size:12.5px; color:var(--text-muted); margin:0 0 10px 2px;';
      container.parentNode.insertBefore(resumo, container);
    }
    resumo.textContent = '';
    resumo.hidden = true;

    const funcoesAtivas = Array.from(skcFuncaoContainer.querySelectorAll('.chip.selected')).map(c => c.dataset.funcao);

    if(skcAtivosDesejados.size === 0 && funcoesAtivas.length === 0){
      container.innerHTML = '<div class="registro-card empty-state">Escolha uma função de produto ou selecione ativos acima para ver as opções do Catálogo.</div>';
      return;
    }

    // Mesma regra do Dicionário de Ativos: conta o ativo marcado no cadastro do produto
    // e também o que aparece na lista de ingredientes (INCI). Assim, todo produto novo do
    // Catálogo entra na busca sem precisar de ajuste no assistente.
    const ativosPorProduto = new Map(); // id do produto -> { ids: [ativos], marcados: n }
    skcAtivosDesejados.forEach(aid => {
      const a = ativosData.find(x => x.id === aid);
      if(!a) return;
      produtosQueContemAtivo(a).forEach(x => {
        const reg = ativosPorProduto.get(x.id) || { ids: [], marcados: 0 };
        reg.ids.push(aid);
        if(!x.__pelaInci) reg.marcados++;
        ativosPorProduto.set(x.id, reg);
      });
    });
    const ativosDoProduto = p => (ativosPorProduto.get(p.id) || { ids: [] }).ids;
    const qtdAtivosDoProduto = p => ativosDoProduto(p).length;
    const compatCache = new Map();
    const compatDe = p => { if(!compatCache.has(p.id)) compatCache.set(p.id, compatibilidadeComCliente(p)); return compatCache.get(p.id); };
    const ordemCompat = p => { const c = compatDe(p); return c ? c.ordem : 0; };
    const ordenar = (a, b) => (qtdAtivosDoProduto(b) - qtdAtivosDoProduto(a)) ||
      (((ativosPorProduto.get(b.id) || {}).marcados || 0) - ((ativosPorProduto.get(a.id) || {}).marcados || 0)) ||
      (ordemCompat(a) - ordemCompat(b)) || ((b.nota || 0) - (a.nota || 0));
    let encontrados;
    if(funcoesAtivas.length > 0){
      // Tipo de produto escolhido: mostra TODOS desse tipo (ex.: os 14 protetores solares).
      // Os ativos escolhidos não escondem nada: só colocam primeiro quem os contém.
      encontrados = products.filter(p => funcoesAtivas.includes(p.category)).sort(ordenar);
    } else {
      // Só ativos escolhidos: mostra os produtos que contêm algum deles.
      encontrados = products.filter(p => qtdAtivosDoProduto(p) > 0).sort(ordenar);
    }

    // Paciente que mora fora do Brasil não vê produtos vendidos só no Brasil.
    // Vale o país de residência (aba Dados); sem país preenchido, vale a moeda da paciente.
    const paisPaciente = String((currentPatient && currentPatient.pais) || '').trim();
    const pacienteNoBrasil = paisPaciente
      ? /brasil|brazil/i.test(paisPaciente)
      : moedaAnamnesePaciente() === 'BRL';
    // E quem mora no Brasil não vê produtos vendidos só na Europa.
    encontrados = encontrados.filter(p => pacienteNoBrasil ? !p.apenasEuropa : !p.apenasBrasil);

    if(encontrados.length === 0){
      container.innerHTML = '<div class="registro-card empty-state">Nenhum produto do Catálogo corresponde a esses critérios ainda.</div>';
      return;
    }

    if(funcoesAtivas.length > 0){
      const comAtivos = skcAtivosDesejados.size ? encontrados.filter(p => qtdAtivosDoProduto(p) > 0).length : 0;
      resumo.textContent = `${encontrados.length} produto(s) de ${funcoesAtivas.join(', ')}` +
        (skcAtivosDesejados.size ? ` · ${comAtivos} com os ativos escolhidos (aparecem primeiro)` : '') +
        (perfilDaClienteAtual() ? ' · ordenados por compatibilidade com a cliente e nota' : '');
      resumo.hidden = false;
    }

    encontrados.forEach(prod => {
      const ativosMatch = ativosDoProduto(prod)
        .map(aid => ativosData.find(x => x.id === aid))
        .filter(Boolean);
      const onManha = routineEntries.some(e => e.product.id === prod.id && e.period === 'manha');
      const onNoite = routineEntries.some(e => e.product.id === prod.id && e.period === 'noite');

      const card = document.createElement('div');
      const compat = compatDe(prod);
      card.className = 'product-detail-card' + (compat && compat.nivel === 'evitar' ? ' compat-evitar' : '');
      const imgSrc = prod.image || 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20100%20100%22%3E%3Crect%20width%3D%22100%22%20height%3D%22100%22%20rx%3D%2216%22%20fill%3D%22%23f4ede8%22/%3E%3Cpath%20d%3D%22M40%2028h20v9l7%207v42a5%205%200%2001-5%205H38a5%205%200%2001-5-5V44l7-7z%22%20fill%3D%22none%22%20stroke%3D%22%238a7060%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22/%3E%3Cline%20x1%3D%2240%22%20y1%3D%2250%22%20x2%3D%2260%22%20y2%3D%2250%22%20stroke%3D%22%238a7060%22%20stroke-width%3D%224%22/%3E%3C/svg%3E';

      const nomesMatch = ativosMatch.map(a => String(a.nome || '').split(' (')[0]);

      card.innerHTML = `
        <img class="product-detail-thumb" src="${imgSrc}" alt="${prod.name}">
        <div class="product-detail-info">
          <div class="product-detail-top">
            <div class="product-detail-name">${prod.name}</div>
            <div class="product-detail-brand">${prod.brand}${prod.price ? ' · ' + faixaDePrecoUnica(prod.price, prod.apenasBrasil, prod.apenasEuropa) : ''}</div>
            ${prod.nota != null && typeof notaLinhaHTML === 'function' ? notaLinhaHTML(prod.nota) : ''}
            ${prod.category ? `<span class="category-chip" style="margin-top:4px;">${prod.category}</span>` : ''}
          </div>
          ${compat ? `<div class="compat ${compat.nivel}"><span aria-hidden="true">${compat.icone}</span><span>${compat.texto}</span></div>` : ''}
          ${prod.func ? `<div class="product-detail-func">${prod.func}</div>` : ''}
          ${ativosMatch.length > 0 ? `<div class="skc-tem-ativos"><b>Tem ${ativosMatch.length} dos ativos escolhidos:</b> ${nomesMatch.map(n => escHTML(n)).join(', ')}</div>` : ''}
          <div class="product-detail-actions">
            <button class="period-btn manha-btn ${onManha ? 'on' : ''}">☀ Manhã</button>
            <button class="period-btn noite-btn ${onNoite ? 'on' : ''}">☾ Noite</button>
          </div>
        </div>
      `;
      card.querySelector('.manha-btn').addEventListener('click', () => { toggleRoutineEntry(prod, 'manha', ativosMatch.map(a => ({ nome:a.nome, mecanismo:a.mecanismo || '' }))); renderSkcProdutosEncontrados(); });
      card.querySelector('.noite-btn').addEventListener('click', () => { toggleRoutineEntry(prod, 'noite', ativosMatch.map(a => ({ nome:a.nome, mecanismo:a.mecanismo || '' }))); renderSkcProdutosEncontrados(); });
      container.appendChild(card);
    });
  }

  renderSkcAtivosDesejadosChips();

  const modalAtivoOverlay = document.getElementById('modalAtivoOverlay');
  let currentAtivoIdx = -1;

  // Produtos com o ativo: os marcados no cadastro + os que têm algum dos INCI dele na lista de ingredientes.
  function termosInciDoAtivo(a){
    if(a.buscaInci === false) return []; // ex.: glicerina, presente em quase todos os produtos
    const termos = [];
    if(a.inci) termos.push(a.inci);
    // grupos marcados com detectar:false (ex.: "Não confundir") não entram na busca
    (Array.isArray(a.inciGrupos) ? a.inciGrupos : []).filter(g => g.detectar !== false)
      .forEach(g => (g.itens || []).forEach(it => it.inci && termos.push(it.inci)));
    return [...new Set(termos.map(t => t.toLowerCase().trim()).filter(t => t.length >= 6 && !t.startsWith('(')))];
  }
  function produtosQueContemAtivo(a){
    const termos = termosInciDoAtivo(a);
    const lista = [];
    products.forEach(p => {
      const marcado = (p.ativos || []).includes(a.id);
      let pelaInci = false, baixaConc = false;
      if(!marcado && termos.length){
        const ingredientes = String(p.outrosIngredientes || '').toLowerCase();
        const lista = ingredientes.split(',').map(x => x.replace(/\s*\((?:[a-z][a-z ]*)\)(?=\s)/g, '').trim().replace(/^[^a-z0-9]+|[^a-z0-9)]+$/g, '')).filter(Boolean);
        // Compara o ingrediente inteiro (ou o início dele, ex.: "niacinamide (5%)"), e não um pedaço do texto:
        // assim "betaine" não casa com "cocamidopropyl betaine", nem "retinol" com outro nome que só contenha a palavra.
        const casa = (item, t) => item === t || (item.startsWith(t) && /^\s*[(\/*]/.test(item.slice(t.length)));
        // posição do ativo na lista (a lista vai da maior para a menor quantidade)
        const idx = lista.findIndex(item => termos.some(t => casa(item, t)));
        // Ingredientes de formulação (ex.: dimeticona) só contam quando estão no topo da lista
        const foraDoLimite = idx >= 0 && a.buscaInciPosicaoMax && lista.length >= 6 && (idx + 1) / lista.length > a.buscaInciPosicaoMax;
        if(idx >= 0 && !foraDoLimite){
          pelaInci = true;
          baixaConc = lista.length >= 6 && (idx + 1) / lista.length > 2/3; // último terço da lista
        }
      }
      if(marcado || pelaInci) lista.push(Object.assign(Object.create(p), { __pelaInci: pelaInci, __baixaConc: baixaConc }));
    });
    // marcados primeiro, depois os encontrados pelo INCI e, por último, os de baixa concentração
    const peso = x => !x.__pelaInci ? 0 : (x.__baixaConc ? 2 : 1);
    return lista.sort((x, y) => peso(x) - peso(y));
  }

  function simNaoHTML(val){
    return val ? '<span class="ativo-badge-sim">Sim</span>' : '<span class="ativo-badge-nao">Não</span>';
  }
  // Mostra a resposta completa quando existe um texto (ex.: "Sim, em uso cosmético habitual*",
  // "Depende da matéria-prima*"); a cor segue o início do texto. Sem texto, usa o Sim/Não simples.
  function preencherSimNao(el, valorBool, texto){
    if(!texto){ el.innerHTML = simNaoHTML(valorBool); return; }
    const t = String(texto).trim();
    const cls = /^sim\b/i.test(t) ? 'ativo-badge-sim' : (/^n[ãa]o\b/i.test(t) ? 'ativo-badge-nao' : 'ativo-badge-neutro');
    el.innerHTML = `<span class="${cls}"></span>`;
    el.firstChild.textContent = t;
  }

  function openAtivoDetail(idx){
    currentAtivoIdx = idx;
    const a = ativosData[idx];
    document.getElementById('ativoDetailNome').textContent = a.nome;
    document.getElementById('ativoDetailMecanismo').textContent = a.mecanismo;
    document.getElementById('ativoDetailPh').textContent = a.ph;
    document.getElementById('ativoDetailDosagem').textContent = a.dosagem;
    document.getElementById('ativoDetailPeriodo').textContent = a.periodo;
    preencherSimNao(document.getElementById('ativoDetailVegano'), a.vegano, a.veganoTexto);
    preencherSimNao(document.getElementById('ativoDetailOrganico'), a.organico, a.organicoTexto);
    preencherSimNao(document.getElementById('ativoDetailGestantes'), a.gestantes, a.gestantesTexto);

    // INCI, principais ativos e nota de variação (aparecem só quando cadastrados)
    document.getElementById('ativoDetailInciBloco').style.display = a.inci ? 'block' : 'none';
    document.getElementById('ativoDetailInci').textContent = a.inci || '';
    document.getElementById('ativoDetailInci').style.fontStyle = String(a.inci || '').startsWith('(') ? 'normal' : '';
    document.getElementById('ativoDetailInciNota').textContent = a.inciNota || '';
    const compostos = Array.isArray(a.compostos) ? a.compostos : [];
    document.getElementById('ativoDetailCompostosBloco').style.display = compostos.length ? 'block' : 'none';
    const compWrap = document.getElementById('ativoDetailCompostos');
    compWrap.innerHTML = '';
    compostos.forEach(c => {
      // aceita "Madecassoside (Madecassosídeo)" → nome INCI + tradução
      const m = String(c).match(/^(.*?)\s*\((.*)\)\s*$/);
      const chip = document.createElement('span');
      chip.className = 'ativo-composto';
      chip.textContent = m ? m[1] : c;
      if(m){ const sm = document.createElement('small'); sm.textContent = ' · ' + m[2]; chip.appendChild(sm); }
      compWrap.appendChild(chip);
    });
    // INCI encontrados em formulações, separados por grupo (extratos x matérias-primas x constituintes)
    const grupos = Array.isArray(a.inciGrupos) ? a.inciGrupos : [];
    const gruposEl = document.getElementById('ativoDetailInciGrupos');
    const corpoGrupos = document.getElementById('ativoDetailInciGruposCorpo');
    corpoGrupos.innerHTML = '';
    let totalInci = 0;
    grupos.forEach(g => {
      const itens = Array.isArray(g.itens) ? g.itens : [];
      if(!itens.length) return;
      // Grupos fora da busca ("Não confundir", relacionados etc.) são só controle interno: não aparecem na ficha
      if(g.detectar === false) return;
      totalInci += itens.length;
      const t = document.createElement('div'); t.className = 'inci-grupo-titulo' + (g.detectar === false && g.alerta !== false ? ' alerta' : ''); t.textContent = g.titulo || '';
      corpoGrupos.appendChild(t);
      if(g.descricao){ const d = document.createElement('div'); d.className = 'inci-grupo-desc'; d.textContent = g.descricao; corpoGrupos.appendChild(d); }
      const tab = document.createElement('table'); tab.className = 'inci-tabela';
      itens.forEach(it => {
        const tr = document.createElement('tr');
        const c1 = document.createElement('td'); c1.textContent = it.inci || '';
        const c2 = document.createElement('td'); c2.textContent = it.significado || '';
        tr.appendChild(c1); tr.appendChild(c2); tab.appendChild(tr);
      });
      corpoGrupos.appendChild(tab);
    });
    gruposEl.style.display = totalInci ? 'block' : 'none';
    gruposEl.open = false;
    document.getElementById('ativoDetailInciGruposQtd').textContent = totalInci ? `(${totalInci})` : '';

    const notaEl = document.getElementById('ativoDetailNota');
    notaEl.style.display = a.nota ? 'block' : 'none';
    notaEl.textContent = a.nota || '';
    document.getElementById('ativoDetailClasse').innerHTML = classeTagsHTML(a.classe);
    document.getElementById('ativoDetailIncompatibilidade').textContent = a.incompatibilidade;
    document.getElementById('ativoDetailAnotacao').value = a.anotacao || '';

    const produtosContainer = document.getElementById('ativoProdutosContainer');
    produtosContainer.innerHTML = '';
    const produtosComEsteAtivo = produtosQueContemAtivo(a);
    document.getElementById('ativoProdutosQtd').textContent = produtosComEsteAtivo.length ? `(${produtosComEsteAtivo.length})` : '';
    if(produtosComEsteAtivo.length === 0){
      produtosContainer.innerHTML = '<div class="routine-empty" style="padding:14px 0;">Nenhum produto do catálogo cadastrado com este ativo ainda.</div>';
    } else {
      // Faixa horizontal de cartões com foto, nome e marca (em vez de uma lista vertical longa)
      const wrap = document.createElement('div');
      wrap.className = 'pca-carrossel-wrap';
      const faixa = document.createElement('div');
      faixa.className = 'pca-carrossel';
      const iconeFrasco = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 2h6v3.5l2 2V20a2 2 0 01-2 2H9a2 2 0 01-2-2V7.5l2-2z"/></svg>';
      produtosComEsteAtivo.forEach(p => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'pca-card';
        card.title = `${p.name} — ${p.brand || ''}`;
        card.innerHTML = `
          <div class="pca-card-foto">${p.image ? '<img alt="" loading="lazy">' : iconeFrasco}</div>
          <div class="pca-card-nome"></div>
          <div class="pca-card-marca"></div>`;
        if(p.image){ const img = card.querySelector('img'); img.src = p.image; img.alt = p.name; }
        card.querySelector('.pca-card-nome').textContent = p.name;
        if(p.__pelaInci){
          const origem = document.createElement('span');
          origem.className = 'pca-card-origem';
          origem.textContent = p.__baixaConc ? 'No INCI · baixa concentração' : 'Encontrado pelo INCI';
          origem.title = p.__baixaConc
            ? 'O ativo aparece no último terço da lista de ingredientes, o que indica uma quantidade pequena no produto.'
            : 'Este produto não estava marcado com o ativo, mas a lista de ingredientes contém um dos INCI dele.';
          if(p.__baixaConc){ origem.style.background = 'var(--gray-pill-bg)'; origem.style.color = 'var(--gray-pill-text)'; }
          card.insertBefore(origem, card.querySelector('.pca-card-nome'));
        }
        card.querySelector('.pca-card-marca').textContent = p.brand || '';
        card.addEventListener('click', () => {
          modalAtivoOverlay.classList.remove('open');
          openProduto(p.id);
        });
        faixa.appendChild(card);
      });
      const setaEsq = document.createElement('button');
      setaEsq.type = 'button'; setaEsq.className = 'pca-seta esq'; setaEsq.setAttribute('aria-label', 'Ver produtos anteriores');
      setaEsq.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 18l-6-6 6-6"/></svg>';
      const setaDir = document.createElement('button');
      setaDir.type = 'button'; setaDir.className = 'pca-seta dir'; setaDir.setAttribute('aria-label', 'Ver mais produtos');
      setaDir.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M9 18l6-6-6-6"/></svg>';
      const passo = () => Math.max(faixa.clientWidth * 0.8, 160);
      setaEsq.addEventListener('click', () => faixa.scrollBy({ left: -passo() }));
      setaDir.addEventListener('click', () => faixa.scrollBy({ left: passo() }));
      const atualizarSetas = () => {
        setaEsq.hidden = faixa.scrollLeft <= 4;
        setaDir.hidden = faixa.scrollLeft + faixa.clientWidth >= faixa.scrollWidth - 4;
      };
      faixa.addEventListener('scroll', atualizarSetas, { passive:true });
      // rolar com a roda do mouse também anda para os lados
      faixa.addEventListener('wheel', (e) => {
        if(Math.abs(e.deltaY) > Math.abs(e.deltaX) && faixa.scrollWidth > faixa.clientWidth){
          const noInicio = faixa.scrollLeft <= 0 && e.deltaY < 0;
          const noFim = faixa.scrollLeft + faixa.clientWidth >= faixa.scrollWidth - 1 && e.deltaY > 0;
          if(!noInicio && !noFim){ e.preventDefault(); faixa.scrollLeft += e.deltaY; }
        }
      }, { passive:false });
      wrap.appendChild(setaEsq); wrap.appendChild(faixa); wrap.appendChild(setaDir);
      produtosContainer.appendChild(wrap);
      requestAnimationFrame(atualizarSetas);
    }

    modalAtivoOverlay.classList.add('open');
  }

  document.getElementById('modalAtivoClose').addEventListener('click', () => modalAtivoOverlay.classList.remove('open'));
  modalAtivoOverlay.addEventListener('click', (e) => { if(e.target === modalAtivoOverlay) modalAtivoOverlay.classList.remove('open'); });
  document.getElementById('modalAtivoSalvarAnotacao').addEventListener('click', async () => {
    if(currentAtivoIdx >= 0){
      const ativo = ativosData[currentAtivoIdx];
      ativo.anotacao = document.getElementById('ativoDetailAnotacao').value;
      // Fica nas configurações DA SUA conta (tabela configuracoes_profissional, protegida por RLS):
      // nunca no ativo, que é compartilhado com todas as profissionais.
      const ok = await salvarConfig('ativos_anotacoes', anotacoesAtivosParaSalvar());
      if(ok) showToast(modoDemonstracao ? 'Anotação guardada só nesta tela (modo demonstração).' : 'Anotação salva — só você vê.');
      else return; // salvarConfig já avisou o motivo (sessão expirada ou banco)
    }
    modalAtivoOverlay.classList.remove('open');
  });
