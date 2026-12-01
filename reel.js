const select = selector => document.querySelector(selector);
const theme = document.documentElement;
select('#themeBtn').onclick = () => {
  theme.dataset.theme = theme.dataset.theme === 'dark' ? 'light' : 'dark';
};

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

function card(post, compact) {
  const article = element('article', compact ? 'card compact' : 'card');
  if (!post.url) article.append(element('span', 'eyebrow', ['Demo build', post.tag].filter(Boolean).join(' · ')));
  article.append(element('h3', 'c-name', post.title || post.author));
  if (post.note) article.append(element('p', 'c-copy', post.note));
  if (post.image) {
    const link = post.url ? sourceLink(post, '', 'media') : element('div', 'media');
    const image = element('img', '');
    image.src = post.image;
    image.alt = post.alt;
    link.append(image);
    if (post.credit) link.append(element('span', 'credit', post.credit));
    article.append(link);
  }
  if (!post.url && Number.isInteger(post.likes)) {
    const stats = element('div', 'c-stats');
    stats.append(element('span', '', 'Demo reactions'), element('span', '', post.likes + ' likes · ' + post.comments + ' comments · ' + post.reposts + ' reposts'));
    article.append(stats);
  }
  if (post.url) article.append(sourceLink(post, 'View original post ↗', 'source'));
  return article;
}

function showReel(posts) {
  const status = select('#reelStatus');
  if (!posts.length) {
    status.textContent = 'No posts in the reel yet.';
    return;
  }
  status.hidden = true;
  select('[data-reel-links]').hidden = false;
  select('.deck-col').hidden = false;
  const deck = select('#deck');
  const cards = posts.map(post => card(post, true));
  deck.replaceChildren(...cards);
  const measure = () => deck.style.setProperty('--deck-h', Math.max(...cards.map(c => c.offsetHeight)) + 'px');
  const sizes = new ResizeObserver(measure);
  cards.forEach(c => sizes.observe(c));
  measure();

  const stage = select('#stage');
  const segments = posts.map(() => {
    const bar = element('b', '');
    const segment = element('span', '');
    segment.append(bar);
    select('#segs').append(segment);
    return bar;
  });
  select('.story').hidden = posts.length === 1;
  stage.style.height = 'calc(100svh - var(--header) + ' + (posts.length - 1) * 44 + 'svh)';
  function deal() {
    const travel = stage.offsetHeight - select('.stage__pin').offsetHeight;
    const progress = travel > 0 ? Math.min(1, Math.max(0, (select('.header').offsetHeight - stage.getBoundingClientRect().top) / travel)) : 0;
    const position = progress * (posts.length - 1);
    const active = Math.round(position);
    cards.forEach((c, i) => {
      const depth = i - position;
      const back = Math.min(3, Math.max(0, depth));
      const exit = Math.min(1, Math.max(0, -depth));
      const sideways = innerWidth <= 860;
      c.style.transform = 'translate(' + (sideways ? exit * 115 : 0) + '%, calc(' + back * 16 + 'px - ' + (sideways ? 0 : exit * 110) + '%)) scale(' + (1 - back * 0.045) + ')';
      c.style.opacity = depth > 3 ? 0 : 1 - exit;
      c.style.zIndex = cards.length - i;
      c.inert = i !== active;
      c.setAttribute('aria-hidden', String(c.inert));
      segments[i].style.transform = 'scaleX(' + Number(i <= active) + ')';
    });
    select('#now').textContent = posts[active].title || posts[active].author;
  }
  deal();
  addEventListener('scroll', deal, { passive: true });
  addEventListener('resize', deal);

  const drawer = select('#all');
  const search = select('#q');
  let opener;
  function renderList() {
    const query = search.value.trim().toLowerCase();
    const matches = posts.filter(p => [p.title, p.tag, p.author, p.note, p.url].join(' ').toLowerCase().includes(query));
    select('#grid').replaceChildren(...matches.map(p => card(p, false)));
    if (!matches.length) select('#grid').textContent = 'No matching posts.';
    select('#allCount').textContent = '· ' + matches.length;
  }
  search.oninput = renderList;
  document.querySelectorAll('[data-open-all]').forEach(button => {
    button.hidden = false;
    button.onclick = () => {
      opener = button;
      search.value = '';
      renderList();
      drawer.classList.add('open');
      document.documentElement.style.overflow = 'hidden';
      select('[data-close-all]').focus();
    };
  });
  function close() {
    drawer.classList.remove('open');
    document.documentElement.style.overflow = '';
    opener.focus();
  }
  select('[data-close-all]').onclick = close;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.classList.contains('open')) close(); });
}

async function load() {
  const response = await fetch('data/posts.json');
  if (!response.ok) throw new Error('Reel unavailable');
  const posts = (await response.json()).map(readPost);
  if (new Set(posts.map(p => p.id)).size !== posts.length) throw new Error('Duplicate status ID');
  if (posts.length) {
    showReel(posts);
    return;
  }
  const demo = await fetch('data/demo.json');
  if (!demo.ok) throw new Error('Demo unavailable');
  const examples = await demo.json();
  select('.copy .eyebrow').textContent = 'Demo reel';
  select('.copy .sub').textContent = 'Browse ten example builds from the Frontr prototype.';
  select('.va-text small').textContent = 'Example builds';
  showReel(examples);
}
load().catch(() => { select('#reelStatus').textContent = 'The reel could not be loaded. Refresh to try again.'; });
