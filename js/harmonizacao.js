/* Skin Expert Pro — Harmonização Facial (página única).
   Profissional: respostas da cliente, procedimentos anteriores, saúde, alertas, avaliação,
   mapa da sessão com fotos e registro de doses. Tudo salvo em anamneses_especificas (tipo 'hof').
   Cliente: link ?harmonizacao=TOKEN com 3 passos (queixa com rosto que acende, procedimentos, saúde).
   Carrega depois de anamneses-especificas.js e antes de celular.js. */

  const hofToken = new URLSearchParams(window.location.search).get('harmonizacao');
  const HOF_FOTOS = { f: 'img/rostos/rosto-fem.jpg', m: 'img/rostos/rosto-masc.jpg' };
  // Pontos de referência de cada foto (em pixels da foto de 1200 x 1310) para posicionar o desenho padrão (400 x 500)
  const HOF_LM = {
    f: { mid: 603, eye: 133, face: 285, ys: [[40, 140], [95, 200], [168, 425], [205, 505], [292, 675], [345, 815], [440, 995], [500, 1150]] },
    m: { mid: 620, eye: 130, face: 280, ys: [[40, 240], [95, 300], [168, 455], [205, 515], [292, 665], [345, 800], [440, 990], [500, 1140]] },
  };
  function hofX(sexo, x){ const L = HOF_LM[sexo] || HOF_LM.f; const dx = x - 200, ad = Math.abs(dx); const r = ad <= 39 ? ad * L.eye / 39 : L.eye + (ad - 39) * (L.face - L.eye) / 79; return (L.mid + Math.sign(dx) * r) / 1200 * 100; }
  function hofY(sexo, y){ const t = (HOF_LM[sexo] || HOF_LM.f).ys; for(let i = 1; i < t.length; i++){ if(y <= t[i][0]){ const [a, A] = t[i - 1], [b, B] = t[i]; return (A + (y - a) * (B - A) / (b - a)) / 1310 * 100; } } return t[t.length - 1][1] / 1310 * 100; }

  // Áreas: [nome técnico (o que a profissional vê), nome fácil (o que a cliente vê), explicação, x, y, largura, altura, x do outro lado]
  const HOF_AREAS = [
    ['Testa', 'Testa', 'Linhas na testa', 200, 118, 150, 50],
    ['Pescoço e colo', 'Pescoço e colo', 'Linhas e flacidez no pescoço', 200, 488, 100, 24],
    ['Papada', 'Papada', 'Gordurinha embaixo do queixo', 200, 452, 76, 26],
    ['Mandíbula', 'Contorno do rosto', 'Linha do maxilar, da orelha ao queixo', 120, 366, 24, 64, 280],
    ['Malar (maçãs do rosto)', 'Maçãs do rosto', 'Volume das bochechas', 136, 266, 42, 36, 264],
    ['Pés de galinha', 'Cantinho dos olhos', 'Ruguinhas quando sorri', 106, 208, 26, 40, 294],
    ['Olheiras', 'Olheiras', 'Escuro ou fundo embaixo dos olhos', 160, 231, 44, 16, 240],
    ['Nariz', 'Nariz', 'Formato ou ponta do nariz', 200, 256, 28, 56],
    ['Sulco nasogeniano', 'Bigode chinês', 'Vinco do nariz até o canto da boca', 173, 310, 16, 40, 227],
    ['Linhas de marionete', 'Cantinho da boca caído', 'Linhas do canto da boca para baixo', 165, 388, 16, 28, 235],
    ['Mento (queixo)', 'Queixo', 'Formato ou tamanho do queixo', 200, 416, 48, 26],
    ['Lábios', 'Lábios', 'Volume ou contorno da boca', 200, 352, 70, 22],
    ['Código de barras', 'Ruguinhas acima da boca', 'Linhas finas no lábio de cima', 200, 313, 38, 10],
    ['Glabela (entre as sobrancelhas)', 'Entre as sobrancelhas', 'Rugas de "bravo" no meio da testa', 200, 166, 40, 26],
  ];
  const hofArea = nome => HOF_AREAS.find(a => a[0] === nome || a[0].split(' (')[0] === String(nome).split(' (')[0]);

  const HOF_PROCS = {
    tox: { nome: 'Toxina botulínica', cor: '#7A1F3D', un: 'U', passo: 1 },
    ah: { nome: 'Ácido hialurônico', cor: '#D46A8C', un: 'ml', passo: 0.1 },
    bio: { nome: 'Bioestimulador', cor: '#B8862B', un: 'ml', passo: 0.5 },
    pdo: { nome: 'Fios de PDO', cor: '#3E7C6B', un: 'fios', passo: 1 },
  };
  // [id, procedimento, área, x, y, dose inicial, zona grande]
  const HOF_PTS = [
    ['fr-l', 'tox', 'Frontal', 150, 120, 2], ['fr-c', 'tox', 'Frontal', 200, 112, 2], ['fr-r', 'tox', 'Frontal', 250, 120, 2], ['fr-l2', 'tox', 'Frontal', 172, 145, 2], ['fr-r2', 'tox', 'Frontal', 228, 145, 2],
    ['gl-c', 'tox', 'Glabela · prócero', 200, 170, 4], ['gl-l1', 'tox', 'Glabela · corrugador', 182, 162, 4], ['gl-r1', 'tox', 'Glabela · corrugador', 218, 162, 4], ['gl-l2', 'tox', 'Glabela · corrugador', 166, 156, 2], ['gl-r2', 'tox', 'Glabela · corrugador', 234, 156, 2],
    ['pg-l1', 'tox', 'Pés de galinha', 118, 192, 3], ['pg-l2', 'tox', 'Pés de galinha', 112, 210, 3], ['pg-l3', 'tox', 'Pés de galinha', 118, 228, 3], ['pg-r1', 'tox', 'Pés de galinha', 282, 192, 3], ['pg-r2', 'tox', 'Pés de galinha', 288, 210, 3], ['pg-r3', 'tox', 'Pés de galinha', 282, 228, 3],
    ['na-l', 'tox', 'Nariz (bunny lines)', 186, 236, 2], ['na-r', 'tox', 'Nariz (bunny lines)', 214, 236, 2], ['me', 'tox', 'Mento', 200, 402, 4], ['dao-l', 'tox', 'Depressor do ângulo da boca', 168, 386, 2], ['dao-r', 'tox', 'Depressor do ângulo da boca', 232, 386, 2],
    ['lab-l', 'ah', 'Lábios', 180, 341, 0.2], ['lab-r', 'ah', 'Lábios', 220, 341, 0.2], ['lab-i', 'ah', 'Lábios', 200, 357, 0.2], ['sul-l', 'ah', 'Sulco nasogeniano', 168, 312, 0.3], ['sul-r', 'ah', 'Sulco nasogeniano', 232, 312, 0.3],
    ['mal-l', 'ah', 'Malar', 142, 256, 0.3], ['mal-r', 'ah', 'Malar', 258, 256, 0.3], ['olh-l', 'ah', 'Olheiras', 160, 224, 0.2], ['olh-r', 'ah', 'Olheiras', 240, 224, 0.2], ['me-ah', 'ah', 'Mento', 200, 416, 0.5], ['mand-l', 'ah', 'Mandíbula', 118, 352, 0.5], ['mand-r', 'ah', 'Mandíbula', 282, 352, 0.5],
    ['bio-ml', 'bio', 'Malar e terço médio', 124, 282, 1, 1], ['bio-mr', 'bio', 'Malar e terço médio', 276, 282, 1, 1], ['bio-jl', 'bio', 'Mandíbula', 138, 378, 1, 1], ['bio-jr', 'bio', 'Mandíbula', 262, 378, 1, 1], ['bio-tl', 'bio', 'Temporal', 104, 152, 1, 1], ['bio-tr', 'bio', 'Temporal', 296, 152, 1, 1],
    ['pdo-l1', 'pdo', 'Vetor do terço médio', 114, 300, 2], ['pdo-r1', 'pdo', 'Vetor do terço médio', 286, 300, 2], ['pdo-l2', 'pdo', 'Vetor da mandíbula', 128, 330, 2], ['pdo-r2', 'pdo', 'Vetor da mandíbula', 272, 330, 2],
  ];

  // Perguntas: [id (o mesmo da ficha antiga), texto da profissional, texto da cliente, detalhe, alerta quando "Sim"]
  const HOF_ANT = [
    ['toxina', 'Já aplicou toxina botulínica', 'Toxina botulínica (Botox)', 'Quando foi a última e em quais áreas?'],
    ['preenchimento', 'Já fez preenchimento com ácido hialurônico', 'Preenchimento com ácido hialurônico', 'Produto, áreas e data'],
    ['bioestimulador', 'Já fez bioestimulador de colágeno', 'Bioestimulador de colágeno', 'Produto, áreas e data'],
    ['fios', 'Já colocou fios de PDO', 'Fios de PDO', 'Onde e quando?'],
    ['definitivo', 'Preenchimento definitivo (PMMA, silicone) ou implante facial', 'Preenchimento definitivo ou implante no rosto', 'Onde?', 'Preenchimento definitivo: não preencher sobre a mesma área.'],
    ['cirurgia', 'Cirurgia plástica no rosto', 'Cirurgia plástica no rosto', 'Qual e quando?'],
    ['intercorrencia', 'Já teve reação ou intercorrência em procedimento estético', 'Já teve alguma reação ou problema depois de um procedimento', 'O que aconteceu?', 'Já teve intercorrência: leia o detalhe antes de aplicar.'],
  ];
  const HOF_SAU = [
    ['gestante', 'Gestante ou amamentando', '', '', 'Gestante ou amamentando: não aplicar.'],
    ['autoimune', 'Doença autoimune (lúpus, artrite reumatoide, vitiligo…)', 'Doença autoimune (lúpus, artrite, vitiligo…)', 'Qual?', 'Doença autoimune: avaliar com cuidado, sobretudo bioestimulador e preenchimento.'],
    ['neuromuscular', 'Doença neuromuscular (miastenia gravis, ELA…)', 'Doença neuromuscular (miastenia, ELA…)', 'Qual?', 'Doença neuromuscular: não aplicar toxina botulínica.'],
    ['coagulacao', 'Distúrbio de coagulação ou sangra com facilidade', 'Sangra com facilidade ou tem problema de coagulação', '', 'Distúrbio de coagulação: maior risco de hematoma.'],
    ['anticoagulante', 'Usa anticoagulante, AAS, anti-inflamatório, ômega 3, vitamina E ou ginkgo', 'Toma anticoagulante, AAS, anti-inflamatório, ômega 3, vitamina E ou ginkgo', 'Qual?', 'Anticoagulante ou suplemento: maior risco de hematoma.'],
    ['isotretinoina', 'Usou isotretinoína (Roacutan) nos últimos 6 meses', 'Tomou Roacutan nos últimos 6 meses', '', 'Isotretinoína nos últimos 6 meses: evitar fios e agressão à pele.'],
    ['antibiotico', 'Está tomando antibiótico', 'Está tomando antibiótico', 'Qual?', 'Antibiótico em uso: avaliar adiar a toxina.'],
    ['alergia', 'Alergia a anestésico (lidocaína), ovo/albumina ou ácido hialurônico', '', 'Qual?', 'Alergia: confira o anestésico e o produto antes de aplicar.'],
    ['herpes', 'Herpes labial recorrente', 'Tem herpes labial com frequência', '', 'Herpes labial recorrente: avaliar profilaxia antes de tratar os lábios.'],
    ['queloide', 'Tendência a queloide ou cicatriz alta', 'Costuma ter queloide ou cicatriz alta', '', 'Tendência a queloide: cuidado com fios e agulhas.'],
    ['infeccao', 'Infecção, acne inflamada ou ferida na área a tratar', 'Tem espinha inflamada ou ferida no rosto agora', '', 'Infecção ou ferida na área: não aplicar nela.'],
    ['dentista', 'Tratamento dentário recente ou marcado para as próximas semanas', 'Foi ao dentista recentemente ou tem consulta marcada', '', 'Dentista próximo: ideal esperar 2 semanas para preencher.'],
    ['vacina', 'Tomou vacina nas últimas 2 semanas', 'Tomou vacina nas últimas 2 semanas', '', 'Vacina recente: ideal esperar para preencher.'],
  ];
  const HOF_RES = [['Bem natural', 'Natural', 'Quase ninguém percebe'], ['Moderado', 'Moderado', 'Diferença visível, mas suave'], ['Mais evidente', 'Marcante', 'Mudança evidente']];

  const hofEsc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const hofNum = (v, un) => un === 'U' || un === 'fios' ? String(Math.round(v)) : Number(v).toFixed(1).replace('.', ',');
  const hofUn = (v, pr) => pr.un === 'fios' ? (Number(v) === 1 ? 'fio' : 'fios') : pr.un;
  const hofData = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR'); };

  /* Rosto com as áreas (para a cliente tocar, ou para a profissional ver o que ela marcou) */
  function hofRostoAreasHTML(sexo, marcadas, clicavel){
    let h = `<img src="${HOF_FOTOS[sexo] || HOF_FOTOS.f}" alt="Rosto de frente" draggable="false">`;
    HOF_AREAS.forEach(a => {
      const on = marcadas.includes(a[0]);
      if(!clicavel && !on) return;
      [a[3]].concat(a[7] ? [a[7]] : []).forEach(x => {
        const est = `left:${hofX(sexo, x)}%;top:${hofY(sexo, a[4])}%;width:${a[5] * 3.2 / 12}%;height:${a[6] * 3.4 / 13.1}%;`;
        h += clicavel
          ? `<button type="button" class="hof-regiao${on ? ' on' : ''}" style="${est}" data-area="${hofEsc(a[0])}" aria-pressed="${on}" aria-label="${on ? 'Tirar' : 'Marcar'} ${hofEsc(a[1])}"></button>`
          : `<span class="hof-regiao on" style="${est}"></span>`;
      });
    });
    return h;
  }

  /* ==================== PROFISSIONAL ====================
     Anamnese de Procedimentos Injetáveis (queixa, procedimentos anteriores, saúde): aba Anamneses, 4º card.
     Sessão (avaliação, mapa, registro, fotos): aba Harmonização Facial.
     Registros em anamneses_especificas (tipo 'hof'): dados.parte = 'anamnese' | 'sessao'; dados.origem = 'cliente' | 'profissional'. */
  const HOF_CHAVES_AN = ['queixa', 'areas', 'naturalidade', 'evento', 'satisfacao', 'consentimento'].concat(...HOF_ANT.concat(HOF_SAU).map(q => [q[0], q[0] + '_qual']));
  const hofSt = { pid: null, seq: 0, registros: [], link: null, anReg: null, sessaoId: null, dados: {}, proc: 'tox', urls: {}, salvando: false };
  const hofVazio = () => ({ areas: [], mapa: { sexo: 'f', pontos: {}, produtos: {} }, fotos: [] });
  const hofTemMarcas = d => !!(((d.mapa || {}).marcas || []).length || Object.keys((d.mapa || {}).pontos || {}).length);
  const hofEhAnamnese = r => { const d = (r && r.dados) || {}; return d.origem === 'cliente' || d.parte === 'anamnese' || (!d.parte && !hofTemMarcas(d)); };
  const hofEhSessao = r => { const d = (r && r.dados) || {}; return d.parte === 'sessao' || (!d.parte && d.origem !== 'cliente' && (hofTemMarcas(d) || d.plano)); };
  function hofNormalizar(d){
    d = JSON.parse(JSON.stringify(d || {}));
    if(!Array.isArray(d.areas)) d.areas = [];
    d.areas = d.areas.map(a => (hofArea(a) || [a])[0]);
    d.mapa = d.mapa || {}; d.mapa.produtos = d.mapa.produtos || {};
    if(!d.mapa.sexo) d.mapa.sexo = /^m(asc)?/i.test(String((currentPatient && currentPatient.gender) || '')) ? 'm' : 'f';
    if(!Array.isArray(d.mapa.marcas)){
      // fichas antigas: pontos fixos viram marcas livres
      d.mapa.marcas = Object.keys(d.mapa.pontos || {}).map(id => { const q = HOF_PTS.find(x => x[0] === id); return q ? { id, k: q[1], x: hofX(d.mapa.sexo, q[3]), y: hofY(d.mapa.sexo, q[4]), area: q[2], v: d.mapa.pontos[id] } : null; }).filter(Boolean);
    }
    delete d.mapa.pontos;
    if(!Array.isArray(d.fotos)) d.fotos = [];
    return d;
  }
  const $h = id => document.getElementById(id);

  /* ---------- Montagem das duas telas (uma vez) ---------- */
  function hofMontar(){
    const bloco = $h('anHofBloco'), painel = $h('panel-hof');
    if(!bloco || !painel || $h('hofQueixa')) return;
    bloco.innerHTML = `
      <div class="anamnese-card">
        <div class="hof-cab"><div class="anamnese-title">Queixa e objetivos</div><span class="hof-tag" id="hofTagQueixa" hidden></span></div>
        <div class="hof-queixa">
          <div class="hof-queixa-rosto">
            <div class="hof-rotulo">Onde incomoda <span>· toque para marcar</span></div>
            <div class="hof-rosto" id="hofRostoQueixa"></div>
          </div>
          <div class="hof-queixa-dados">
            <div class="form-field"><label for="hofQueixa">O que ela quer melhorar</label><textarea class="anamnese-textarea" id="hofQueixa" rows="3"></textarea></div>
            <div><div class="hof-rotulo">Áreas marcadas</div><div id="hofAreasLista" class="hof-areas-lista"></div></div>
            <div><div class="hof-rotulo">Resultado que espera</div><div class="hof-resultados" id="hofResultado"></div></div>
            <div class="form-field"><label for="hofEvento">Tem algum evento importante em breve? Quando?</label><input type="text" class="anamnese-select" id="hofEvento"></div>
          </div>
        </div>
      </div>
      <div class="anamnese-card">
        <div class="hof-cab"><div class="anamnese-title">Procedimentos anteriores</div><span class="hof-tag" id="hofTagAnt" hidden></span></div>
        <div class="hof-sn-grade" id="hofAnt"></div>
        <div class="form-field" style="margin-top:12px;"><label for="hofSatisfacao">Como se sentiu com os resultados anteriores</label><input type="text" class="anamnese-select" id="hofSatisfacao"></div>
      </div>
      <div class="anamnese-card">
        <div class="hof-cab"><div class="anamnese-title">Saúde e contraindicações</div><span class="hof-tag" id="hofTagSaude" hidden></span></div>
        <div class="hof-sn-grade" id="hofSaude"></div>
      </div>
      <div class="hof-alertas" id="hofAlertasAn" hidden></div>
      <div class="anamnese-footer"><button type="button" class="btn-save" id="hofSalvarAn">Salvar Anamnese de Procedimentos Injetáveis</button></div>`;

    painel.innerHTML = `
      <div class="comanda-aviso" id="hofAviso" style="display:none;"></div>
      <div class="anamnese-card hof-resumo" id="hofResumo"></div>
      <div class="hof-alertas" id="hofAlertas" hidden></div>
      <div class="hof-sessao">
        <div class="anamnese-card hof-mapa-card">
          <div class="anamnese-title">Mapa da sessão</div>
          <div class="hof-nota" style="margin:4px 0 12px;">Escolha o procedimento e marque no rosto: toque para os pontos, arraste para vetores e fios.</div>
          <div class="hof-procs" id="hofProcs"></div>
          <div class="hof-mapa-fundo">
            <div class="hof-sexo" id="hofSexo"></div>
            <div class="hof-rosto hof-rosto-mapa" id="hofMapa"></div>
          </div>
          <div class="hof-mapa-rodape"><span class="hof-nota" id="hofLegenda"></span><button type="button" class="btn-outline" id="hofLimparMapa">Limpar o mapa</button></div>
        </div>
        <div class="anamnese-card hof-registro-card">
          <div class="hof-cab"><div class="anamnese-title">Registro da sessão</div><span class="hof-nota" id="hofDataSessao"></span></div>
          <div id="hofRegistro"></div>
          <div class="hof-linha2">
            <div class="form-field"><label for="hofRetorno">Retorno</label><input type="date" class="anamnese-select" id="hofRetorno"></div>
            <div class="form-field"><label for="hofObs">Observações</label><input type="text" class="anamnese-select" id="hofObs"></div>
          </div>
          <div class="hof-botoes">
            <button type="button" class="btn-outline" id="hofNova">Nova sessão</button>
            <button type="button" class="btn-outline" id="hofImprimir">Imprimir / PDF</button>
            <button type="button" class="btn-save" id="hofSalvar">Salvar sessão</button>
          </div>
        </div>
      </div>
      <div class="anamnese-card">
        <div class="anamnese-title">Avaliação da profissional</div>
        <div class="form-field" style="margin-top:12px;"><label for="hofAssimetrias">Assimetrias e observações da face</label><textarea class="anamnese-textarea" id="hofAssimetrias" rows="3"></textarea></div>
      </div>`;

    [['hofQueixa', 'queixa'], ['hofEvento', 'evento'], ['hofSatisfacao', 'satisfacao'], ['hofAssimetrias', 'assimetrias'], ['hofRetorno', 'retorno'], ['hofObs', 'observacoes']]
      .forEach(([id, k]) => $h(id).addEventListener('input', e => { hofSt.dados[k] = e.target.value; }));
    $h('hofRostoQueixa').addEventListener('click', e => {
      const b = e.target.closest('[data-area]'); if(!b) return;
      const a = b.dataset.area, l = hofSt.dados.areas;
      hofSt.dados.areas = l.includes(a) ? l.filter(x => x !== a) : l.concat(a);
      hofRenderQueixa(); hofRenderMapa(); hofRenderResumo();
    });
    $h('hofResultado').addEventListener('click', e => { const b = e.target.closest('[data-res]'); if(!b) return; hofSt.dados.naturalidade = b.dataset.res; hofRenderResultado(); });
    ['hofAnt', 'hofSaude'].forEach(id => {
      $h(id).addEventListener('click', e => { const b = e.target.closest('[data-sn]'); if(!b) return; hofSt.dados[b.dataset.sn] = b.dataset.v; hofRenderSN(); hofRenderAlertas(); });
      $h(id).addEventListener('input', e => { const q = e.target.closest('[data-qual]'); if(q) hofSt.dados[q.dataset.qual + '_qual'] = q.value; });
    });
    $h('hofSalvarAn').addEventListener('click', hofSalvarAnamnese);
    $h('hofProcs').addEventListener('click', e => { const b = e.target.closest('[data-proc]'); if(!b) return; hofSt.proc = b.dataset.proc; hofRenderMapa(); });
    $h('hofSexo').addEventListener('click', e => { const b = e.target.closest('[data-sexo]'); if(!b) return; hofSt.dados.mapa.sexo = b.dataset.sexo; hofRenderMapa(); hofRenderQueixa(); });
    hofLigarMapa();
    $h('hofLimparMapa').addEventListener('click', () => { hofSt.dados.mapa.marcas = []; hofRenderMapa(); hofRenderRegistro(); });
    $h('hofRegistro').addEventListener('click', e => {
      const b = e.target.closest('[data-passo]'); if(!b) return;
      const l = hofSt.dados.mapa.marcas, m = l.find(x => x.id === b.dataset.marca); if(!m) return;
      if(b.dataset.passo === 'x') hofSt.dados.mapa.marcas = l.filter(x => x !== m);
      else { const nv = Math.round((m.v + Number(b.dataset.passo) * HOF_PROCS[m.k].passo) * 10) / 10; if(nv <= 0) hofSt.dados.mapa.marcas = l.filter(x => x !== m); else m.v = nv; }
      hofRenderMapa(); hofRenderRegistro();
    });
    $h('hofRegistro').addEventListener('input', e => {
      const f = e.target.closest('[data-prod]'); if(!f) return;
      const p = hofSt.dados.mapa.produtos; p[f.dataset.prod] = p[f.dataset.prod] || {}; p[f.dataset.prod][f.dataset.campo] = f.value;
    });
    $h('hofNova').addEventListener('click', () => { hofNovaSessao(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    $h('hofImprimir').addEventListener('click', hofImprimir);
    $h('hofSalvar').addEventListener('click', hofSalvar);
    $h('hofResumo').addEventListener('click', e => { if(e.target.closest('[data-ir-anamnese]')) hofIrParaAnamnese(); });
    hofRenderTudo();
  }

  function hofIrParaAnamnese(){
    if(typeof switchRegistroTab === 'function') switchRegistroTab('anamnese');
    setTimeout(() => { try{ setSegAn('hof'); }catch(e){} const b = $h('anHofBloco'); if(b) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 150);
  }

  /* ---------- Desenho ---------- */
  function hofRenderTudo(){
    if(!$h('hofQueixa')) return;
    if(!hofSt.dados || !hofSt.dados.mapa) hofSt.dados = hofNormalizar(hofSt.dados || hofVazio());
    const d = hofSt.dados;
    const val = (id, v) => { const el = $h(id); if(el) el.value = v == null ? '' : v; };
    val('hofQueixa', d.queixa); val('hofEvento', d.evento); val('hofSatisfacao', d.satisfacao); val('hofAssimetrias', d.assimetrias);
    val('hofRetorno', d.retorno); val('hofObs', d.observacoes);
    const sessao = hofSt.registros.find(x => x.id === hofSt.sessaoId);
    $h('hofDataSessao').textContent = sessao ? hofData(sessao.created_at) : new Date().toLocaleDateString('pt-BR');
    const an = hofSt.anReg, cli = an && (an.dados || {}).origem === 'cliente';
    const tag = an ? (cli ? `Respondido pela cliente · ${hofData(an.created_at)} · confira` : `Preenchido em ${hofData(an.created_at)}`) : '';
    ['hofTagQueixa', 'hofTagAnt', 'hofTagSaude'].forEach(id => { const el = $h(id); el.hidden = !tag; el.textContent = tag; });
    const av = $h('hofAviso');
    if(sessao){ av.textContent = `Mostrando a sessão de ${hofData(sessao.created_at)}. Para atender hoje, clique em "Nova sessão".`; av.style.display = 'block'; }
    else av.style.display = 'none';
    hofRenderQueixa(); hofRenderResultado(); hofRenderSN(); hofRenderAlertas(); hofRenderResumo(); hofRenderMapa(); hofRenderRegistro(); hofRenderFotos();
  }
  function hofRenderQueixa(){
    const d = hofSt.dados, cli = hofSt.anReg && (hofSt.anReg.dados || {}).origem === 'cliente';
    $h('hofRostoQueixa').innerHTML = hofRostoAreasHTML(d.mapa.sexo, d.areas, true);
    const lista = d.areas.map(n => hofArea(n)).filter(Boolean);
    $h('hofAreasLista').innerHTML = lista.length
      ? lista.map(a => `<div class="hof-area-item"><b>${hofEsc(a[0].split(' (')[0])}</b><span>${cli ? 'ela chamou de' : 'para a cliente:'} “${hofEsc(a[1])}”</span></div>`).join('')
      : '<div class="hof-nota">Nenhuma área marcada. Toque no rosto ao lado.</div>';
  }
  function hofRenderResultado(){
    $h('hofResultado').innerHTML = HOF_RES.map(([v, n, desc]) =>
      `<button type="button" class="hof-res${hofSt.dados.naturalidade === v ? ' on' : ''}" data-res="${hofEsc(v)}" aria-pressed="${hofSt.dados.naturalidade === v}"><b>${n}</b><span>${desc}</span></button>`).join('');
  }
  function hofLinhaSN(q){
    const d = hofSt.dados, v = d[q[0]];
    return `<div class="hof-sn">
      <div class="hof-sn-linha"><span>${hofEsc(q[1])}</span>
        <div class="hof-seg"><button type="button" data-sn="${q[0]}" data-v="Não" class="${v === 'Não' ? 'on' : ''}" aria-pressed="${v === 'Não'}">Não</button><button type="button" data-sn="${q[0]}" data-v="Sim" class="${v === 'Sim' ? 'on' : ''}" aria-pressed="${v === 'Sim'}">Sim</button></div></div>
      ${v === 'Sim' && q[3] ? `<input type="text" class="anamnese-select" data-qual="${q[0]}" placeholder="${hofEsc(q[3])}" aria-label="${hofEsc(q[3])}" value="${hofEsc(d[q[0] + '_qual'] || '')}">` : ''}
    </div>`;
  }
  function hofRenderSN(){
    $h('hofAnt').innerHTML = HOF_ANT.map(hofLinhaSN).join('');
    $h('hofSaude').innerHTML = HOF_SAU.map(hofLinhaSN).join('');
  }
  function hofAlertas(d){ return HOF_ANT.concat(HOF_SAU).filter(q => d[q[0]] === 'Sim' && q[4]).map(q => q[4] + (d[q[0] + '_qual'] ? ` (${d[q[0] + '_qual']})` : '')); }
  function hofRenderAlertas(){
    const l = hofAlertas(hofSt.dados);
    ['hofAlertas', 'hofAlertasAn'].forEach(id => {
      const box = $h(id); if(!box) return;
      box.hidden = !l.length;
      box.innerHTML = l.length ? `<div class="hof-alertas-tit">⚠ Atenção antes de aplicar</div>${l.map(t => `<div>• ${hofEsc(t)}</div>`).join('')}` : '';
    });
  }
  // Resumo da anamnese no topo da aba Harmonização Facial
  function hofRenderResumo(){
    const box = $h('hofResumo'); if(!box) return;
    const d = hofSt.dados, an = hofSt.anReg;
    if(!an && !d.queixa && !d.areas.length){
      box.innerHTML = `<div class="hof-resumo-vazio"><div><b>Anamnese de Procedimentos Injetáveis</b><span>Ainda não preenchida. Envie o link para a cliente ou preencha na aba Anamneses.</span></div><button type="button" class="btn-outline" data-ir-anamnese>Ir para a anamnese</button></div>`;
      return;
    }
    const cli = an && (an.dados || {}).origem === 'cliente';
    const res = HOF_RES.find(x => x[0] === d.naturalidade);
    box.innerHTML = `<div class="hof-resumo-grade">
        <div class="hof-rosto hof-rosto-resumo">${hofRostoAreasHTML(d.mapa.sexo, d.areas, false)}</div>
        <div class="hof-resumo-txt">
          <div class="hof-cab"><b class="hof-resumo-tit">Anamnese de Procedimentos Injetáveis</b><span class="hof-tag">${an ? (cli ? 'Respondida pela cliente · ' : 'Preenchida em ') + hofData(an.created_at) : 'Não salva'}</span></div>
          ${d.queixa ? `<div class="hof-citacao">“${hofEsc(d.queixa)}”</div>` : ''}
          ${d.areas.length ? `<div><span class="hof-rotulo-inline">Áreas:</span> ${d.areas.map(a => hofEsc(a.split(' (')[0])).join(', ')}</div>` : ''}
          ${res || d.evento ? `<div>${res ? `<span class="hof-rotulo-inline">Resultado:</span> ${res[1]}` : ''}${res && d.evento ? ' · ' : ''}${d.evento ? `<span class="hof-rotulo-inline">Evento:</span> ${hofEsc(d.evento)}` : ''}</div>` : ''}
          <button type="button" class="hof-link-txtbtn" data-ir-anamnese>Ver anamnese completa →</button>
        </div>
      </div>`;
  }
  // Mapa livre: toxina e ácido hialurônico = ponto; bioestimulador = ponto com vetor (arraste); fios de PDO = linha (arraste)
  const HOF_DICA = { tox: 'Toque no rosto para marcar cada ponto de toxina.', ah: 'Toque no rosto para marcar cada ponto de ácido hialurônico.', bio: 'Toque onde entra o bioestimulador e arraste para a direção do vetor.', pdo: 'Arraste no rosto para desenhar cada fio, do início ao fim.' };
  const hofPx = m => ({ x: m.x / 100 * 1200, y: m.y / 100 * 1310, x2: m.x2 / 100 * 1200, y2: m.y2 / 100 * 1310 });
  function hofDesenhoMarcas(marcas, clicavel){
    let svg = '', btn = '';
    marcas.forEach(m => {
      const pr = HOF_PROCS[m.k], c = pr.cor, P = hofPx(m), tem2 = m.x2 != null;
      if(m.k === 'pdo' && tem2){
        svg += `<g class="hof-marca"${clicavel ? ` data-marca="${m.id}"` : ''}><line x1="${P.x}" y1="${P.y}" x2="${P.x2}" y2="${P.y2}" stroke="transparent" stroke-width="40" stroke-linecap="round"/><line x1="${P.x}" y1="${P.y}" x2="${P.x2}" y2="${P.y2}" stroke="${c}" stroke-width="9" stroke-linecap="round" stroke-dasharray="1 0"/><circle cx="${P.x}" cy="${P.y}" r="10" fill="${c}"/></g>`;
        return;
      }
      if(m.k === 'bio' && tem2){
        const dx = P.x2 - P.x, dy = P.y2 - P.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, a = 34;
        const p1 = `${P.x2},${P.y2}`, p2 = `${P.x2 - ux * a - uy * a * .6},${P.y2 - uy * a + ux * a * .6}`, p3 = `${P.x2 - ux * a + uy * a * .6},${P.y2 - uy * a - ux * a * .6}`;
        svg += `<g class="hof-marca"${clicavel ? ` data-marca="${m.id}"` : ''}><line x1="${P.x}" y1="${P.y}" x2="${P.x2}" y2="${P.y2}" stroke="transparent" stroke-width="40"/><line x1="${P.x}" y1="${P.y}" x2="${P.x2 - ux * a * .7}" y2="${P.y2 - uy * a * .7}" stroke="${c}" stroke-width="8" stroke-linecap="round"/><polygon points="${p1} ${p2} ${p3}" fill="${c}"/></g>`;
      }
      btn += `<${clicavel ? 'button type="button"' : 'span'} class="hof-ponto" ${clicavel ? `data-marca="${m.id}" aria-label="Tirar ${hofEsc(m.area)} · ${pr.nome}" title="${hofEsc(m.area)}"` : ''} style="left:${m.x}%;top:${m.y}%;--cor:${c};"><i></i><b>${hofNum(m.v, pr.un)}</b></${clicavel ? 'button' : 'span'}>`;
    });
    return `<svg class="hof-svg" viewBox="0 0 1200 1310" preserveAspectRatio="none" aria-hidden="true">${svg}</svg>${btn}`;
  }
  function hofRenderMapa(){
    const d = hofSt.dados, sexo = d.mapa.sexo;
    $h('hofProcs').innerHTML = Object.keys(HOF_PROCS).map(k => {
      const pr = HOF_PROCS[k], on = hofSt.proc === k;
      return `<button type="button" class="hof-proc${on ? ' on' : ''}" data-proc="${k}" aria-pressed="${on}" style="${on ? `background:${pr.cor};border-color:${pr.cor};` : ''}"><i style="background:${on ? '#fff' : pr.cor}"></i>${pr.nome}</button>`;
    }).join('');
    $h('hofSexo').innerHTML = [['f', 'Feminino'], ['m', 'Masculino']].map(([k, n]) => `<button type="button" data-sexo="${k}" class="${sexo === k ? 'on' : ''}" aria-pressed="${sexo === k}">${n}</button>`).join('');
    $h('hofMapa').innerHTML = `<img src="${HOF_FOTOS[sexo]}" alt="Rosto de frente" draggable="false"><div class="hof-captura" role="button" tabindex="0" aria-label="${hofEsc(HOF_DICA[hofSt.proc])}"></div>${hofDesenhoMarcas(d.mapa.marcas, true)}<svg class="hof-svg hof-rascunho" viewBox="0 0 1200 1310" preserveAspectRatio="none" aria-hidden="true"></svg>`;
    $h('hofLegenda').textContent = HOF_DICA[hofSt.proc] + ' Toque numa marca para tirar.';
  }
  // Toque e arraste no mapa
  function hofLigarMapa(){
    const mapa = $h('hofMapa');
    let ini = null, marcouEm = -Infinity;
    const pos = e => { const r = mapa.getBoundingClientRect(); return { x: Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100)), y: Math.min(100, Math.max(0, (e.clientY - r.top) / r.height * 100)) }; };
    const areaPerto = (k, x, y) => {
      const sx = hofSt.dados.mapa.sexo; let best = null, bd = Infinity;
      HOF_PTS.filter(q => q[1] === k).forEach(q => { const dx = hofX(sx, q[3]) - x, dy = hofY(sx, q[4]) - y, dd = dx * dx + dy * dy; if(dd < bd){ bd = dd; best = q; } });
      return best ? best[2] : 'Ponto';
    };
    mapa.addEventListener('click', e => {
      const t = e.target.closest('[data-marca]'); if(!t) return;
      // No celular, o mesmo toque que marca o ponto gera um "click" em cima dele: não pode tirar a marca recém-criada
      if(e.timeStamp - marcouEm < 500) return;
      hofSt.dados.mapa.marcas = hofSt.dados.mapa.marcas.filter(m => m.id !== t.dataset.marca);
      hofRenderMapa(); hofRenderRegistro();
    });
    mapa.addEventListener('pointerdown', e => {
      if(!e.target.classList.contains('hof-captura')) return;
      e.preventDefault();
      ini = pos(e);
      try{ e.target.setPointerCapture(e.pointerId); }catch(err){}
    });
    mapa.addEventListener('pointermove', e => {
      if(!ini || hofSt.proc === 'tox' || hofSt.proc === 'ah') return;
      const f = pos(e), cor = HOF_PROCS[hofSt.proc].cor, a = hofPx({ x: ini.x, y: ini.y, x2: f.x, y2: f.y });
      const r = mapa.querySelector('.hof-rascunho');
      if(r) r.innerHTML = `<line x1="${a.x}" y1="${a.y}" x2="${a.x2}" y2="${a.y2}" stroke="${cor}" stroke-width="8" stroke-linecap="round" stroke-dasharray="18 14"/>`;
    });
    const soltar = e => {
      if(!ini) return;
      const f = pos(e), k = hofSt.proc, pr = HOF_PROCS[k], i = ini; ini = null;
      const arrastou = Math.hypot((f.x - i.x) * 1.2, (f.y - i.y) * 1.31) > 3;
      const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      const m = { id, k, x: Math.round(i.x * 10) / 10, y: Math.round(i.y * 10) / 10, area: areaPerto(k, i.x, i.y) };
      if(k === 'pdo'){
        if(!arrastou){ showToast('Arraste no rosto para desenhar o fio.'); hofRenderMapa(); return; }
        Object.assign(m, { x2: Math.round(f.x * 10) / 10, y2: Math.round(f.y * 10) / 10, v: 1 });
      } else if(k === 'bio'){
        m.v = 1;
        if(arrastou) Object.assign(m, { x2: Math.round(f.x * 10) / 10, y2: Math.round(f.y * 10) / 10 });
      } else {
        const q = HOF_PTS.find(x => x[1] === k && x[2] === m.area);
        m.v = q ? q[5] : pr.passo;
      }
      hofSt.dados.mapa.marcas.push(m);
      marcouEm = e.timeStamp;
      hofRenderMapa(); hofRenderRegistro();
    };
    mapa.addEventListener('pointerup', soltar);
    mapa.addEventListener('pointercancel', () => { ini = null; hofRenderMapa(); });
    mapa.addEventListener('keydown', e => {
      // Acessível pelo teclado: Enter marca um ponto no centro do rosto
      if(e.key !== 'Enter' || !e.target.classList.contains('hof-captura')) return;
      const k = hofSt.proc, m = { id: 'm' + Date.now().toString(36), k, x: 50, y: 45, area: 'Ponto', v: HOF_PROCS[k].passo };
      if(k === 'pdo' || k === 'bio') Object.assign(m, { x2: 50, y2: 55, v: 1 });
      hofSt.dados.mapa.marcas.push(m); hofRenderMapa(); hofRenderRegistro();
    });
  }
  function hofGrupos(d){
    return Object.keys(HOF_PROCS).map(k => {
      const linhas = d.mapa.marcas.filter(m => m.k === k);
      if(!linhas.length) return null;
      const soma = Math.round(linhas.reduce((t, m) => t + m.v, 0) * 10) / 10;
      return { k, pr: HOF_PROCS[k], linhas, soma };
    }).filter(Boolean);
  }
  function hofRenderRegistro(){
    const d = hofSt.dados, grupos = hofGrupos(d), prods = d.mapa.produtos;
    const nomeItem = { tox: ['ponto', 'pontos'], ah: ['ponto', 'pontos'], bio: ['vetor', 'vetores'], pdo: ['fio', 'fios'] };
    $h('hofRegistro').innerHTML = grupos.length ? grupos.map(g => {
      const pd = prods[g.k] || {}, ni = nomeItem[g.k];
      return `<div class="hof-grupo" style="border-left-color:${g.pr.cor}">
        <div class="hof-grupo-cab"><b style="color:${g.pr.cor}">${g.pr.nome}</b><span>${g.linhas.length} ${g.linhas.length === 1 ? ni[0] : ni[1]}${g.k === 'pdo' ? '' : ` · ${hofNum(g.soma, g.pr.un)} ${g.pr.un}`}</span></div>
        <div class="hof-grupo-campos">
          <input type="text" class="anamnese-select" data-prod="${g.k}" data-campo="produto" placeholder="Produto" aria-label="Produto" value="${hofEsc(pd.produto || '')}">
          <input type="text" class="anamnese-select" data-prod="${g.k}" data-campo="lote" placeholder="Lote" aria-label="Lote" value="${hofEsc(pd.lote || '')}">
          <input type="text" class="anamnese-select" data-prod="${g.k}" data-campo="validade" placeholder="Validade" aria-label="Validade" value="${hofEsc(pd.validade || '')}">
          ${g.k === 'tox' ? `<input type="text" class="anamnese-select" data-prod="tox" data-campo="diluicao" placeholder="Diluição (ex.: 100 U em 2,5 ml)" aria-label="Diluição" value="${hofEsc(pd.diluicao || '')}">` : ''}
        </div>
        ${g.linhas.map(m => `<div class="hof-dose"><span>${hofEsc(m.area)}</span>
          <button type="button" data-marca="${m.id}" data-passo="-1" aria-label="Diminuir">−</button><b>${hofNum(m.v, g.pr.un)} ${hofUn(m.v, g.pr)}</b>
          <button type="button" data-marca="${m.id}" data-passo="1" aria-label="Aumentar">+</button><button type="button" class="tirar" data-marca="${m.id}" data-passo="x" aria-label="Tirar">✕</button></div>`).join('')}
      </div>`;
    }).join('') : '<div class="hof-vazio">Nada marcado ainda. Escolha o procedimento e marque no rosto.</div>';
  }
  async function hofUrlFoto(f){
    if(f.url) return f.url;
    if(hofSt.urls[f.path]) return hofSt.urls[f.path];
    try{
      const { data } = await supabaseClient.storage.from('fotos-evolucao').createSignedUrl(f.path, 3600);
      if(data && data.signedUrl){ hofSt.urls[f.path] = data.signedUrl; return data.signedUrl; }
    }catch(e){}
    return '';
  }
  function hofRenderFotos(){
    const box = $h('hofFotos'), fotos = hofSt.dados.fotos;
    if(!box) return; // as fotos ficam em Acompanhamento e Evolução
    box.innerHTML = fotos.map((f, i) => `<div class="hof-foto"><img alt="Foto ${hofEsc(f.tipo || '')}" data-foto-i="${i}"><span>${hofEsc(f.tipo || '')}</span><button type="button" data-tirar-foto="${i}" aria-label="Tirar foto">✕</button></div>`).join('')
      + `<button type="button" class="hof-foto-add" data-add-foto="Antes">📷<span>Antes</span></button><button type="button" class="hof-foto-add" data-add-foto="Depois">📷<span>Depois</span></button>`;
    fotos.forEach(async (f, i) => { const url = await hofUrlFoto(f); const img = box.querySelector(`[data-foto-i="${i}"]`); if(img && url) img.src = url; });
  }
  async function hofEnviarFoto(e){
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    const p = currentPatient;
    if(!file || !p) return;
    const tipo = hofSt.fotoTipo || 'Antes';
    try{
      if(isPacienteReal(p)){
        const { data: u } = await supabaseClient.auth.getUser();
        if(!u || !u.user){ showToast('Sessão expirada, faça login novamente.'); return; }
        showToast('Enviando a foto…');
        const blob = await resizeImageFileToBlob(await prepararImagem(file), 2048);
        const path = `${u.user.id}/${p.id}/hof-${Date.now()}.jpg`;
        const { error } = await supabaseClient.storage.from('fotos-evolucao').upload(path, blob, { contentType: 'image/jpeg' });
        if(error){ showToast('Não foi possível enviar a foto: ' + error.message); return; }
        // A foto também entra em Acompanhamento e Evolução, com a etiqueta da harmonização
        await supabaseClient.from('fotos_evolucao').insert({ paciente_id: p.id, profissional_id: u.user.id, data_foto: new Date().toISOString().slice(0, 10), etiqueta: 'Harmonização · ' + tipo, foto_path: path });
        hofSt.dados.fotos.push({ path, tipo });
      } else {
        hofSt.dados.fotos.push({ url: await resizeImageFile(await prepararImagem(file), 1200), tipo });
      }
      hofRenderFotos();
      showToast('Foto adicionada.');
    }catch(err){ showToast('Não foi possível usar esta foto.'); }
  }

  /* ---------- Card da aba Anamneses ---------- */
  // Estado para o 4º card: { estado: 'respondida'|'pendente', em, porCliente, token }
  function hofStatusAnamnese(){
    const an = hofSt.anReg, l = hofSt.link;
    if(l && (!an || new Date(l.created_at) > new Date(an.created_at))) return { estado: 'pendente', em: new Date(l.created_at), token: l.token };
    if(an) return { estado: 'respondida', em: new Date(an.created_at), porCliente: (an.dados || {}).origem === 'cliente' };
    return null;
  }
  async function hofGerarLink(){
    const p = currentPatient;
    if(!p) return;
    const { data: u } = await supabaseClient.auth.getUser();
    if(!u || !u.user || !isPacienteReal(p)){ showToast('Faça login com uma conta real (fora do modo demonstração) para gerar o link.'); return; }
    const { data, error } = await supabaseClient.from('links_anamnese').insert({ paciente_id: p.id, paciente_nome: p.name, profissional_id: u.user.id, blocos: ['hof'] }).select().single();
    if(error){ showToast('Não foi possível gerar o link: ' + error.message); return; }
    hofSt.link = data;
    hofMostrarLink(data.token, true);
    try{ renderResumoCardsAn(); }catch(e){}
  }
  function hofMostrarLink(token, comWhats){
    const p = currentPatient, link = enderecoPublico() + '?harmonizacao=' + token;
    if(comWhats && p){
      try{ abrirEnvioMensagem({ paciente: p, modelo: 'enviar_anamnese', link }); return; }catch(e){}
    }
    document.getElementById('linkGeradoInput').value = link;
    document.getElementById('modalLinkGeradoOverlay').classList.add('open');
  }

  /* ---------- Carregar, abrir, salvar ---------- */
  const hofSoAnamnese = d => { const o = {}; HOF_CHAVES_AN.forEach(k => { if(d[k] != null && d[k] !== '') o[k] = d[k]; }); return o; };
  function hofAplicar(anReg, sessaoReg){
    hofSt.anReg = anReg || null;
    hofSt.sessaoId = sessaoReg ? sessaoReg.id : null;
    const base = sessaoReg ? JSON.parse(JSON.stringify(sessaoReg.dados || {})) : hofVazio();
    if(anReg && !sessaoReg){ Object.assign(base, hofSoAnamnese(anReg.dados || {})); base.mapa = { ...(base.mapa || {}), sexo: ((anReg.dados || {}).mapa || {}).sexo }; }
    hofSt.dados = hofNormalizar(base);
    hofRenderTudo();
    hofCompletarDaClinica();
  }
  function hofNovaSessao(){
    const ultimaAn = hofSt.registros.find(hofEhAnamnese) || null;
    hofAplicar(ultimaAn, null);
  }
  function hofAbrirRegistro(r){
    if(hofEhSessao(r)){ hofAplicar(hofSt.anReg, r); if(typeof switchRegistroTab === 'function') switchRegistroTab('hof'); }
    else { hofAplicar(r, null); hofIrParaAnamnese(); }
  }
  async function hofCompletarDaClinica(){
    // Gestação e alergias: se não vieram na ficha de harmonização, puxa da Anamnese Clínica
    const p = currentPatient, d = hofSt.dados;
    if(!p || !isPacienteReal(p) || (d.gestante && d.alergia)) return;
    try{
      const { data } = await supabaseClient.from('anamneses').select('sistemica, respondida_em').eq('paciente_id', p.id).order('respondida_em', { ascending: false }).limit(1);
      const s = data && data[0] && data[0].sistemica;
      if(!s || hofSt.dados !== d) return;
      if(!d.gestante && (s.gestante || s.lactante)) d.gestante = (s.gestante === 'Sim' || s.lactante === 'Sim') ? 'Sim' : 'Não';
      if(!d.alergia && s.alergias){ d.alergia = s.alergias === 'Sim' ? 'Sim' : 'Não'; if(s.alergia_tipo && !d.alergia_qual) d.alergia_qual = s.alergia_tipo; }
      hofRenderSN(); hofRenderAlertas();
    }catch(e){}
  }
  async function hofCarregar(forcar){
    const p = currentPatient;
    if(!p) return;
    hofMontar();
    if(!forcar && hofSt.pid === String(p.id)) return;
    const minha = ++hofSt.seq;
    let regs = [], link = null;
    if(isPacienteReal(p)){
      try{
        const [r1, r2] = await Promise.all([
          supabaseClient.from('anamneses_especificas').select('*').eq('paciente_id', p.id).eq('tipo', 'hof').order('created_at', { ascending: false }),
          supabaseClient.from('links_anamnese').select('token, created_at, blocos, respondida').eq('paciente_id', p.id).eq('respondida', false).order('created_at', { ascending: false }),
        ]);
        if(r1.error){ showToast('Não foi possível carregar a harmonização: ' + r1.error.message); return; }
        regs = r1.data || [];
        link = (r2.data || []).find(l => Array.isArray(l.blocos) && l.blocos.includes('hof')) || null;
      }catch(e){ return; }
    } else {
      regs = ((demoEspecificas[p.id] || {}).hof || []).slice();
    }
    if(minha !== hofSt.seq || !currentPatient || String(currentPatient.id) !== String(p.id)) return;
    const mesma = hofSt.pid === String(p.id);
    hofSt.pid = String(p.id); hofSt.registros = regs; hofSt.link = link;
    if(!mesma){ hofSt.urls = {}; hofNovaSessao(); return; }
    // Mesma cliente (ex.: voltou à aba Anamneses): não apaga o que está sendo feito na sessão;
    // só traz a anamnese nova, se chegou outra resposta.
    const ultimaAn = regs.find(hofEhAnamnese) || null;
    if(ultimaAn && (!hofSt.anReg || ultimaAn.id !== hofSt.anReg.id)){
      hofSt.anReg = ultimaAn;
      Object.assign(hofSt.dados, hofSoAnamnese(ultimaAn.dados || {}));
      hofSt.dados.areas = (hofSt.dados.areas || []).map(a => (hofArea(a) || [a])[0]);
      hofRenderTudo();
    }
  }
  function hofLimpar(){
    hofSt.pid = null; hofSt.registros = []; hofSt.link = null; hofSt.anReg = null; hofSt.sessaoId = null; hofSt.seq++;
    hofSt.dados = hofNormalizar(hofVazio());
    if($h('hofQueixa')) hofRenderTudo();
  }
  function hofPlanoTexto(d){
    return hofGrupos(d).map(g => {
      const pd = (d.mapa.produtos || {})[g.k] || {};
      const porArea = {};
      g.linhas.forEach(m => { porArea[m.area] = Math.round(((porArea[m.area] || 0) + m.v) * 10) / 10; });
      const extra = [pd.produto, pd.lote ? 'lote ' + pd.lote : '', pd.validade ? 'val. ' + pd.validade : '', pd.diluicao ? 'diluição ' + pd.diluicao : ''].filter(Boolean).join(', ');
      return `${g.pr.nome}: ${Object.keys(porArea).map(a => a + ' ' + hofNum(porArea[a], g.pr.un) + ' ' + hofUn(porArea[a], g.pr)).join('; ')} (total ${hofNum(g.soma, g.pr.un)} ${hofUn(g.soma, g.pr)})${extra ? ' · ' + extra : ''}`;
    }).join('\n');
  }
  async function hofInserir(dados){
    const p = currentPatient;
    let novo;
    if(isPacienteReal(p)){
      const usuario = await usuarioParaSalvar();
      if(!usuario) return null;
      const { data, error } = await supabaseClient.from('anamneses_especificas').insert({ profissional_id: usuario.id, paciente_id: p.id, tipo: 'hof', dados, consentimento_em: (dados.termo_assinado || dados.consentimento) ? new Date().toISOString() : null }).select().single();
      if(error){ showToast('Erro ao salvar: ' + error.message); return null; }
      novo = data;
    } else {
      novo = { id: 'demo-' + Date.now(), tipo: 'hof', dados, created_at: new Date().toISOString() };
      demoEspecificas[p.id] = demoEspecificas[p.id] || {};
      (demoEspecificas[p.id].hof = demoEspecificas[p.id].hof || []).unshift(novo);
    }
    if(!novo.created_at) novo.created_at = new Date().toISOString();
    hofSt.registros = [novo].concat(hofSt.registros.filter(r => r.id !== novo.id));
    return novo;
  }
  async function hofSalvarAnamnese(){
    if(!currentPatient){ showToast('Nenhuma cliente selecionada.'); return; }
    if(hofSt.salvando) return;
    const d = hofSoAnamnese(hofSt.dados);
    if(!Object.keys(d).length){ showToast('Preencha alguma parte antes de salvar.'); return; }
    d.parte = 'anamnese'; d.origem = 'profissional'; d.mapa = { sexo: hofSt.dados.mapa.sexo };
    hofSt.salvando = true; const btn = $h('hofSalvarAn'); btn.disabled = true;
    try{
      const novo = await hofInserir(d);
      if(!novo) return;
      hofSt.anReg = novo;
      hofRenderTudo();
      try{ renderResumoCardsAn(); }catch(e){}
      showToast('Anamnese de Procedimentos Injetáveis salva!');
    } finally { hofSt.salvando = false; btn.disabled = false; }
  }
  async function hofSalvar(){
    if(!currentPatient){ showToast('Nenhuma cliente selecionada.'); return; }
    if(hofSt.salvando) return;
    const d = JSON.parse(JSON.stringify(hofSt.dados));
    d.parte = 'sessao'; d.origem = 'profissional';
    if(hofSt.anReg) d.anamnese_id = hofSt.anReg.id;
    d.plano = hofPlanoTexto(d);
    if(!d.mapa.marcas.length && !d.assimetrias && !d.observacoes){ showToast('Marque os pontos ou preencha a avaliação antes de salvar.'); return; }
    hofSt.salvando = true; const btn = $h('hofSalvar'); btn.disabled = true;
    try{
      const novo = await hofInserir(d);
      if(!novo) return;
      hofSt.sessaoId = novo.id;
      hofRenderTudo();
      showToast('Sessão de harmonização salva! Ela aparece no Histórico da cliente.');
    } finally { hofSt.salvando = false; btn.disabled = false; }
  }
  function hofTabelaHTML(d){
    const linhas = espLinhas('hof', d).filter(([k]) => !/^Plano proposto/.test(k) && !/^Áreas de interesse/.test(k));
    if(d.areas && d.areas.length) linhas.unshift(['Áreas que incomodam', d.areas.map(a => a.split(' (')[0]).join(', ')]);
    if(d.plano) linhas.push(['Plano da sessão', d.plano]);
    if(d.termo_assinado) linhas.push(['Termo de consentimento', 'Assinado']);
    return `<table>${linhas.map(([k, v]) => `<tr><th>${hofEsc(k)}</th><td>${hofEsc(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>`;
  }
  function hofImprimir(){
    const r = hofSt.registros.find(x => x.id === hofSt.sessaoId);
    hofImprimirDados(hofSt.dados, r ? 'Sessão de ' + hofData(r.created_at) : new Date().toLocaleDateString('pt-BR'), 'Harmonização Facial');
  }
  function hofImprimirDados(d, rotuloData, titulo){
    const p = currentPatient;
    if(!p) return;
    const prof = (typeof perfilProfissional !== 'undefined' && perfilProfissional && perfilProfissional.nome) || '';
    const fotoAbs = new URL(HOF_FOTOS[d.mapa.sexo] || HOF_FOTOS.f, window.location.href).href;
    const mapaHTML = `<div class="hof-rosto"><img src="${fotoAbs}" alt="">${hofDesenhoMarcas(d.mapa.marcas, false)}</div>`;
    const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${hofEsc(titulo)} - ${hofEsc(String(p.name || '').replace(/[\\/:*?"<>|]+/g, ' ').trim())}</title>
      <style>body{font-family:-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1f2a30;max-width:780px;margin:0 auto;padding:28px 18px;line-height:1.45}
      h1{font-size:20px;margin:0 0 4px}.meta{font-size:13px;color:#555;margin:0 0 18px;border-bottom:2px solid #c9a46a;padding-bottom:12px}
      table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;vertical-align:top;padding:6px 8px;border-bottom:1px solid #eee}th{width:38%;color:#444;font-weight:600}
      .hof-rosto{position:relative;width:300px;aspect-ratio:1200/1310;margin:14px auto;border-radius:12px;overflow:hidden}.hof-rosto img{width:100%;height:100%;object-fit:cover;display:block}
      .hof-svg{position:absolute;inset:0;width:100%;height:100%}.hof-ponto{position:absolute;transform:translate(-6px,-50%);display:flex;align-items:center;gap:3px;border:none;background:none;padding:0}
      .hof-ponto i{width:11px;height:11px;border-radius:50%;background:var(--cor);border:1.5px solid #fff;box-sizing:border-box}.hof-ponto b{font-size:10px;text-shadow:0 0 3px #fff,0 0 3px #fff}
      .ass{margin-top:46px;display:flex;gap:40px}.ass div{flex:1;border-top:1px solid #333;padding-top:6px;font-size:12px;text-align:center}@media print{button{display:none}}</style></head><body>
      <h1>${hofEsc(titulo)}</h1>
      <p class="meta">Cliente: <b>${hofEsc(p.name)}</b> · ${hofEsc(rotuloData)}${prof ? ' · Profissional: ' + hofEsc(prof) : ''}</p>
      ${d.mapa.marcas.length ? mapaHTML : ''}
      ${hofTabelaHTML(Object.assign({}, d, { plano: hofPlanoTexto(d) }))}
      <p style="font-size:12.5px;margin-top:22px;">Declaro que as informações acima são verdadeiras e que informei a profissional sobre minha saúde e procedimentos anteriores.</p>
      <div class="ass"><div>Assinatura da cliente</div><div>Assinatura da profissional</div></div>
      <script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script></body></html>`;
    const w = window.open('', '_blank');
    if(!w){ showToast('Permita pop-ups para imprimir.'); return; }
    w.document.open(); w.document.write(html); w.document.close();
  }

  /* Histórico da cliente: cada anamnese e cada sessão de harmonização entram na linha do tempo */
  async function renderHofHistorico(){
    const box = $h('hofHistoricoContainer');
    if(!box) return;
    box.innerHTML = '';
    const p = currentPatient;
    if(!p) return;
    let regs = [];
    if(isPacienteReal(p)){
      const { data } = await supabaseClient.from('anamneses_especificas').select('*').eq('paciente_id', p.id).eq('tipo', 'hof').order('created_at', { ascending: false });
      regs = data || [];
    } else regs = ((demoEspecificas[p.id] || {}).hof || []).slice();
    regs.forEach(r => {
      const d = hofNormalizar(r.dados), cli = d.origem === 'cliente', sessao = hofEhSessao(r), dt = new Date(r.created_at);
      const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
      const dataTxt = isNaN(dt) ? '' : `${dt.getDate()} de ${MESES[dt.getMonth()]}, ${dt.getFullYear()} às ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
      const titulo = sessao ? 'Harmonização Facial · sessão' : cli ? 'Anamnese de Procedimentos Injetáveis · respondida pela cliente' : 'Anamnese de Procedimentos Injetáveis';
      const el = document.createElement('details');
      el.className = 'historico-entry';
      el.style.order = String(-Math.floor((dt.getTime() || 0) / 60000));
      el.innerHTML = `<summary>
          <div class="historico-entry-icon"><svg width="17" height="17" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-45 50 50)"><path d="M10 50h12"/><path d="M22 45h6v10h-6z"/><rect x="28" y="39" width="38" height="22" rx="3"/><path d="M66 31v38M66 50h14M80 40v20"/></g></svg></div>
          <div><div class="historico-entry-title">${titulo}</div><div class="historico-entry-date">${dataTxt}</div></div>
          <div class="historico-entry-spacer"></div>
          <button class="historico-pdf-btn" type="button" data-pdf><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Baixar PDF</button>
          <button class="historico-excluir-btn" type="button" data-excluir title="Excluir" aria-label="Excluir"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg></button>
          <svg class="historico-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
        </summary>
        <div class="historico-entry-body"><div class="hof-hist">${d.mapa.marcas.length || d.areas.length ? `<div class="hof-rosto hof-rosto-mini">${hofMiniMapa(d)}</div>` : ''}${hofTabelaHTML(d)}</div>
          <div class="hof-hist-acoes"><button type="button" class="btn-outline" data-abrir>${sessao ? 'Abrir na aba Harmonização Facial' : 'Abrir na aba Anamneses'}</button></div></div>`;
      el.querySelector('[data-pdf]').addEventListener('click', ev => {
        ev.preventDefault(); ev.stopPropagation();
        hofImprimirDados(d, dataTxt, sessao ? 'Harmonização Facial' : 'Anamnese de Procedimentos Injetáveis');
      });
      el.querySelector('[data-excluir]').addEventListener('click', ev => {
        ev.preventDefault(); ev.stopPropagation();
        const nome = (currentPatient && currentPatient.name) || 'esta cliente', oque = sessao ? 'a sessão de harmonização facial' : 'a anamnese de procedimentos injetáveis';
        abrirExcluirRegistro({
          titulo: sessao ? 'Excluir sessão de harmonização' : 'Excluir anamnese de procedimentos injetáveis',
          resumo: `Você vai excluir ${oque} de ${nome} feita em ${dataTxt}. Ela some do Histórico. Esta ação não pode ser desfeita.`,
          ciente: `Estou ciente de que estou excluindo ${oque} de ${nome}.`,
          botao: 'Excluir',
          tabela: 'anamneses_especificas', ids: [r.id],
          sucesso: sessao ? 'Sessão excluída.' : 'Anamnese excluída.',
          demo: () => { const l = (demoEspecificas[currentPatient.id] || {}).hof; if(l){ const i = l.findIndex(x => x.id === r.id); if(i >= 0) l.splice(i, 1); } },
          depois: async () => { hofSt.pid = null; await renderHofHistorico(); try{ updateHistoricoCountBadge(); }catch(e){} try{ await hofCarregar(true); renderResumoCardsAn(); }catch(e){} },
        });
      });
      el.querySelector('[data-abrir]').addEventListener('click', async ev => {
        ev.preventDefault(); ev.stopPropagation();
        await hofCarregar();
        hofAbrirRegistro(hofSt.registros.find(x => x.id === r.id) || r);
      });
      box.appendChild(el);
    });
  }
  function hofMiniMapa(d){
    return hofRostoAreasHTML(d.mapa.sexo, d.areas, false) + hofDesenhoMarcas(d.mapa.marcas, false);
  }
  if(!hofToken) hofMontar();

  /* ==================== LINK DA CLIENTE (?harmonizacao=) ==================== */
  if(hofToken){
    try{ authScreenEl.style.display = 'none'; appRootEl.style.display = 'none'; }catch(e){}
    const tela = document.getElementById('publicHofScreen');
    tela.style.display = 'block';
    const pub = { passo: 1, dados: { areas: [], ant: {}, sexo: 'f' }, nome: '' };
    const raiz = document.getElementById('hofPub');
    const NOMES = ['O que te incomoda', 'Procedimentos anteriores', 'Sua saúde'];
    function pubLinhaSN(q){
      const v = pub.dados[q[0]];
      return `<div class="hof-sn"><div class="hof-sn-linha"><span>${hofEsc(q[2])}</span>
        <div class="hof-seg"><button type="button" data-sn="${q[0]}" data-v="Não" class="${v === 'Não' ? 'on' : ''}" aria-pressed="${v === 'Não'}">Não</button><button type="button" data-sn="${q[0]}" data-v="Sim" class="${v === 'Sim' ? 'on' : ''}" aria-pressed="${v === 'Sim'}">Sim</button></div></div>
        ${v === 'Sim' && q[3] ? `<input type="text" data-qual="${q[0]}" placeholder="${hofEsc(q[3])}" aria-label="${hofEsc(q[3])}" value="${hofEsc(pub.dados[q[0] + '_qual'] || '')}">` : ''}</div>`;
    }
    function pubRender(){
      const d = pub.dados, cab = `<div class="hof-pub-cab"><h1>Antes do seu procedimento</h1><p>${pub.nome ? 'Olá, ' + hofEsc(pub.nome) + '! ' : ''}${pub.combinado ? 'Recebemos a primeira parte. Falta só esta, sobre o procedimento.' : 'Responda com calma. Leva uns 5 minutos e ajuda a planejar a sua sessão com segurança.'}</p></div>`;
      if(pub.passo === 4){
        raiz.innerHTML = cab + `<div class="hof-pub-card hof-pub-ok"><div class="hof-pub-check">✓</div><h2>Obrigada${pub.nome ? ', ' + hofEsc(pub.nome) : ''}!</h2><p>As suas respostas foram enviadas. Na consulta, a profissional confirma tudo com você.</p></div>`;
        return;
      }
      let corpo = '';
      if(pub.passo === 1){
        const marcadas = d.areas.map(n => hofArea(n)).filter(Boolean);
        corpo = `<label class="hof-pub-lbl" for="hofPubQueixa">O que você gostaria de melhorar?</label>
          <textarea id="hofPubQueixa" rows="3" placeholder="Conte com as suas palavras">${hofEsc(d.queixa || '')}</textarea>
          <div class="hof-pub-lbl">Onde te incomoda?</div>
          <div class="hof-pub-ajuda">Toque no rosto onde te incomoda. A área fica marcada. Pode escolher mais de uma.</div>
          <div class="hof-rosto" id="hofPubRosto">${hofRostoAreasHTML(d.sexo, d.areas, true)}</div>
          <button type="button" class="hof-pub-link" data-sexo-troca>${d.sexo === 'f' ? 'Ver rosto masculino' : 'Ver rosto feminino'}</button>
          ${marcadas.length ? `<div class="hof-pub-marcou"><b>Você marcou:</b>${marcadas.map(a => `<div><span><b>${hofEsc(a[1])}</b><small>${hofEsc(a[2])}</small></span><button type="button" data-area="${hofEsc(a[0])}" aria-label="Tirar ${hofEsc(a[1])}">✕</button></div>`).join('')}</div>` : ''}
          <div class="hof-pub-lbl">Que resultado você espera?</div>
          ${HOF_RES.map(([v, n, desc]) => `<button type="button" class="hof-res hof-res-larga${d.naturalidade === v ? ' on' : ''}" data-res="${hofEsc(v)}" aria-pressed="${d.naturalidade === v}"><b>${n}</b><span>${desc}</span></button>`).join('')}
          <label class="hof-pub-lbl" for="hofPubEvento">Tem algum evento importante em breve?</label>
          <input type="text" id="hofPubEvento" placeholder="Ex.: casamento em fevereiro" value="${hofEsc(d.evento || '')}">`;
      } else if(pub.passo === 2){
        corpo = `<div class="hof-pub-ajuda">Já fez algum destes procedimentos?</div>${HOF_ANT.map(pubLinhaSN).join('')}
          <label class="hof-pub-lbl" for="hofPubSat">Como se sentiu com os resultados?</label>
          <input type="text" id="hofPubSat" placeholder="Se já fez algum" value="${hofEsc(d.satisfacao || '')}">`;
      } else {
        corpo = `<div class="hof-pub-ajuda">Sobre a sua saúde.</div>${HOF_SAU.filter(q => q[2]).map(pubLinhaSN).join('')}
          <label class="hof-pub-consent"><input type="checkbox" id="hofPubConsent"${d.consentimento ? ' checked' : ''}> <span>${hofEsc(typeof CONSENTIMENTO_TEXTO !== 'undefined' ? CONSENTIMENTO_TEXTO.split('\n')[0] : 'Autorizo a profissional a guardar estes dados para o meu atendimento.')}</span></label>`;
      }
      raiz.innerHTML = cab + `<div class="hof-pub-prog"><div><span>${NOMES[pub.passo - 1]}</span><span>Passo ${pub.passo} de 3</span></div><i><b style="width:${pub.passo / 3 * 100}%"></b></i></div>
        <div class="hof-pub-card">${corpo}</div>
        <div class="hof-pub-nav">${pub.passo > 1 ? '<button type="button" class="hof-pub-voltar" data-nav="-1">Voltar</button>' : ''}<button type="button" class="hof-pub-seguir" data-nav="1">${pub.passo === 3 ? 'Enviar respostas' : 'Continuar'}</button></div>
        <p class="hof-pub-rodape">As suas respostas ficam guardadas só na ficha da sua profissional.</p>`;
    }
    raiz.addEventListener('input', e => {
      const t = e.target, d = pub.dados;
      if(t.id === 'hofPubQueixa') d.queixa = t.value;
      else if(t.id === 'hofPubEvento') d.evento = t.value;
      else if(t.id === 'hofPubSat') d.satisfacao = t.value;
      else if(t.dataset.qual) d[t.dataset.qual + '_qual'] = t.value;
    });
    raiz.addEventListener('change', e => { if(e.target.id === 'hofPubConsent'){ pub.dados.consentimento = e.target.checked; e.target.closest('label').classList.remove('alerta'); } });
    raiz.addEventListener('click', async e => {
      const d = pub.dados, b = e.target.closest('button');
      if(!b) return;
      if(b.dataset.area){ const a = b.dataset.area; d.areas = d.areas.includes(a) ? d.areas.filter(x => x !== a) : d.areas.concat(a); pubRender(); return; }
      if(b.hasAttribute('data-sexo-troca')){ d.sexo = d.sexo === 'f' ? 'm' : 'f'; pubRender(); return; }
      if(b.dataset.res){ d.naturalidade = b.dataset.res; pubRender(); return; }
      if(b.dataset.sn){ d[b.dataset.sn] = b.dataset.v; pubRender(); return; }
      if(b.dataset.nav){
        const dir = Number(b.dataset.nav);
        if(dir < 0){ pub.passo--; pubRender(); window.scrollTo(0, 0); return; }
        if(pub.passo === 1 && !String(d.queixa || '').trim() && !d.areas.length){ showToast('Conte o que te incomoda ou toque no rosto.'); return; }
        if(pub.passo < 3){ pub.passo++; pubRender(); window.scrollTo(0, 0); return; }
        if(!d.consentimento){ const l = document.querySelector('.hof-pub-consent'); if(l){ l.classList.add('alerta'); l.scrollIntoView({ behavior: 'smooth', block: 'center' }); } showToast('Para enviar, marque a autorização.'); return; }
        b.disabled = true; b.textContent = 'Enviando…';
        const dados = { queixa: d.queixa || '', areas: d.areas, naturalidade: d.naturalidade || '', evento: d.evento || '', satisfacao: d.satisfacao || '', consentimento: true, mapa: { sexo: d.sexo } };
        HOF_ANT.concat(HOF_SAU).forEach(q => { if(d[q[0]]){ dados[q[0]] = d[q[0]]; if(d[q[0]] === 'Sim' && d[q[0] + '_qual']) dados[q[0] + '_qual'] = d[q[0] + '_qual']; } });
        const { data: res, error } = await supabaseClient.rpc('enviar_harmonizacao_publica', { p_token: hofToken, p_dados: dados });
        if(error || res === 'invalido'){ showToast(error ? 'Erro ao enviar. Tente de novo.' : 'Este link não é mais válido. Peça um novo à sua profissional.'); b.disabled = false; b.textContent = 'Enviar respostas'; return; }
        pub.passo = 4; pubRender(); window.scrollTo(0, 0);
      }
    });
    (async () => {
      const { data: link, error } = await supabaseClient.rpc('anamnese_link_por_token', { p_token: hofToken });
      if(error || !link || link.respondida || !(Array.isArray(link.blocos) && link.blocos.includes('hof'))){
        raiz.innerHTML = '<div class="hof-pub-card hof-pub-ok"><h2>Link indisponível</h2><p>Este link já foi respondido ou não é mais válido. Peça um novo link à sua profissional.</p></div>';
        return;
      }
      const outras = link.blocos.some(x => x === 'saude' || x === 'facial' || x === 'corporal');
      if(outras && !link.parte_geral_feita){
        // Link com mais de uma anamnese: ela começa pelas outras e volta para cá no fim.
        window.location.replace(window.location.pathname + '?anamnese=' + encodeURIComponent(hofToken));
        return;
      }
      pub.combinado = outras;
      pub.nome = String(link.paciente_nome || '').split(' ')[0];
      pubRender();
    })();
  }
