/* =========================================================
   DADOS DA CLIENTE — layout novo
   - Status Ativa/Inativa em botões (o <select id="regStatus"> continua sendo o que é salvo)
   - Trocar / remover a foto do perfil
   - Ficha da cliente: idade, cliente desde, atendimentos, anamnese, pacote, atalhos
   Carregado depois de registro-paciente.js, agenda.js e pacotes-paciente.js.
   ========================================================= */
(function(){
  const painel = document.getElementById('panel-dados');
  if(!painel) return;
  const $ = (id) => document.getElementById(id);
  const sel = $('regStatus');
  const pac = () => { try{ return typeof currentPatient !== 'undefined' ? currentPatient : null; }catch(e){ return null; } };
  const real = (p) => { try{ return isPacienteReal(p); }catch(e){ return p && String(p.id).includes('-'); } };
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const br = (iso) => { const [a, m, d] = String(iso).slice(0, 10).split('-'); return `${d}/${m}/${a}`; };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt; return e; };

  // ---------- Status ----------
  function sincronizarStatus(){
    painel.querySelectorAll('.dd-seg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.status === (sel.value || 'Ativo'))));
  }
  painel.querySelectorAll('.dd-seg button').forEach(b => b.addEventListener('click', () => {
    sel.value = b.dataset.status;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    sincronizarStatus(); renderFicha();
  }));

  // ---------- Foto ----------
  const circulo = $('patientPhotoCircle');
  const acoesFoto = $('ddFotoAcoes');
  const sincronizarFoto = () => { acoesFoto.hidden = !circulo.classList.contains('has-photo'); };
  new MutationObserver(sincronizarFoto).observe(circulo, { attributes: true, attributeFilter: ['class'] });
  $('ddTrocarFoto').addEventListener('click', () => $('patientPhotoInput').click());
  $('ddRemoverFoto').addEventListener('click', async () => {
    const p = pac(); if(!p) return;
    if(!confirm(`Remover a foto do perfil de ${p.name || 'esta cliente'}?\n\nA foto é apagada e voltam a aparecer as iniciais.`)) return;
    if(real(p)){
      const { error } = await supabaseClient.from('pacientes').update({ foto_url: null }).eq('id', p.id);
      if(error){ showToast('Não foi possível remover a foto: ' + error.message); return; }
    }
    p.foto_url = '';
    setPatientPhotoCircle('', initialsFromName(p.name), p.color, p.bg);
    try{ if(real(p)) await loadPacientesFromSupabase(); else renderPacientesTable(); }catch(e){}
    showToast('Foto removida.');
  });

  // ---------- Ficha da cliente ----------
  function item(rot, val, det){
    const d = el('div', 'dd-item');
    d.appendChild(el('span', 'dd-item-rot', rot));
    d.appendChild(el('span', 'dd-item-val' + (val ? '' : ' vazio'), val || '—'));
    if(det) d.appendChild(el('span', 'dd-item-det', det));
    return d;
  }
  function atendimentosDa(p){
    const lista = [];
    try{
      const nome = (p.name || '').trim().toLowerCase();
      Object.keys(appointments).forEach(k => (appointments[k] || []).forEach(a => {
        if(a.type !== 'appt') return;
        const mesmo = a.pacienteId != null ? String(a.pacienteId) === String(p.id) : (a.label || '').trim().toLowerCase() === nome;
        if(mesmo) lista.push({ key: k, time: a.time || '00:00' });
      }));
    }catch(e){}
    return lista.sort((x, y) => (x.key + x.time).localeCompare(y.key + y.time));
  }
  function pacoteAtivo(p){
    try{
      const hoje = hojeISO();
      const ativos = pacotesDaPacienteId(p.id).filter(pp => !pacoteVencidoEm(pp, hoje) && pp.servicos.some(s => restantesDoServico(pp, s.nome) > 0));
      if(!ativos.length) return null;
      const pp = ativos[0];
      const total = totalSessoesPacote(pp);
      const usadas = pp.sessoes.length;
      return { nome: pp.nome, usadas, total, restantes: total - usadas, mais: ativos.length - 1 };
    }catch(e){ return null; }
  }

  const DICA_FASE = {
    menstrual: 'Pele mais sensível e reativa: evite procedimentos agressivos.',
    folicular: 'Pele mais estável e menos reativa: boa fase para procedimentos.',
    'ovulatória': 'Pele luminosa; a oleosidade começa a subir.',
    'lútea': 'Pele mais oleosa e com tendência a espinhas: reforce a limpeza.',
  };
  function cartaoCiclo(f, dataISO){
    const c = el('div', 'dd-ciclo');
    document.querySelectorAll('#panel-dados .dd-ciclo').forEach(x => x.remove());
    if(f.antiga){
      c.appendChild(el('span', 'dd-ciclo-rot', 'Ciclo menstrual'));
      c.appendChild(el('span', 'dd-ciclo-fase', 'Confirmar data da última menstruação'));
      c.appendChild(el('span', 'dd-ciclo-dica', `A última registada (${br(dataISO)}) tem mais de 3 meses. Atualize na anamnese.`));
      return c;
    }
    const topo = el('div', 'dd-ciclo-topo');
    topo.appendChild(el('span', 'dd-ciclo-rot', 'Ciclo menstrual · estimado'));
    topo.appendChild(el('span', 'dd-ciclo-rot', `dia ${f.dia} de 28`));
    c.appendChild(topo);
    const fase = el('span', 'dd-ciclo-fase fase-' + f.fase.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), 'Fase ' + f.fase);
    c.appendChild(fase);
    const barra = el('div', 'dd-ciclo-barra');
    [['menstrual', 5], ['folicular', 8], ['ovulatoria', 3], ['lutea', 12]].forEach(([n, d]) => { const s2 = el('span', 'seg-' + n); s2.style.flex = d; barra.appendChild(s2); });
    const marca = el('span', 'dd-ciclo-marca'); marca.style.left = `calc(${((f.dia - 0.5) / 28 * 100).toFixed(1)}% - 6px)`;
    barra.appendChild(marca);
    c.appendChild(barra);
    c.appendChild(el('span', 'dd-ciclo-dica', DICA_FASE[f.fase] || ''));
    c.appendChild(el('span', 'dd-ciclo-rodape', `Última menstruação: ${br(dataISO)} · ciclo de 28 dias`));
    return c;
  }

  let seq = 0;
  async function renderFicha(){
    const p = pac(); if(!p) return;
    const minhaVez = ++seq;
    const chips = $('ddFichaChips'), grade = $('ddFichaGrade'), extra = $('ddFichaExtra');
    chips.textContent = ''; grade.textContent = ''; extra.textContent = '';
    document.querySelectorAll('#panel-dados .dd-ciclo').forEach(x => x.remove());

    const ativa = (sel.value || p.status || 'Ativo') !== 'Inativo';
    chips.appendChild(el('span', 'dd-chip ' + (ativa ? 'ativa' : 'inativa'), ativa ? 'Ativa' : 'Inativa'));
    const idade = (() => { try{ return calcularIdade(p.dataNascimento); }catch(e){ return null; } })();
    if(idade != null && idade !== '' && !isNaN(idade)) chips.appendChild(el('span', 'dd-chip', idade + ' anos'));

    const desde = p.criadoEm ? (() => { const d = new Date(p.criadoEm); return isNaN(d) ? '' : `${MESES[d.getMonth()]} ${d.getFullYear()}`; })() : '';
    const ats = atendimentosDa(p);
    const agora = new Date();
    const hojeK = (() => { try{ return dateKey(agora); }catch(e){ return agora.toISOString().slice(0, 10); } })();
    const horaAgora = String(agora.getHours()).padStart(2, '0') + ':' + String(agora.getMinutes()).padStart(2, '0');
    const passados = ats.filter(a => a.key < hojeK || (a.key === hojeK && a.time <= horaAgora));
    const futuros = ats.filter(a => !(a.key < hojeK || (a.key === hojeK && a.time <= horaAgora)));
    const ultimo = passados[passados.length - 1], proximo = futuros[0];
    grade.appendChild(item('Cliente desde', desde));
    grade.appendChild(item('Atendimentos', String(passados.length)));
    grade.appendChild(item('Último atendimento', ultimo ? br(ultimo.key) : ''));
    grade.appendChild(item('Próximo', proximo ? `${br(proximo.key).slice(0, 5)} · ${proximo.time}` : ''));

    const pp = pacoteAtivo(p);
    if(pp) extra.appendChild(item('Pacote ativo', `${pp.nome} · ${pp.usadas} de ${pp.total}`, `${pp.restantes} ${pp.restantes === 1 ? 'sessão restante' : 'sessões restantes'}${pp.mais > 0 ? ` · +${pp.mais} pacote${pp.mais > 1 ? 's' : ''}` : ''}`));

    // anamnese mais recente
    let an = null;
    if(real(p)){
      try{
        const { data } = await supabaseClient.from('anamneses').select('respondida_em, confirmada_em, estilo_vida, sistemica')
          .eq('paciente_id', p.id).or('blocos.is.null,blocos.cs.["saude"]').order('respondida_em', { ascending: false }).limit(1);
        an = data && data[0] ? data[0] : null;
      }catch(e){}
    } else {
      try{ const l = (demoAnamnesesPorPaciente[p.id] || []).filter(x => !Array.isArray(x.blocos) || x.blocos.includes('saude')); an = l[0] ? { respondida_em: l[0].respondida_em || null, estilo_vida: l[0].estilo_vida, sistemica: l[0].sistemica } : null; }catch(e){}
    }
    if(minhaVez !== seq || pac() !== p) return;
    const anItem = an
      ? item('Anamnese', an.confirmada_em ? 'Respondida e confirmada' : 'Respondida', an.respondida_em ? br(new Date(an.respondida_em).toISOString()) + (an.confirmada_em ? ' · confirmada pela cliente' : '') : '')
      : item('Anamnese', 'Ainda não preenchida', 'Use a aba Anamnese Clínica ou envie o link');
    extra.insertBefore(anItem, extra.firstChild);

    // Fase do ciclo menstrual (só com ciclo regulado, data preenchida e sem gestação/lactação)
    try{
      const ev = (an && an.estilo_vida) || {}, si = (an && an.sistemica) || {};
      const f = (ev.frequencia_menstrual === 'Regulada' && ev.ultima_menstruacao && si.gestante !== 'Sim' && si.lactante !== 'Sim' && window.faseDoCicloMenstrual)
        ? window.faseDoCicloMenstrual(ev.ultima_menstruacao) : null;
      if(f) chips.parentNode.insertBefore(cartaoCiclo(f, ev.ultima_menstruacao), grade);
    }catch(e){}

    $('ddBtnWhatsapp').disabled = !String(p.phoneNumber || '').replace(/\D/g, '');
  }

  $('ddBtnWhatsapp').addEventListener('click', () => {
    const p = pac(); if(!p) return;
    const num = String(p.phoneNumber || '').replace(/\D/g, '');
    if(!num){ showToast('Esta cliente não tem telefone cadastrado.'); return; }
    let cod = String(p.phoneCode || '').replace(/\D/g, '');
    if(!cod) cod = num.length >= 12 ? '' : (p.pais === 'Portugal' ? '351' : '55');
    else if(num.startsWith(cod) && num.length > 11) cod = '';
    window.open(`https://wa.me/${cod}${num}`, '_blank', 'noopener');
  });
  $('ddBtnAgendar').addEventListener('click', () => {
    const p = pac(); if(!p) return;
    const nav = document.querySelector('.nav-item[data-view="agenda"]');
    if(nav) nav.click();
    try{ openModal('appt'); selecionarPacienteNoModal(p); }catch(e){}
  });

  // Sempre que abrir uma cliente
  function aoAbrir(){ sincronizarStatus(); sincronizarFoto(); renderFicha(); }
  if(typeof openPatientRegistro === 'function'){
    const original = openPatientRegistro;
    openPatientRegistro = function(){ const r = original.apply(this, arguments); try{ aoAbrir(); }catch(e){} return r; };
  }
  // depois de salvar, a lista é recarregada: atualiza a ficha
  $('btnSalvarAlteracoes').addEventListener('click', () => setTimeout(() => { try{ aoAbrir(); }catch(e){} }, 1500));
  window.ddAtualizarFicha = aoAbrir;
})();
