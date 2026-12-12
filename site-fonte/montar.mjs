// Monta o site claro do portfólio em ../site a partir de projetos.json, config.json e capturas.json.
// Uso: node montar.mjs
// Tudo sai com caminhos relativos, então a pasta site/ funciona em qualquer hospedagem estática
// (Vercel, GitHub Pages, HostGator) e até aberta direto do disco.
import fs from 'node:fs';
import path from 'node:path';

const SITE = path.resolve('../site');
const ler = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const { projetos } = ler('projetos.json');
const config = ler('config.json');
const capturas = fs.existsSync('capturas.json') ? ler('capturas.json') : {};
const avisos = [];

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dominio = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const dataBR = (iso) => iso.split('-').reverse().join('/');
const QUEM = { f: 'Felipe Spencer', v: 'Victor Spencer', fv: 'Felipe e Victor Spencer' };
const TIPOS = { site: ['Site', 'Sites'], aplicativo: ['Aplicativo', 'Aplicativos'], sistema: ['Sistema', 'Sistemas'], jogo: ['Jogo', 'Jogos'] };
const SETA = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5h7v7M12.5 3.5 3.5 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ABRE_FORA = 'target="_blank" rel="noopener"';

// ---------- arquivos fixos ----------
fs.mkdirSync(path.join(SITE, 'assets/fontes'), { recursive: true });
const fontes = [
  ['unbounded', 400], ['unbounded', 500], ['onest', 400], ['onest', 500], ['onest', 600], ['martian-mono', 400],
];
for (const [fam, peso] of fontes) {
  fs.copyFileSync(`node_modules/@fontsource/${fam}/files/${fam}-latin-${peso}-normal.woff2`, path.join(SITE, `assets/fontes/${fam}-${peso}.woff2`));
}
fs.copyFileSync('estilo.css', path.join(SITE, 'assets/site.css'));
fs.copyFileSync('site.js', path.join(SITE, 'assets/site.js'));
fs.copyFileSync('../img/logo-webdifusora.svg', path.join(SITE, 'assets/logo-webdifusora.svg'));
fs.copyFileSync('../img/favicon.svg', path.join(SITE, 'favicon.svg'));

// ---------- dados prontos para os moldes ----------
const lista = projetos.map((p) => {
  const cap = capturas[p.slug];
  if (!cap) avisos.push(`sem retrato: ${p.slug} (rode npm run capturar -- ${p.slug})`);
  return { ...p, curto: p.curto || p.nome, cap, dom: p.url ? dominio(p.url) : null };
});
const noAr = lista.filter((p) => p.url).length;
const datas = lista.map((p) => p.cap?.data).filter(Boolean).sort();
const ultimaData = datas.at(-1);

// ---------- pedaços comuns ----------
function cabecaHtml({ titulo, descricao, raiz, caminho, imagem }) {
  const absoluto = config.siteUrl ? `${config.siteUrl}/${caminho}` : null;
  const extras = [];
  if (absoluto) {
    extras.push(`<link rel="canonical" href="${absoluto}">`, `<meta property="og:url" content="${absoluto}">`);
    if (imagem) extras.push(`<meta property="og:image" content="${config.siteUrl}/${imagem}">`, '<meta name="twitter:card" content="summary_large_image">');
  }
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Webdifusora">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
${extras.join('\n')}
<meta name="theme-color" content="#FFFFFF">
<link rel="icon" href="${raiz}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${raiz}assets/fontes/unbounded-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${raiz}assets/fontes/onest-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${raiz}assets/site.css">
</head>`;
}

function topoHtml(raiz, atual) {
  const item = (href, txt, fica) => `<li${fica ? ' class="fica"' : ''}><a href="${raiz}${href}"${atual === href ? ' aria-current="page"' : ''}>${txt}</a></li>`;
  return `<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo">
  <div class="miolo">
    <a class="marca" href="${raiz}" aria-label="Webdifusora, início"><img src="${raiz}assets/logo-webdifusora.svg" alt="Webdifusora" width="196" height="26"></a>
    <nav aria-label="Principal">
      <ul class="menu">
        ${item('#projetos', 'Projetos', true)}
        ${item('#servicos', 'Serviços')}
        ${item('#quem-faz', 'Quem faz')}
        ${item('#contato', 'Contato', true)}
      </ul>
    </nav>
  </div>
</header>`;
}

function rodapeHtml(raiz) {
  return `<footer class="rodape">
  <div class="miolo">
    <p>© ${new Date().getFullYear()} Webdifusora. Felipe e Victor Spencer.</p>
    <p>As páginas mostradas aqui são retratos da página inicial de cada site${ultimaData ? `, tirados em ${dataBR(ultimaData)}` : ''}. Cada site pertence a quem o encomendou.</p>
  </div>
</footer>
<script src="${raiz}assets/site.js" defer></script>
</body>
</html>
`;
}

function barraHtml(p, comLink) {
  const direita = p.url
    ? (comLink
      ? `<a class="abrir no-ar" href="${p.url}" ${ABRE_FORA} aria-label="Abrir ${esc(p.dom)} em outra aba">Abrir o site${SETA}</a>`
      : '<span class="no-ar">No ar</span>')
    : '<span class="fora-do-ar">Uso interno</span>';
  return `<div class="barra"><span class="endereco">${p.dom ? esc(p.dom) : 'sem endereço público'}</span>${direita}</div>`;
}

// ---------- contato ----------
function contatoHtml() {
  const c = config.contato || {};
  const itens = [];
  if (c.email) itens.push(`<li><a class="botao" href="mailto:${esc(c.email)}">Escrever para ${esc(c.email)}</a></li>`);
  if (c.whatsapp) {
    const numero = String(c.whatsapp).replace(/\D/g, '');
    itens.push(`<li><a class="botao claro" href="https://wa.me/${numero}" ${ABRE_FORA}>Conversar no WhatsApp${SETA}</a></li>`);
  }
  if (c.instagram) {
    const user = String(c.instagram).replace(/^@/, '');
    itens.push(`<li><a class="botao claro" href="https://www.instagram.com/${esc(user)}/" ${ABRE_FORA}>@${esc(user)} no Instagram${SETA}</a></li>`);
  }
  if (!itens.length) {
    avisos.push('contato vazio: preencha email/whatsapp em config.json');
    return '<p class="pendente">Falta preencher o e-mail e o WhatsApp de contato em <code>site-fonte/config.json</code>. Este aviso some quando eles forem preenchidos.</p>';
  }
  return `<ul class="contato-lista">${itens.join('')}</ul>`;
}

// ---------- página inicial ----------
function cartaoHtml(p, i) {
  const img = p.cap
    ? `<img src="capturas/${p.slug}/card.webp" width="960" height="600" alt="" ${i < 3 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
    : '';
  return `      <li data-tipo="${p.tipo}">
        <a class="projeto" href="projetos/${p.slug}/">
          <div class="janela">
            ${barraHtml(p, false)}
            <div class="tela">${img}</div>
          </div>
          <h3>${esc(p.nome)}</h3>
          <p class="sobre">${TIPOS[p.tipo][0]} de ${QUEM[p.quem]}</p>
        </a>
      </li>`;
}

const conta = (t) => lista.filter((p) => p.tipo === t).length;
const filtros = [`<li><button class="filtro" type="button" aria-pressed="true" data-tipo="todos">Todos <span>${lista.length}</span></button></li>`]
  .concat(Object.keys(TIPOS).filter(conta).map((t) => `<li><button class="filtro" type="button" aria-pressed="false" data-tipo="${t}">${TIPOS[t][1]} <span>${conta(t)}</span></button></li>`));

const descricaoSite = `Portfólio da Webdifusora, estúdio de Felipe e Victor Spencer: ${lista.length} projetos entre sites, aplicativos, sistemas e jogos.`;
const index = `${cabecaHtml({ titulo: 'Webdifusora: sites, aplicativos e sistemas', descricao: descricaoSite, raiz: '', caminho: '', imagem: lista[0]?.cap ? `capturas/${lista[0].slug}/card.webp` : null })}
<body>
${topoHtml('', '')}
<main id="conteudo">
  <section class="abertura">
    <div class="miolo">
      <h1>${esc(config.abertura.titulo)}</h1>
      <p>${esc(config.abertura.texto)}</p>
      <ul class="numeros">
        <li><strong>${lista.length}</strong> projetos</li>
        <li><strong>${noAr}</strong> no ar agora</li>
      </ul>
    </div>
  </section>

  <section class="secao" id="projetos" aria-labelledby="t-projetos">
    <div class="miolo">
      <h2 id="t-projetos">Projetos</h2>
      <p class="apoio">Clique num projeto para ver a página inicial inteira, no computador e no celular.</p>
      <ul class="filtros" hidden aria-label="Filtrar por tipo">
        ${filtros.join('\n        ')}
      </ul>
      <p id="filtro-aviso" class="so-leitor" aria-live="polite"></p>
      <ul class="grade">
${lista.map(cartaoHtml).join('\n')}
      </ul>
    </div>
  </section>

  <section class="secao" id="servicos" aria-labelledby="t-servicos">
    <div class="miolo">
      <h2 id="t-servicos">O que fazemos</h2>
      <p class="apoio">Do primeiro desenho à publicação, e a manutenção depois que o site está no ar.</p>
      <dl class="servicos">
        ${config.servicos.map(([n, t]) => `<div><dt>${esc(n)}</dt><dd>${esc(t)}</dd></div>`).join('\n        ')}
      </dl>
    </div>
  </section>

  <section class="secao" id="quem-faz" aria-labelledby="t-quem">
    <div class="miolo">
      <h2 id="t-quem">Quem faz</h2>
      <p class="apoio">A Webdifusora é feita por dois irmãos. Cada projeto diz quem fez.</p>
      <div class="dupla">
        ${config.pessoas.map((x) => { const letra = x.nome.startsWith('Felipe') ? 'f' : 'v'; const n = lista.filter((p) => p.quem.includes(letra)).length; return `<div><h3>${esc(x.nome)}</h3><p>${esc(x.texto)}</p><p class="conta">${n} projetos neste portfólio</p></div>`; }).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="secao" id="contato" aria-labelledby="t-contato">
    <div class="miolo">
      <h2 id="t-contato">Contato</h2>
      <p class="apoio">Conte o que você precisa. A gente responde com uma proposta e um prazo.</p>
      ${contatoHtml()}
    </div>
  </section>
</main>
${rodapeHtml('')}`;
fs.writeFileSync(path.join(SITE, 'index.html'), index);

// ---------- uma página por projeto ----------
fs.rmSync(path.join(SITE, 'projetos'), { recursive: true, force: true });
lista.forEach((p, i) => {
  const ant = lista[(i - 1 + lista.length) % lista.length];
  const prox = lista[(i + 1) % lista.length];
  const raiz = '../../';
  const cap = p.cap || {};
  const quando = cap.data ? dataBR(cap.data) : null;
  const notaCorte = (c) => (c?.cortada ? ' O retrato mostra o começo da página, e o site continua mais abaixo.' : '');

  const computador = cap.desktop ? `<figure class="computador">
        <div class="janela">
          ${barraHtml(p, true)}
          <div class="rolagem" tabindex="0" role="region" aria-label="Página inicial no computador. Role para ver até o fim.">
            <img src="${raiz}capturas/${p.slug}/desktop.webp" width="${cap.desktop.w}" height="${cap.desktop.h}" alt="Página inicial de ${esc(p.nome)} no computador" decoding="async">
          </div>
        </div>
        ${cap.origem ? '' : '<button class="expandir" type="button" aria-expanded="false">Ver a página inteira</button>'}
        <figcaption>${cap.origem ? `Tela de ${esc(p.nome)}${quando ? `, registrada em ${quando}` : ''}.` : `Página inicial no computador${quando ? `, como estava em ${quando}` : ''}. <span class="dica-rolar"> Role dentro da janela para ver até o fim.</span>${notaCorte(cap.desktop)}`}</figcaption>
      </figure>` : '';
  const celular = cap.mobile ? `<figure class="celular">
        <div class="janela">
          <div class="rolagem" tabindex="0" role="region" aria-label="Página inicial no celular. Role para ver até o fim.">
            <img src="${raiz}capturas/${p.slug}/mobile.webp" width="${cap.mobile.w}" height="${cap.mobile.h}" alt="Página inicial de ${esc(p.nome)} no celular" loading="lazy" decoding="async">
          </div>
        </div>
        <figcaption>No celular.${notaCorte(cap.mobile)}</figcaption>
      </figure>` : '';

  const ficha = [
    ['Tipo', TIPOS[p.tipo][0]],
    ['Feito por', QUEM[p.quem]],
    ['Endereço', p.url ? `<a href="${p.url}" ${ABRE_FORA}>${esc(p.dom)}</a>` : 'Uso interno, sem endereço público'],
  ].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');

  const html = `${cabecaHtml({ titulo: `${p.nome}: ${TIPOS[p.tipo][0].toLowerCase()} feito pela Webdifusora`, descricao: p.oque, raiz, caminho: `projetos/${p.slug}/`, imagem: p.cap ? `capturas/${p.slug}/card.webp` : null })}
<body>
${topoHtml(raiz, '')}
<main id="conteudo">
  <div class="miolo">
    <a class="voltar" href="${raiz}#projetos">Voltar para todos os projetos</a>
    <header class="cabeca">
      <div>
        <h1>${esc(p.nome)}</h1>
        <p class="descricao">${esc(p.oque)}</p>
        <dl class="fichinha">${ficha}</dl>
      </div>
      ${p.url ? `<a class="botao" href="${p.url}" ${ABRE_FORA}>Abrir o site original${SETA}</a>` : ''}
    </header>
    <div class="vitrine">
      ${computador}
      ${celular}
    </div>
    <nav class="vizinhos" aria-label="Outros projetos">
      <a href="../${ant.slug}/"><small>Projeto anterior</small><strong>${esc(ant.nome)}</strong></a>
      <a href="../${prox.slug}/"><small>Próximo projeto</small><strong>${esc(prox.nome)}</strong></a>
    </nav>
  </div>
</main>
${rodapeHtml(raiz)}`;
  fs.mkdirSync(path.join(SITE, 'projetos', p.slug), { recursive: true });
  fs.writeFileSync(path.join(SITE, 'projetos', p.slug, 'index.html'), html);
});

// ---------- 404, robots e sitemap ----------
fs.writeFileSync(path.join(SITE, '404.html'), `${cabecaHtml({ titulo: 'Página não encontrada: Webdifusora', descricao: descricaoSite, raiz: '/', caminho: '404.html' })}
<body>
${topoHtml('/', '')}
<main id="conteudo">
  <section class="abertura"><div class="miolo">
    <h1>Esta página não existe.</h1>
    <p>O endereço pode ter mudado. <a href="/#projetos">Veja todos os projetos</a>.</p>
  </div></section>
</main>
${rodapeHtml('/')}`);

if (config.siteUrl) {
  fs.writeFileSync(path.join(SITE, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
  const urls = ['', ...lista.map((p) => `projetos/${p.slug}/`)];
  fs.writeFileSync(path.join(SITE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${config.siteUrl}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
} else {
  fs.writeFileSync(path.join(SITE, 'robots.txt'), 'User-agent: *\nAllow: /\n');
  fs.rmSync(path.join(SITE, 'sitemap.xml'), { force: true });
  avisos.push('siteUrl vazio em config.json: sem canonical, og:image e sitemap.xml');
}

const total = (dir) => fs.readdirSync(dir, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? total(path.join(dir, e.name)) : fs.statSync(path.join(dir, e.name)).size), 0);
console.log(JSON.stringify({ projetos: lista.length, noAr, paginas: lista.length + 1, megabytes: +(total(SITE) / 1048576).toFixed(1) }));
for (const a of avisos) console.log('aviso: ' + a);
