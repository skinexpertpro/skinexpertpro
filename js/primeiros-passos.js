/* Skin Expert Pro — Primeiros passos: ícone no canto da tela com o guia de configuração inicial.
   - Só no computador, só em contas reais (não aparece na demonstração).
   - Cada etapa se marca sozinha, conferindo no banco o que a profissional já fez.
   - Abre sozinho na primeira vez que a profissional entra; depois, só quando ela clica no ícone.
   - Quando as 6 etapas obrigatórias estão concluídas, o painel abre mais uma vez só com a pergunta
     da Google Agenda ("Conectar agora" / "Agora não"). O ícone some quando ela conecta ou escolhe "Agora não".
   Precisa vir antes do celular.js (que entra no app quando a sessão já existe). */

  const PP_ETAPAS = [
    { id: 'perfil',      titulo: 'Complete o seu perfil',              dica: 'Seu nome e telefone aparecem nos PDFs e nas mensagens para as clientes.' },
    { id: 'servicos',    titulo: 'Cadastre os seus serviços',          dica: 'Nome, duração e preço de cada atendimento que você faz.' },
    { id: 'horarios',    titulo: 'Defina os horários de atendimento',  dica: 'Os dias e horários em que você atende, para a agenda ficar certa.' },
    { id: 'cliente',     titulo: 'Cadastre a sua primeira cliente',    dica: 'Só nome e telefone já bastam para começar. Leva menos de 1 minuto.' },
    { id: 'anamnese',    titulo: 'Envie a primeira ficha de anamnese', dica: 'Abra a ficha da cliente, vá em Anamnese e envie o link: ela preenche pelo celular.' },
    { id: 'agendamento', titulo: 'Faça o primeiro agendamento',        dica: 'Escolha a cliente, o serviço e o horário.' },
    { id: 'google',      titulo: 'Conecte a Google Agenda',            dica: 'Seus atendimentos aparecem também na sua Google Agenda.', opcional: true },
  ];

  const ppBotao = document.createElement('button');
  ppBotao.type = 'button';
  ppBotao.className = 'pp-botao';
  ppBotao.hidden = true;
  const ppPainel = document.createElement('section');
  ppPainel.className = 'pp-painel';
  ppPainel.setAttribute('aria-label', 'Primeiros passos');
  ppPainel.hidden = true;
  document.body.appendChild(ppPainel);
  document.body.appendChild(ppBotao);

  let ppFeito = {};          // { perfil: true, ... }
  let ppUsuario = null;
  let ppUltimaConsulta = 0;

  function ppChaveGoogle(){ return 'skinExpertPrimeirosPassosGoogle_' + ppUsuario.id; }
  function ppGoogleDispensado(){ try{ return localStorage.getItem(ppChaveGoogle()) === 'agora-nao'; }catch(e){ return false; } }

  function ppObrigatorias(){ return PP_ETAPAS.filter(e => !e.opcional); }
  function ppConcluidas(){ return ppObrigatorias().filter(e => ppFeito[e.id]).length; }

  async function ppContar(tabela, filtro){
    let q = supabaseClient.from(tabela).select('*', { count: 'exact', head: true }).eq('profissional_id', ppUsuario.id);
    if(filtro) q = filtro(q);
    const { count, error } = await q;
    if(error) throw error;
    return count || 0;
  }

  async function ppConsultar(){
    const uid = ppUsuario.id;
    const [perfil, servicos, horarios, clientes, links, anamneses, agendamentos, google] = await Promise.all([
      supabaseClient.from('perfis').select('nome, telefone').eq('id', uid).maybeSingle().then(r => r.data || {}),
      ppContar('servicos'),
      supabaseClient.from('configuracoes_profissional').select('chave').eq('profissional_id', uid).eq('chave', 'expedientes').maybeSingle().then(r => !!r.data),
      ppContar('pacientes'),
      ppContar('links_anamnese'),
      ppContar('anamneses'),
      ppContar('agendamentos', q => q.eq('tipo', 'appt')),
      supabaseClient.from('integracoes_google_agenda').select('ativo').eq('profissional_id', uid).maybeSingle().then(r => !!(r.data && r.data.ativo)),
    ]);
    ppFeito = {
      perfil: !!(String(perfil.nome || '').trim() && String(perfil.telefone || '').trim()),
      servicos: servicos > 0,
      horarios: horarios,
      cliente: clientes > 0,
      anamnese: (links + anamneses) > 0,
      agendamento: agendamentos > 0,
      google: google,
    };
  }

  function ppIrPara(view, depois){
    const item = document.querySelector(`.nav-item[data-view="${view}"]`);
    if(item) item.click();
    if(depois) setTimeout(depois, 250);
  }
  const PP_ACOES = {
    perfil: () => ppIrPara('configuracoes', () => { const c = document.getElementById('cfgNomeProfissional'); if(c){ c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.focus(); } }),
    servicos: () => ppIrPara('equipe', () => { const t = document.querySelector('.fin-tab[data-eqtab="servicos"]'); if(t) t.click(); }),
    horarios: () => ppIrPara('equipe', () => { const t = document.querySelector('.fin-tab[data-eqtab="expedientes"]'); if(t) t.click(); }),
    cliente: () => ppIrPara('pacientes', () => { const b = document.getElementById('btnNovoPaciente'); if(b) b.click(); }),
    anamnese: () => ppIrPara('pacientes', () => showToast('Abra a ficha de uma cliente, vá na aba Anamnese e envie o link para ela preencher.')),
    agendamento: () => ppIrPara('agenda', () => { try{ selectedDate = new Date(today); viewMonth = today.getMonth(); viewYear = today.getFullYear(); }catch(e){} openModal('appt'); }),
    google: () => ppIrPara('configuracoes', () => { const c = document.getElementById('googleAgendaCard'); if(c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }),
  };

  const PP_CHECK = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const PP_SETA = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg>';

  function ppDesenhar(){
    const total = ppObrigatorias().length, feitas = ppConcluidas();
    const proxima = ppObrigatorias().find(e => !ppFeito[e.id]) || (!ppFeito.google ? PP_ETAPAS.find(e => e.id === 'google') : null);
    const circ = 2 * Math.PI * 16, arco = circ * feitas / total;
    ppBotao.setAttribute('aria-label', `Primeiros passos: ${feitas} de ${total} concluídos`);
    ppBotao.setAttribute('aria-expanded', String(!ppPainel.hidden));
    ppBotao.innerHTML = `<span class="pp-anel"><svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="4"/><circle cx="20" cy="20" r="16" fill="none" stroke="#f3d9a4" stroke-width="4" stroke-linecap="round" stroke-dasharray="${arco.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 20 20)"/></svg><span>${feitas}/${total}</span></span>Primeiros passos`;

    const faltam = total - feitas;
    const linhas = PP_ETAPAS.map((e, i) => {
      if(ppFeito[e.id]) return `<div class="pp-etapa pp-feita"><span class="pp-num">${PP_CHECK}</span><span class="pp-tit">${e.titulo}</span></div>`;
      const opc = e.opcional ? ' <small>(opcional)</small>' : '';
      if(proxima && e.id === proxima.id){
        return `<div class="pp-etapa pp-proxima"><div class="pp-linha"><span class="pp-num">${i + 1}</span><span class="pp-tit">${e.titulo}${opc}</span></div>
          <p>${e.dica}</p><button type="button" class="pp-fazer" data-acao="${e.id}">Fazer agora</button></div>`;
      }
      return `<button type="button" class="pp-etapa pp-pendente" data-acao="${e.id}"><span class="pp-num">${i + 1}</span><span class="pp-tit">${e.titulo}${opc}</span>${PP_SETA}</button>`;
    }).join('');
    ppPainel.innerHTML = `<div class="pp-topo"><div><h2>Primeiros passos</h2>
        <p>${faltam === 1 ? 'Falta 1 etapa' : `Faltam ${faltam} etapas`} para deixar tudo pronto.</p></div>
        <button type="button" class="pp-fechar" aria-label="Fechar"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="pp-progresso"><div><span style="width:${Math.round(100 * feitas / total)}%"></span></div><b>${feitas} de ${total}</b></div>
      <div class="pp-lista">${linhas}</div>
      <div class="pp-rodape">Ficou com dúvida? Veja os <button type="button" data-acao="tutoriais">Tutoriais</button>.</div>`;
    ppPainel.querySelector('.pp-fechar').addEventListener('click', ppFechar);
    ppPainel.querySelectorAll('[data-acao]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.acao;
      ppFechar();
      if(a === 'tutoriais') ppIrPara('tutoriais'); else if(PP_ACOES[a]) PP_ACOES[a]();
    }));
  }

  // Depois das 6 etapas: só a pergunta da Google Agenda
  function ppDesenharGoogle(){
    const total = ppObrigatorias().length, circ = 2 * Math.PI * 16;
    ppBotao.setAttribute('aria-label', 'Primeiros passos: falta decidir sobre a Google Agenda');
    ppBotao.setAttribute('aria-expanded', String(!ppPainel.hidden));
    ppBotao.innerHTML = `<span class="pp-anel"><svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="#f3d9a4" stroke-width="4"/></svg><span>${total}/${total}</span></span>Primeiros passos`;
    ppPainel.innerHTML = `<div class="pp-topo"><div><h2>Tudo pronto!</h2>
        <p>Você concluiu as ${total} etapas. Só falta uma escolha.</p></div>
        <button type="button" class="pp-fechar" aria-label="Fechar"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="pp-etapa pp-proxima"><div class="pp-linha"><span class="pp-num"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg></span><span class="pp-tit">Quer conectar a Google Agenda?</span></div>
        <p>Seus atendimentos aparecem também na sua Google Agenda, no celular e no computador. É opcional.</p>
        <div class="pp-escolha"><button type="button" class="pp-fazer" data-google="conectar">Conectar agora</button><button type="button" class="pp-agora-nao" data-google="agora-nao">Agora não</button></div></div>
      <div class="pp-rodape">Se mudar de ideia, pode conectar depois em Configurações.</div>`;
    ppPainel.querySelector('.pp-fechar').addEventListener('click', ppFechar);
    ppPainel.querySelectorAll('[data-google]').forEach(b => b.addEventListener('click', () => {
      ppFechar();
      if(b.dataset.google === 'agora-nao'){
        try{ localStorage.setItem(ppChaveGoogle(), 'agora-nao'); }catch(e){}
        ppBotao.hidden = true;
      } else PP_ACOES.google();
    }));
  }

  function ppAbrir(){ ppPainel.hidden = false; ppBotao.setAttribute('aria-expanded', 'true'); }
  function ppFechar(){ ppPainel.hidden = true; ppBotao.setAttribute('aria-expanded', 'false'); }
  ppBotao.addEventListener('click', async () => {
    if(!ppPainel.hidden){ ppFechar(); return; }
    ppAbrir();
    await ppAtualizar(true); // confere de novo (ex.: acabou de cadastrar uma cliente)
  });
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && !ppPainel.hidden) ppFechar(); });

  function ppPodeMostrar(){
    if(!ppUsuario) return false;
    try{ if(modoDemonstracao) return false; }catch(e){}
    try{ if(ehCelular()) return false; }catch(e){}
    if(document.getElementById('telaPlanosTitulo')) return false; // tela de planos / assinatura bloqueada
    return true;
  }

  async function ppAtualizar(forcar){
    if(!ppUsuario) return;
    if(!forcar && Date.now() - ppUltimaConsulta < 8000) return ppMostrarOuEsconder();
    ppUltimaConsulta = Date.now();
    try{ await ppConsultar(); }catch(e){ console.warn('Primeiros passos:', e); return; }
    ppMostrarOuEsconder();
  }

  function ppMostrarOuEsconder(){
    const completo = ppConcluidas() === ppObrigatorias().length;
    const fim = completo && (ppFeito.google || ppGoogleDispensado());
    if(fim || !ppPodeMostrar()){ ppBotao.hidden = true; ppFechar(); return; }
    if(completo) ppDesenharGoogle(); else ppDesenhar();
    ppBotao.hidden = false;
    // Na primeira vez que a profissional entra (neste navegador), o painel abre sozinho.
    // Ao concluir as 6 etapas, abre sozinho mais uma vez, com a pergunta da Google Agenda.
    const chave = (completo ? 'skinExpertPrimeirosPassosGoogleVisto_' : 'skinExpertPrimeirosPassosVisto_') + ppUsuario.id;
    let jaViu = false;
    try{ jaViu = localStorage.getItem(chave) === '1'; localStorage.setItem(chave, '1'); }catch(e){}
    if(!jaViu) ppAbrir();
  }

  async function ppIniciar(){
    try{
      const { data } = await supabaseClient.auth.getUser();
      ppUsuario = data && data.user ? data.user : null;
    }catch(e){ ppUsuario = null; }
    setTimeout(() => ppAtualizar(true), 1200); // espera o app terminar de carregar (e a tela de planos, se houver)
  }

  // Entra junto com o app
  const ppEnterAppOriginal = enterApp;
  enterApp = async function(){
    const r = await ppEnterAppOriginal.apply(this, arguments);
    ppIniciar();
    return r;
  };
  supabaseClient.auth.onAuthStateChange((evento) => {
    if(evento === 'SIGNED_OUT'){ ppUsuario = null; ppBotao.hidden = true; ppFechar(); }
  });

  // Ao trocar de tela (depois de cadastrar algo), confere de novo o que já foi feito
  document.querySelectorAll('.view').forEach(v => new MutationObserver(() => {
    if(v.classList.contains('active')) ppAtualizar(false);
  }).observe(v, { attributes: true, attributeFilter: ['class'] }));
  window.addEventListener('resize', () => { if(ppUsuario) ppMostrarOuEsconder(); });
