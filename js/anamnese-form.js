/* =========================================================
   ANAMNESE CLÍNICA — comportamentos do layout novo
   (vale para a ficha da profissional "pa" e para o link da cliente "pub")
   - Respostas "Sim" ficam destacadas
   - "Outra" restrição abre o campo para escrever
   - Data da última menstruação: some se "Não menstrua";
     com ciclo "Regulada" mostra o dia e a fase estimados (ciclo de 28 dias)
   ========================================================= */
(function(){
  // Fase do ciclo a partir da data da última menstruação (estimativa, ciclo de 28 dias)
  function faseDoCiclo(dataISO, hoje){
    if(!dataISO) return null;
    const ini = new Date(dataISO + 'T00:00:00');
    if(isNaN(ini)) return null;
    const h = hoje || new Date(); h.setHours(0, 0, 0, 0);
    const dias = Math.round((h - ini) / 86400000);
    if(dias < 0) return null;
    if(dias > 90) return { antiga: true };
    const dia = (dias % 28) + 1;
    const fase = dia <= 5 ? 'menstrual' : dia <= 13 ? 'folicular' : dia <= 16 ? 'ovulatória' : 'lútea';
    return { dia, fase };
  }
  window.faseDoCicloMenstrual = faseDoCiclo;

  function ligar(px){
    const freq = document.getElementById(px + 'FrequenciaMenstrual');
    const wrap = document.getElementById(px + 'UltimaMenstruacaoWrap');
    const data = document.getElementById(px + 'UltimaMenstruacao');
    const dica = document.getElementById(px + 'CicloFase');
    const outra = document.getElementById(px + 'RestricaoOutra');
    if(!freq || !wrap || !data) return;

    function atualizarCiclo(){
      const naoMenstrua = freq.value === 'Não menstrua';
      wrap.style.display = naoMenstrua ? 'none' : '';
      if(naoMenstrua) data.value = '';
      const f = (freq.value === 'Regulada') ? faseDoCiclo(data.value) : null;
      if(!dica) return;
      if(f && f.antiga){ dica.textContent = 'Data com mais de 3 meses: confirme com a cliente.'; dica.style.display = ''; }
      else if(f){ dica.textContent = `Hoje: dia ${f.dia} do ciclo · fase ${f.fase} (estimativa)`; dica.style.display = ''; }
      else { dica.textContent = ''; dica.style.display = 'none'; }
    }
    freq.addEventListener('change', atualizarCiclo);
    data.addEventListener('change', atualizarCiclo);
    data.addEventListener('input', atualizarCiclo);
    data.max = new Date().toISOString().slice(0, 10);
    atualizarCiclo();

    if(outra){
      const marcouOutra = () => Array.from(document.querySelectorAll('.' + px + '-restricao')).some(i => i.checked && i.closest('.checkbox-item').textContent.trim() === 'Outra');
      document.querySelectorAll('.' + px + '-restricao').forEach(i => i.addEventListener('change', () => {
        outra.style.display = marcouOutra() ? '' : 'none';
        if(!marcouOutra()) outra.value = '';
      }));
    }
  }

  // Destaque dourado nas respostas "Sim"
  function marcarSim(sel){ sel.classList.toggle('an-sim', sel.value === 'Sim'); }
  document.addEventListener('change', (e) => {
    const s = e.target;
    if(s && s.tagName === 'SELECT' && s.classList.contains('anamnese-select')) marcarSim(s);
  });
  function marcarTodos(){ document.querySelectorAll('select.anamnese-select').forEach(marcarSim); }

  ligar('pa');
  ligar('pub');
  marcarTodos();
  window.anamneseAtualizarDestaques = () => { marcarTodos(); ['pa', 'pub'].forEach(px => { const f = document.getElementById(px + 'FrequenciaMenstrual'); if(f) f.dispatchEvent(new Event('change')); }); };
})();
