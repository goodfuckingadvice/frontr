const select = selector => document.querySelector(selector);
select('.watch-next').onclick = () => {
  const track = select('.watch-track');
  const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
  track.scrollTo({ left: end ? 0 : track.scrollLeft + track.clientWidth * 0.8 });
};

function readPost(entry) {
  const match = /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:([a-z0-9_]{1,15})|i\/web)\/status\/(\d+)\/?(?:[?#].*)?$/i.exec(entry.url);
  if (!match) throw new Error('Expected an X post URL');
  const [, handle, id] = match;
  const author = entry.author || (handle && handle !== 'i' ? '@' + handle : 'X post');
  if (entry.image && (!/^media\/[\w-]+\.(?:png|jpe?g|webp)$/i.test(entry.image) || !entry.alt?.trim())) {
    throw new Error('Expected a local image and description');
  }
  return { ...entry, id, author, url: 'https://x.com/' + (handle || 'i/web') + '/status/' + id };
}

function element(tag, style, text) {
  const node = document.createElement(tag);
  node.className = style;
  if (text) node.textContent = text;
  return node;
}

function sourceLink(post, text, style) {
  const link = element('a', style, text);
  link.href = post.url;
  link.target = '_blank';
  link.rel = 'noopener';
  return link;
}

function projectLink(post) {
  if (post.project && /^https:\/\/tsubuyaki\.art\/sketch\.html\?id=\d+$/.test(post.project)) return post.project;
  return post.url;
}

function card(post, index) {
  const article = element('article', '');
  const target = projectLink(post);
  const visual = target ? sourceLink({url: target}, '', 'visual') : element('div', 'visual');
  if (post.image) {
    const img = element('img', '');
    img.src = post.image;
    img.loading = index < 4 ? 'eager' : 'lazy';
    img.alt = post.alt;
    visual.append(img);
  } else {
    visual.append(element('b', '', post.author || post.title));
  }
  if (target) visual.setAttribute('aria-label', 'Open ' + (post.title || post.author));
  visual.append(element('span', 'price', post.price || 'Price unlisted'));
  const heading = element('h3', '');
  heading.append(target ? sourceLink({url: target}, post.title || post.author, '') : document.createTextNode(post.title));
  article.append(visual, heading);
  const meta = element('p', 'meta');
  if (post.url) meta.append(sourceLink(post, post.author + ' ↗', ''), ' · ' + (post.category || post.tag || 'Field notes'));
  else meta.textContent = 'Demo build · ' + post.tag;
  article.append(meta);
  if (post.note) article.append(element('p', 'note', post.note));
  if (post.credit) article.append(element('p', 'credit', post.credit));
  if (!post.url && Number.isInteger(post.likes)) article.append(element('p', 'meta', 'Demo reactions · ' + post.likes + ' likes · ' + post.comments + ' comments · ' + post.reposts + ' reposts'));
  return article;
}

async function manifest(name) {
  const response = await fetch('data/' + name + '.json');
  if (!response.ok) throw new Error('Collection unavailable');
  return response.json();
}

async function load() {
  const [manual, collection, demos] = await Promise.all(['posts', 'collection', 'demo'].map(manifest));
  const posts = [];
  const seen = new Set();
  for (const entry of [...manual, ...collection]) {
    const post = readPost(entry);
    if (!seen.has(post.id)) posts.push(post);
    seen.add(post.id);
  }
  const wall = select('#wall');
  for (const post of posts.filter(p => p.image).slice(0, 50)) {
    const img = element('img', '');
    img.alt = '';
    img.src = post.image;
    wall.append(img);
  }
  const originals = 'Originals';
  const all = 'All picks';
  let category = all;
  const labels = [...new Set([all, ...posts.map(p => p.category || p.tag || 'Field notes'), originals])];
  const search = select('#q');
  function render() {
    const query = search.value.trim().toLowerCase();
    const pool = category === originals ? demos : posts;
    const matches = pool.filter(p =>
      (category === originals || category === all || (p.category || p.tag || 'Field notes') === category)
      && [p.title, p.author, p.note, p.tag, p.url, p.category].join(' ').toLowerCase().includes(query));
    select('#grid').replaceChildren(...matches.map(card));
    select('#count').textContent = matches.length + (matches.length === 1 ? ' pick' : ' picks');
    select('#status').textContent = matches.length ? '' : 'No matching projects.';
    for (const b of select('#filters').children) b.setAttribute('aria-pressed', String(b.textContent === category));
  }
  for (const label of labels) {
    const b = element('button', '', label);
    b.onclick = () => { category = label; render(); };
    select('#filters').append(b);
  }
  search.oninput = render;
  render();
}
load().catch(() => { select('#status').textContent = 'The collection could not be loaded. Refresh to try again.'; });
