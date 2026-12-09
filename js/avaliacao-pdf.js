/* Skin Expert Pro — PDF da Avaliação Cutânea (para a profissional arquivar).
   Abre a partir do botão "Baixar PDF" de cada avaliação no Histórico da cliente.
   Monta o documento com o que foi SALVO naquela avaliação e usa os textos e as fotos de
   referência da própria tela de Avaliação (assim, se um texto mudar lá, muda aqui também).
   Arquivo carregado depois de anamneses.js (usa perfilProfissional, pushNavHistory e setLandscapePrintMode). */

  const AVPDF_BAUMANN = { O:'Oleosa', D:'Seca', S:'Sensível', R:'Resistente', P:'Pigmentada', N:'Não pigmentada', W:'Enrugada', T:'Firme' };

  // Procura, na tela de Avaliação, o cartão de um grupo/valor e devolve título, subtítulo, explicação e foto.
  function avpdfCartao(grupo, valor, chip){
    if(valor == null || valor === '') return null;
    const sel = chip ? `#panel-avaliacao [data-chip-group="${grupo}"]` : `#panel-avaliacao [data-group="${grupo}"]`;
    const el = Array.from(document.querySelectorAll(sel)).find(x => chip ? (x.dataset.valor || x.textContent.trim()) === String(valor) : x.dataset.value === String(valor));
    if(!el) return { titulo: String(valor), sub: '', desc: '', foto: '' };
    const t = (c) => { const x = el.querySelector(c); return x ? x.textContent.trim() : ''; };
    const img = el.querySelector('img');
    return { titulo: t('.sc-title') || String(valor), sub: t('.sc-sub'), desc: t('.sc-desc'), foto: img ? img.getAttribute('src') : '' };
  }

  function avpdfItemResumo(rotulo, valor, detalhe){
    const d = document.createElement('div'); d.className = 'avpdf-it';
    const r = document.createElement('span'); r.className = 'avpdf-r'; r.textContent = rotulo;
    const v = document.createElement('span'); v.className = 'avpdf-v' + (valor ? '' : ' vazio'); v.textContent = valor || 'Não avaliado';
    d.appendChild(r); d.appendChild(v);
    if(detalhe){ const s = document.createElement('span'); s.className = 'avpdf-d'; s.textContent = detalhe; d.appendChild(s); }
    return d;
  }

  // Um bloco de condição: foto de referência (quando existe) + nome, grau e explicação
  function avpdfCondicao(nome, valor, desc, foto){
    const box = document.createElement('div'); box.className = 'avpdf-cond' + (foto ? ' com-foto' : '');
    if(foto){ const im = document.createElement('img'); im.src = foto; im.alt = ''; box.appendChild(im); }
    const txt = document.createElement('div');
    const t = document.createElement('div'); t.className = 'avpdf-cond-t'; t.textContent = nome;
    if(valor){ const s = document.createElement('span'); s.textContent = valor; t.appendChild(s); }
    txt.appendChild(t);
    if(desc){ const p = document.createElement('p'); p.textContent = desc; txt.appendChild(p); }
    box.appendChild(txt);
    return box;
  }
  const avpdfJunta = (c) => c ? [c.titulo, c.sub].filter(Boolean).join(' · ') : '';

  function abrirAvaliacaoPdf(av, dataFormatada){
    if(!av) return;
    if(typeof pushNavHistory === 'function') pushNavHistory();
    if(typeof setLandscapePrintMode === 'function') setLandscapePrintMode(false);
    const $ = (id) => document.getElementById(id);
    const perfil = (typeof perfilProfissional !== 'undefined' && perfilProfissional) || {};

    // Cabeçalho (o logo é colocado pelo núcleo em todos os img.pdf-doc-logo)
    $('avPdfBrand').textContent = perfil.nome || '—';
    $('avPdfRole').textContent = perfil.titulo || '';
    $('avPdfContact').textContent = [perfil.email, perfil.telefone].filter(Boolean).join(' · ') || '—';
    $('avPdfCliente').textContent = (typeof currentPatient !== 'undefined' && currentPatient) ? currentPatient.name : '—';
    $('avPdfData').textContent = dataFormatada || '—';

    // Resumo da pele
    const fitz = avpdfCartao('fitzpatrick', av.fitzpatrick);
    const hid = avpdfCartao('hidratacao', av.hidratacao);
    const glo = avpdfCartao('glogau', av.glogau);
    const baumann = (av.baumann || '').trim();
    const barreira = av.integridade || [];
    const resumo = $('avPdfResumo'); resumo.textContent = '';
    resumo.appendChild(avpdfItemResumo('Fototipo', fitz ? fitz.titulo : '', fitz ? fitz.sub : ''));
    resumo.appendChild(avpdfItemResumo('Tipo de pele (Baumann)', baumann, baumann ? baumann.split('').map(l => AVPDF_BAUMANN[l] || l).join(' · ') : ''));
    resumo.appendChild(avpdfItemResumo('Hidratação', hid ? hid.titulo : ''));
    resumo.appendChild(avpdfItemResumo('Envelhecimento', glo ? 'Glogau ' + av.glogau : '', glo ? glo.sub : ''));
    resumo.appendChild(avpdfItemResumo('Barreira', barreira[0] || (barreira.length ? '' : 'Nada marcado'), barreira.slice(1).join(' · ')));
    resumo.appendChild(avpdfItemResumo('Textura e poros', av.textura || '', av.poros ? 'Poros ' + String(av.poros).toLowerCase() : ''));

    // Envelhecimento (Glogau) com explicação e foto
    const env = $('avPdfEnvelhecimento'); env.textContent = '';
    if(glo){ env.appendChild(avpdfCondicao('Escala de Glogau', avpdfJunta(glo), glo.desc, glo.foto)); }
    $('avPdfEnvBloco').hidden = !glo;

    // Condições encontradas
    const conds = $('avPdfCondicoes'); conds.textContent = '';
    const nao = [];
    const ole = av.oleosidade || {}, acne = av.acne || {}, ros = av.rosacea || {}, dis = av.discromias || {}, olh = av.olheiras || {};
    if(ole.presente){
      const int = avpdfCartao('intensidade-oleosidade', ole.intensidade);
      const areas = (ole.areas || []).join(', ');
      conds.appendChild(avpdfCondicao('Oleosidade', int ? int.titulo : '', areas ? 'Áreas: ' + areas + '.' : (int ? int.desc : '')));
    } else nao.push('oleosidade');
    if(acne.presente){
      const c = avpdfCartao('grau-acne', acne.grau);
      conds.appendChild(avpdfCondicao('Acne', c ? 'Grau ' + acne.grau + (c.sub ? ' · ' + c.sub : '') : '', c ? c.desc : '', c ? c.foto : ''));
    } else nao.push('acne');
    if(ros.presente){
      const c = avpdfCartao('rosacea-subtipo', ros.subtipo);
      conds.appendChild(avpdfCondicao('Rosácea', c ? 'Subtipo ' + ros.subtipo + (c.sub ? ' · ' + c.sub : '') : '', c ? c.desc : '', c ? c.foto : ''));
    } else nao.push('rosácea');
    if(dis.presente){
      const tipos = dis.tipos || [];
      if(!tipos.length) conds.appendChild(avpdfCondicao('Discromias', '', ''));
      tipos.forEach(tp => { const c = avpdfCartao('discromias', tp, true); conds.appendChild(avpdfCondicao('Discromia', c ? c.titulo : tp, c ? c.desc : '', c ? c.foto : '')); });
    } else nao.push('discromias');
    if(olh.presente){
      const c = avpdfCartao('olheiras-tipo', olh.tipo);
      conds.appendChild(avpdfCondicao('Olheiras', avpdfJunta(c), c ? c.desc : '', c ? c.foto : ''));
    } else nao.push('olheiras');
    if(!conds.childElementCount){ const p = document.createElement('p'); p.className = 'avpdf-nao'; p.textContent = 'Nenhuma condição marcada nesta avaliação.'; conds.appendChild(p); }
    const naoTxt = nao.length && conds.querySelector('.avpdf-cond') ? 'Não encontradas: ' + nao.join(', ') + '.' : '';
    $('avPdfNao').textContent = naoTxt; $('avPdfNao').hidden = !naoTxt;

    // Observações
    $('avPdfObs').textContent = av.observacoes || '';
    $('avPdfObsBloco').hidden = !av.observacoes;

    // Mostra a tela do documento
    navItems.forEach(i => i.classList.remove('active'));
    const navPac = document.querySelector('.nav-item[data-view="pacientes"]');
    if(navPac) navPac.classList.add('active');
    views.forEach(v => v.classList.remove('active'));
    $('view-avaliacao-pdf').classList.add('active');
    pageTitle.textContent = 'Avaliação Cutânea — ' + ((typeof currentPatient !== 'undefined' && currentPatient) ? currentPatient.name : '');
    pageSubtitle.style.display = 'none';
    window.scrollTo(0, 0);
  }

  {
    const voltar = document.getElementById('backFromAvaliacaoPdf');
    if(voltar) voltar.addEventListener('click', () => {
      navItems.forEach(i => i.classList.remove('active'));
      const navPac = document.querySelector('.nav-item[data-view="pacientes"]');
      if(navPac) navPac.classList.add('active');
      views.forEach(v => v.classList.remove('active'));
      document.getElementById('view-registro-paciente').classList.add('active');
      pageTitle.textContent = 'Registro de Cliente';
      pageSubtitle.style.display = 'none';
      if(typeof switchRegistroTab === 'function') switchRegistroTab('historico');
    });
    const baixar = document.getElementById('btnBaixarPdfAvaliacao');
    if(baixar) baixar.addEventListener('click', () => window.print());
  }
