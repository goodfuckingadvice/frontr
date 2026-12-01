(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;

  const ICON = {
    x: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    ext: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/></svg>',
    like: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>',
    comment: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    repost: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
    send: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    yt: '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23 7s-.2-1.6-.9-2.3c-.9-.9-1.9-.9-2.3-1C16.6 3.5 12 3.5 12 3.5s-4.6 0-7.8.2c-.4.1-1.4.1-2.3 1C1.2 5.4 1 7 1 7S.8 8.9.8 10.8v1.8C.8 14.5 1 16.4 1 16.4s.2 1.6.9 2.3c.9.9 2 .9 2.5 1 1.8.2 7.6.2 7.6.2s4.6 0 7.8-.2c.4-.1 1.4-.1 2.3-1 .7-.7.9-2.3.9-2.3s.2-1.9.2-3.8v-1.8C23.2 8.9 23 7 23 7zM9.7 14.8V8.6l6.2 3.1-6.2 3.1z"/></svg>',
    gh: '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z"/></svg>',
  };

  /* ── Theme toggle ── */
  document.getElementById('themeBtn').addEventListener('click', () => {
    const h = document.documentElement;
    h.dataset.theme = h.dataset.theme === 'dark' ? 'light' : 'dark';
  });

  /* ── People to watch marquee ── */
  const PEOPLE = [
    { ini: 'FS', name: 'Fireship', on: 'yt', count: '3.9M', label: 'subscribers', url: 'https://youtube.com/@Fireship' },
    { ini: 'CT', name: 'Chris Tarasovs', on: 'yt', count: '2.1K', label: 'subscribers', member: true, url: 'https://youtube.com/@christarasovs' },
    { ini: 'TH', name: 'Theo', on: 'yt', count: '480K', label: 'subscribers', url: 'https://youtube.com/@t3dotgg' },
    { ini: 'CH', name: 'Charlie', on: 'gh', count: '1.3K', label: 'followers', member: true, url: 'https://github.com/charlie' },
    { ini: 'JX', name: 'Juxtopposed', on: 'yt', count: '410K', label: 'subscribers', url: 'https://youtube.com/@juxtopposed' },
    { ini: 'SW', name: 'Simon Willison', on: 'gh', count: '9.8K', label: 'followers', url: 'https://github.com/simonw' },
    { ini: 'SJ', name: 'Sajid', on: 'yt', count: '94K', label: 'subscribers', url: 'https://youtube.com/@whosajid' },
    { ini: 'EK', name: 'Emil Kowalski', on: 'x', count: '84K', label: 'followers', url: 'https://x.com/emilkowalski_' },
    { ini: 'MP', name: 'Matt Pocock', on: 'yt', count: '165K', label: 'subscribers', url: 'https://youtube.com/@mattpocockuk' },
    { ini: 'RF', name: 'Rauno Freiberg', on: 'x', count: '62K', label: 'followers', url: 'https://x.com/rauno' },
  ];
  const PLAT_ICON = { yt: ICON.yt, gh: ICON.gh, x: ICON.x };
  const chip = (m, dup) => `<a class="chip" href="${esc(m.url)}" target="_blank" rel="noopener"${dup ? ' tabindex="-1" aria-hidden="true"' : ''}>
      <span class="ava">${esc(m.ini)}${m.member ? '<i title="Community member"></i>' : ''}</span>
      <span><span class="chip-name">${esc(m.name)}</span><span class="chip-meta">${PLAT_ICON[m.on] || ''}<b>${esc(m.count)}</b> ${esc(m.label)}</span></span>
    </a>`;
  document.getElementById('watchList').innerHTML = PEOPLE.map((m) => chip(m, false)).join('') + PEOPLE.map((m) => chip(m, true)).join('');

  /* ── Hero 10-card X reel ── */
  const REEL_META = [
    { ini: 'EK', name: 'Emil Kowalski', role: 'Design engineer', handle: 'emilkowalski_', by: 'Chris Tarasovs', byIni: 'CT', circle: 'Design Engineers', tested: true },
    { ini: 'MC', name: 'Mina Cho', role: 'Embedded systems', handle: 'minacho_hw', by: 'Charlie', byIni: 'CH', circle: 'Hardware Club', tested: true },
    { ini: 'PL', name: 'Pieter Levels', role: 'Indie maker', handle: 'levelsio', by: 'Sarah K', byIni: 'SK', circle: 'Indie Shippers', tested: false },
    { ini: 'RF', name: 'Rauno Freiberg', role: 'Staff design engineer', handle: 'rauno', by: 'Sharon', byIni: 'SH', circle: 'AI Psychosis', tested: false },
    { ini: 'AL', name: 'Ana Lindqvist', role: 'ML engineer', handle: 'analindqvist', by: 'Alex Chen', byIni: 'AC', circle: 'AI Psychosis', tested: true },
    { ini: 'DK', name: 'Devon Kim', role: 'Product builder', handle: 'devonkim', by: 'Maya Lin', byIni: 'ML', circle: 'AI Psychosis', tested: false },
    { ini: 'SW', name: 'Simon Willison', role: 'Creator of Datasette', handle: 'simonw', by: 'Chris Tarasovs', byIni: 'CT', circle: 'AI Psychosis', tested: true },
    { ini: 'SK', name: 'Shu Uesugi', role: 'Frontend engineer', handle: 'shuding_', by: 'Tom Ross', byIni: 'TR', circle: 'Design Engineers', tested: false },
    { ini: 'TN', name: 'Toby Nagle', role: 'Systems engineer', handle: 'tobynagle', by: 'Alex Chen', byIni: 'AC', circle: 'Systems', tested: true },
    { ini: 'HK', name: 'Hana Kimura', role: 'Hardware hacker', handle: 'hanakimura', by: 'Maya Lin', byIni: 'ML', circle: 'Hardware Club', tested: false },
  ];

  const CURATORS = [
    { by: 'Chris Tarasovs', byIni: 'CT', circle: 'Design Engineers' },
    { by: 'Charlie', byIni: 'CH', circle: 'Systems' },
    { by: 'Sharon', byIni: 'SH', circle: 'AI Psychosis' },
    { by: 'Sarah K', byIni: 'SK', circle: 'Indie Shippers' },
    { by: 'Alex Chen', byIni: 'AC', circle: 'AI Psychosis' },
    { by: 'Maya Lin', byIni: 'ML', circle: 'Hardware Club' },
    { by: 'Tom Ross', byIni: 'TR', circle: 'Design Engineers' },
  ];

  function renderXCard({
    ini, name, sub, copy, image, alt, tag, credit,
    postUrl, projectUrl, detailIdx,
    likes, comments, reposts, by, byIni, circle, tested,
    compact = false, lazy = false,
  }) {
    const mediaInner = `<img src="${esc(image)}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''} />
        ${tag ? `<span class="tag">${esc(tag)}</span>` : ''}
        ${credit ? `<span class="credit">${esc(credit)}</span>` : ''}`;
    const mediaEl = detailIdx != null
      ? `<div class="media" data-hero-detail="${detailIdx}" tabindex="0" role="button" aria-label="Inspect ${esc(alt)}">${mediaInner}</div>`
      : `<a class="media" href="${esc(postUrl)}" target="_blank" rel="noopener" aria-label="${esc(alt)}">${mediaInner}</a>`;

    return `<article class="card${compact ? ' compact' : ''}">
      <div class="c-head">
        <a class="c-author" href="${esc(postUrl)}" target="_blank" rel="noopener">
          <span class="ava">${esc(ini)}</span>
          <span><span class="c-name">${esc(name)}</span><span class="c-sub">${esc(sub)}</span></span>
        </a>
        <div class="c-icons">
          ${projectUrl ? `<a class="icon-btn" href="${esc(projectUrl)}" target="_blank" rel="noopener" aria-label="Try project">${ICON.ext}</a>` : ''}
          <a class="icon-btn" href="${esc(postUrl)}" target="_blank" rel="noopener" aria-label="View ${esc(name)} on X">${ICON.x}</a>
        </div>
      </div>
      <p class="c-copy">${esc(copy)}</p>
      ${mediaEl}
      <div class="c-stats">
        <div class="rx">
          <span class="rx-dots" aria-hidden="true"><i></i><i></i><i></i></span>
          <span>${esc(by)} and <span class="n" data-n="${likes}">${likes.toLocaleString('en-GB')}</span> others</span>
        </div>
        <span><span class="n" data-n="${comments}">${comments}</span> comments · <span class="n" data-n="${reposts}">${reposts}</span> reposts</span>
      </div>
      <div class="c-actions">
        <a class="act" href="${esc(postUrl)}" target="_blank" rel="noopener">${ICON.like}<span>Like</span></a>
        <a class="act" href="${esc(postUrl)}" target="_blank" rel="noopener">${ICON.comment}<span>Comment</span></a>
        <a class="act" href="${esc(postUrl)}" target="_blank" rel="noopener">${ICON.repost}<span>Repost</span></a>
        <a class="act" href="${esc(postUrl)}" target="_blank" rel="noopener">${ICON.send}<span>Send</span></a>
      </div>
      <div class="c-activity">
        <a class="promoter" href="${esc(postUrl)}" target="_blank" rel="noopener"><span class="ava">${esc(byIni)}</span><span><strong>${esc(by)}</strong> spotted this · ${esc(circle)}</span></a>
        ${tested ? `<span class="tested">Community tested</span>` : ''}
      </div>
    </article>`;
  }

  function heroCard(d, idx) {
    const m = REEL_META[idx % REEL_META.length];
    return renderXCard({
      ini: m.ini,
      name: m.name,
      sub: `${m.role} · @${m.handle}`,
      copy: `${d.title}. ${d.note}`,
      image: d.image,
      alt: d.alt || d.title,
      tag: d.tag,
      credit: d.credit,
      postUrl: `https://x.com/${m.handle}`,
      detailIdx: idx,
      likes: Number(d.likes || 400),
      comments: Number(d.comments || 24),
      reposts: Number(d.reposts || 65),
      by: m.by,
      byIni: m.byIni,
      circle: m.circle,
      tested: m.tested,
      compact: true,
    });
  }

  const GLYPH = {
    heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-10-9.4C.4 8.3 2.3 4.5 6 4.5c2.1 0 3.5 1.2 4.3 2.4h3.4c.8-1.2 2.2-2.4 4.3-2.4 3.7 0 5.6 3.8 4 7.1C19.5 16.4 12 21 12 21z"/></svg>',
    repost: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
    comment: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  };
  const countUp = (el, to, ms) => {
    const t0 = performance.now();
    const tick = (t) => { const k = easeOutCubic(clamp((t - t0) / ms)); el.textContent = Math.round(to * k).toLocaleString('en-GB'); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  const celebrate = (el, likes) => {
    el.querySelectorAll('.n').forEach((n) => countUp(n, +n.dataset.n, 900));
    if (reduced) return;
    el.querySelectorAll('.pop, .plus').forEach((x) => x.remove());
    const cr = el.getBoundingClientRect();
    const r = el.querySelector('.rx')?.getBoundingClientRect();
    const from = r ? { x: r.left - cr.left + 10, y: r.top - cr.top + r.height / 2 } : { x: 30, y: cr.height - 90 };
    const total = Math.round(lerp(12, 24, clamp((likes - 350) / 600)));
    for (let i = 0; i < total; i++) {
      const g = i % 5 === 3 ? 'repost' : i % 5 === 4 ? 'comment' : 'heart';
      const b = document.createElement('span');
      b.className = 'pop';
      b.innerHTML = GLYPH[g];
      const ang = -Math.PI / 2 + (Math.random() - 0.35) * 1.5;
      const dist = 90 + Math.random() * 170;
      b.style.cssText = `--x0:${from.x + (Math.random() - 0.5) * 30}px;--y0:${from.y}px;--dx:${Math.cos(ang) * dist}px;--dy:${Math.sin(ang) * dist}px;--r:${(Math.random() - 0.5) * 70}deg;--s:${10 + Math.random() * 12}px;--d:${i * 0.03}s;--t:${1.1 + Math.random() * 0.6}s;color:${g === 'heart' && i % 3 ? 'var(--accent)' : 'var(--ink)'}`;
      el.appendChild(b);
      b.addEventListener('animationend', () => b.remove(), { once: true });
    }
    const plus = document.createElement('span');
    plus.className = 'plus';
    plus.textContent = `+${likes.toLocaleString('en-GB')} likes`;
    plus.style.cssText = `--x0:${from.x + 70}px;--y0:${from.y - 14}px`;
    el.appendChild(plus);
    plus.addEventListener('animationend', () => plus.remove(), { once: true });
    const like = el.querySelector('.act');
    like?.classList.remove('hit'); void like?.offsetWidth; like?.classList.add('hit');
  };

  /* ── 3D WebGL Statue Hero (subdivided relief mesh + 3D jaw/round-mouth rig) ── */
  const MOUTH_UV = [0.586, 0.486];

  function createHeroGL(canvas, bgEl, imgEl) {
    if (reduced) return null;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'high-performance' });
    if (!gl) return null;

    const vsSrc = `
      precision mediump float;
      attribute vec2 a_uv;
      attribute float a_depth;
      varying vec2 v_uv;
      varying float v_depth;
      varying float v_jaw;
      uniform vec2 u_imgSize;
      uniform vec2 u_mouth;
      uniform vec2 u_mouthScreen;
      uniform float u_zoom;
      uniform float u_mouthOpen;
      uniform vec2 u_tilt;
      uniform float u_aspect;
      uniform float u_imgAspect;

      void main() {
        v_uv = a_uv;
        v_depth = a_depth;

        // 3D jaw hinge: lower beard/chin swings down & slightly forward when mouth opens
        vec2 jd = (a_uv - vec2(u_mouth.x, u_mouth.y + 0.02)) * vec2(u_imgAspect, 1.0);
        float belowMouth = smoothstep(-0.015, 0.055, a_uv.y - u_mouth.y);
        float jawRadial = smoothstep(0.24, 0.04, length(jd));
        float jawWeight = belowMouth * jawRadial;
        v_jaw = jawWeight;

        // Cup & straw hand gently lowers slightly as mouth opens
        float handWeight = smoothstep(0.58, 0.42, a_uv.x) * smoothstep(0.42, 0.56, a_uv.y) * smoothstep(0.28, 0.08, length(a_uv - vec2(0.50, 0.64)));

        // Round mouth recess in 3D Z-depth
        vec2 md = (a_uv - u_mouth) * vec2(u_imgAspect, 1.0);
        float mr = length(md);
        float openR = 0.008 + u_mouthOpen * 0.044;
        float cavity = smoothstep(openR * 1.35, 0.0, mr) * clamp(u_mouthOpen * 1.2, 0.0, 1.0);

        vec2 uvDeformed = a_uv;
        uvDeformed.y += jawWeight * u_mouthOpen * 0.032 + handWeight * u_mouthOpen * 0.014;

        // 3D relief Z + jaw forward tilt + recessed mouth cavity
        float z = a_depth * 0.14 + jawWeight * u_mouthOpen * 0.025 - cavity * 0.16;

        // Map image UV to screen space centered at u_mouthScreen, then apply 3D perspective tilt
        vec2 screenPos = u_mouthScreen + (uvDeformed - u_mouth) * (u_imgSize * u_zoom);
        vec2 ndc = vec2(screenPos.x * 2.0 - 1.0, 1.0 - screenPos.y * 2.0);

        // Subtle 3D rotation around the bust center
        float rx = u_tilt.y * 0.14;
        float ry = u_tilt.x * 0.18;
        float cx = cos(rx), sx = sin(rx);
        float cy = cos(ry), sy = sin(ry);

        vec3 p = vec3(ndc.x * u_aspect, ndc.y, z);
        vec3 pivot = vec3((u_mouthScreen.x * 2.0 - 1.0) * u_aspect, 1.0 - u_mouthScreen.y * 2.0, 0.06);
        p -= pivot;
        // Rotate Y then X
        float px1 = p.x * cy + p.z * sy;
        float pz1 = -p.x * sy + p.z * cy;
        float py2 = p.y * cx - pz1 * sx;
        float pz2 = p.y * sx + pz1 * cx;
        p = vec3(px1, py2, pz2) + pivot;

        float persp = 1.0 / (1.0 - p.z * 0.55);
        gl_Position = vec4((p.x / u_aspect) * persp, p.y * persp, clamp(-p.z * 0.5, -0.9, 0.9), 1.0);
      }`;

    const fsSrc = `
      precision mediump float;
      varying vec2 v_uv;
      varying float v_depth;
      varying float v_jaw;
      uniform sampler2D u_tex;
      uniform vec2 u_mouth;
      uniform float u_mouthOpen;
      uniform float u_pulse;
      uniform vec3 u_ground;
      uniform float u_isLight;
      uniform float u_imgAspect;

      void main() {
        // Aspect-corrected circular distance for a natural round O-mouth
        vec2 md = (v_uv - u_mouth) * vec2(u_imgAspect, 1.0);
        float mr = length(md);
        float openR = 0.006 + u_mouthOpen * 0.044;

        // Radial push around the round perimeter so mustache & beard curve naturally around the O
        float ring = smoothstep(openR * 2.35, openR * 0.75, mr);
        vec2 dir = mr > 0.0001 ? md / mr : vec2(0.0, 1.0);
        vec2 sampleUv = v_uv - (dir * vec2(1.0 / u_imgAspect, 1.0)) * (ring * u_mouthOpen * 0.022);
        sampleUv = clamp(sampleUv, 0.0, 1.0);

        vec3 col = texture2D(u_tex, sampleUv).rgb;

        // 3D interior mouth cavity + volumetric rim lighting
        float voidMask = smoothstep(openR * 1.04, openR * 0.58, mr) * clamp(u_mouthOpen * 1.35, 0.0, 1.0);
        float lipRim = smoothstep(openR * 1.32, openR * 0.96, mr) * (1.0 - voidMask) * clamp(u_mouthOpen * 1.3, 0.0, 1.0);

        // Inner throat depth shading + teal portal glow when a card launches
        float innerDepth = smoothstep(openR, 0.0, mr);
        float glow = exp(-mr * 42.0) * (0.25 + u_pulse * 0.95);
        vec3 cavityCol = vec3(0.015, 0.015, 0.018) * (1.0 - innerDepth * 0.5)
                       + vec3(0.09, 0.77, 0.76) * (glow * 0.65 + lipRim * u_pulse * 0.35);

        // Warm engraved highlight on lower lip rim, shadow on upper lip
        float lowerLip = smoothstep(-0.2, 0.8, dir.y) * lipRim;
        col += vec3(0.14, 0.12, 0.09) * lowerLip * 0.55;
        col = mix(col, cavityCol, voidMask);
        col += vec3(0.09, 0.77, 0.76) * lipRim * (0.12 + u_pulse * 0.35);

        // Soft radial mask around the illustration
        float edge = length((v_uv - vec2(0.55, 0.50)) * vec2(1.15, 1.05));
        float mask = smoothstep(0.62, 0.34, edge);
        col = mix(u_ground, col, u_isLight > 0.5 ? mask : smoothstep(0.85, 0.42, edge));

        gl_FragColor = vec4(col, 1.0);
      }`;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);

    // Build 72x72 subdivided 3D mesh (< 65535 verts for Uint16Array)
    const GRID = 72;
    const verts = (GRID + 1) * (GRID + 1);
    const uvs = new Float32Array(verts * 2);
    const depths = new Float32Array(verts);
    let vi = 0;
    for (let y = 0; y <= GRID; y++) {
      for (let x = 0; x <= GRID; x++) {
        uvs[vi * 2] = x / GRID;
        uvs[vi * 2 + 1] = y / GRID;
        vi++;
      }
    }
    const indices = new Uint16Array(GRID * GRID * 6);
    let ii = 0;
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const a = y * (GRID + 1) + x;
        const b = a + 1;
        const c = a + (GRID + 1);
        const d = c + 1;
        indices[ii++] = a; indices[ii++] = c; indices[ii++] = b;
        indices[ii++] = b; indices[ii++] = c; indices[ii++] = d;
      }
    }

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
    const aUv = gl.getAttribLocation(prog, 'a_uv');
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

    const depthBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, depthBuf);
    gl.bufferData(gl.ARRAY_BUFFER, depths, gl.STATIC_DRAW);
    const aDepth = gl.getAttribLocation(prog, 'a_depth');
    gl.enableVertexAttribArray(aDepth);
    gl.vertexAttribPointer(aDepth, 1, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let ready = false;
    const upload = () => {
      if (!imgEl.naturalWidth) return;

      // Compute smooth 3D relief depth map on an offscreen canvas
      try {
        const dw = GRID + 1, dh = GRID + 1;
        const oc = document.createElement('canvas');
        oc.width = dw;
        oc.height = dh;
        const ctx = oc.getContext('2d');
        ctx.drawImage(imgEl, 0, 0, dw, dh);
        const pxData = ctx.getImageData(0, 0, dw, dh).data;
        const raw = new Float32Array(verts);
        for (let i = 0; i < verts; i++) {
          const r = pxData[i * 4] / 255;
          const g = pxData[i * 4 + 1] / 255;
          const b = pxData[i * 4 + 2] / 255;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const u = uvs[i * 2], v = uvs[i * 2 + 1];
          const dx = (u - 0.56) * 1.2, dy = (v - 0.50) * 1.05;
          const bustMask = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) * 1.35);
          // Nose/sunglasses/brow get extra 3D protrusion
          const faceDx = (u - 0.59) / 0.14, faceDy = (v - 0.42) / 0.16;
          const faceBump = Math.max(0, 1 - (faceDx * faceDx + faceDy * faceDy)) * 0.45;
          raw[i] = (lum * 0.75 + 0.25) * bustMask + faceBump;
        }
        // 3x3 box smooth pass for silky 3D normals/displacement
        for (let y = 0; y < dh; y++) {
          for (let x = 0; x < dw; x++) {
            let sum = 0, cnt = 0;
            for (let oy = -1; oy <= 1; oy++) {
              for (let ox = -1; ox <= 1; ox++) {
                const nx = x + ox, ny = y + oy;
                if (nx >= 0 && nx < dw && ny >= 0 && ny < dh) {
                  sum += raw[ny * dw + nx];
                  cnt++;
                }
              }
            }
            depths[y * dw + x] = sum / cnt;
          }
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, depthBuf);
        gl.bufferData(gl.ARRAY_BUFFER, depths, gl.STATIC_DRAW);
      } catch (_) {}

      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgEl);
      ready = true;
      bgEl.classList.add('gl-ready');
    };
    if (imgEl.complete && imgEl.naturalWidth) upload();
    else imgEl.addEventListener('load', upload, { once: true });

    const loc = {
      imgSize: gl.getUniformLocation(prog, 'u_imgSize'),
      mouth: gl.getUniformLocation(prog, 'u_mouth'),
      mouthScreen: gl.getUniformLocation(prog, 'u_mouthScreen'),
      zoom: gl.getUniformLocation(prog, 'u_zoom'),
      mouthOpen: gl.getUniformLocation(prog, 'u_mouthOpen'),
      pulse: gl.getUniformLocation(prog, 'u_pulse'),
      ground: gl.getUniformLocation(prog, 'u_ground'),
      isLight: gl.getUniformLocation(prog, 'u_isLight'),
      tilt: gl.getUniformLocation(prog, 'u_tilt'),
      aspect: gl.getUniformLocation(prog, 'u_aspect'),
      imgAspect: gl.getUniformLocation(prog, 'u_imgAspect'),
    };
    gl.uniform2f(loc.mouth, MOUTH_UV[0], MOUTH_UV[1]);

    return {
      isReady: () => ready,
      render(state) {
        if (!ready) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
        const light = document.documentElement.dataset.theme === 'light';
        gl.enable(gl.DEPTH_TEST);
        gl.clearColor(light ? 251 / 255 : 8 / 255, light ? 250 / 255 : 7 / 255, light ? 247 / 255 : 6 / 255, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform2f(loc.imgSize, state.baseW, state.baseH);
        gl.uniform2f(loc.mouthScreen, state.mouthX, state.mouthY);
        gl.uniform1f(loc.zoom, state.zoom);
        gl.uniform1f(loc.mouthOpen, state.mouthOpen);
        gl.uniform1f(loc.pulse, state.pulse);
        gl.uniform2f(loc.tilt, state.tiltX, state.tiltY);
        gl.uniform1f(loc.aspect, w / Math.max(1, h));
        gl.uniform1f(loc.imgAspect, state.imgAspect);
        gl.uniform3f(loc.ground, light ? 251 / 255 : 8 / 255, light ? 250 / 255 : 7 / 255, light ? 247 / 255 : 6 / 255);
        gl.uniform1f(loc.isLight, light ? 1.0 : 0.0);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      },
    };
  }

  let heroPosts = [];
  function initHeroDeck(posts) {
    heroPosts = posts;
    const N = posts.length;
    const stage = document.getElementById('stage');
    const deck = document.getElementById('deck');
    const segsEl = document.getElementById('segs');
    const nowEl = document.getElementById('now');
    const bgEl = stage.querySelector('.bg');
    const bgImg = bgEl.querySelector('img');
    const heroGl = createHeroGL(document.getElementById('heroGl'), bgEl, bgImg);
    const stageFade = document.getElementById('stageFade');

    segsEl.innerHTML = posts.map(() => '<span><b></b></span>').join('');
    const segFills = [...segsEl.querySelectorAll('b')];
    document.getElementById('avs').innerHTML = REEL_META.slice(0, 5).map((m) => `<span class="ava">${esc(m.ini)}</span>`).join('');

    deck.innerHTML = posts.map((p, i) => heroCard(p, i)).join('') + `
      <article class="card end-card">
        <span class="eyebrow">That's this week</span>
        <div class="big">Ten builds. <span>Spotted, run and reviewed by 118 members.</span></div>
        <p>Keep scrolling to browse all 50 Featured Picks from X below.</p>
        <div class="ctas"><a class="btn btn--fill btn--sm" href="#picks">Featured Picks ↓</a></div>
      </article>`;

    const cards = [...deck.children];
    const measureDeck = () => {
      deck.style.setProperty('--deck-h', Math.max(...cards.slice(0, N).map((c) => c.offsetHeight)) + 'px');
    };
    new ResizeObserver(measureDeck).observe(deck);
    measureDeck();

    stage.style.height = `calc(100svh + ${N * 42}svh)`;

    const nowHTML = (i) => {
      if (i >= N) return `<span class="t"><strong>That's this week.</strong> Scroll down for all 50 Featured Picks.</span>`;
      const m = REEL_META[i % REEL_META.length];
      return `<span class="ava">${esc(m.ini)}</span><span class="t"><strong>${esc(m.name)}</strong> · ${esc(posts[i].tag || 'X build')}</span>`;
    };

    let shown = -1;
    let px = 0, py = 0, tx = 0, ty = 0;
    let mouthPulse = 0;
    if (finePointer && !reduced) {
      addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; });
    }

    const tick = () => {
      const r = stage.getBoundingClientRect();
      if (r.bottom >= 0 && r.top <= innerHeight) {
        const pin = stage.querySelector('.stage__pin');
        const pinW = pin.clientWidth || innerWidth;
        const pinH = pin.clientHeight || (innerHeight - 64);
        const avail = innerHeight - 64;
        const p = clamp((64 - r.top) / Math.max(1, r.height - avail));
        const mobile = innerWidth <= 860;

        px = lerp(px, tx, 0.06);
        py = lerp(py, ty, 0.06);
        mouthPulse = Math.max(0, mouthPulse * 0.92 - 0.004);

        const imgAspect = bgImg.naturalWidth && bgImg.naturalHeight ? bgImg.naturalWidth / bgImg.naturalHeight : 4 / 3;
        const canvasAspect = pinW / Math.max(1, pinH);
        const baseH = mobile ? 0.56 : 0.96;
        const baseW = baseH * (imgAspect / canvasAspect);
        const restCx = mobile ? 0.44 : 0.43;
        const restCy = mobile ? 0.36 : 0.50;
        const mouthRestX = restCx + (MOUTH_UV[0] - 0.5) * baseW;
        const mouthRestY = restCy + (MOUTH_UV[1] - 0.5) * baseH;

        const focus = smooth(range(p, 0.06, 0.85));
        const zoom = lerp(1.0, mobile ? 1.95 : 2.65, smooth(range(p, 0.04, 0.96)));
        const focusX = mobile ? 0.50 : 0.46;
        const focusY = mobile ? 0.32 : 0.47;
        const mouthX = lerp(mouthRestX, focusX, focus) - px * 0.012;
        const mouthY = lerp(mouthRestY, focusY, focus) - py * 0.010;
        const mouthOpen = clamp(smooth(range(p, 0.04, 0.45)) * 0.65 + mouthPulse * 0.55 + smooth(range(p, 0.82, 1.0)) * 0.6, 0, 1.25);

        if (heroGl && heroGl.isReady()) {
          const tiltX = px * 0.9 + Math.sin(p * Math.PI * 1.5) * 0.12;
          const tiltY = py * 0.9 - smooth(range(p, 0.05, 0.85)) * 0.14;
          heroGl.render({ baseW, baseH, mouthX, mouthY, zoom, mouthOpen, pulse: mouthPulse, tiltX, tiltY, imgAspect });
        } else {
          bgImg.style.transform = `translate(calc(-50% + ${-px * 18}px), calc(-50% + ${-py * 12 - p * 30}px)) scale(${zoom})`;
        }

        if (stageFade) {
          stageFade.style.opacity = String(smooth(range(p, 0.88, 1.0)));
        }

        // Compute mouth offset relative to deck center so cards emerge directly out of his round mouth
        const deckRect = deck.getBoundingClientRect();
        const pinRect = pin.getBoundingClientRect();
        const mouthPxX = pinRect.left + mouthX * pinW;
        const mouthPxY = pinRect.top + mouthY * pinH;
        const deckCx = deckRect.left + deckRect.width * 0.5;
        const deckCy = deckRect.top + deckRect.height * 0.5;
        const fromMouthX = mouthPxX - deckCx;
        const fromMouthY = mouthPxY - deckCy;

        const q = range(p, 0.02, 0.92) * N;
        cards.forEach((el, i) => {
          const d = i - q;
          let o = 0, z = 100 - i, txPx = 0, tyPx = 0, sc = 1, rot = 0, rxDeg = 0, ryDeg = 0;

          if (d > 0 && d <= 1.25) {
            // Emerging in 3D out of the statue's round mouth into the showcase slot
            const t = smooth(clamp(1.0 - d / 1.25));
            const arc = Math.sin(t * Math.PI) * (mobile ? -18 : -28);
            txPx = lerp(fromMouthX, 0, t);
            tyPx = lerp(fromMouthY, 0, t) + arc;
            sc = lerp(0.06, 1.0, easeOutCubic(t));
            rot = lerp((i % 2 ? 9 : -9), 0, t);
            ryDeg = lerp(-24, 0, easeOutCubic(t));
            rxDeg = lerp(14, 0, easeOutCubic(t));
            o = smooth(range(t, 0.04, 0.40));
            z = 120 + (N - i);
          } else if (d <= 0 && d > -1.75) {
            // Drifting forward/aside in 3D after emerging so 2-3 cards stay visible in flow
            const t = easeOutCubic(clamp(-d / 1.75));
            const dir = i % 2 ? 1 : -1;
            o = 1 - range(-d, mobile ? 0.55 : 0.75, 1.75);
            z = 200 + i;
            if (mobile) {
              txPx = dir * t * deckRect.width * 1.1;
              tyPx = -t * 28;
              rot = dir * 8 * t;
              ryDeg = dir * 14 * t;
            } else {
              txPx = dir * t * 36;
              tyPx = -t * deckRect.height * 1.05;
              rot = dir * 6 * t;
              rxDeg = -10 * t;
            }
            sc = lerp(1.0, 0.88, t);
          } else if (d > 1.25 && d <= 2.2) {
            // Next card waiting deep inside the mouth
            o = 0;
            txPx = fromMouthX;
            tyPx = fromMouthY;
            sc = 0.05;
            ryDeg = -24;
          }

          el.style.transform = `translate3d(${txPx.toFixed(1)}px, ${tyPx.toFixed(1)}px, 0) rotateX(${rxDeg.toFixed(1)}deg) rotateY(${ryDeg.toFixed(1)}deg) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
          el.style.opacity = String(o);
          el.style.zIndex = String(z);
          const top = d >= -0.45 && d < 0.55;
          el.setAttribute('aria-hidden', top ? 'false' : 'true');
          el.inert = !top;
        });

        segFills.forEach((b, i) => { b.style.transform = `scaleX(${clamp(q - i)})`; });
        const top = Math.min(N, Math.floor(q + 0.5));
        if (top !== shown) {
          const first = shown === -1;
          shown = top;
          if (!first) mouthPulse = 1.0;
          if (first || reduced) nowEl.innerHTML = nowHTML(top);
          else { nowEl.classList.add('swap'); setTimeout(() => { nowEl.innerHTML = nowHTML(shown); nowEl.classList.remove('swap'); }, 180); }
          if (top < N) setTimeout(() => celebrate(cards[top], Number(posts[top].likes || 500)), first ? 450 : 120);
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ── Featured Picks (50 X posts rendered as Twitter/X cards) ── */
  const initials = (author) => {
    const clean = String(author || 'X').replace(/^@/, '').replace(/[^a-zA-Z0-9]/g, '');
    return (clean.slice(0, 2) || 'XP').toUpperCase();
  };

  const hashStr = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  };

  function xPickCard(item) {
    const handle = String(item.author || '@x').replace(/^@/, '');
    const ini = initials(handle);
    const h = hashStr(item.url || item.title || handle);
    const curator = CURATORS[h % CURATORS.length];
    const likes = 180 + (h % 820);
    const comments = 12 + ((h >> 4) % 58);
    const reposts = 28 + ((h >> 8) % 140);
    const tested = (h % 3) === 0;
    return renderXCard({
      ini,
      name: `@${handle}`,
      sub: `${item.category} · ${item.date || '2026'}`,
      copy: item.title,
      image: item.image,
      alt: item.alt || item.title,
      tag: item.category,
      postUrl: item.url,
      projectUrl: item.project,
      likes,
      comments,
      reposts,
      by: curator.by,
      byIni: curator.byIni,
      circle: curator.circle,
      tested,
      compact: true,
      lazy: true,
    });
  }

  let collection = [];
  let activeCat = 'All picks';
  let query = '';
  const filtersEl = document.getElementById('filters');
  const gridEl = document.getElementById('grid');
  const countEl = document.getElementById('count');
  const statusEl = document.getElementById('status');
  const qEl = document.getElementById('q');

  function renderPicks() {
    const q = query.trim().toLowerCase();
    const list = collection.filter((item) =>
      (activeCat === 'All picks' || item.category === activeCat) &&
      (!q || [item.title, item.author, item.category, item.date].join(' ').toLowerCase().includes(q))
    );
    gridEl.innerHTML = list.length
      ? list.map(xPickCard).join('')
      : `<p style="grid-column:1/-1;padding:48px 0;text-align:center;color:var(--grey)">Nothing matches “${esc(query)}”.</p>`;
    countEl.textContent = `${list.length} of ${collection.length} posts`;
  }

  function initPicks(items) {
    collection = items;
    statusEl.hidden = true;
    const cats = ['All picks', ...new Set(items.map((x) => x.category).filter(Boolean))];
    filtersEl.innerHTML = cats.map((c) => `<button type="button" class="pill${c === activeCat ? ' on' : ''}" data-cat="${esc(c)}" aria-pressed="${c === activeCat}">${esc(c)}</button>`).join('');
    renderPicks();
  }

  filtersEl.addEventListener('click', (e) => {
    const b = e.target.closest('.pill');
    if (!b) return;
    activeCat = b.dataset.cat;
    filtersEl.querySelectorAll('.pill').forEach((x) => {
      const on = x === b;
      x.classList.toggle('on', on);
      x.setAttribute('aria-pressed', String(on));
    });
    renderPicks();
  });
  qEl.addEventListener('input', () => { query = qEl.value; renderPicks(); });

  /* ── Detail modal for hero deck ── */
  const modal = document.getElementById('detail');
  document.addEventListener('click', (e) => {
    const hd = e.target.closest('[data-hero-detail]');
    if (hd) {
      const idx = +hd.dataset.heroDetail;
      const d = heroPosts[idx];
      const m = REEL_META[idx % REEL_META.length];
      if (!d) return;
      document.getElementById('dHead').innerHTML = `<span class="ava">${esc(m.ini)}</span><span><span class="c-name">${esc(m.name)}</span><span class="c-sub">${esc(m.role)} · @${esc(m.handle)}</span></span>`;
      document.getElementById('dStage').innerHTML = `<img src="${esc(d.image)}" alt="${esc(d.alt || d.title)}" />`;
      document.getElementById('dBody').innerHTML = `<p>${esc(d.title)}. ${esc(d.note)}</p>
        <div class="note"><span class="mono">Spotted by ${esc(m.by)} · ${esc(m.circle)}</span>${esc(d.tag || 'X build')}</div>
        <div><a class="btn btn--fill btn--sm" href="https://x.com/${esc(m.handle)}" target="_blank" rel="noopener">Open @${esc(m.handle)} on X ↗</a></div>`;
      modal.classList.add('open');
      return;
    }
    if (e.target.closest('[data-close]') || e.target === modal) modal.classList.remove('open');
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') modal.classList.remove('open'); });

  /* ── Load data ── */
  fetch('data/demo.json').then((r) => r.json()).then(initHeroDeck).catch(() => {});
  fetch('data/collection.json').then((r) => r.json()).then(initPicks).catch(() => { statusEl.textContent = 'Could not load Featured Picks.'; });
})();
