/* =========================================================
   AVALIAÇÃO CUTÂNEA — layout novo
   - Botões Não/Sim das condições (ligam o mesmo checkbox de antes)
   - Explicação curta embaixo das fotos do que foi escolhido
   - Resumo da pele ao lado do Fototipo e do Tipo de pele
   Não muda o que é salvo: só lê o que está marcado na tela.
   ========================================================= */
(function(){
  const painel = document.getElementById('panel-avaliacao');
  if(!painel) return;

  const txt = (el, sel) => { const x = el && el.querySelector(sel); return x ? x.textContent.trim() : ''; };
  const selecionado = (grupo) => painel.querySelector(`.selected[data-group="${grupo}"]`);
  const ligado = (alvo) => { const i = painel.querySelector(`[data-toggle-target="${alvo}"]`); return !!(i && i.checked); };
  const marcadosTexto = (sel) => Array.from(painel.querySelectorAll(sel)).filter(i => i.checked).map(i => i.closest('.checkbox-item').textContent.trim());

  // ---------- Não / Sim ----------
  painel.addEventListener('click', (e) => {
    const bt = e.target.closest('.av-simnao button');
    if(!bt) return;
    const inp = bt.closest('.av-cond').querySelector('input[data-toggle-target]');
    const quer = bt.dataset.simnao === 'sim';
    if(inp && inp.checked !== quer){
      inp.checked = quer;
      inp.dispatchEvent(new Event('change', { bubbles: true })); // o código de sempre abre/fecha os detalhes
    }
  });

  // ---------- Botão do fim: sobe até o Resumo para conferir e salvar ----------
  const irResumo = document.getElementById('btnAvIrParaResumo');
  if(irResumo) irResumo.addEventListener('click', () => {
    const resumo = painel.querySelector('.av-resumo');
    if(!resumo) return;
    resumo.scrollIntoView({ behavior: 'smooth', block: 'center' });
    resumo.classList.remove('av-destaque'); void resumo.offsetWidth; resumo.classList.add('av-destaque');
    setTimeout(() => { const b = document.getElementById('btnSalvarAvaliacao'); if(b) b.focus({ preventScroll: true }); }, 500);
  });

  const btnComparar = document.getElementById('avBtnComparar');
  if(btnComparar) btnComparar.addEventListener('click', () => { if(window.evoAbrirComparacao) window.evoAbrirComparacao(); });

  // ---------- Explicação do que foi escolhido ----------
  function paragrafo(titulo, texto){
    const p = document.createElement('p');
    const b = document.createElement('b'); b.textContent = titulo + ': ';
    p.appendChild(b); p.appendChild(document.createTextNode(texto));
    return p;
  }
  function atualizarExplicacoes(){
    painel.querySelectorAll('.av-explica').forEach(box => {
      const grupo = box.dataset.explica;
      const itens = grupo === 'discromias'
        ? Array.from(painel.querySelectorAll('.chip.foto-chip.selected[data-chip-group="discromias"]'))
        : [selecionado(grupo)].filter(Boolean);
      box.textContent = '';
      itens.forEach(el => {
        const desc = txt(el, '.sc-desc');
        if(!desc) return;
        const sub = txt(el, '.sc-sub');
        box.appendChild(paragrafo(txt(el, '.sc-title') + (sub ? ' · ' + sub : ''), desc));
      });
      box.hidden = !box.childElementCount;
    });
  }

  // ---------- Resumo da pele ----------
  const BAUMANN = { O:'Oleosa', D:'Seca', S:'Sensível', R:'Resistente', P:'Pigmentada', N:'Não pigmentada', W:'Enrugada', T:'Firme' };
  function item(rot, val, det){
    const d = document.createElement('div'); d.className = 'av-resumo-item';
    const r = document.createElement('span'); r.className = 'av-resumo-rot'; r.textContent = rot;
    const v = document.createElement('span'); v.className = 'av-resumo-val' + (val ? '' : ' vazio'); v.textContent = val || 'Não marcado';
    d.appendChild(r); d.appendChild(v);
    if(det){ const s = document.createElement('span'); s.className = 'av-resumo-det'; s.textContent = det; d.appendChild(s); }
    return d;
  }
  function atualizarResumo(){
    const grade = document.getElementById('avResumoGrade');
    if(!grade) return;
    const fitz = selecionado('fitzpatrick');
    const codigo = (document.getElementById('baumannResult') || {}).textContent || '';
    const temBaumann = codigo && codigo.trim() !== '—';
    const hid = selecionado('hidratacao');
    const glo = selecionado('glogau');
    const barreira = marcadosTexto('.av-integridade');
    const textura = marcadosTexto('input[name="textura"]')[0] || '';
    const poros = marcadosTexto('input[name="poros"]')[0] || '';

    grade.textContent = '';
    grade.appendChild(item('Fototipo', fitz ? txt(fitz, '.sc-title') : ''));
    grade.appendChild(item('Tipo de pele', temBaumann ? codigo.trim() : '', temBaumann ? codigo.trim().split('').map(l => BAUMANN[l] || l).join(' · ') : ''));
    grade.appendChild(item('Hidratação', hid ? txt(hid, '.sc-title') : ''));
    grade.appendChild(item('Envelhecimento', glo ? 'Glogau ' + glo.dataset.value : ''));
    grade.appendChild(item('Barreira', barreira[0] || (barreira.length ? '' : 'Nada marcado'), barreira.slice(1).join(' · ')));
    grade.appendChild(item('Textura e poros', [textura, poros ? 'Poros ' + poros.toLowerCase() : ''].filter(Boolean).join(' · ')));

    // condições presentes
    const conds = [];
    if(ligado('oleosidadeBody')){
      const int = selecionado('intensidade-oleosidade');
      conds.push('Oleosidade' + (int ? ' ' + txt(int, '.sc-title').toLowerCase() : ''));
    }
    if(ligado('acneBody')){ const a = selecionado('grau-acne'); conds.push('Acne' + (a ? ' grau ' + a.dataset.value : '')); }
    if(ligado('rosaceaBody')){ const r = selecionado('rosacea-subtipo'); conds.push('Rosácea' + (r ? ' subtipo ' + r.dataset.value : '')); }
    const det = [];
    if(ligado('discromiasBody')){
      const d = Array.from(painel.querySelectorAll('.chip.selected[data-chip-group="discromias"]')).map(c => c.dataset.valor || c.textContent.trim());
      if(d.length) det.push(...d); else conds.push('Discromias');
    }
    if(ligado('olheirasBody')){ const o = selecionado('olheiras-tipo'); det.push('Olheira' + (o ? ' ' + txt(o, '.sc-title').toLowerCase() : '')); }
    const caixa = document.getElementById('avResumoCond');
    caixa.textContent = '';
    const principal = conds.length ? conds.join(' · ') : (det.length ? det.shift() : 'Nenhuma marcada');
    const c = item('Condições', principal, det.join(' · '));
    while(c.firstChild) caixa.appendChild(c.firstChild);

    // progresso: os 6 itens principais
    const itens = [['fototipo', !!fitz], ['tipo de pele', temBaumann], ['hidratação', !!hid], ['envelhecimento', !!glo], ['textura', !!textura], ['poros', !!poros]];
    const feitos = itens.filter(x => x[1]).length;
    document.getElementById('avResumoBarra').style.width = Math.round(feitos / itens.length * 100) + '%';
    document.getElementById('avResumoConta').textContent = `${feitos} de ${itens.length} itens`;
    const falta = itens.filter(x => !x[1]).map(x => x[0]);
    document.getElementById('avResumoFalta').textContent = falta.length ? 'Falta: ' + falta.join(', ') + '.' : '';
  }

  function atualizarTudo(){
    try{ atualizarExplicacoes(); }catch(e){}
    try{ atualizarResumo(); }catch(e){}
  }
  window.avAtualizarLayout = atualizarTudo;

  // depois de cada clique ou mudança (deixa o código de sempre marcar primeiro)
  let pendente = false;
  const agendar = () => { if(pendente) return; pendente = true; setTimeout(() => { pendente = false; atualizarTudo(); }, 0); };
  painel.addEventListener('click', agendar);
  painel.addEventListener('change', agendar);
  atualizarTudo();
})();
