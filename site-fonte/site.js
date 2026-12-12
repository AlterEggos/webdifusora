// Filtro da grade de projetos. Sem JavaScript, a grade mostra tudo e os botões ficam escondidos.
(() => {
  const lista = document.querySelector('.filtros');
  const grade = document.querySelector('.grade');
  if (!lista || !grade) return;
  lista.hidden = false;
  const itens = [...grade.children];
  const aviso = document.getElementById('filtro-aviso');
  lista.addEventListener('click', (e) => {
    const botao = e.target.closest('.filtro');
    if (!botao) return;
    const tipo = botao.dataset.tipo;
    for (const b of lista.querySelectorAll('.filtro')) b.setAttribute('aria-pressed', String(b === botao));
    let n = 0;
    for (const li of itens) {
      const mostra = tipo === 'todos' || li.dataset.tipo === tipo;
      li.hidden = !mostra;
      if (mostra) n++;
    }
    if (aviso) aviso.textContent = `${n} ${n === 1 ? 'projeto' : 'projetos'} na lista.`;
  });
})();

// No celular, o retrato do computador começa recortado; o botão mostra a página inteira.
document.querySelectorAll('.expandir').forEach((botao) => {
  botao.addEventListener('click', () => {
    const figura = botao.closest('figure');
    const aberta = figura.classList.toggle('aberta');
    botao.setAttribute('aria-expanded', String(aberta));
    botao.textContent = aberta ? 'Recolher a página' : 'Ver a página inteira';
    if (!aberta) figura.scrollIntoView({ block: 'nearest' });
  });
});
