import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const previewPath = process.argv[2];
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), 'utf8').replace(/^\uFEFF/, '');
const files = (...parts) => fs.readdirSync(path.join(root, ...parts), { withFileTypes: true });
const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' });
const embeddedImages = new Map();

function imageFile(folder, stem) {
  const matches = files(...folder).filter(entry => entry.isFile() &&
    entry.name.slice(0, entry.name.lastIndexOf('.')).toLowerCase() === stem.toLowerCase() &&
    /\.(png|jpe?g|webp)$/i.test(entry.name));
  if (matches.length > 1) throw Error(folder.join('/') + ': imagens duplicadas para ' + stem);
  if (!matches.length) return undefined;
  const source = [...folder, matches[0].name];
  return { source, url: 'midia/' + source.map(encodeURIComponent).join('/') };
}

function imageUrl(image, prefix) {
  if (!previewPath) return prefix + image.url;
  if (!embeddedImages.has(image.url)) {
    const extension = path.extname(image.source.at(-1)).slice(1).toLowerCase().replace(/^jpg$/, 'jpeg');
    embeddedImages.set(image.url, 'data:image/' + extension + ';base64,' +
      fs.readFileSync(path.join(root, ...image.source)).toString('base64'));
  }
  return embeddedImages.get(image.url);
}

const topics = new Map();
for (const entry of files('topicos').filter(item => item.isDirectory())) {
  const folder = ['topicos', entry.name];
  const name = read(...folder, 'nome.txt').trim();
  const icon = imageFile(folder, 'capa');
  const key = normalize(name);
  if (!name || name.includes('\n') || !icon || topics.has(key)) {
    throw Error(folder.join('/') + ': informe um nome único e uma imagem capa.');
  }
  topics.set(key, { slug: entry.name, name, icon });
}

const articles = files('materias').filter(entry => entry.isDirectory()).map(entry => {
  const folder = ['materias', entry.name];
  const [title, topicName, date, ...content] = read(...folder, 'materia.txt')
    .replace(/\r\n?/g, '\n').split('\n');
  const topic = topics.get(normalize(topicName?.trim() ?? ''));
  const dateParts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date?.trim() ?? '');
  const iso = dateParts && [dateParts[3], dateParts[2], dateParts[1]].join('-');
  const timestamp = iso && Date.parse(iso + 'T12:00:00Z');
  const blocks = content.join('\n').trim().split(/\n\s*\n/).filter(Boolean);
  if (!title?.trim() || !topic || !timestamp || new Date(timestamp).toISOString().slice(0, 10) !== iso || !blocks.length) {
    throw Error(folder.join('/') + ': confira o título, tópico cadastrado, data DD/MM/AAAA e conteúdo.');
  }
  const lead = !/^(#|[-] |\[imagem\d+)/i.test(blocks[0]) ? blocks.shift() : '';
  return { slug: entry.name, title: title.trim(), topic, timestamp, iso,
    cover: imageFile(folder, 'card'), lead, blocks, folder };
}).sort((a, b) => b.timestamp - a.timestamp || a.slug.localeCompare(b.slug));

if (!articles.length) throw Error('Adicione pelo menos uma matéria.');
const featured = articles.find(article => article.cover) ?? articles[0];

function inline(value) {
  const tokens = /\[([^\]\n]+)\]\((https?:\/\/[^\s()]+)\)|\*\*([^*\n]+)\*\*/gi;
  let result = '', offset = 0;
  for (const match of value.matchAll(tokens)) {
    result += escape(value.slice(offset, match.index));
    result += match[1] ? '<a href="' + escape(match[2]) + '">' + escape(match[1]) + '</a>' :
      '<strong>' + escape(match[3]) + '</strong>';
    offset = match.index + match[0].length;
  }
  return result + escape(value.slice(offset));
}

function body(article, prefix) {
  const rendered = [];
  let pending = [], mode;
  function flush() {
    if (!pending.length) return;
    rendered.push(mode === 'list' ? '<ul>' + pending.map(line => '<li>' + inline(line) + '</li>').join('') + '</ul>' :
      '<p>' + inline(pending.join(' ')) + '</p>');
    pending = [];
  }
  for (const block of article.blocks) {
    for (const sourceLine of block.split('\n')) {
      const line = sourceLine.trim();
      const marker = /^\[(imagem\d+)(?:\|([^\]]+))?\]$/i.exec(line) ?? /^(imagem\d+)$/i.exec(line);
      if (marker) {
        flush();
        const image = imageFile(article.folder, marker[1]);
        if (!image) throw Error(article.folder.join('/') + ': arquivo ausente para ' + marker[1]);
        const alt = marker[2]?.trim() ?? 'Ilustração da matéria ' + article.title;
        rendered.push('<figure><img src="' + imageUrl(image, prefix) + '" alt="' + escape(alt) +
          '" loading="lazy">' + (marker[2] ? '<figcaption>' + escape(alt) + '</figcaption>' : '') + '</figure>');
      } else if (line.startsWith('## ')) {
        flush();
        rendered.push('<h2>' + inline(line.slice(3)) + '</h2>');
      } else {
        const nextMode = line.startsWith('- ') ? 'list' : 'paragraph';
        if (mode !== nextMode) flush();
        mode = nextMode;
        pending.push(mode === 'list' ? line.slice(2) : line);
      }
    }
    flush();
  }
  return rendered.join('\n');
}

const home = prefix => previewPath ? '#inicio' : prefix + 'index.html';
const anchor = (prefix, id) => previewPath ? '#inicio/' + id : home(prefix) + '#' + id;
const articleUrl = (article, prefix) => previewPath ? '#materia/' + encodeURIComponent(article.slug) :
  prefix + 'materias/' + encodeURIComponent(article.slug) + '/index.html';
const topicUrl = (topic, prefix) => previewPath ? '#topico/' + encodeURIComponent(topic.slug) :
  prefix + 'topicos/' + encodeURIComponent(topic.slug) + '/index.html';
const dateTag = article => '<time datetime="' + article.iso + '">' + dateFormat.format(article.timestamp) + '</time>';
function brand(prefix) {
  const logoName = 'logo-escritorio(5).png';
  const logo = { source: ['assets', logoName], url: 'assets/' + encodeURIComponent(logoName) };
  const content = fs.existsSync(path.join(root, ...logo.source)) ?
    '<img src="' + imageUrl(logo, prefix) + '" alt="MV Contadores">' :
    '<span class="brand-mark" aria-hidden="true">MV</span><span class="brand-name">Contadores</span>';
  return '<a class="brand" href="' + home(prefix) + '" aria-label="MV Contadores, início">' + content + '</a>';
}
function header(prefix) {
  return '<header class="site-head"><div class="wrap head-inner">' + brand(prefix) +
    '<nav aria-label="Navegação principal"><a href="' + home(prefix) + '">Início</a><a href="' + anchor(prefix,'topicos') +
    '">Tópicos</a><a href="#contato">Contato</a></nav></div></header>';
}
const footer = '<footer class="site-foot" id="contato"><div class="wrap foot-inner"><div><strong>MV Contadores</strong><small>Blog do escritório</small></div><address>Av. Gentil Bitencourt, 1096, salas 06 e 07<br>Nazaré, Belém – PA · CEP 66035-115 · Brasil<br><a href="tel:+559132491682">(91) 3249-1682</a> · <a href="mailto:atendimento@mvcontadores.com.br">atendimento@mvcontadores.com.br</a></address></div></footer>';
function artwork(article, prefix, feature = false) {
  if (article.cover) return '<img class="' + (feature ? '' : 'card-cover') + '" src="' +
    imageUrl(article.cover, prefix) + '" alt="">';
  return '<div class="card-icon"><img src="' + imageUrl(article.topic.icon, prefix) + '" alt=""></div>';
}
function card(article, prefix) {
  const searchText = normalize([article.title, article.topic.name, article.lead, ...article.blocks].join(' '));
  return '<article class="card" data-search="' + escape(searchText) + '">' + artwork(article, prefix) +
    '<div class="card-copy"><div class="meta"><a href="' + topicUrl(article.topic,prefix) + '">' + escape(article.topic.name) +
    '</a> · ' + dateTag(article) + '</div><h3><a href="' + articleUrl(article,prefix) + '">' + escape(article.title) +
    '</a></h3><p>' + inline(article.lead) + '</p></div></article>';
}
function homePage(prefix) {
  return '<div class="wrap"><section class="intro"><div><p class="overline">Blog da MV Contadores</p>' +
    '<h1>Contabilidade na prática</h1><p>Atualizações fiscais e orientações para o dia a dia da sua empresa.</p></div>' +
    '<div class="search" role="search"><label for="busca">Buscar no blog</label><input type="search" id="busca" placeholder="Ex.: IBS, CBS, NF-e" aria-controls="lista-materias"></div></section>' +
    '<nav class="topic-strip" id="topicos" aria-label="Tópicos">' + [...topics.values()].map(topic =>
      '<a class="topic-pill" href="' + topicUrl(topic,prefix) + '"><img src="' + imageUrl(topic.icon,prefix) + '" alt="">' + escape(topic.name) + '</a>').join('') +
    '</nav><section class="feature" aria-label="Matéria em destaque"><div class="feature-copy"><span class="badge">Em destaque</span>' +
    '<h2><a href="' + articleUrl(featured,prefix) + '">' + escape(featured.title) + '</a></h2><p>' + inline(featured.lead) +
    '</p><a class="button" href="' + articleUrl(featured,prefix) + '">Ler matéria</a></div><div class="feature-image">' +
    artwork(featured,prefix,true) + '</div></section><section class="section" aria-labelledby="recentes"><div class="section-top"><h2 id="recentes">Últimas publicações</h2>' +
    '<span class="count" id="contagem" aria-live="polite">' + articles.length + (articles.length === 1 ? ' matéria' : ' matérias') +
    '</span></div><div class="cards" id="lista-materias">' + articles.map(article => card(article,prefix)).join('') +
    '</div><p id="sem-resultados" hidden>Nenhuma matéria encontrada. Tente outro termo.</p></section></div>';
}
function articlePage(article, prefix) {
  const related = articles.find(next => next !== article);
  return '<article class="article-wrap"><nav class="breadcrumb" aria-label="Localização"><a href="' + home(prefix) +
    '">Início</a> / <a href="' + topicUrl(article.topic,prefix) + '">' + escape(article.topic.name) +
    '</a></nav><header><p class="overline">' + escape(article.topic.name) + '</p><h1>' + escape(article.title) +
    '</h1><div class="meta">MV Contadores · ' + dateTag(article) + '</div>' +
    (article.lead ? '<p class="lead">' + inline(article.lead) + '</p>' : '') +
    '</header><div class="article-body">' + body(article,prefix) + '</div>' +
    (related ? '<p><strong>Leia também</strong><br><a href="' + articleUrl(related,prefix) + '">' + escape(related.title) + '</a></p>' : '') + '</article>';
}
function topicPage(topic, prefix) {
  const selection = articles.filter(article => article.topic === topic);
  return '<div class="wrap"><div class="topic-title"><img src="' + imageUrl(topic.icon,prefix) + '" alt=""><h1>' +
    escape(topic.name) + '</h1></div><section class="section" aria-label="Matérias do tópico">' +
    (selection.length ? '<div class="cards">' + selection.map(article => card(article,prefix)).join('') + '</div>' :
      '<p>Ainda não há matérias neste tópico.</p>') + '</section></div>';
}
const interaction = read('interacao.js');
function page(title, content, prefix = '') {
  return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    escape(title) + '</title>' + (previewPath ? '<style>' + read('assets','site.css') + '</style>' :
      '<link rel="stylesheet" href="' + prefix + 'assets/site.css">') + '</head><body>' + header(prefix) +
    '<main id="conteudo">' + content + '</main>' + footer + '<script>' + interaction + '</script></body></html>';
}
function write(destination, content) {
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, content);
}

if (previewPath) {
  const section = (key, content) => '<div data-page="' + escape(key) + '"' + (key === 'inicio' ? '' : ' hidden') + '>' + content + '</div>';
  const content = section('inicio',homePage('')) +
    articles.map(article => section('materia/' + article.slug,articlePage(article,''))).join('') +
    [...topics.values()].map(topic => section('topico/' + topic.slug,topicPage(topic,''))).join('');
  write(path.resolve(previewPath),page('Blog da MV Contadores',content));
} else {
  const staged = new Map([['index.html', page('Blog da MV Contadores',homePage(''))]]);
  for (const article of articles) staged.set('materias/' + article.slug + '/index.html',
    page(article.title + ' | MV Contadores',articlePage(article,'../../'),'../../'));
  for (const topic of topics.values()) staged.set('topicos/' + topic.slug + '/index.html',
    page(topic.name + ' | MV Contadores',topicPage(topic,'../../'),'../../'));
  fs.rmSync(dist, { recursive: true, force: true });
  fs.cpSync(path.join(root,'assets'),path.join(dist,'assets'),{ recursive: true });
  for (const [target, content] of staged) write(path.join(dist,target),content);
  for (const folder of [...articles.map(article => article.folder), ...[...topics.values()].map(topic => ['topicos',topic.slug])]) {
    for (const entry of files(...folder).filter(item => item.isFile() && /\.(png|jpe?g|webp)$/i.test(item.name))) {
      const target = path.join(dist,'midia',...folder,entry.name);
      fs.mkdirSync(path.dirname(target),{ recursive:true });
      fs.copyFileSync(path.join(root,...folder,entry.name),target);
    }
  }
  write(path.join(dist,'.nojekyll'),'');
}
console.log(articles.length + ' matérias e ' + topics.size + ' tópicos gerados.');
