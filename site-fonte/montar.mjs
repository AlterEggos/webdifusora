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
        ${item('#contato', 'Contato', true)}
      </ul>
    </nav>
  </div>
</header>`;
}

function rodapeHtml(raiz) {
  return `<footer class="rodape">
  <div class="miolo">
    <p>© ${new Date().getFullYear()} Webdifusora.</p>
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
  if (c.telefone) {
    const numero = String(c.telefone).replace(/\D/g, '');
    itens.push(`<li><a class="botao${itens.length ? ' claro' : ''}" href="tel:+55${numero}">Ligar para ${esc(c.telefone)}</a></li>`);
  }
  if (c.whatsapp) {
    const numero = String(c.whatsapp).replace(/\D/g, '');
    itens.push(`<li><a class="botao claro" href="https://wa.me/${numero}" ${ABRE_FORA}>Conversar no WhatsApp${SETA}</a></li>`);
  }
  if (c.instagram) {
    const user = String(c.instagram).replace(/^@/, '');
    itens.push(`<li><a class="botao claro" href="https://www.instagram.com/${esc(user)}/" ${ABRE_FORA}>@${esc(user)} no Instagram${SETA}</a></li>`);
  }
  if (!itens.length) {
    avisos.push('contato vazio: preencha email, telefone ou whatsapp em config.json');
    return '<p class="pendente">Falta preencher o e-mail e o WhatsApp de contato em <code>site-fonte/config.json</code>. Este aviso some quando eles forem preenchidos.</p>';
  }
  return `<ul class="contato-lista">${itens.join('')}</ul>`;
}

// ---------- página inicial ----------
// Três janelas sobrepostas na abertura, com os projetos de config.destaques.
function mosaicoHtml() {
  const escolhidos = (config.destaques || []).map((s) => lista.find((p) => p.slug === s && p.cap)).filter(Boolean).slice(0, 3);
  if (!escolhidos.length) return '';
  return `<div class="mosaico" aria-hidden="true">
        ${escolhidos.map((p, i) => `<div class="janela">${barraHtml(p, false)}<div class="tela"><img src="capturas/${p.slug}/card.webp" width="960" height="600" alt="" ${i === escolhidos.length - 1 ? 'fetchpriority="high"' : ''} decoding="async"></div></div>`).join('\n        ')}
      </div>`;
}

function cartaoHtml(p, i) {
  const img = p.cap
    ? `<img src="capturas/${p.slug}/card.webp" width="960" height="600" alt="" ${i < 3 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
    : '';
  return `      <li>
        <a class="projeto" href="projetos/${p.slug}/">
          <div class="janela">
            ${barraHtml(p, false)}
            <div class="tela">${img}</div>
          </div>
          <h3>${esc(p.nome)}</h3>
          <p class="sobre">${esc(p.rotulo || TIPOS[p.tipo][0])}</p>
        </a>
      </li>`;
}

const descricaoSite = 'Portfólio da Webdifusora: sites, aplicativos e sistemas para instituições, campanhas, artistas e movimentos. Veja alguns dos nossos projetos.';
const index = `${cabecaHtml({ titulo: 'Webdifusora: sites, aplicativos e sistemas', descricao: descricaoSite, raiz: '', caminho: '', imagem: lista[0]?.cap ? `capturas/${lista[0].slug}/card.webp` : null })}
<body>
${topoHtml('', '')}
<main id="conteudo">
  <section class="abertura">
    <div class="miolo">
      <div class="abertura-texto">
        <h1>${esc(config.abertura.titulo)}</h1>
        <p>${esc(config.abertura.texto)}</p>
      </div>
      ${mosaicoHtml()}
    </div>
  </section>

  <section class="secao" id="projetos" aria-labelledby="t-projetos">
    <div class="miolo">
      <h2 id="t-projetos">Veja alguns dos nossos projetos</h2>
      <p class="apoio">Abra um projeto para ver a página inicial inteira, no computador e no celular.</p>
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

// ---------- configuração da Vercel ----------
// As páginas de projeto usam caminhos relativos (../../assets), então o endereço precisa terminar em barra.
{
  const host = config.siteUrl ? new URL(config.siteUrl).host : null;
  const seguranca = [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'geolocation=(), microphone=(), camera=(), payment=()' },
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
    { key: 'Content-Security-Policy', value: "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'" },
  ];
  const vercel = {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    trailingSlash: true,
    redirects: [
      // Sem www vai para com www. O padrão /(.*) também pega "/" e os endereços terminados em barra.
      ...(host && host.startsWith('www.') ? [{ source: '/(.*)', has: [{ type: 'host', value: host.slice(4) }], destination: `${config.siteUrl}/$1`, permanent: true }] : []),
      // /projetos/ não tem página própria: leva à lista na página inicial.
      { source: '/projetos/', destination: '/#projetos', permanent: false },
    ],
    headers: [
      { source: '/(.*)', headers: seguranca },
      { source: '/assets/fontes/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/capturas/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      { source: '/assets/(site.css|site.js|logo-webdifusora.svg)', headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }] },
    ],
  };
  fs.writeFileSync(path.join(SITE, 'vercel.json'), JSON.stringify(vercel, null, 2) + '\n');
}

// ---------- uma página por projeto ----------
fs.rmSync(path.join(SITE, 'projetos'), { recursive: true, force: true });
lista.forEach((p, i) => {
  const ant = lista[(i - 1 + lista.length) % lista.length];
  const prox = lista[(i + 1) % lista.length];
  const raiz = '../../';
  const cap = p.cap || {};
  const quando = cap.data ? dataBR(cap.data) : null;
  const notaCorte = (c) => (c?.cortada ? ' O retrato mostra o começo da página. No site, ela continua mais abaixo.' : '');

  const figura = (tipo, rotulo, img, nota, preguica) => img ? `<figure class="${tipo}" id="v-${tipo}">
        <figcaption>${rotulo === 'no computador' ? 'No computador' : 'No celular'}</figcaption>
        <div class="janela">
          ${barraHtml(p, true)}
          <img src="${raiz}capturas/${p.slug}/${tipo === 'computador' ? 'desktop' : 'mobile'}.webp" width="${img.w}" height="${img.h}" alt="Página inicial de ${esc(p.nome)} ${rotulo}"${preguica ? ' loading="lazy"' : ''} decoding="async">
        </div>
        ${tipo === 'celular' ? `<p class="nota${nota ? ' sempre' : ''}">${nota || 'O retrato mostra o começo da página. No site, ela continua mais abaixo.'}</p>` : nota ? `<p class="nota sempre">${nota}</p>` : ''}
      </figure>` : '';
  const computador = figura('computador', 'no computador', cap.desktop, notaCorte(cap.desktop).trim(), false);
  const celular = figura('celular', 'no celular', cap.mobile, notaCorte(cap.mobile).trim(), false);
  // No celular, um retrato por vez: o botão escolhe qual. Na tela larga, os dois ficam lado a lado e os botões somem.
  const vistas = cap.desktop && cap.mobile ? `<div class="vistas" role="group" aria-label="Versão do site" hidden>
        <button class="vista" type="button" data-vista="celular" aria-pressed="true" aria-controls="v-celular">Celular</button>
        <button class="vista" type="button" data-vista="computador" aria-pressed="false" aria-controls="v-computador">Computador</button>
      </div>` : '';

  const ficha = [
    ['Para', esc(p.rotulo || TIPOS[p.tipo][0])],
    ['Retrato', quando ? `Página inicial em ${quando}` : 'Sem data'],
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
      ${vistas}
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
