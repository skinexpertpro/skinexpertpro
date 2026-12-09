/* Skin Expert Pro — Visual dos registros abertos no Histórico da cliente.
   Monta o "miolo" da Anamnese e da Avaliação Cutânea em blocos e cartões
   (no lugar da lista corrida de texto). Só muda a apresentação: os dados são os mesmos.
   Carregado antes de registro-paciente.js e anamneses.js, que chamam estas funções. */

  const hvEsc = (t) => String(t == null ? '' : t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  function hvCartao(rotulo, valor, detalhe){
    return `<div class="hv-it"><span class="hv-r">${hvEsc(rotulo)}</span><span class="hv-v${valor ? '' : ' vazio'}">${hvEsc(valor || 'Não informado')}</span>${detalhe ? `<span class="hv-x">${hvEsc(detalhe)}</span>` : ''}</div>`;
  }

  /* ---------- Avaliação Cutânea ---------- */
  const HV_BAUMANN = { O:'Oleosa', D:'Seca', S:'Sensível', R:'Resistente', P:'Pigmentada', N:'Não pigmentada', W:'Enrugada', T:'Firme' };

  // Lê na tela de Avaliação o cartão de um grau (título, subtítulo, explicação e foto de referência)
  function hvCartaoAvaliacao(grupo, valor, chip){
    if(valor == null || valor === '') return null;
    const sel = chip ? `#panel-avaliacao [data-chip-group="${grupo}"]` : `#panel-avaliacao [data-group="${grupo}"]`;
    const el = Array.from(document.querySelectorAll(sel)).find(x => chip ? (x.dataset.valor || x.textContent.trim()) === String(valor) : x.dataset.value === String(valor));
    if(!el) return { titulo: String(valor), sub: '', desc: '', foto: '' };
    const t = (c) => { const x = el.querySelector(c); return x ? x.textContent.trim() : ''; };
    const img = el.querySelector('img');
    return { titulo: t('.sc-title') || String(valor), sub: t('.sc-sub'), desc: t('.sc-desc'), foto: img ? img.getAttribute('src') : '' };
  }

  function hvCondicao(nome, valor, desc, foto){
    return `<div class="hv-cond${foto ? '' : ' sem-foto'}">${foto ? `<img src="${hvEsc(foto)}" alt="" loading="lazy">` : ''}<div><div class="hv-ct">${hvEsc(nome)}${valor ? ` <span>${hvEsc(valor)}</span>` : ''}</div>${desc ? `<p>${hvEsc(desc)}</p>` : ''}</div></div>`;
  }

  function historicoAvaliacaoCorpoHTML(av){
    const fitz = hvCartaoAvaliacao('fitzpatrick', av.fitzpatrick);
    const hid = hvCartaoAvaliacao('hidratacao', av.hidratacao);
    const glo = hvCartaoAvaliacao('glogau', av.glogau);
    const baumann = (av.baumann || '').trim();
    const barreira = av.integridade || [];
    const resumo = [
      hvCartao('Fototipo', fitz ? fitz.titulo : '', fitz ? fitz.sub : ''),
      hvCartao('Tipo de pele (Baumann)', baumann, baumann ? baumann.split('').map(l => HV_BAUMANN[l] || l).join(' · ') : ''),
      hvCartao('Hidratação', hid ? hid.titulo : ''),
      hvCartao('Envelhecimento', glo ? 'Glogau ' + av.glogau : '', glo ? glo.sub : ''),
      hvCartao('Barreira', barreira[0] || 'Nada marcado', barreira.slice(1).join(' · ')),
      hvCartao('Textura e poros', av.textura || '', av.poros ? 'Poros ' + String(av.poros).toLowerCase() : ''),
    ].join('');

    const conds = [], nao = [];
    const ole = av.oleosidade || {}, acne = av.acne || {}, ros = av.rosacea || {}, dis = av.discromias || {}, olh = av.olheiras || {};
    if(ole.presente){
      const c = hvCartaoAvaliacao('intensidade-oleosidade', ole.intensidade);
      const areas = (ole.areas || []).join(', ');
      conds.push(hvCondicao('Oleosidade', c ? c.titulo : '', areas ? 'Áreas: ' + areas + '.' : ''));
    } else nao.push('oleosidade');
    if(acne.presente){
      const c = hvCartaoAvaliacao('grau-acne', acne.grau);
      conds.push(hvCondicao('Acne', c ? 'Grau ' + acne.grau + (c.sub ? ' · ' + c.sub : '') : '', c ? c.desc : '', c ? c.foto : ''));
    } else nao.push('acne');
    if(ros.presente){
      const c = hvCartaoAvaliacao('rosacea-subtipo', ros.subtipo);
      conds.push(hvCondicao('Rosácea', c ? 'Subtipo ' + ros.subtipo + (c.sub ? ' · ' + c.sub : '') : '', c ? c.desc : '', c ? c.foto : ''));
    } else nao.push('rosácea');
    if(dis.presente){
      const tipos = dis.tipos || [];
      if(!tipos.length) conds.push(hvCondicao('Discromias', '', ''));
      tipos.forEach(tp => { const c = hvCartaoAvaliacao('discromias', tp, true); conds.push(hvCondicao('Discromia', c ? c.titulo : tp, c ? c.desc : '', c ? c.foto : '')); });
    } else nao.push('discromias');
    if(olh.presente){
      const c = hvCartaoAvaliacao('olheiras-tipo', olh.tipo);
      conds.push(hvCondicao('Olheiras', c ? [c.titulo, c.sub].filter(Boolean).join(' · ') : '', c ? c.desc : '', c ? c.foto : ''));
    } else nao.push('olheiras');

    return `
      <div class="hv-corpo">
        <div><div class="hv-sec">Resumo da pele</div><div class="hv-grade">${resumo}</div></div>
        ${glo && glo.desc ? `<div><div class="hv-sec">Envelhecimento</div><div class="hv-conds um">${hvCondicao('Escala de Glogau', [glo.titulo, glo.sub].filter(Boolean).join(' · '), glo.desc, glo.foto)}</div></div>` : ''}
        <div><div class="hv-sec">Condições encontradas</div>
          ${conds.length ? `<div class="hv-conds">${conds.join('')}</div>` : '<p class="hv-nao">Nenhuma condição marcada nesta avaliação.</p>'}
          ${conds.length && nao.length ? `<p class="hv-nao">Não encontradas: ${nao.join(', ')}.</p>` : ''}
        </div>
        ${av.observacoes ? `<div><div class="hv-sec">Observações clínicas</div><p class="hv-obs">${hvEsc(av.observacoes)}</p></div>` : ''}
      </div>`;
  }

  /* ---------- Anamnese ---------- */
  // Perguntas de saúde: [campo, rótulo, campo de detalhe, prefixo do detalhe]
  const HV_SAUDE = [
    ['gestante','Gestante'], ['lactante','Lactante'],
    ['alergias','Alergias','alergia_tipo',''], ['diabetica','Diabetes','diabetica_tipo',''], ['tireoide','Tireoide','tireoide_tipo',''],
    ['hipertensao','Hipertensão'], ['hipotensao','Hipotensão'], ['cardiopatologia','Cardiopatia'], ['epilepsia','Epilepsia'],
    ['trombose','Trombose'], ['insuficiencia_renal','Insuficiência renal'], ['hepatite','Hepatite'], ['sop','SOP'],
    ['oncologicos','Antecedentes oncológicos'], ['bariatrico','Cirurgia bariátrica'], ['ansiedade','Ansiedade'], ['depressao','Depressão'],
    ['dermatite','Dermatite','dermatite_frequencia','frequência: '], ['asma','Asma','asma_frequencia','frequência: '],
  ];
  const hvSemResposta = (v) => !v || /^(não|nao|nenhum|nenhuma|-|—)\.?$/i.test(String(v).trim());

  // "Nome - Marca - Manhã e Noite; ..." → lista de produtos (fichas novas). Fichas antigas, em texto livre, voltam null.
  function hvProdutosDaRotina(txt){
    if(!txt) return [];
    const itens = String(txt).split(';').map(s => s.trim()).filter(Boolean).map(s => {
      const partes = s.split(' - ').map(p => p.trim());
      const ult = partes[partes.length - 1] || '';
      const periodos = /^(manhã|noite)( e (manhã|noite))?$/i.test(ult) ? partes.pop().split(/\s+e\s+/i) : [];
      return { nome: partes[0] || '', marca: partes.slice(1).join(' - '), periodos };
    });
    const pareceLista = itens.every(i => i.nome && i.nome.length <= 80) && (itens.length > 1 || itens[0].marca || itens[0].periodos.length);
    return pareceLista ? itens : null;
  }
  function hvListaProdutos(txt){
    const lista = hvProdutosDaRotina(txt);
    if(lista === null) return `<p class="hv-texto">${hvEsc(txt)}</p>`;
    if(!lista.length) return '<p class="hv-nao">Nenhum produto informado.</p>';
    return `<div class="hv-prods">${lista.map(p => `<div class="hv-prod"><div><div class="hv-pn">${hvEsc(p.nome)}</div>${p.marca ? `<div class="hv-pm">${hvEsc(p.marca)}</div>` : ''}</div>${p.periodos.length ? `<div class="hv-tags">${p.periodos.map(x => `<span>${/manh/i.test(x) ? '☀ Manhã' : '☾ Noite'}</span>`).join('')}</div>` : ''}</div>`).join('')}</div>`;
  }

  function historicoAnamneseCorpoHTML(a, sist, ev, sk){
    sist = sist || {}; ev = ev || {}; sk = sk || {};
    // Pontos de atenção: tudo o que foi respondido "Sim" (ou tem valor) + hábitos que pedem cuidado
    const atencao = [], negativas = [];
    if(!hvSemResposta(sist.medicamentos)) atencao.push(['Medicamentos', sist.medicamentos]);
    HV_SAUDE.forEach(([campo, rot, det, pref]) => {
      const v = sist[campo];
      if(v === 'Sim') atencao.push([rot, det && sist[det] ? (pref || '') + sist[det] : 'sim']);
      else if(v === 'Não') negativas.push(rot === rot.toUpperCase() ? rot : rot.toLowerCase());
    });
    if(sist.outras_doencas) atencao.push(['Outras doenças', sist.outras_doencas]);
    if(ev.tabagista === 'Sim') atencao.push(['Tabagista', 'sim']);
    else if(ev.tabagista === 'Ex-fumante') atencao.push(['Tabagismo', 'ex-fumante']);
    else if(ev.tabagista === 'Não') negativas.push('tabagismo');
    if(ev.alcool === 'Sim') atencao.push(['Bebida alcoólica', ev.alcool_frequencia || 'sim']);
    if(/menos de 1/i.test(ev.agua || '')) atencao.push(['Água', ev.agua]);
    if(/menos de 5|ruim/i.test(ev.sono || '')) atencao.push(['Sono', ev.sono]);
    if(/desregul|irregular/i.test(ev.frequencia_menstrual || '')) atencao.push(['Menstruação', ev.frequencia_menstrual]);

    const restricoes = [].concat(ev.restricoes_alimentares || []).filter(x => x !== 'Outra').concat(ev.restricao_outra ? [ev.restricao_outra] : []);
    const estilo = [
      ['Atividade física', ev.atividade_fisica], ['Alimentação', ev.alimentacao], ['Água', ev.agua], ['Sono', ev.sono],
      ['Exposição ao sol', ev.sol], ['Tabagista', ev.tabagista],
      ['Bebida alcoólica', ev.alcool ? ev.alcool + (ev.alcool_frequencia ? ' · ' + ev.alcool_frequencia : '') : ''],
      ['Evacuação', ev.evacuacao], ['Hábito urinário', ev.habito_urinario],
      ['Frequência menstrual', ev.frequencia_menstrual ? ev.frequencia_menstrual + (ev.ultima_menstruacao ? ' · última: ' + ev.ultima_menstruacao.split('-').reverse().join('/') : '') : ''],
      ['Restrições alimentares', restricoes.join(', ')], ['Consome com frequência', (ev.consumo_frequente || []).join(', ')],
    ].filter(([, v]) => v).map(([r, v]) => hvCartao(r, v)).join('');

    const auto = (a.autopercepcao || []).map(t => `<li>${hvEsc(t)}</li>`).join('');

    return `
      <div class="hv-corpo">
        ${atencao.length || negativas.length ? `<div class="hv-atencao">
          <div class="hv-sec">Pontos de atenção</div>
          ${atencao.length ? `<div class="hv-chips">${atencao.map(([r, v]) => `<span class="hv-chip"><b>${hvEsc(r)}:</b> ${hvEsc(v)}</span>`).join('')}</div>` : '<p class="hv-nao">Nenhum ponto de atenção na saúde.</p>'}
          ${negativas.length ? `<p class="hv-neg">Respondeu “não” a: ${hvEsc(negativas.join(', '))}.</p>` : ''}
        </div>` : ''}
        <div class="hv-duas">
          ${estilo ? `<div class="hv-bloco"><div class="hv-sec">Estilo de vida</div><div class="hv-mini">${estilo}</div></div>` : ''}
          <div class="hv-bloco"><div class="hv-sec">Descobrindo a sua pele</div>
            ${a.principal_queixa ? `<div class="hv-queixa"><b>Principal queixa:</b> ${hvEsc(a.principal_queixa)}</div>` : ''}
            ${a.tratamentos_anteriores ? `<p class="hv-texto"><b>Tratamentos anteriores:</b> ${hvEsc(a.tratamentos_anteriores)}</p>` : ''}
            ${auto ? `<ul class="hv-lista">${auto}</ul>` : '<p class="hv-nao">Nenhum item marcado.</p>'}
          </div>
        </div>
        ${a.integrativa ? `<div class="hv-bloco"><div class="hv-sec">Anamnese integrativa</div><p class="hv-texto">${hvEsc(a.integrativa)}</p></div>` : ''}
        <div class="hv-duas">
          <div class="hv-bloco"><div class="hv-sec">Rotina atual de skincare</div>
            ${hvListaProdutos(sk.atual)}
            ${sk.parado ? `<div class="hv-sub">Tem, mas não está usando</div>${hvListaProdutos(sk.parado)}` : ''}
            ${sk.regularidade || sk.como_gostaria ? `<p class="hv-nao">${sk.regularidade ? `Consegue manter a rotina: <b>${hvEsc(sk.regularidade)}</b>` : ''}${sk.regularidade && sk.como_gostaria ? ' · ' : ''}${sk.como_gostaria ? `Gostaria de uma rotina: <b>${hvEsc(String(sk.como_gostaria).toLowerCase())}</b>` : ''}</p>` : ''}
          </div>
          <div class="hv-bloco"><div class="hv-sec">Investimento confortável</div>${hvCartao('Valor', a.investimento || '')}
            ${a.observacoes ? `<div class="hv-sub">Observações adicionais</div><p class="hv-texto">${hvEsc(a.observacoes)}</p>` : ''}
          </div>
        </div>
      </div>`;
  }
