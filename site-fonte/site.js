// Página do projeto, na tela estreita: os botões Celular e Computador escolhem qual retrato aparece.
// Sem JavaScript, os dois aparecem um embaixo do outro.
(() => {
  const vitrine = document.querySelector('.vitrine');
  const grupo = vitrine && vitrine.querySelector('.vistas');
  if (!grupo) return;
  const escolhe = (vista) => {
    vitrine.dataset.vista = vista;
    for (const b of grupo.querySelectorAll('.vista')) b.setAttribute('aria-pressed', String(b.dataset.vista === vista));
  };
  grupo.hidden = false;
  escolhe('celular');
  grupo.addEventListener('click', (e) => {
    const botao = e.target.closest('.vista');
    if (botao) escolhe(botao.dataset.vista);
  });
})();

// Marca a janela cujo retrato foi cortado pelo espaço disponível, para mostrar o degradê e o aviso.
(() => {
  const janelas = [...document.querySelectorAll('.vitrine .janela')];
  if (!janelas.length) return;
  const mede = () => {
    for (const j of janelas) {
      const img = j.querySelector('img');
      if (img) j.classList.toggle('cortada', img.getBoundingClientRect().bottom > j.getBoundingClientRect().bottom + 2);
    }
  };
  for (const j of janelas) j.querySelector('img')?.addEventListener('load', mede);
  addEventListener('resize', mede);
  new ResizeObserver(mede).observe(document.querySelector('.vitrine'));
  mede();
})();
