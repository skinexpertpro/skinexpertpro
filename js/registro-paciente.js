/* Skin Expert Pro — Registro da Paciente: dados, avaliação cutânea e fotos de evolução.
   Arquivo 3 de 17: a ordem dos arquivos no index.html importa. */

  /* ================= REGISTRO DE PACIENTE MODULE ================= */
  let currentPatient = null;

  const patientPhotoDefaultIcon = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';

  function setPatientPhotoCircle(url, initials, color, bg){
    const circle = document.getElementById('patientPhotoCircle');
    const inner = document.getElementById('patientPhotoInner');
    circle.classList.toggle('has-photo', !!url);
    if(url){
      inner.style.background = '';
      inner.style.color = '';
      inner.innerHTML = `<img src="${url}" alt="Foto da cliente">`;
    } else if(initials){
      inner.style.background = bg || 'var(--tag-bg)';
      inner.style.color = color || 'var(--tag-text)';
      inner.innerHTML = `<span style="font-weight:700; font-size:26px;">${initials}</span>`;
    } else {
      inner.style.background = '';
      inner.style.color = '';
      inner.innerHTML = patientPhotoDefaultIcon;
    }
  }

  document.getElementById('patientPhotoCircle').addEventListener('click', () => {
    document.getElementById('patientPhotoInput').click();
  });

  document.getElementById('patientPhotoInput').addEventListener('change', async (e) => {
    let file = e.target.files[0];
    if(!file || !currentPatient) return;
    try { file = await prepararImagem(file); }
    catch(err){ showToast('Não foi possível abrir essa foto. Tente uma foto em JPG ou PNG.'); return; }

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = 300; canvas.height = 300;
        const ctx = canvas.getContext('2d');
        const side = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 300, 300);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

        setPatientPhotoCircle(dataUrl);
        currentPatient.foto_url = dataUrl;

        if(isPacienteReal(currentPatient)){
          const { error } = await supabaseClient.from('pacientes').update({ foto_url: dataUrl }).eq('id', currentPatient.id);
          if(error){ showToast('Não foi possível salvar a foto: ' + error.message); return; }
          await loadPacientesFromSupabase();
        } else {
          renderPacientesTable();
        }
        showToast('Foto atualizada!');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  // Busca a moeda de investimento definida na anamnese clínica mais recente da paciente,
  // para usar como referência de preço no Plano de SkinCare.
  async function carregarMoedaAnamnese(patient){
    if(!patient || !String(patient.id).includes('-')) return; // pula pacientes de demonstração
    try{
      const { data, error } = await supabaseClient
        .from('anamneses')
        .select('investimento_moeda')
        .eq('paciente_id', patient.id)
        .not('investimento_moeda', 'is', null)
        .order('respondida_em', { ascending: false })
        .limit(1)
        .maybeSingle();
      if(!error && data && data.investimento_moeda) patient.moedaAnamnese = data.investimento_moeda;
    } catch(e){ /* mantém a moeda padrão em caso de falha */ }
  }

  /* ---------- Troca de paciente: nada da paciente anterior pode ficar nos formulários ----------
     Antes, Anamnese Clínica, Avaliação Cutânea e Plano de SkinCare eram preenchidos na tela
     e nunca limpos: ao abrir outra paciente, os dados da anterior continuavam lá (e podiam
     ser salvos na ficha errada). */
  function limparFormulariosDaPaciente(){
    ['panel-anamnese', 'panel-avaliacao', 'panel-planoskincare'].forEach(id => {
      const painel = document.getElementById(id);
      if(!painel) return;
      painel.querySelectorAll('input, textarea, select').forEach(el => {
        if(el.type === 'checkbox' || el.type === 'radio') el.checked = el.defaultChecked;
        else if(el.tagName === 'SELECT'){
          let algum = false;
          Array.from(el.options).forEach(o => { o.selected = o.defaultSelected; algum = algum || o.defaultSelected; });
          if(!algum) el.selectedIndex = 0;
        }
        else if(!['button', 'submit', 'hidden', 'file'].includes(el.type)) el.value = el.defaultValue;
      });
    });
    // Anamnese: produtos de skincare e perguntas da integrativa
    ['skincareAtualContainer', 'skincareParadoContainer'].forEach(id => { const c = document.getElementById(id); if(c) c.innerHTML = ''; });
    try{ rsSincronizar(document.getElementById('panel-anamnese')); }catch(e){}
    const perguntas = document.getElementById('questionsContainer');
    if(perguntas){ perguntas.innerHTML = ''; addQuestionRow(); }
    const moedaInv = document.getElementById('paInvestimentoMoeda');
    if(moedaInv) moedaInv.dispatchEvent(new Event('change')); // refaz as faixas de investimento
    // Avaliação: cartões e chips marcados, seções abertas, Baumann
    document.querySelectorAll('#panel-avaliacao .selected').forEach(el => el.classList.remove('selected'));
    document.querySelectorAll('#panel-avaliacao .switch input[data-toggle-target]').forEach(inp => {
      const alvo = document.getElementById(inp.dataset.toggleTarget);
      if(alvo) alvo.classList.toggle('hidden', !inp.checked);
    });
    updateBaumannResult();
    const aviso = document.getElementById('avUltimaAviso');
    if(aviso) aviso.style.display = 'none';
    // Plano de SkinCare: rotina montada e filtros do assistente
    routineEntries.splice(0, routineEntries.length);
    try{ skcResetAssistente(); }catch(e){ skcAtivosDesejados.clear(); }
    try{ skcInvestimentoPara = null; }catch(e){}
    document.querySelectorAll('#panel-planoskincare .chip.selected').forEach(el => el.classList.remove('selected'));
    { const g = document.getElementById('skcAssistGestante'); if(g) g.checked = false; try{ skcGestanteAutoPara = null; }catch(e){} } // cada paciente começa sem o filtro; ele liga sozinho se ela for gestante/lactante
    try{ renderSkcAtivosDesejadosChips(); }catch(e){}
    try{ renderSkcProdutosEncontrados(); }catch(e){}
    renderJornada();
    updateSkincareMeta();
  }

  // A aba Avaliação Cutânea abre em branco, como a Anamnese Clínica: cada vez que salva, entra uma
  // avaliação nova no Histórico. A última avaliação salva fica guardada aqui para o Plano de SkinCare
  // (Baumann, fototipo e busca guiada) continuar sabendo como é a pele da cliente.
  let ultimaAvaliacaoSalva = null; // { pacienteId, av }
  let seqAvaliacaoCarregada = 0;
  async function carregarUltimaAvaliacao(p){
    const minhaVez = ++seqAvaliacaoCarregada;
    ultimaAvaliacaoSalva = null;
    if(!isPacienteReal(p)){ try{ updateSkincareMeta(); }catch(e){} return; }
    let av = null;
    try{
      const { data, error } = await supabaseClient.from('avaliacoes_cutaneas').select('*')
        .eq('paciente_id', p.id).order('data_avaliacao', { ascending: false }).limit(1);
      if(!error && data && data.length) av = data[0];
    }catch(e){}
    if(minhaVez !== seqAvaliacaoCarregada || !currentPatient || String(currentPatient.id) !== String(p.id)) return;
    ultimaAvaliacaoSalva = av ? { pacienteId: String(p.id), av } : null;
    try{ updateSkincareMeta(); }catch(e){}
  }
  function avaliacaoSalvaDaPaciente(){
    if(!ultimaAvaliacaoSalva || !currentPatient || ultimaAvaliacaoSalva.pacienteId !== String(currentPatient.id)) return null;
    return ultimaAvaliacaoSalva.av;
  }

  function openPatientRegistro(patientId, tab){
    const p = patients.find(x => x.id === patientId);
    if(!p) return;
    pushNavHistory();
    const trocouDePaciente = !currentPatient || String(currentPatient.id) !== String(p.id);
    currentPatient = p;
    if(trocouDePaciente){
      limparFormulariosDaPaciente();
      try{ limparEspecificas(); }catch(e){}
      carregarUltimaAvaliacao(p);
    }
    carregarMoedaAnamnese(p);

    document.getElementById('regBreadcrumbName').textContent = p.name;
    document.getElementById('regNome').value = p.name || '';
    document.getElementById('regStatus').value = p.status || 'Ativo';
    document.getElementById('regEmail').value = p.email || '';
    document.getElementById('regPhoneCode').value = p.phoneCode || '';
    document.getElementById('regPhoneNumber').value = p.phoneNumber || '';
    document.getElementById('regDataNascimento').value = p.dataNascimento || '';
    document.getElementById('regPais').value = p.pais || '';
    setPatientPhotoCircle(p.foto_url || '', initialsFromName(p.name), p.color, p.bg);
    atualizarHeaderPaciente(p);

    navItems.forEach(i => i.classList.remove('active'));
    const pacientesNavForRegistro = document.querySelector('.nav-item[data-view="pacientes"]');
    if(pacientesNavForRegistro) pacientesNavForRegistro.classList.add('active');
    views.forEach(v => v.classList.remove('active'));
    document.getElementById('view-registro-paciente').classList.add('active');
    pageTitle.textContent = 'Registro de Cliente';
    pageSubtitle.style.display = 'none';

    switchRegistroTab(tab || 'dados');
  }

  function switchRegistroTab(tabName){
    if(ehCelular() && ['planoskincare', 'recomendacoes'].includes(tabName)) tabName = 'dados'; // no celular essas abas ficam só no computador
    document.querySelectorAll('.registro-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.registro-panel').forEach(p => p.classList.remove('active'));
    const tabEl = document.querySelector(`.registro-tab[data-tab="${tabName}"]`);
    if(tabEl) tabEl.classList.add('active');
    const panel = document.getElementById('panel-' + tabName);
    if(panel){ panel.classList.add('active'); }
    else { document.getElementById('panel-placeholder').classList.add('active'); }
    if(tabName === 'planoskincare'){ updateSkincareMeta(); atualizarProdutosSeAntigo(); }
    if(tabName === 'fotos') renderFotosEvolucao();
    if(tabName === 'anamnese'){ try{ renderBlocosAnamnese(); }catch(e){} }
    if(tabName === 'recomendacoes') renderRecomendacoes(); // busca os planos da paciente aberta (inclusive os antigos)
    if(typeof ESPECIALIDADES !== 'undefined' && ESPECIALIDADES[tabName]){
      if(!areasAtuacao[tabName]){ switchRegistroTab('dados'); return; }
      carregarEspecifica(tabName);
    }
    if(tabName === 'historico'){
      renderAnamnesesRespondidas().then(updateHistoricoCountBadge);
      renderPlanosSkincareHistorico().then(updateHistoricoCountBadge);
      renderAvaliacoesHistorico().then(updateHistoricoCountBadge);
      try{ renderHofHistorico().then(updateHistoricoCountBadge); }catch(e){}
      try{ renderMensagensDaPaciente(); }catch(e){} // mensagens de WhatsApp enviadas para esta paciente
    }
  }

  document.querySelectorAll('.registro-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      if(tab.dataset.soon){ showToast('Esta aba estará disponível em breve'); return; }
      switchRegistroTab(tab.dataset.tab);
    });
  });

  document.getElementById('breadcrumbPacientes').addEventListener('click', () => {
    navItems.forEach(i => i.classList.remove('active'));
    views.forEach(v => v.classList.remove('active'));
    document.getElementById('view-pacientes').classList.add('active');
    const pacientesNav = document.querySelector('.nav-item[data-view="pacientes"]');
    if(pacientesNav) pacientesNav.classList.add('active');
    pageTitle.textContent = 'Clientes';
    pageSubtitle.textContent = 'Gerencie a lista de clientes da clínica';
    pageSubtitle.style.display = 'block';
  });

  document.getElementById('btnSalvarAlteracoes').addEventListener('click', async () => {
    if(!currentPatient){ showToast('Nenhuma cliente selecionada.'); return; }

    const nome = document.getElementById('regNome').value.trim();
    const status = document.getElementById('regStatus').value;
    const email = document.getElementById('regEmail').value.trim();
    const phoneCode = document.getElementById('regPhoneCode').value;
    const phoneNumber = document.getElementById('regPhoneNumber').value.trim();
    const dataNascimento = document.getElementById('regDataNascimento').value;
    const pais = document.getElementById('regPais').value.trim();

    if(!nome){ showToast('O nome completo é obrigatório.'); return; }
    if(!phoneNumber){ showToast('O telefone / WhatsApp é obrigatório.'); return; }
    if(!phoneCode){ showToast('Selecione o código do país do telefone.'); document.getElementById('regPhoneCode').focus(); return; }

    const duplicada = encontrarPacienteDuplicado(nome, phoneNumber, currentPatient.id);
    if(duplicada){ showToast('Já existe uma cliente cadastrada com esse nome e telefone: ' + duplicada.name); return; }

    if(isPacienteReal(currentPatient)){
      const { error } = await supabaseClient.from('pacientes').update({
        nome, status, email,
        telefone_codigo: phoneCode, telefone_numero: phoneNumber,
        data_nascimento: dataNascimento || null, pais: pais || null,
      }).eq('id', currentPatient.id);

      if(error){ showToast('Erro ao salvar: ' + error.message); return; }
      const antiga = currentPatient;
      await loadPacientesFromSupabase();
      // a lista foi recarregada: a paciente aberta passa a ser a versão nova (com o país de residência atualizado)
      const nova = patients.find(x => String(x.id) === String(antiga.id));
      if(nova){
        if(antiga.moedaAnamnese) nova.moedaAnamnese = antiga.moedaAnamnese;
        currentPatient = nova;
      }
    } else {
      Object.assign(currentPatient, {
        name: nome, status, email, phoneCode, phoneNumber,
        phone: [phoneCode, phoneNumber].filter(Boolean).join(' '),
        dataNascimento, pais, age: calcularIdade(dataNascimento),
      });
      renderPacientesTable();
    }

    document.getElementById('regBreadcrumbName').textContent = nome;
    try{ renderSkcProdutosEncontrados(); }catch(e){} // país mudou: os preços da rotina passam para a moeda nova
    showToast('Dados salvos com sucesso!');
  });
  // Excluir cadastro e Exportar dados (LGPD): ver o bloco "LGPD — DIREITOS DA PACIENTE" mais abaixo.

  /* ================= ABA ANAMNESES: Clínica (saúde + estilo de vida), Facial e Corporal =================
     Blocos gravados em anamneses.blocos / links_anamnese.blocos: 'saude', 'facial', 'corporal'.
     Ficha antiga (sem "blocos") = saúde + facial. Cada anamnese pode ter perguntas da profissional
     (config "perguntas_anamnese"), que vão congeladas no link (links_anamnese.perguntas). */
  const BLOCOS_AN = { saude: 'Anamnese Clínica', facial: 'Anamnese Facial', corporal: 'Anamnese Corporal', hof: 'Anamnese de Procedimentos Injetáveis' };
  const SUB_AN = { saude: 'Saúde e estilo de vida', facial: 'Descobrindo a sua pele, rotina de skincare e investimento', corporal: 'Incômodos, dores, retenção, cirurgias e pressão', hof: 'Queixa, procedimentos anteriores e saúde' };
  const SEG_BLOCO = { clinica: 'saude', facial: 'facial', corporal: 'corporal', hof: 'hof' };
  const BLOCO_SEG = { saude: 'clinica', facial: 'facial', corporal: 'corporal', hof: 'hof' };
  const MIN_AN = { saude: 4, facial: 5, corporal: 2, hof: 5 };
  const ICONE_AN = {
    saude: '<path d="M12 21s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 11c0 5.5-7 10-7 10z"/>',
    facial: '<circle cx="12" cy="12" r="8"/><path d="M9 14c1.5 1.2 4.5 1.2 6 0M9.5 10h.01M14.5 10h.01"/>',
    corporal: '<circle cx="12" cy="5" r="2"/><path d="M12 7v7M8 10h8M10 21l2-7 2 7"/>',
  };
  // Ícones novos (estilo 2D Linha, contorno vinho e sem fundo): Clínica, Facial e Corporal.
  const ICONE_AN_2D = {
    hof: '<svg width="44" height="44" viewBox="0 0 100 100" fill="none" stroke="#4a1524" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(-45 50 50)"><path d="M10 50h12"/><path d="M22 45h6v10h-6z"/><rect x="28" y="39" width="38" height="22" rx="3"/><path d="M66 31v38M66 50h14M80 40v20"/><path d="M36 39v8M44 39v6M52 39v8M60 39v6" stroke-width="3"/></g><path d="M12 88c0 3 2 5 4.5 5s4.5-2 4.5-5-4.5-8-4.5-8-4.5 5-4.5 8z" stroke-width="3"/></svg>',
    saude: '<svg width="44" height="44" viewBox="0 0 100 100" fill="none" stroke="#4a1524" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
      + '<path d="M50 86C26 70 14 57 14 40a18 18 0 0136-6 18 18 0 0136 6c0 17-12 30-36 46z" stroke-width="3.6"/>'
      + '<path d="M30 50h10l5-10 8 20 5-10h12" stroke-width="3.4"/></svg>',
    facial: '<img src="img/icone-anamnese-facial.png" width="44" height="44" alt="">',
    corporal: '<svg width="44" height="44" viewBox="-6 -4 112 112" fill="none" stroke="#4a1524" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.8" aria-hidden="true">'
      + '<path d="M27 1C27 6 22 11 23 17C24 23 31 25 42 22"/><path d="M73 1C73 6 78 11 77 17C76 23 69 25 58 22"/>'
      + '<path d="M31 25C34 33 35 43 32 49C29 55 23 62 22 72C21 82 23 92 25 101"/><path d="M69 25C66 33 65 43 68 49C71 55 77 62 78 72C79 82 77 92 75 101"/>'
      + '<path d="M50 50v4" stroke-width="3.6"/><path d="M25 64C40 68 60 68 75 64"/><path d="M27 69C38 72 46 80 50 88C54 80 62 72 73 69"/><path d="M50 88V101"/></svg>',
  };
  const ICONE_LINK_AN = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 13a5 5 0 007.07 0l1.93-1.93a5 5 0 00-7.07-7.07L10.5 5.5"/><path d="M14 11a5 5 0 00-7.07 0l-1.93 1.93a5 5 0 007.07 7.07L13.5 18.5"/></svg>';
  let anStatusCache = { pid: null, status: {} }; // { bloco: { estado: 'respondida'|'pendente', em: Date, porCliente, token } }
  let anSegAtual = 'clinica';
  let perguntasAn = { saude: [], facial: [], corporal: [] }; // [{ id, texto, tipo: 'texto'|'sn', ativa }]
  let perguntasAnCarregadas = false;

  function blocosDaFicha(a){ return Array.isArray(a.blocos) ? a.blocos : ['saude', 'facial']; }
  async function statusBlocosAnamnese(p){
    const status = {};
    if(!p || !isPacienteReal(p)){
      (demoAnamnesesPorPaciente[p && p.id] || []).forEach(a => blocosDaFicha(a).forEach(b => { if(!status[b]) status[b] = { estado: 'respondida', em: new Date(a.respondida_em), porCliente: !!a.token }; }));
      return status;
    }
    const [{ data: fichas }, { data: links }] = await Promise.all([
      supabaseClient.from('anamneses').select('blocos, respondida_em, token').eq('paciente_id', p.id).order('respondida_em', { ascending: false }),
      supabaseClient.from('links_anamnese').select('blocos, respondida, created_at, token').eq('paciente_id', p.id).eq('respondida', false).order('created_at', { ascending: false }),
    ]);
    (fichas || []).forEach(a => blocosDaFicha(a).forEach(b => { if(!status[b]) status[b] = { estado: 'respondida', em: new Date(a.respondida_em), porCliente: !!a.token }; }));
    (links || []).forEach(l => {
      const bl = Array.isArray(l.blocos) ? l.blocos : ['saude', 'facial'];
      const em = new Date(l.created_at);
      bl.forEach(b => { if(!status[b] || (status[b].estado === 'respondida' && status[b].em < em)) status[b] = { estado: 'pendente', em, token: l.token }; });
    });
    return status;
  }
  const dataCurtaAn = d => (d && !isNaN(d)) ? d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';

  /* ---------- Perguntas da profissional ---------- */
  async function carregarPerguntasAn(){
    if(perguntasAnCarregadas) return;
    perguntasAnCarregadas = true;
    try{
      const v = await lerConfig('perguntas_anamnese');
      if(v && typeof v === 'object') ['saude', 'facial', 'corporal'].forEach(b => { perguntasAn[b] = Array.isArray(v[b]) ? v[b].filter(q => q && q.texto) : []; });
    }catch(e){}
  }
  const perguntasAtivas = b => (perguntasAn[b] || []).filter(q => q.ativa !== false);
  function renderExtrasAn(){
    const b = SEG_BLOCO[anSegAtual], box = document.getElementById('anExtrasCampos');
    if(!box) return;
    const ativas = perguntasAtivas(b);
    if(!ativas.length){
      box.innerHTML = `<p class="an-extras-vazio">Nenhuma pergunta sua na ${BLOCOS_AN[b]}. Use "Editar minhas perguntas" para criar.</p>`;
      return;
    }
    box.innerHTML = '<div class="form-grid">' + ativas.map(q => `<div class="form-field"${q.tipo === 'sn' ? '' : ' style="grid-column:1 / -1;"'}>
      <label for="paExtra_${escHTML(q.id)}">${escHTML(q.texto)}</label>
      ${q.tipo === 'sn'
        ? `<select class="anamnese-select" id="paExtra_${escHTML(q.id)}" data-perg-id="${escHTML(q.id)}"><option>Selecionar</option><option>Não</option><option>Sim</option></select>`
        : `<input type="text" id="paExtra_${escHTML(q.id)}" data-perg-id="${escHTML(q.id)}">`}
    </div>`).join('') + '</div>';
  }
  function respostasExtrasDoPainel(b){
    return perguntasAtivas(b).map(q => {
      const el = document.getElementById('paExtra_' + q.id);
      const v = el ? String(el.value || '').trim() : '';
      return { bloco: b, pergunta: q.texto, tipo: q.tipo, resposta: /^Selecionar/.test(v) ? '' : v };
    }).filter(x => x.resposta);
  }
  function renderEditorPerguntasAn(){
    const b = SEG_BLOCO[anSegAtual];
    document.getElementById('pergAnTitulo').textContent = 'Minhas perguntas · ' + BLOCOS_AN[b];
    document.getElementById('pergAnSub').textContent = 'Valem para todas as clientes. Ative só as que quiser usar agora.';
    const lista = document.getElementById('pergAnLista');
    const qs = perguntasAn[b] || [];
    if(!qs.length){ lista.innerHTML = '<p class="an-extras-vazio">Você ainda não criou nenhuma pergunta aqui.</p>'; return; }
    lista.innerHTML = qs.map((q, i) => `<div class="perg-an-item${q.ativa === false ? ' inativa' : ''}">
      <label class="switch" title="${q.ativa === false ? 'Desativada' : 'Ativa'}"><input type="checkbox" data-perg-ativa="${i}" ${q.ativa === false ? '' : 'checked'} aria-label="Pergunta ativa"><span class="switch-slider"></span></label>
      <div class="perg-an-txt"><b>${escHTML(q.texto)}</b><small>${q.tipo === 'sn' ? 'Sim ou Não' : 'Resposta escrita'} · ${q.ativa === false ? 'desativada' : 'ativa'}</small></div>
      <button type="button" class="comanda-apagar" data-perg-apagar="${i}" title="Apagar pergunta" aria-label="Apagar pergunta">${typeof ICONE_LIXEIRA !== 'undefined' ? ICONE_LIXEIRA : '×'}</button>
    </div>`).join('');
    lista.querySelectorAll('[data-perg-ativa]').forEach(cb => cb.addEventListener('change', async () => {
      const q = perguntasAn[b][+cb.dataset.pergAtiva]; q.ativa = cb.checked;
      await salvarConfig('perguntas_anamnese', perguntasAn); renderEditorPerguntasAn(); renderExtrasAn();
    }));
    lista.querySelectorAll('[data-perg-apagar]').forEach(btn => btn.addEventListener('click', async () => {
      const q = perguntasAn[b][+btn.dataset.pergApagar];
      if(!confirm(`Apagar a pergunta "${q.texto}"?\n\nAs respostas que as clientes já deram continuam guardadas nas fichas.`)) return;
      perguntasAn[b].splice(+btn.dataset.pergApagar, 1);
      await salvarConfig('perguntas_anamnese', perguntasAn); renderEditorPerguntasAn(); renderExtrasAn();
    }));
  }
  document.getElementById('btnEditarPerguntasAn').addEventListener('click', async () => {
    await carregarPerguntasAn();
    renderEditorPerguntasAn();
    document.getElementById('pergAnTexto').value = '';
    document.getElementById('modalPerguntasAnOverlay').classList.add('open');
    setTimeout(() => document.getElementById('pergAnTexto').focus(), 50);
  });
  async function adicionarPerguntaAn(){
    const t = document.getElementById('pergAnTexto').value.trim();
    if(!t){ showToast('Escreva a pergunta.'); return; }
    const b = SEG_BLOCO[anSegAtual];
    perguntasAn[b].push({ id: 'q' + Date.now().toString(36), texto: t, tipo: document.getElementById('pergAnTipo').value, ativa: true });
    const ok = await salvarConfig('perguntas_anamnese', perguntasAn);
    document.getElementById('pergAnTexto').value = '';
    renderEditorPerguntasAn(); renderExtrasAn();
    if(ok !== false) showToast('Pergunta adicionada.');
  }
  document.getElementById('pergAnAdicionar').addEventListener('click', adicionarPerguntaAn);
  document.getElementById('pergAnTexto').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); adicionarPerguntaAn(); } });
  const fecharPerguntasAn = () => document.getElementById('modalPerguntasAnOverlay').classList.remove('open');
  document.getElementById('pergAnFechar').addEventListener('click', fecharPerguntasAn);
  document.getElementById('modalPerguntasAnOverlay').addEventListener('click', e => { if(e.target.id === 'modalPerguntasAnOverlay') fecharPerguntasAn(); });

  /* ---------- Clínica · Facial · Corporal ---------- */
  function setSegAn(seg){
    if(seg === 'hof' && !(typeof areasAtuacao !== 'undefined' && areasAtuacao.hof)) seg = 'clinica';
    anSegAtual = seg;
    const painel = document.getElementById('panel-anamnese');
    // Harmonização: a anamnese tem tela própria (harmonizacao.js), sem os campos e o botão das outras
    painel.classList.toggle('an-modo-hof', seg === 'hof');
    if(seg === 'hof'){
      painel.querySelectorAll('[data-an-seg]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.anSeg === seg)));
      renderResumoCardsAn();
      return;
    }
    painel.querySelectorAll('.anamnese-card[data-an]').forEach(c => { c.style.display = c.dataset.an === seg ? '' : 'none'; });
    painel.querySelectorAll('[data-an-seg]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.anSeg === seg)));
    let n = 0;
    painel.querySelectorAll('.anamnese-card').forEach(c => { const num = c.querySelector('.an-num'); if(num && c.style.display !== 'none' && c.offsetParent !== null) num.textContent = ++n; });
    if(!n){ // painel ainda escondido: numera pelo que vai aparecer
      painel.querySelectorAll('.anamnese-card').forEach(c => { const num = c.querySelector('.an-num'); if(num && c.style.display !== 'none') num.textContent = ++n; });
    }
    document.getElementById('btnSalvarAnamnese').textContent = 'Salvar ' + BLOCOS_AN[SEG_BLOCO[seg]];
    renderExtrasAn();
    renderResumoCardsAn();
  }
  document.querySelectorAll('#panel-anamnese [data-an-seg]').forEach(b => b.addEventListener('click', () => setSegAn(b.dataset.anSeg)));

  function renderResumoCardsAn(){
    const box = document.getElementById('anResumo');
    if(!box) return;
    let status = anStatusCache.pid === (currentPatient && currentPatient.id) ? anStatusCache.status : {};
    const comHof = typeof areasAtuacao !== 'undefined' && !!areasAtuacao.hof;
    const segHof = document.getElementById('anSegHof');
    if(segHof) segHof.hidden = !comHof;
    if(comHof && typeof hofStatusAnamnese === 'function') status = Object.assign({}, status, { hof: hofStatusAnamnese() || undefined });
    box.classList.toggle('com-hof', comHof);
    box.innerHTML = ['saude', 'facial', 'corporal'].concat(comHof ? ['hof'] : []).map(b => {
      const st = status[b];
      const estado = !st ? ['nao', 'Não preenchida'] : st.estado === 'pendente' ? ['pendente', 'Link enviado · ' + dataCurtaAn(st.em)] : ['respondida', (st.porCliente ? 'Respondida pela cliente · ' : 'Preenchida por você · ') + dataCurtaAn(st.em)];
      const botoes = st && st.estado === 'respondida'
        ? `<button type="button" class="an-card-btn" data-an-ver="${b}">Ver respostas</button><button type="button" class="an-card-btn forte" data-an-gerar="${b}">${ICONE_LINK_AN} Gerar link</button>`
        : st && st.estado === 'pendente'
        ? `<button type="button" class="an-card-btn" data-an-copiar="${escHTML(st.token || '')}" data-an-bloco="${b}">Copiar link de novo</button><button type="button" class="an-card-btn" data-an-preencher="${b}">Preencher aqui</button>`
        : `<button type="button" class="an-card-btn" data-an-preencher="${b}">Preencher aqui</button><button type="button" class="an-card-btn forte" data-an-gerar="${b}">${ICONE_LINK_AN} Gerar link</button>`;
      return `<div class="an-card${BLOCO_SEG[b] === anSegAtual ? ' ativo' : ''}">
        <div class="an-card-topo">${ICONE_AN_2D[b] ? `<div class="an-card-ic sem-fundo">${ICONE_AN_2D[b]}</div>` : `<div class="an-card-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#94662a" stroke-width="2" aria-hidden="true">${ICONE_AN[b]}</svg></div>`}
          <div class="an-card-nome"><b>${BLOCOS_AN[b]}</b><small>${SUB_AN[b]}</small></div></div>
        <span class="an-bloco-estado ${estado[0]}">${estado[1]}</span>
        <div class="an-card-acoes">${botoes}</div>
      </div>`;
    }).join('');
    box.querySelectorAll('[data-an-ver]').forEach(x => x.addEventListener('click', () => { if(x.dataset.anVer === 'hof') setSegAn('hof'); else switchRegistroTab('historico'); }));
    box.querySelectorAll('[data-an-gerar]').forEach(x => x.addEventListener('click', () => { if(x.dataset.anGerar === 'hof') hofGerarLink(); else abrirEnvioAnamnese({ alvo: x.dataset.anGerar }); }));
    box.querySelectorAll('[data-an-preencher]').forEach(x => x.addEventListener('click', () => {
      setSegAn(BLOCO_SEG[x.dataset.anPreencher]);
      const c = document.querySelector('#panel-anamnese .anamnese-card[data-an="' + BLOCO_SEG[x.dataset.anPreencher] + '"]');
      if(c) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
    box.querySelectorAll('[data-an-copiar]').forEach(x => x.addEventListener('click', () => {
      if(!x.dataset.anCopiar) return;
      if(x.dataset.anBloco === 'hof'){ hofMostrarLink(x.dataset.anCopiar, false); return; }
      document.getElementById('linkGeradoInput').value = enderecoPublico() + '?anamnese=' + x.dataset.anCopiar;
      document.getElementById('modalLinkGeradoOverlay').classList.add('open');
    }));
  }

  async function renderBlocosAnamnese(){
    const p = currentPatient;
    if(!p) return;
    await carregarPerguntasAn();
    const status = await statusBlocosAnamnese(p);
    if(currentPatient !== p) return;
    anStatusCache = { pid: p.id, status };
    if(typeof areasAtuacao !== 'undefined' && areasAtuacao.hof && typeof hofCarregar === 'function'){ try{ await hofCarregar(true); }catch(e){} if(currentPatient !== p) return; }
    setSegAn(anSegAtual);
  }

  // Próximo atendimento da cliente (hoje em diante), com os serviços dele
  function proximoAtendimentoDaPaciente(pid){
    const hoje = dateKey(new Date());
    let melhor = null;
    Object.keys(appointments || {}).forEach(k => {
      if(k < hoje) return;
      (appointments[k] || []).forEach(a => {
        if(a.type === 'block' || a.status === 'cancelado' || String(a.pacienteId) !== String(pid)) return;
        const chave = k + ' ' + (a.time || '');
        if(!melhor || chave < melhor.chave) melhor = { chave, key: k, hora: a.time || '', servicos: String(a.servico || '').split(',').map(x => x.trim()).filter(Boolean) };
      });
    });
    return melhor;
  }
  function blocosDosServicos(nomes){
    const r = new Set(), porServico = {};
    nomes.forEach(n => {
      const sv = (servicosData || []).find(x => semAcento(x.nome) === semAcento(n));
      const bl = sv ? blocosAnamneseDoServico(sv) : blocosAnamnesePeloNome(n);
      bl.forEach(b => { r.add(b); if(!porServico[b]) porServico[b] = n; });
    });
    return { blocos: [...r], porServico };
  }

  /* ---------- Janela de envio: uma anamnese (alvo) ou várias ---------- */
  let envAnPaciente = null;
  const ENV_IDS = { saude: 'envAnSaude', facial: 'envAnFacial', corporal: 'envAnCorporal', hof: 'envAnHof' };
  const CAP_AN = { saude: 'Saude', facial: 'Facial', corporal: 'Corporal', hof: 'Hof' };
  const blocosMarcadosEnvio = () => ['saude', 'facial', 'corporal', 'hof'].filter(b => { const el = document.getElementById(ENV_IDS[b]); return el.checked && !el.closest('label').hidden; });
  function atualizarTempoEnvioAn(){
    const bl = blocosMarcadosEnvio();
    const min = Math.max(1, Math.round(bl.reduce((t, b) => t + MIN_AN[b] + perguntasAtivas(b).length * 0.4, 0)));
    document.getElementById('envAnTempo').textContent = bl.length ? `Leva cerca de ${min} minutos para a cliente responder.` : 'Marque pelo menos uma anamnese.';
    document.getElementById('envAnWhats').disabled = !bl.length;
    document.getElementById('envAnCopiar').disabled = !bl.length;
  }
  Object.values(ENV_IDS).forEach(id => document.getElementById(id).addEventListener('change', atualizarTempoEnvioAn));

  async function abrirEnvioAnamnese(opts){
    opts = opts || {};
    if(!currentPatient){ showToast('Selecione uma cliente primeiro.'); return; }
    const p = currentPatient;
    envAnPaciente = p;
    await carregarPerguntasAn();
    const status = Object.assign({}, anStatusCache.pid === p.id ? anStatusCache.status : await statusBlocosAnamnese(p));
    const comHof = typeof areasAtuacao !== 'undefined' && !!areasAtuacao.hof;
    if(comHof && typeof hofStatusAnamnese === 'function'){ try{ const h = hofStatusAnamnese(); if(h) status.hof = h; else delete status.hof; }catch(e){} }
    const respondida = b => status[b] && status[b].estado === 'respondida';
    const alvo = opts.alvo || null;
    let marcar = [], porServico = {}, nota = '';
    const prox = proximoAtendimentoDaPaciente(p.id);
    const quando = prox ? (() => { const [a, m, d] = prox.key.split('-'); return ` · próximo atendimento: <b>${escHTML(prox.servicos.join(', '))}</b>, ${d}/${m}${prox.hora ? ' às ' + escHTML(prox.hora) : ''}`; })() : '';
    if(alvo){
      document.getElementById('envAnTitulo').textContent = 'Link da ' + BLOCOS_AN[alvo];
      document.getElementById('envAnSub').innerHTML = `Para <b>${escHTML(p.name)}</b>. Ela vai responder:`;
      marcar = [alvo];
      if(alvo !== 'saude' && !respondida('saude')){
        marcar.push('saude');
        nota = 'Ela ainda não respondeu a parte de saúde, por isso a Anamnese Clínica já vem marcada. Gestação, alergias, medicamentos e cirurgias importam para qualquer atendimento.';
      }
    } else {
      document.getElementById('envAnTitulo').textContent = 'Enviar anamneses';
      if(prox && prox.servicos.length){
        const r = blocosDosServicos(prox.servicos); porServico = r.porServico;
        marcar = r.blocos.filter(b => !respondida(b));
      }
      if(!respondida('saude')) marcar.push('saude');
      document.getElementById('envAnSub').innerHTML = `Para <b>${escHTML(p.name)}</b>${quando || ' · sem atendimento agendado'}.`;
    }
    ['saude', 'facial', 'corporal', 'hof'].forEach(b => {
      const cb = document.getElementById(ENV_IDS[b]), item = cb.closest('label');
      const fixo = alvo === b;
      item.hidden = (!!alvo && !fixo && !(b === 'saude')) || (b === 'hof' && !comHof);
      if(alvo === 'saude' && b !== 'saude') item.hidden = true;
      cb.checked = marcar.includes(b);
      cb.disabled = fixo;
      item.classList.toggle('fixo', fixo);
      document.getElementById('envAnNome' + CAP_AN[b]).textContent = (alvo && !fixo && b === 'saude') ? 'Incluir a Anamnese Clínica' : BLOCOS_AN[b];
      const tag = document.getElementById('envAnTag' + CAP_AN[b]);
      const st = status[b];
      if(st && st.estado === 'respondida'){ tag.textContent = 'Respondida ' + dataCurtaAn(st.em); tag.className = 'serv-an-tag ok'; tag.hidden = false; }
      else if(alvo && b === 'saude' && !fixo){ tag.textContent = 'Nunca respondida'; tag.className = 'serv-an-tag'; tag.hidden = false; }
      else if(porServico[b]){ tag.textContent = porServico[b]; tag.className = 'serv-an-tag'; tag.hidden = false; }
      else tag.hidden = true;
    });
    const notaEl = document.getElementById('envAnNota');
    notaEl.textContent = nota; notaEl.hidden = !nota;
    document.getElementById('envAnAviso').innerHTML = '';
    atualizarTempoEnvioAn();
    document.getElementById('modalEnvioAnamneseOverlay').classList.add('open');
  }
  function fecharEnvioAnamnese(){ document.getElementById('modalEnvioAnamneseOverlay').classList.remove('open'); }
  document.getElementById('envAnCancelar').addEventListener('click', fecharEnvioAnamnese);
  document.getElementById('modalEnvioAnamneseOverlay').addEventListener('click', e => { if(e.target.id === 'modalEnvioAnamneseOverlay') fecharEnvioAnamnese(); });

  async function criarLinkAnamnese(){
    const p = envAnPaciente;
    if(!p) return null;
    const { data: userData } = await supabaseClient.auth.getUser();
    if(!userData || !userData.user){ showToast('Faça login com uma conta real (fora do modo demonstração) para gerar o link.'); return null; }
    const blocos = blocosMarcadosEnvio();
    if(!blocos.length){ showToast('Marque pelo menos uma anamnese.'); return null; }
    const perguntas = [];
    blocos.forEach(b => perguntasAtivas(b).forEach(q => perguntas.push({ id: q.id, bloco: b, texto: q.texto, tipo: q.tipo })));
    const { data, error } = await supabaseClient.from('links_anamnese')
      .insert({ paciente_id: p.id, paciente_nome: p.name, profissional_id: userData.user.id, blocos, perguntas: perguntas.length ? perguntas : null })
      .select().single();
    if(error){ showToast('Não foi possível gerar o link: ' + error.message); return null; }
    renderBlocosAnamnese();
    if(blocos.includes('hof') && typeof hofCarregar === 'function'){ try{ hofCarregar(true); }catch(e){} }
    return enderecoPublico() + (blocos.length === 1 && blocos[0] === 'hof' ? '?harmonizacao=' : '?anamnese=') + data.token;
  }
  document.getElementById('envAnCopiar').addEventListener('click', async (e) => {
    const btn = e.currentTarget; btn.disabled = true;
    try{
      const link = await criarLinkAnamnese();
      if(!link) return;
      fecharEnvioAnamnese();
      document.getElementById('linkGeradoInput').value = link;
      document.getElementById('modalLinkGeradoOverlay').classList.add('open');
    } finally { btn.disabled = false; }
  });
  document.getElementById('envAnWhats').addEventListener('click', async (e) => {
    const btn = e.currentTarget; btn.disabled = true;
    try{
      const p = envAnPaciente;
      const link = await criarLinkAnamnese();
      if(!link) return;
      fecharEnvioAnamnese();
      abrirEnvioMensagem({ paciente: p, modelo: 'enviar_anamnese', link });
    } finally { btn.disabled = false; }
  });
  document.querySelectorAll('#panel-anamnese [data-an-link]').forEach(b => b.addEventListener('click', () => abrirEnvioAnamnese({ alvo: SEG_BLOCO[b.dataset.anLink] || b.dataset.anLink })));
  document.getElementById('btnEnviarVariasAn').addEventListener('click', () => abrirEnvioAnamnese());
  [['paCorpDor', 'paCorpDorQualWrap'], ['paCorpCirurgia', 'paCorpCirurgiaQualWrap'], ['paCorpImplantes', 'paCorpImplantesQualWrap']].forEach(([sel, wrap]) => {
    const s = document.getElementById(sel), w = document.getElementById(wrap);
    const atualizar = () => { w.style.display = s.value === 'Sim' ? '' : 'none'; };
    s.addEventListener('change', atualizar); atualizar();
  });

  document.getElementById('modalLinkGeradoFechar').addEventListener('click', () => {
    document.getElementById('modalLinkGeradoOverlay').classList.remove('open');
  });
  document.getElementById('btnCopiarLinkGerado').addEventListener('click', () => {
    const input = document.getElementById('linkGeradoInput');
    input.select();
    input.setSelectionRange(0, 99999);
    let copiado = false;
    try {
      if(navigator.clipboard && window.isSecureContext){
        navigator.clipboard.writeText(input.value);
        copiado = true;
      }
    } catch(e){ /* segue para o fallback abaixo */ }
    if(!copiado){
      try { copiado = document.execCommand('copy'); } catch(e){ copiado = false; }
    }
    showToast(copiado ? 'Link copiado!' : 'Não foi possível copiar automaticamente — selecione e copie manualmente.');
  });
  let salvandoAnamnese = false;
  document.getElementById('paConsentimentoTexto').textContent = DECLARACAO_ANAMNESE + '\n\n' + CONSENTIMENTO_TEXTO;
  document.getElementById('paConsentimentoVer').addEventListener('click', (e) => {
    e.preventDefault();
    const t = document.getElementById('paConsentimentoTexto');
    t.style.display = t.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('btnSalvarAnamnese').addEventListener('click', async () => {
    if(salvandoAnamnese) return; // clique duplo não grava duas vezes
    if(!currentPatient){ showToast('Nenhuma cliente selecionada.'); return; }
    salvandoAnamnese = true;
    const btnSalvarAn = document.getElementById('btnSalvarAnamnese');
    btnSalvarAn.disabled = true;
    try{

    const blocoSalvo = SEG_BLOCO[anSegAtual] || 'saude';
    const principalQueixa = document.getElementById('paPrincipalQueixa').value.trim();
    if(blocoSalvo === 'facial' && !principalQueixa){ showToast('Preencha a Principal Queixa — esse campo é obrigatório.'); return; }
    // Link para a paciente confirmar: a janela do WhatsApp abre já no clique (senão o navegador bloqueia)
    const querConfirmacao = document.getElementById('paEnviarConfirmacao').checked && isPacienteReal(currentPatient);
    const pacienteConf = currentPatient;
    let janelaConf = null, janelaUsada = false;
    if(querConfirmacao && numeroWhatsappDaPaciente(pacienteConf)){
      janelaConf = window.open('', '_blank');
      if(janelaConf){ try{ janelaConf.opener = null; janelaConf.document.write('<p style="font-family:sans-serif;padding:24px;color:#555">Abrindo o WhatsApp…</p>'); }catch(e){} }
    }
    const tokenConf = querConfirmacao ? (crypto.randomUUID ? crypto.randomUUID() : ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16))) : null;
    try{

    const autopercepcao = Array.from(document.querySelectorAll('.pa-autopercepcao:checked'))
      .map(el => el.closest('.checkbox-item').textContent.trim());

    const integrativa = Array.from(document.querySelectorAll('#questionsContainer .question-row'))
      .map(row => {
        const inputs = row.querySelectorAll('input[type="text"]');
        const pergunta = inputs[0] ? inputs[0].value.trim() : '';
        const resposta = inputs[1] ? inputs[1].value.trim() : '';
        return pergunta ? `${pergunta}: ${resposta || '—'}` : '';
      })
      .filter(Boolean)
      .join(' | ');

    function resumoProductRow(row){
      const [nome, marca] = Array.from(row.querySelectorAll('input')).map(i => i.value.trim());
      const periodos = Array.from(row.querySelectorAll('.product-period-btn.on')).map(b => b.dataset.periodo === 'manha' ? 'Manhã' : 'Noite');
      const partes = [nome, marca].filter(Boolean);
      if(periodos.length) partes.push(periodos.join(' e '));
      return partes.join(' - ');
    }
    const skincareAtual = Array.from(document.querySelectorAll('#skincareAtualContainer .product-row'))
      .map(resumoProductRow).filter(Boolean).join('; ');
    const skincareParado = Array.from(document.querySelectorAll('#skincareParadoContainer .product-row'))
      .map(resumoProductRow).filter(Boolean).join('; ');

    const payload = {
      paciente_id: currentPatient.id,
      ...(tokenConf ? { confirmacao_token: tokenConf } : {}),
      principal_queixa: principalQueixa,
      tratamentos_anteriores: document.getElementById('paTratamentosAnteriores').value.trim(),
      autopercepcao,
      integrativa,
      sistemica: {
        medicamentos: document.getElementById('paMedicamentos').value.trim(),
        alergias: document.getElementById('paAlergias').value,
        alergia_tipo: document.getElementById('paAlergiaTipo').value.trim(),
        gestante: document.getElementById('paGestante').value,
        lactante: document.getElementById('paLactante').value,
        diabetica: document.getElementById('paDiabetico').value,
        diabetica_tipo: document.getElementById('paDiabeticoTipo').value,
        tireoide: document.getElementById('paTireoide').value,
        tireoide_tipo: document.getElementById('paTireoideTipo').value,
        hipertensao: document.getElementById('paHipertensao').value,
        hipotensao: document.getElementById('paHipotensao').value,
        cardiopatologia: document.getElementById('paCardiopatologia').value,
        epilepsia: document.getElementById('paEpilepsia').value,
        trombose: document.getElementById('paTrombose').value,
        insuficiencia_renal: document.getElementById('paInsuficienciaRenal').value,
        hepatite: document.getElementById('paHepatite').value,
        sop: document.getElementById('paSOP').value,
        oncologicos: document.getElementById('paOncologicos').value,
        bariatrico: document.getElementById('paBariatrico').value,
        ansiedade: document.getElementById('paAnsiedade').value,
        depressao: document.getElementById('paDepressao').value,
        dermatite: document.getElementById('paDermatite').value,
        dermatite_frequencia: document.getElementById('paDermatiteFrequencia').value.trim(),
        asma: document.getElementById('paAsma').value,
        asma_frequencia: document.getElementById('paAsmaFrequencia').value.trim(),
        outras_doencas: document.getElementById('paOutrasDoencas').value.trim(),
      },
      estilo_vida: {
        atividade_fisica: document.getElementById('paAtividadeFisica').value,
        alimentacao: document.getElementById('paAlimentacao').value,
        agua: document.getElementById('paAgua').value,
        sono: document.getElementById('paSono').value,
        sol: document.getElementById('paSol').value,
        tabagista: document.getElementById('paTabagista').value,
        alcool: document.getElementById('paAlcool').value,
        alcool_frequencia: document.getElementById('paAlcoolFrequencia').value.trim(),
        evacuacao: document.getElementById('paEvacuacao').value,
        habito_urinario: document.getElementById('paHabitoUrinario').value,
        frequencia_menstrual: document.getElementById('paFrequenciaMenstrual').value,
        ultima_menstruacao: document.getElementById('paFrequenciaMenstrual').value === 'Não menstrua' ? '' : document.getElementById('paUltimaMenstruacao').value,
        restricoes_alimentares: Array.from(document.querySelectorAll('.pa-restricao:checked')).map(el => el.closest('.checkbox-item').textContent.trim()),
        restricao_outra: document.querySelector('.pa-restricao:checked') && Array.from(document.querySelectorAll('.pa-restricao:checked')).some(el => el.closest('.checkbox-item').textContent.trim() === 'Outra') ? document.getElementById('paRestricaoOutra').value.trim() : '',
        consumo_frequente: Array.from(document.querySelectorAll('.pa-consumo:checked')).map(el => el.closest('.checkbox-item').textContent.trim()),
      },
      skincare: {
        atual: skincareAtual,
        parado: skincareParado,
        regularidade: document.getElementById('paRegularidade').value,
        como_gostaria: document.getElementById('paComoGostaria').value,
      },
      investimento: document.getElementById('paInvestimento').value,
      investimento_moeda: document.getElementById('paInvestimentoMoeda').value,
      observacoes: document.getElementById('paObservacoes').value.trim(),
    };

    payload.blocos = [blocoSalvo];
    const extrasSalvos = respostasExtrasDoPainel(blocoSalvo);
    if(extrasSalvos.length) payload.extras = extrasSalvos;
    if(blocoSalvo !== 'saude'){ payload.sistemica = {}; payload.estilo_vida = {}; payload.integrativa = ''; }
    if(blocoSalvo !== 'facial'){
      payload.principal_queixa = ''; payload.tratamentos_anteriores = ''; payload.autopercepcao = [];
      payload.skincare = {}; payload.investimento = ''; delete payload.investimento_moeda;
    }
    if(blocoSalvo === 'corporal'){
      const marc = cls => Array.from(document.querySelectorAll('.' + cls + ':checked')).map(el => el.closest('.checkbox-item').textContent.trim());
      const val = id => { const v = String(document.getElementById(id).value || '').trim(); return /^Selecionar/.test(v) ? '' : v; };
      const visivel = id => document.getElementById(id).closest('.form-field').style.display !== 'none';
      payload.corporal = {
        objetivos: marc('pa-corp-objetivo'), regioes: marc('pa-corp-regiao'),
        dor: val('paCorpDor'), dor_qual: visivel('paCorpDorQual') ? val('paCorpDorQual') : '',
        cirurgia: val('paCorpCirurgia'), cirurgia_qual: visivel('paCorpCirurgiaQual') ? val('paCorpCirurgiaQual') : '',
        implantes: val('paCorpImplantes'), implantes_qual: visivel('paCorpImplantesQual') ? val('paCorpImplantesQual') : '',
        varizes: val('paCorpVarizes'), inchaco: val('paCorpInchaco'), roxos: val('paCorpRoxos'),
        pressao: val('paCorpPressao'), sensivel: val('paCorpSensivel'),
      };
    }

    if(currentPatient && payload.investimento_moeda) currentPatient.moedaAnamnese = payload.investimento_moeda;

    if(isPacienteReal(currentPatient)){
      const { data: userData } = await supabaseClient.auth.getUser();
      if(!userData || !userData.user){ showToast('Sessão expirada, faça login novamente.'); return; }
      payload.profissional_id = userData.user.id;

      const { error, consentimentoNaoGravado } = await inserirAnamneseComConsentimento(payload);
      if(error){ showToast('Erro ao salvar: ' + error.message); return; }
      if(consentimentoNaoGravado){
        setTimeout(() => showToast('Anamnese salva, mas o link de confirmação não foi criado: rode o arquivo consentimento.sql no Supabase.'), 2600);
      } else if(tokenConf){
        const texto = msgDoModelo('confirmar_anamnese', { paciente: pacienteConf, link: linkConfirmacaoAnamnese(tokenConf) });
        const url = linkWhatsapp(pacienteConf, texto);
        if(url && janelaConf){ janelaConf.location.href = url; janelaUsada = true; try{ registrarEnvio(pacienteConf, 'confirmar_anamnese', texto); }catch(e){} }
        else setTimeout(() => showToast(url ? 'Anamnese salva. Envie o link de confirmação pela aba Histórico.' : 'Anamnese salva. A cliente não tem telefone cadastrado: envie o link pela aba Histórico.'), 2600);
      }
    } else {
      payload.respondida_em = new Date().toISOString();
      payload.token = null;
      if(!demoAnamnesesPorPaciente[currentPatient.id]) demoAnamnesesPorPaciente[currentPatient.id] = [];
      demoAnamnesesPorPaciente[currentPatient.id].unshift(payload);
    }

    renderAnamnesesRespondidas().then(updateHistoricoCountBadge);
    atualizarHeaderPaciente(currentPatient);
    try{ renderBlocosAnamnese(); }catch(e){}
    showToast(janelaUsada ? BLOCOS_AN[blocoSalvo] + ' salva! Envie o link no WhatsApp para a cliente confirmar.' : BLOCOS_AN[blocoSalvo] + ' salva com sucesso!');
    } finally {
      if(janelaConf && !janelaUsada){ try{ janelaConf.close(); }catch(e){} }
    }
    } finally {
      salvandoAnamnese = false;
      btnSalvarAn.disabled = false;
    }
  });

  /* Anamnese Integrativa - dynamic questions */
  /* ---------- Investimento Confortável: faixas por moeda ---------- */
  const faixasInvestimentoPorMoeda = {
    BRL: ['Selecionar...', 'Até R$ 200', 'R$ 200 - R$ 500', 'Acima de R$ 500'],
    USD: ['Selecionar...', 'Até $ 40', '$ 40 - $ 100', 'Acima de $ 100'],
    EUR: ['Selecionar...', 'Até € 40', '€ 40 - € 90', 'Acima de € 90'],
  };

  function popularFaixasInvestimento(moedaSelectId, faixaSelectId){
    const moedaSelect = document.getElementById(moedaSelectId);
    const faixaSelect = document.getElementById(faixaSelectId);
    function atualizar(){
      const faixas = faixasInvestimentoPorMoeda[moedaSelect.value] || faixasInvestimentoPorMoeda.BRL;
      faixaSelect.innerHTML = faixas.map(f => `<option>${f}</option>`).join('');
    }
    moedaSelect.addEventListener('change', atualizar);
    atualizar();
  }
  popularFaixasInvestimento('paInvestimentoMoeda', 'paInvestimento');
  popularFaixasInvestimento('pubInvestimentoMoeda', 'pubInvestimento');

  function addQuestionRow(){
    const container = document.getElementById('questionsContainer');
    const row = document.createElement('div');
    row.className = 'question-row';
    row.innerHTML = `
      <div class="question-row-top">
        <input type="text" placeholder="Digite a pergunta...">
        <label class="switch"><input type="checkbox" checked><span class="switch-slider"></span></label>
        <button class="icon-btn trash" title="Remover">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
        </button>
      </div>
      <div class="question-row-answer"><input type="text" placeholder="Resposta..."></div>
    `;
    row.querySelector('.icon-btn.trash').addEventListener('click', () => row.remove());
    container.appendChild(row);
  }
  document.getElementById('btnNovaPergunta').addEventListener('click', addQuestionRow);
  addQuestionRow();

  /* Skincare product rows */
  // Produtos da seção 4 (Rotina atual de skincare): ver js/rotina-skincare.js

  /* ================= AVALIAÇÃO CUTÂNEA MODULE ================= */
  // single-select scale cards / baumann options (grouped by data-group)
  document.querySelectorAll('#panel-avaliacao .scale-card, #panel-avaliacao .baumann-option').forEach(el => {
    el.addEventListener('click', () => {
      const group = el.dataset.group;
      document.querySelectorAll(`#panel-avaliacao [data-group="${group}"]`).forEach(sibling => sibling.classList.remove('selected'));
      el.classList.add('selected');
      updateBaumannResult();
    });
  });


  /* Escala de Glogau: fotos de peles claras (Fitzpatrick I–III ou sem fototipo) ou negras (IV–VI) */
  const GLOGAU_FOTOS = {"clara": ["avaliacao/glogau-clara-1.jpg", "avaliacao/glogau-clara-2.jpg", "avaliacao/glogau-clara-3.jpg", "avaliacao/glogau-clara-4.jpg", "avaliacao/glogau-clara-5.jpg"], "negra": ["avaliacao/glogau-negra-1.jpg", "avaliacao/glogau-negra-2.jpg", "avaliacao/glogau-negra-3.jpg", "avaliacao/glogau-negra-4.jpg", "avaliacao/glogau-negra-5.jpg"]};
  const GLOGAU_DESC = {"clara": ["Sinais mínimos de envelhecimento. Pele lisa, sem rugas visíveis, apenas alterações sutis de textura e luminosidade.", "Linhas finas iniciais, especialmente na região periorbicular. Leve irregularidade na textura da pele, com pequenas alterações de pigmentação e perda discreta de firmeza.", "Rugas mais evidentes, perda de elasticidade e início de flacidez. Manchas senis mais frequentes e textura menos uniforme.", "Rugas profundas, flacidez moderada a acentuada, manchas pigmentares mais visíveis e alterações estruturais significativas da pele.", "Rugas profundas e generalizadas, flacidez acentuada, lentigos e alterações pigmentares extensas, com perda significativa da estrutura e densidade da pele."], "negra": ["Sinais mínimos de envelhecimento. Pele lisa, com leve perda de viço e elasticidade. Podem surgir as primeiras alterações pigmentares discretas.", "Linhas finas iniciais, especialmente na região periorbicular. Leve irregularidade na textura da pele, com pequenas manchas pigmentares e perda discreta de firmeza.", "Rugas mais evidentes, perda de elasticidade, flacidez leve e manchas pigmentares mais frequentes. O contorno facial pode começar a perder definição.", "Rugas profundas, flacidez acentuada, manchas pigmentares mais visíveis e alterações estruturais significativas da pele. A textura se torna mais irregular e espessa.", "Rugas profundas e generalizadas, flacidez intensa, lentigos e alterações pigmentares extensas. A pele apresenta aspecto mais fino, com perda significativa de volume e firmeza."]};
  let glogauTomAtual = 'clara';
  function atualizarFotosGlogau(){
    const fitz = document.querySelector('#panel-avaliacao .scale-card.selected[data-group="fitzpatrick"]');
    const tom = fitz && ['IV', 'V', 'VI'].includes(fitz.dataset.value) ? 'negra' : 'clara';
    const aviso = document.getElementById('glogauTomAviso');
    if(aviso) aviso.textContent = fitz ? '· imagens para fototipo ' + fitz.dataset.value : '· escolha o fototipo acima para ver as imagens do tom de pele';
    if(tom === glogauTomAtual) return;
    glogauTomAtual = tom;
    document.querySelectorAll('#panel-avaliacao .scale-card[data-group="glogau"]').forEach((card, i) => {
      const img = card.querySelector('.glogau-foto'); if(img) img.src = GLOGAU_FOTOS[tom][i];
      const d = card.querySelector('.sc-desc'); if(d) d.textContent = GLOGAU_DESC[tom][i];
    });
  }
  function updateBaumannResult(){
    try{ atualizarFotosGlogau(); }catch(e){}
    const groups = ['oleosidade','sensibilidade','pigmentacao','envelhecimento'];
    let code = '';
    for(const g of groups){
      const sel = document.querySelector(`#panel-avaliacao .baumann-option.selected[data-group="${g}"]`);
      if(!sel){ code = null; break; }
      code += sel.dataset.value;
    }
    document.getElementById('baumannResult').textContent = code || '—';
    if(window.avAtualizarLayout) window.avAtualizarLayout(); // resumo e explicações do layout novo
  }

  // multi-select chips
  document.querySelectorAll('#panel-avaliacao .chip').forEach(chip => {
    chip.addEventListener('click', () => chip.classList.toggle('selected'));
  });

  // toggle switches that reveal/hide a detail section
  document.querySelectorAll('#panel-avaliacao .switch input[data-toggle-target]').forEach(input => {
    input.addEventListener('change', () => {
      const target = document.getElementById(input.dataset.toggleTarget);
      if(target) target.classList.toggle('hidden', !input.checked);
    });
  });

  function getGroupValue(group){
    const el = document.querySelector(`#panel-avaliacao [data-group="${group}"].selected`);
    return el ? el.dataset.value : null;
  }
  function getChipGroupValues(group){
    return Array.from(document.querySelectorAll(`#panel-avaliacao .chip.selected[data-chip-group="${group}"]`)).map(c => (c.dataset.valor || c.textContent.trim()));
  }
  function getRadioLabel(name){
    const el = document.querySelector(`#panel-avaliacao input[name="${name}"]:checked`);
    return el ? el.closest('.checkbox-item').textContent.trim() : null;
  }
  function isToggleOn(targetId){
    const el = document.querySelector(`#panel-avaliacao [data-toggle-target="${targetId}"]`);
    return el ? el.checked : false;
  }

  let salvandoAvaliacao = false;
  document.getElementById('btnSalvarAvaliacao').addEventListener('click', async () => {
    if(salvandoAvaliacao) return; // clique duplo não grava duas vezes
    if(!currentPatient){ showToast('Nenhuma cliente selecionada.'); return; }
    salvandoAvaliacao = true;
    const btnSalvarAv = document.getElementById('btnSalvarAvaliacao');
    btnSalvarAv.disabled = true;
    try{

    const payload = {
      paciente_id: currentPatient.id,
      fitzpatrick: getGroupValue('fitzpatrick'),
      baumann: (() => { const t = document.getElementById('baumannResult').textContent; return t !== '—' ? t : null; })(),
      glogau: getGroupValue('glogau'),
      hidratacao: getGroupValue('hidratacao'),
      integridade: Array.from(document.querySelectorAll('.av-integridade:checked')).map(el => el.closest('.checkbox-item').textContent.trim()),
      textura: getRadioLabel('textura'),
      poros: getRadioLabel('poros'),
      oleosidade: {
        presente: isToggleOn('oleosidadeBody'),
        areas: getChipGroupValues('areas-oleosas'),
        intensidade: getGroupValue('intensidade-oleosidade'),
      },
      acne: {
        presente: isToggleOn('acneBody'),
        grau: getGroupValue('grau-acne'),
      },
      rosacea: {
        presente: isToggleOn('rosaceaBody'),
        subtipo: getGroupValue('rosacea-subtipo'),
      },
      discromias: {
        presente: isToggleOn('discromiasBody'),
        tipos: getChipGroupValues('discromias'),
      },
      olheiras: {
        presente: isToggleOn('olheirasBody'),
        tipo: getGroupValue('olheiras-tipo'),
      },
      observacoes: document.getElementById('avObservacoes').value.trim(),
    };

    if(isPacienteReal(currentPatient)){
      const { data: userData } = await supabaseClient.auth.getUser();
      if(!userData || !userData.user){ showToast('Sessão expirada, faça login novamente.'); return; }
      payload.profissional_id = userData.user.id;

      const { error } = await supabaseClient.from('avaliacoes_cutaneas').insert(payload);
      if(error){ showToast('Erro ao salvar: ' + error.message); return; }
      ultimaAvaliacaoSalva = { pacienteId: String(currentPatient.id), av: payload };
      renderAvaliacoesHistorico().then(updateHistoricoCountBadge);
    }

    showToast('Avaliação cutânea salva com sucesso!');
    } finally { salvandoAvaliacao = false; btnSalvarAv.disabled = false; }
  });

  async function renderAvaliacoesHistorico(){
    const container = document.getElementById('avaliacoesHistoricoContainer');
    container.innerHTML = '';
    if(!isPacienteReal(currentPatient)) return;

    const { data, error } = await supabaseClient
      .from('avaliacoes_cutaneas')
      .select('*')
      .eq('paciente_id', currentPatient.id)
      .order('data_avaliacao', { ascending: false });

    if(error || !data || data.length === 0) return;

    data.forEach(av => {
      const dt = new Date(av.data_avaliacao);
      const dataFormatada = `${dt.getDate()} de ${monthNames[dt.getMonth()]}, ${dt.getFullYear()}`;
      const ole = av.oleosidade || {};
      const acne = av.acne || {};
      const rosacea = av.rosacea || {};
      const discromias = av.discromias || {};
      const olheiras = av.olheiras || {};

      const details = document.createElement('details');
      details.className = 'historico-entry';
      details.style.order = String(-Math.floor((dt.getTime() || 0) / 60000));
      details.innerHTML = `
        <summary>
          <div class="historico-entry-icon">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>
          </div>
          <div>
            <div class="historico-entry-title">Avaliação Cutânea</div>
            <div class="historico-entry-date">${dataFormatada}</div>
          </div>
          <div class="historico-entry-spacer"></div>
          <button class="historico-pdf-btn" data-pdf-avaliacao="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Baixar PDF
          </button>
<button class="historico-excluir-btn" data-excluir-registro="true" title="Excluir" aria-label="Excluir">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
          </button>
                    <svg class="historico-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
        </summary>
        <div class="historico-entry-body">
          ${historicoAvaliacaoCorpoHTML(av)}
        </div>
      `;
      details.querySelector('[data-pdf-avaliacao]').addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        if(typeof abrirAvaliacaoPdf === 'function') abrirAvaliacaoPdf(av, dataFormatada);
      });
      details.querySelector('[data-excluir-registro]').addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation(); // não abre/fecha o cartão
        const nome = (currentPatient && currentPatient.name) || 'esta cliente';
        abrirExcluirRegistro({
          titulo: 'Excluir avaliação cutânea',
          resumo: `Você vai excluir a avaliação cutânea de ${nome} feita em ${dataFormatada}. Ela some do Histórico. Esta ação não pode ser desfeita.`,
          ciente: `Estou ciente de que estou excluindo a avaliação cutânea de ${nome}.`,
          botao: 'Excluir avaliação',
          tabela: 'avaliacoes_cutaneas', ids: [av.id],
          sucesso: 'Avaliação cutânea excluída.',
          depois: async () => { await renderAvaliacoesHistorico(); try{ updateHistoricoCountBadge(); }catch(e){} try{ await carregarUltimaAvaliacao(currentPatient); }catch(e){} },
        });
      });
      container.appendChild(details);
    });
  }

  /* ================= FOTOS DE EVOLUÇÃO MODULE ================= */
  // Fotos HEIC/HEIF (padrão do iPhone): o Chrome e o Edge no Windows não conseguem abrir.
  // Convertemos para JPEG no próprio navegador antes de redimensionar.
  let carregandoHeic2any = null;
  function ehHeic(file){
    return /image\/hei[cf]/i.test(file.type || '') || /\.hei[cf]$/i.test(file.name || '');
  }
  function carregarHeic2any(){
    if(window.heic2any) return Promise.resolve(window.heic2any);
    if(!carregandoHeic2any){
      carregandoHeic2any = new Promise((resolve, reject) => {
        const sc = document.createElement('script');
        sc.src = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js';
        sc.onload = () => window.heic2any ? resolve(window.heic2any) : reject(new Error('conversor indisponível'));
        sc.onerror = () => { carregandoHeic2any = null; reject(new Error('conversor indisponível')); };
        document.head.appendChild(sc);
      });
    }
    return carregandoHeic2any;
  }
  // Segundo conversor (mais novo), para fotos HEIC de iPhones recentes que o heic2any não abre
  async function converterComHeicTo(file){
    const mod = await import('https://cdn.jsdelivr.net/npm/heic-to@1/+esm');
    const fn = mod.heicTo || (mod.default && mod.default.heicTo) || mod.default;
    if(typeof fn !== 'function') throw new Error('conversor indisponível');
    return fn({ blob: file, type: 'image/jpeg', quality: 0.9 });
  }
  async function prepararImagem(file){
    if(!ehHeic(file)) return file;
    let out = null, erro1 = null;
    try {
      const conv = await carregarHeic2any();
      out = await conv({ blob: file, toType: 'image/jpeg', quality: 0.9 });
      if(Array.isArray(out)) out = out[0];
    } catch(e){ erro1 = e; out = null; }
    if(!out){
      try { out = await converterComHeicTo(file); }
      catch(e2){
        console.warn('HEIC: falha nos dois conversores', erro1, e2);
        throw new Error('formato HEIC não suportado');
      }
    }
    return new File([out], (file.name || 'foto').replace(/\.hei[cf]$/i, '') + '.jpg', { type: 'image/jpeg' });
  }

  function resizeImageFile(file, maxSize){
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let w = img.width, h = img.height;
          if(w > h && w > maxSize){ h = Math.round(h * maxSize / w); w = maxSize; }
          else if(h > maxSize){ w = Math.round(w * maxSize / h); h = maxSize; }
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx2d = canvas.getContext('2d'); ctx2d.imageSmoothingQuality = 'high'; ctx2d.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.88));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Igual ao resizeImageFile, mas devolve um Blob (usado no upload real pro Storage)
  function resizeImageFileToBlob(file, maxSize){
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let w = img.width, h = img.height;
          if(w > h && w > maxSize){ h = Math.round(h * maxSize / w); w = maxSize; }
          else if(h > maxSize){ w = Math.round(w * maxSize / h); h = maxSize; }
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx2d = canvas.getContext('2d'); ctx2d.imageSmoothingQuality = 'high'; ctx2d.drawImage(img, 0, 0, w, h);
          canvas.toBlob((blob) => {
            if(blob) resolve(blob); else reject(new Error('Falha ao gerar imagem'));
          }, 'image/jpeg', 0.88);
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  const fotosEvolucaoDemo = []; // fallback local para pacientes de demonstração

  // Mostra quantas fotos foram escolhidas
  document.getElementById('fotoEvolucaoInput').addEventListener('change', (e) => {
    const n = e.target.files.length;
    const info = document.getElementById('fotoEvolucaoQtd');
    if(info) info.textContent = n > 1 ? n + ' fotos selecionadas — todas vão com a mesma data, etiqueta e observação.' : '';
  });

  document.getElementById('btnAdicionarFotoEvolucao').addEventListener('click', async () => {
    if(!currentPatient){ showToast('Nenhuma cliente selecionada.'); return; }
    const fileInput = document.getElementById('fotoEvolucaoInput');
    const arquivos = Array.from(fileInput.files || []);
    if(!arquivos.length){ showToast('Selecione pelo menos uma foto.'); return; }

    const dataFoto = document.getElementById('fotoEvolucaoData').value || new Date().toISOString().slice(0,10);
    const etiqueta = document.getElementById('fotoEvolucaoEtiqueta').value.trim();
    const observacoes = document.getElementById('fotoEvolucaoObs').value.trim();
    const botao = document.getElementById('btnAdicionarFotoEvolucao');
    const textoBotao = botao.textContent;

    let userId = null;
    if(isPacienteReal(currentPatient)){
      const { data: userData } = await supabaseClient.auth.getUser();
      if(!userData || !userData.user){ showToast('Sessão expirada, faça login novamente.'); return; }
      userId = userData.user.id;
    }

    botao.disabled = true;
    let enviadas = 0;
    const falhas = [];
    for(let i = 0; i < arquivos.length; i++){
      const file = arquivos[i];
      if(arquivos.length > 1) botao.textContent = 'Enviando ' + (i + 1) + ' de ' + arquivos.length + '...';
      if(isPacienteReal(currentPatient)){
        // Paciente real: a foto vai pro Supabase Storage (bucket fotos-evolucao)
        let blob;
        try { blob = await resizeImageFileToBlob(await prepararImagem(file), 2048); }
        catch(e){ falhas.push(file.name + (ehHeic(file) ? ' (foto HEIC do iPhone que não conseguimos converter)' : ' (não foi possível processar)')); continue; }

        const fotoPath = `${userId}/${currentPatient.id}/${Date.now()}-${i}.jpg`;
        const { error: uploadError } = await supabaseClient.storage
          .from('fotos-evolucao')
          .upload(fotoPath, blob, { contentType: 'image/jpeg' });
        if(uploadError){ falhas.push(file.name + ' (' + uploadError.message + ')'); continue; }

        const { error } = await supabaseClient.from('fotos_evolucao').insert({
          paciente_id: currentPatient.id,
          profissional_id: userId,
          data_foto: dataFoto,
          etiqueta: etiqueta || null,
          observacoes: observacoes || null,
          foto_path: fotoPath,
        });
        if(error){
          // se salvar a linha falhar, remove o arquivo órfão do Storage
          await supabaseClient.storage.from('fotos-evolucao').remove([fotoPath]);
          falhas.push(file.name + ' (' + error.message + ')');
          continue;
        }
      } else {
        // Paciente de demonstração: só em memória
        let fotoDataUrl;
        try { fotoDataUrl = await resizeImageFile(await prepararImagem(file), 2048); }
        catch(e){ falhas.push(file.name + (ehHeic(file) ? ' (foto HEIC do iPhone que não conseguimos converter)' : ' (não foi possível processar)')); continue; }
        fotosEvolucaoDemo.push({ id: 'demo-' + Date.now() + '-' + i, data_foto: dataFoto, etiqueta, observacoes, foto_url: fotoDataUrl });
      }
      enviadas++;
    }
    botao.disabled = false;
    botao.textContent = textoBotao;

    if(enviadas){
      fileInput.value = '';
      document.getElementById('fotoEvolucaoEtiqueta').value = '';
      document.getElementById('fotoEvolucaoObs').value = '';
      const info = document.getElementById('fotoEvolucaoQtd'); if(info) info.textContent = '';
    }
    if(falhas.length){
      const dicaHeic = falhas.some(f => /HEIC/.test(f)) ? ' Dica: envie a foto em JPG ou, no iPhone, use Ajustes › Câmera › Formatos › Mais compatível.' : '';
      showToast((enviadas ? enviadas + ' foto(s) adicionada(s). ' : '') + 'Não foi possível enviar: ' + falhas.join(', ') + '.' + dicaHeic);
    } else {
      showToast(enviadas > 1 ? enviadas + ' fotos de evolução adicionadas!' : 'Foto de evolução adicionada!');
    }
    renderFotosEvolucao();
  });

  async function renderFotosEvolucao(){
    const grid = document.getElementById('fotosEvolucaoGrid');
    const vazio = document.getElementById('fotosEvolucaoVazio');
    grid.innerHTML = '';
    if(!currentPatient){ vazio.style.display = 'block'; return; }

    let fotos = [];
    if(isPacienteReal(currentPatient)){
      const { data, error } = await supabaseClient
        .from('fotos_evolucao')
        .select('*')
        .eq('paciente_id', currentPatient.id)
        .order('data_foto', { ascending: false });
      if(!error && data){
        // Bucket é privado: gera uma URL assinada (temporária) pra cada foto na hora de exibir
        fotos = await Promise.all(data.map(async (f) => {
          if(f.foto_path){
            const { data: signed } = await supabaseClient.storage
              .from('fotos-evolucao')
              .createSignedUrl(f.foto_path, 3600);
            return { ...f, foto_url: signed ? signed.signedUrl : '' };
          }
          // compatibilidade com fotos antigas que ainda estejam em base64
          return { ...f, foto_url: f.foto_base64 || '' };
        }));
      }
    } else {
      fotos = fotosEvolucaoDemo.slice().sort((a,b) => b.data_foto.localeCompare(a.data_foto));
    }

    vazio.style.display = fotos.length === 0 ? 'block' : 'none';

    // Agrupa por data (cada atendimento numa linha da linha do tempo)
    const porData = new Map();
    fotos.forEach(f => { if(!porData.has(f.data_foto)) porData.set(f.data_foto, []); porData.get(f.data_foto).push(f); });
    porData.forEach((lista, dataFoto) => {
      const dt = new Date(dataFoto + 'T00:00:00');
      const dataFormatada = `${dt.getDate()} de ${monthNames[dt.getMonth()]}, ${dt.getFullYear()}`;
      // mesma etiqueta escrita de jeitos diferentes ("Inicio" / "Início", maiúsculas, espaços) aparece uma vez só
      const normEtq = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
      const vistas = new Set();
      const etiquetas = lista.map(f => (f.etiqueta || '').trim()).filter(t => t && !vistas.has(normEtq(t)) && vistas.add(normEtq(t)));
      const dia = document.createElement('div');
      dia.className = 'evo-dia';
      dia.dataset.data = dataFoto;
      dia.innerHTML = `
        <div class="evo-dia-head">
          <div><span class="evo-dia-data">${escHTML(dataFormatada)}</span>${etiquetas.length ? ` <span class="evo-dia-etiqueta">· ${escHTML(etiquetas.join(' · '))}</span>` : ''}</div>
          <span class="evo-dia-aval" hidden>Com avaliação cutânea</span>
        </div>
        <div class="fotos-evolucao-grid"></div>`;
      const gradeDia = dia.querySelector('.fotos-evolucao-grid');
      lista.forEach(f => {
        const card = document.createElement('div');
        card.className = 'foto-evolucao-card';
        card.innerHTML = `
          <button class="foto-evolucao-remove" title="Apagar foto" aria-label="Apagar foto">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
          <img alt="Foto de evolução">
          ${f.observacoes ? `<div class="foto-evolucao-card-info"><div class="foto-evolucao-card-etiqueta">${escHTML(f.observacoes)}</div></div>` : ''}
        `;
        card.querySelector('img').src = f.foto_url || '';
        card.querySelector('img').addEventListener('click', () => openFotoEvolucaoLightbox(f, dataFormatada));
        card.querySelector('.foto-evolucao-remove').addEventListener('click', async (e) => {
          e.stopPropagation();
          const quem = currentPatient && currentPatient.name ? ` de ${currentPatient.name}` : '';
          if(!confirm(`Apagar esta foto${quem} de ${dataFormatada}${f.etiqueta ? ' (' + f.etiqueta + ')' : ''}?\n\nA foto sai da linha do tempo e da comparação. Isso não pode ser desfeito.`)) return;
          if(isPacienteReal(currentPatient)){
            if(f.foto_path){
              await supabaseClient.storage.from('fotos-evolucao').remove([f.foto_path]);
            }
            await supabaseClient.from('fotos_evolucao').delete().eq('id', f.id);
          } else {
            const idx = fotosEvolucaoDemo.findIndex(x => x.id === f.id);
            if(idx > -1) fotosEvolucaoDemo.splice(idx, 1);
          }
          renderFotosEvolucao();
        });
        gradeDia.appendChild(card);
      });
      grid.appendChild(dia);
    });
    if(window.evoAoCarregarFotos) window.evoAoCarregarFotos(fotos); // comparação e "Com avaliação cutânea"
  }

  function openFotoEvolucaoLightbox(f, dataFormatada){
    const box = document.createElement('div');
    box.className = 'foto-evolucao-lightbox';
    box.innerHTML = `
      <button class="foto-evolucao-lightbox-close">&times;</button>
      <img src="${f.foto_url}" alt="Foto de evolução">
      <div class="foto-evolucao-lightbox-info">
        <div style="font-weight:700;">${dataFormatada}${f.etiqueta ? ' · ' + f.etiqueta : ''}</div>
        ${f.observacoes ? `<div style="margin-top:4px; opacity:.85; max-width:500px;">${f.observacoes}</div>` : ''}
      </div>
    `;
    box.addEventListener('click', (e) => { if(e.target === box) box.remove(); });
    box.querySelector('.foto-evolucao-lightbox-close').addEventListener('click', () => box.remove());
    document.body.appendChild(box);
  }
