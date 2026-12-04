/* ================= ROTINA ATUAL DE SKINCARE (seção 4 da anamnese) =================
   Usado em dois lugares com o mesmo visual:
   - anamnese no sistema (#panel-anamnese): listas #skincareAtualContainer e #skincareParadoContainer
   - link da cliente (#publicFormContent): listas #pubRsAtual e #pubRsParado
   Cada produto é uma linha .product-row com dois campos (nome, marca) e, na rotina, os botões
   Manhã/Noite (.product-period-btn.on). O texto salvo continua no mesmo formato de antes
   ("Nome - Marca - Manhã e Noite; ..."), então as fichas antigas e o histórico não mudam.
   As perguntas em botões ficam ligadas a um <select> escondido, que é o que é salvo e validado. */
(function(){
  function atualizarContador(lista){
    const quadro = lista.closest('.rs-quadro');
    const badge = quadro && quadro.querySelector('.rs-contador');
    if(!badge) return;
    const n = lista.querySelectorAll('.rs-item').length;
    badge.textContent = n === 1 ? '1 produto' : `${n} produtos`;
    badge.hidden = n === 0;
  }

  function adicionarProduto(lista, focar){
    const comPeriodo = lista.dataset.periodo === '1';
    const row = document.createElement('div');
    row.className = 'product-row rs-item';
    row.innerHTML = `
      <div class="rs-item-txt">
        <input type="text" class="rs-nome" placeholder="Nome do produto" aria-label="Nome do produto">
        <input type="text" class="rs-marca" placeholder="Marca" aria-label="Marca">
      </div>
      ${comPeriodo ? `<div class="product-period-toggle rs-periodos">
        <button type="button" class="product-period-btn" data-periodo="manha" aria-pressed="false">☀ Manhã</button>
        <button type="button" class="product-period-btn" data-periodo="noite" aria-pressed="false">☾ Noite</button>
      </div>` : ''}
      <button type="button" class="rs-remover" aria-label="Remover produto">×</button>`;
    row.querySelectorAll('.product-period-btn').forEach(btn => btn.addEventListener('click', () => {
      btn.classList.toggle('on');
      btn.setAttribute('aria-pressed', btn.classList.contains('on') ? 'true' : 'false');
    }));
    row.querySelector('.rs-remover').addEventListener('click', () => { row.remove(); atualizarContador(lista); });
    lista.appendChild(row);
    atualizarContador(lista);
    if(focar) row.querySelector('.rs-nome').focus();
    return row;
  }

  // Mesmo formato que o sistema já salvava: "Nome - Marca - Manhã e Noite; ..."
  function textoDaLista(id){
    const lista = document.getElementById(id);
    if(!lista) return '';
    return Array.from(lista.querySelectorAll('.rs-item')).map(row => {
      const [nome, marca] = Array.from(row.querySelectorAll('input')).map(i => i.value.trim());
      const periodos = Array.from(row.querySelectorAll('.product-period-btn.on')).map(b => b.dataset.periodo === 'manha' ? 'Manhã' : 'Noite');
      if(!nome && !marca) return '';
      const partes = [nome, marca].filter(Boolean);
      if(periodos.length) partes.push(periodos.join(' e '));
      return partes.join(' - ');
    }).filter(Boolean).join('; ');
  }

  function sincronizarOpcoes(escopo){
    (escopo || document).querySelectorAll('.rs-opcoes').forEach(grupo => {
      const sel = document.getElementById(grupo.dataset.select);
      const valor = sel ? sel.value : '';
      grupo.querySelectorAll('.rs-opcao').forEach(b => {
        const on = b.dataset.valor === valor;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    });
    (escopo || document).querySelectorAll('.rs-lista').forEach(atualizarContador);
  }

  function iniciar(){
    document.querySelectorAll('.rs-lista').forEach(lista => {
      if(lista.dataset.rsPronto) return;
      lista.dataset.rsPronto = '1';
      const quadro = lista.closest('.rs-quadro');
      const add = quadro && quadro.querySelector('.rs-add');
      if(add) add.addEventListener('click', () => adicionarProduto(lista, true));
      // quando o sistema limpa a ficha (outra cliente), o contador acompanha
      new MutationObserver(() => atualizarContador(lista)).observe(lista, { childList: true });
      atualizarContador(lista);
    });
    document.querySelectorAll('.rs-opcoes').forEach(grupo => {
      if(grupo.dataset.rsPronto) return;
      grupo.dataset.rsPronto = '1';
      const sel = document.getElementById(grupo.dataset.select);
      if(!sel) return;
      grupo.querySelectorAll('.rs-opcao').forEach(b => b.addEventListener('click', () => {
        sel.value = b.classList.contains('on') ? 'Selecionar' : b.dataset.valor; // tocar de novo desmarca
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }));
      sel.addEventListener('change', () => sincronizarOpcoes(grupo.parentElement));
    });
    sincronizarOpcoes();
  }

  window.rsAdicionarProduto = (id) => { const l = document.getElementById(id); return l ? adicionarProduto(l, false) : null; };
  window.rsTextoDaLista = textoDaLista;
  window.rsSincronizar = sincronizarOpcoes;

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
