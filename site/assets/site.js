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
  const pausa = document.querySelector('.parede-bloco .pausa');
  if (parede && pausa && anima) {
    pausa.hidden = false;
    pausa.addEventListener('click', () => {
      const parada = parede.classList.toggle('parada');
      const nome = parada ? 'Continuar a rolagem dos sites' : 'Pausar a rolagem dos sites';
      pausa.toggleAttribute('data-parada', parada);
      pausa.setAttribute('aria-label', nome);
      pausa.title = nome;
    });
  }

  // Roda de projetos: giram sozinhos, devagar, em volta do título, e podem ser arrastados.
  // O site que está na frente pinta o fundo da página com a sua cor.
  const roda = document.querySelector('.roda');
  if (roda && anima) {
    const itens = [...roda.querySelectorAll('.peca')];
    const pausaRoda = document.querySelector('.pausa-roda');
    const POR_SEGUNDO = 360 / 52; // uma volta a cada 52 segundos
    const SENSIBILIDADE = 0.2; // graus por pixel arrastado
    let angulo = 0, vel = 0, giro = 0, alvo = null, parada = false, sobre = false, visivel = false, rodando = false;
    let ultimo = 0, arrasto = null, acabouDeArrastar = false, frenteAtual = null, luzLigada = false;
    let g = {};

    const medirRoda = () => {
      const r = roda.getBoundingClientRect();
      const estreito = r.width < 760;
      g = estreito
        ? { cy: r.height * 0.58, rx: r.width * 0.5, ry: 70, rz: 380, p: 1500, lado: 190 }
        : { cy: r.height * 0.38, rx: Math.min(520, r.width / 2 - 220), ry: 190, rz: 520, p: 1500, lado: r.width < 1100 ? 220 : 260 };
      roda.style.setProperty('--cy', `${Math.round(g.cy)}px`);
      roda.style.setProperty('--lado', `${g.lado}px`);
    };

    const desenhar = () => {
      let frente = null, maiorZ = -Infinity;
      itens.forEach((el, i) => {
        const t = ((angulo + (i * 360) / itens.length) * Math.PI) / 180;
        const c = Math.cos(t), z = c * g.rz, s = g.p / (g.p - z);
        el.style.transform = `translate(-50%, -50%) translate(${(Math.sin(t) * g.rx * s).toFixed(1)}px, ${(c * g.ry * s).toFixed(1)}px) scale(${s.toFixed(3)})`;
        el.style.opacity = (0.14 + 0.86 * ((c + 1) / 2) ** 1.6).toFixed(3);
        el.style.setProperty('--f', Math.max(0, c).toFixed(3)); // 0 atrás e nas laterais, 1 bem na frente
        el.style.zIndex = z > 0 ? 3 : 1;
        if (z > maiorZ) { maiorZ = z; frente = el; }
      });
      const r = roda.getBoundingClientRect();
      const noMeio = r.top < innerHeight * 0.55 && r.bottom > innerHeight * 0.45;
      if (noMeio && frente !== frenteAtual) {
        frenteAtual = frente;
        document.body.style.setProperty('--luz', getComputedStyle(frente).getPropertyValue('--luz-p').trim());
        luzLigada = true;
      } else if (!noMeio && luzLigada) {
        document.body.style.removeProperty('--luz');
        luzLigada = false;
        frenteAtual = null;
      }
    };

    const tique = (agora) => {
      const dt = Math.min(0.05, (agora - (ultimo || agora)) / 1000);
      ultimo = agora;
      // O giro sozinho acelera e freia aos poucos (ao parar com o mouse em cima, ao pausar, ao arrastar).
      const giroAlvo = parada || sobre || arrasto || alvo !== null ? 0 : POR_SEGUNDO;
      giro += (giroAlvo - giro) * Math.min(1, dt * 2.5);
      if (alvo !== null) {
        angulo += ((((alvo - angulo) % 360) + 540) % 360 - 180) * Math.min(1, dt * 6);
      } else if (arrasto?.moveu) {
        // A roda segue o dedo com um pequeno atraso, sem tranco.
        angulo += (arrasto.alvo - angulo) * Math.min(1, dt * 12);
      } else {
        // Depois de soltar, continua no embalo e vai freando devagar.
        angulo += vel * dt;
        vel *= 0.18 ** dt;
        if (Math.abs(vel) < 0.3) vel = 0;
      }
      angulo += giro * dt;
      desenhar();
      if (visivel) requestAnimationFrame(tique);
      else { rodando = false; ultimo = 0; }
    };
    const liga = () => { if (!rodando) { rodando = true; requestAnimationFrame(tique); } };

    new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) liga(); }).observe(roda);
    addEventListener('resize', () => { medirRoda(); desenhar(); });

    // Arrastar para girar (na horizontal; na vertical a página rola normalmente).
    roda.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      arrasto = { x: e.clientX, a: angulo, alvo: angulo, moveu: false, ultX: e.clientX, ultT: performance.now(), v: 0, id: e.pointerId };
    });
    roda.addEventListener('pointermove', (e) => {
      if (!arrasto || e.pointerId !== arrasto.id) return;
      const dx = e.clientX - arrasto.x;
      if (!arrasto.moveu && Math.abs(dx) > 6) {
        arrasto.moveu = true;
        arrasto.x = e.clientX; arrasto.a = angulo; arrasto.alvo = angulo; // começa de onde está, sem salto
        vel = 0;
        roda.setPointerCapture(e.pointerId);
        roda.classList.add('arrastando');
        return;
      }
      if (arrasto.moveu) {
        const agora = performance.now();
        const passo = Math.max(0.008, (agora - arrasto.ultT) / 1000);
        // Velocidade média dos últimos movimentos: um tranco no fim não vira um giro maluco.
        arrasto.v = arrasto.v * 0.75 + (((e.clientX - arrasto.ultX) * SENSIBILIDADE) / passo) * 0.25;
        arrasto.ultX = e.clientX; arrasto.ultT = agora;
        arrasto.alvo = arrasto.a + (e.clientX - arrasto.x) * SENSIBILIDADE;
      }
    });
    const solta = () => {
      if (!arrasto) return;
      acabouDeArrastar = arrasto.moveu;
      // Segurou parado antes de soltar: sem embalo.
      const parouAntes = performance.now() - arrasto.ultT > 90;
      vel = arrasto.moveu && !parouAntes ? Math.max(-180, Math.min(180, arrasto.v)) : 0;
      arrasto = null;
      roda.classList.remove('arrastando');
    };
    roda.addEventListener('pointerup', solta);
    roda.addEventListener('pointercancel', solta);
    roda.addEventListener('click', (e) => { if (acabouDeArrastar) { e.preventDefault(); acabouDeArrastar = false; } }, true);

    // Com o mouse em cima de um site, a roda espera; com o teclado, o site focado vem para a frente.
    roda.addEventListener('pointerover', (e) => { sobre = !!e.target.closest('.peca'); });
    roda.addEventListener('pointerleave', () => { sobre = false; });
    roda.addEventListener('focusin', (e) => {
      const i = itens.indexOf(e.target.closest('.peca'));
      if (i >= 0) { alvo = (-i * 360) / itens.length; liga(); }
    });
    roda.addEventListener('focusout', (e) => { if (!roda.contains(e.relatedTarget)) alvo = null; });

    if (pausaRoda) {
      pausaRoda.hidden = false;
      pausaRoda.addEventListener('click', () => {
        parada = !parada;
        const nome = parada ? 'Continuar a roda de projetos' : 'Pausar a roda de projetos';
        pausaRoda.toggleAttribute('data-parada', parada);
        pausaRoda.setAttribute('aria-label', nome);
        pausaRoda.title = nome;
      });
    }
    medirRoda();
    desenhar();
  }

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
