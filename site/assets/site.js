// Portfólio da Webdifusora: animações ligadas à rolagem.
// Sem JavaScript, ou com movimento reduzido ligado no sistema, tudo aparece parado e inteiro.
(() => {
  const html = document.documentElement;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  html.classList.add('js');
  if (!calmo.matches) html.classList.add('anima');
  const anima = html.classList.contains('anima');
  calmo.addEventListener?.('change', () => location.reload());

  const limita = (v) => Math.min(1, Math.max(0, v));
  const suave = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

  // Abertura: os celulares rolam os sites sozinhos, então há um botão para parar.
  const parede = document.querySelector('.parede');
  const pausa = document.querySelector('.pausa');
  if (parede && pausa && anima) {
    pausa.hidden = false;
    pausa.addEventListener('click', () => {
      const parada = parede.classList.toggle('parada');
      pausa.textContent = parada ? 'Continuar a rolagem dos sites' : 'Pausar a rolagem dos sites';
    });
  }

  // Luz: o fundo toma a cor do projeto que está no meio da tela.
  const comLuz = document.querySelectorAll('[data-luz]');
  if (comLuz.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((itens) => {
      for (const it of itens) {
        if (it.isIntersecting) document.body.style.setProperty('--luz', getComputedStyle(it.target).getPropertyValue('--luz-p').trim() || 'var(--papel)');
      }
    }, { rootMargin: '-50% 0px -50% 0px' });
    comLuz.forEach((el) => io.observe(el));
  }

  // O site desce dentro de cada janela conforme a página rola.
  const palcos = [...document.querySelectorAll('.palco')].map((el) => ({ el, imgs: [...el.querySelectorAll('img[data-pan]')] }));
  const trilho = document.querySelector('.trilho');
  const fixo = trilho?.querySelector('.trilho-fixo');
  const imgsTrilho = trilho ? [...trilho.querySelectorAll('img[data-pan]')] : [];
  let distancias = new Map();
  let curso = 0;

  function medir() {
    if (!anima) return;
    distancias = new Map();
    for (const img of document.querySelectorAll('img[data-pan]')) {
      if (img.offsetParent) distancias.set(img, Math.max(0, img.offsetHeight - img.parentElement.clientHeight));
    }
    if (trilho) {
      const maior = Math.max(0, ...imgsTrilho.map((img) => distancias.get(img) || 0));
      curso = Math.round(maior * 0.8); // a página rola um pouco menos que o site: percorrer não cansa
      trilho.style.height = `${fixo.offsetHeight + curso}px`;
    }
  }

  function move(img, t) {
    const d = distancias.get(img);
    if (d) img.style.transform = `translate3d(0, ${(-d * t).toFixed(1)}px, 0)`;
  }

  function quadro() {
    const vh = innerHeight;
    for (const { el, imgs } of palcos) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      el.style.setProperty('--e', limita((vh - r.top) / (vh * 0.6)).toFixed(3));
      const passo = limita((vh - r.top) / (vh + r.height));
      const t = suave(limita((passo - 0.12) / 0.76));
      for (const img of imgs) move(img, t);
    }
    if (trilho && curso) {
      const t = limita(-trilho.getBoundingClientRect().top / curso);
      trilho.style.setProperty('--prog', t.toFixed(4));
      for (const img of imgsTrilho) move(img, t);
    }
  }

  let pedido = 0;
  function agenda() {
    if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; quadro(); });
  }

  // Página do projeto, tela estreita: os botões Celular e Computador escolhem qual retrato aparece.
  const vitrine = document.querySelector('.vitrine');
  const grupo = vitrine?.querySelector('.vistas');
  if (grupo) {
    const escolhe = (vista) => {
      vitrine.dataset.vista = vista;
      for (const b of grupo.querySelectorAll('.vista')) b.setAttribute('aria-pressed', String(b.dataset.vista === vista));
      medir();
      agenda();
    };
    grupo.hidden = false;
    escolhe('celular');
    grupo.addEventListener('click', (e) => {
      const botao = e.target.closest('.vista');
      if (botao) escolhe(botao.dataset.vista);
    });
  }

  if (anima) {
    medir();
    quadro();
    addEventListener('scroll', agenda, { passive: true });
    addEventListener('resize', () => { medir(); agenda(); });
    for (const img of document.querySelectorAll('img[data-pan]')) {
      if (!img.complete) img.addEventListener('load', () => { medir(); agenda(); }, { once: true });
    }
  } else if (vitrine) {
    // Sem animação, na tela larga o celular para na altura do computador: marca o corte para mostrar o aviso.
    const janelas = [...vitrine.querySelectorAll('.janela')];
    const corte = () => {
      for (const j of janelas) {
        const img = j.querySelector('img');
        if (img) j.classList.toggle('cortada', img.getBoundingClientRect().bottom > j.getBoundingClientRect().bottom + 2);
      }
    };
    for (const j of janelas) j.querySelector('img')?.addEventListener('load', corte);
    new ResizeObserver(corte).observe(vitrine);
    corte();
  }
})();
