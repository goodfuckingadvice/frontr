(() => {
  const MOUTH_UV = [0.586, 0.486];

  function createHeroGL(canvas, bgEl, baseImgEl, reduced) {
    if (reduced || !canvas) return null;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'high-performance' });
    if (!gl) return null;

    const vsSrc = `
      precision mediump float;
      attribute vec2 a_uv;
      attribute float a_depth;
      attribute vec2 a_grad;
      varying vec2 v_uv;
      varying vec2 v_grad;
      varying float v_depth;
      uniform vec2 u_imgSize;
      uniform vec2 u_mouth;
      uniform vec2 u_mouthScreen;
      uniform float u_zoom;
      uniform vec2 u_layerOffset;
      uniform float u_layerZ;
      uniform vec2 u_tilt;
      uniform float u_aspect;
      uniform float u_time;

      void main() {
        v_uv = a_uv;
        v_grad = a_grad;
        v_depth = a_depth;

        float breath = sin(u_time * 1.45) * 0.004;
        float sway = cos(u_time * 0.85) * 0.014;
        float z = a_depth * 0.16 + u_layerZ;
        vec2 screenPos = u_mouthScreen + (a_uv + u_layerOffset - u_mouth) * (u_imgSize * u_zoom);
        screenPos.y += breath * (1.0 - smoothstep(0.2, 0.85, a_uv.y));
        vec2 ndc = vec2(screenPos.x * 2.0 - 1.0, 1.0 - screenPos.y * 2.0);

        float rx = u_tilt.y * 0.13 + sin(u_time * 1.1) * 0.012;
        float ry = u_tilt.x * 0.18 + sway;
        float cx = cos(rx), sx = sin(rx);
        float cy = cos(ry), sy = sin(ry);

        vec3 p = vec3(ndc.x * u_aspect, ndc.y, z);
        vec3 pivot = vec3((u_mouthScreen.x * 2.0 - 1.0) * u_aspect, 1.0 - u_mouthScreen.y * 2.0, 0.06);
        p -= pivot;
        float px1 = p.x * cy + p.z * sy;
        float pz1 = -p.x * sy + p.z * cy;
        float py2 = p.y * cx - pz1 * sx;
        float pz2 = p.y * sx + pz1 * cx;
        p = vec3(px1, py2, pz2) + pivot;

        float persp = 1.0 / (1.0 - p.z * 0.52);
        gl_Position = vec4((p.x / u_aspect) * persp, p.y * persp, 0.0, 1.0);
      }`;

    const fsSrc = `
      precision mediump float;
      varying vec2 v_uv;
      varying vec2 v_grad;
      varying float v_depth;
      uniform sampler2D u_tex;
      uniform float u_mode;
      uniform vec2 u_mouth;
      uniform float u_mouthOpen;
      uniform float u_pulse;
      uniform vec2 u_tilt;
      uniform float u_imgAspect;
      uniform float u_time;

      void main() {
        if (u_mode < 0.5) {
          // Pass 0: Smooth round 3D mouth cavity + portal glow behind head/jaw
          vec2 md = (v_uv - vec2(u_mouth.x, u_mouth.y + u_mouthOpen * 0.014)) * vec2(u_imgAspect, 1.0);
          float mr = length(md);
          float openR = 0.014 + u_mouthOpen * 0.052;
          float alpha = smoothstep(openR * 1.22, openR * 0.70, mr) * clamp(u_mouthOpen * 1.6, 0.0, 1.0);
          if (alpha <= 0.002) discard;
          float core = smoothstep(openR, 0.0, mr);
          float glow = exp(-mr * 32.0) * (0.24 + u_pulse * 0.90);
          vec3 col = vec3(0.015, 0.015, 0.018) * (1.0 - core * 0.4) + vec3(0.09, 0.77, 0.76) * glow * 0.80;
          gl_FragColor = vec4(col, alpha);
          return;
        }

        vec4 texel = texture2D(u_tex, clamp(v_uv, 0.0, 1.0));
        if (texel.a <= 0.01) discard;

        // Smooth bottom edge vignette so bust melts cleanly into dark ground
        float bottomFade = smoothstep(0.95, 0.81, v_uv.y);
        float a = texel.a * bottomFade;
        if (a <= 0.01) discard;

        // 3D normal-mapped key light + interactive teal rim light
        vec3 n = normalize(vec3(-v_grad.x * 2.2, v_grad.y * 2.2, 1.0));
        vec3 lightDir = normalize(vec3(-0.35 + u_tilt.x * 0.9, 0.55 - u_tilt.y * 0.7, 0.75));
        float ndotl = clamp(dot(n, lightDir), 0.0, 1.0);
        float rim = pow(clamp(1.0 - n.z, 0.0, 1.0), 1.8) * (0.45 + 0.35 * sin(u_time * 1.3 + v_uv.y * 3.0));
        vec3 col = texel.rgb * (0.86 + 0.20 * ndotl) + vec3(0.094, 0.768, 0.764) * rim * 0.24 * v_depth;

        // Dynamic specular reflection sweep across both round sunglasses lenses
        vec2 l1 = (v_uv - vec2(0.548, 0.356)) * vec2(u_imgAspect, 1.0);
        vec2 l2 = (v_uv - vec2(0.635, 0.354)) * vec2(u_imgAspect, 1.0);
        float inLens = max(smoothstep(0.044, 0.036, length(l1)), smoothstep(0.044, 0.036, length(l2)));
        if (inLens > 0.01 && u_mode > 1.5) {
          float diag = (v_uv.x - 0.59) * 1.4 + (v_uv.y - 0.355) * 0.9 - u_tilt.x * 0.16 + u_tilt.y * 0.08;
          float sheen = exp(-diag * diag * 420.0) * 0.32;
          col += vec3(0.75, 0.96, 0.96) * sheen * inLens;
        }

        gl_FragColor = vec4(col, a);
      }`;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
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

    const GRID = 64;
    const verts = (GRID + 1) * (GRID + 1);
    const uvs = new Float32Array(verts * 2);
    const depths = new Float32Array(verts);
    const grads = new Float32Array(verts * 2);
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

    const gradBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, gradBuf);
    gl.bufferData(gl.ARRAY_BUFFER, grads, gl.STATIC_DRAW);
    const aGrad = gl.getAttribLocation(prog, 'a_grad');
    gl.enableVertexAttribArray(aGrad);
    gl.vertexAttribPointer(aGrad, 2, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    const buildDepthFromImg = (img) => {
      try {
        const dw = GRID + 1, dh = GRID + 1;
        const oc = document.createElement('canvas');
        oc.width = dw; oc.height = dh;
        const ctx = oc.getContext('2d');
        ctx.drawImage(img, 0, 0, dw, dh);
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
          const faceDx = (u - 0.59) / 0.14, faceDy = (v - 0.42) / 0.16;
          const faceBump = Math.max(0, 1 - (faceDx * faceDx + faceDy * faceDy)) * 0.45;
          raw[i] = (lum * 0.72 + 0.28) * bustMask + faceBump;
        }
        for (let y = 0; y < dh; y++) {
          for (let x = 0; x < dw; x++) {
            let sum = 0, cnt = 0;
            for (let oy = -2; oy <= 2; oy++) {
              for (let ox = -2; ox <= 2; ox++) {
                const nx = x + ox, ny = y + oy;
                if (nx >= 0 && nx < dw && ny >= 0 && ny < dh) { sum += raw[ny * dw + nx]; cnt++; }
              }
            }
            depths[y * dw + x] = sum / cnt;
          }
        }
        for (let y = 0; y < dh; y++) {
          for (let x = 0; x < dw; x++) {
            const xl = Math.max(0, x - 1), xr = Math.min(dw - 1, x + 1);
            const yu = Math.max(0, y - 1), yd = Math.min(dh - 1, y + 1);
            const idx = (y * dw + x) * 2;
            grads[idx] = (depths[y * dw + xr] - depths[y * dw + xl]) * 6.0;
            grads[idx + 1] = (depths[yd * dw + x] - depths[yu * dw + x]) * 6.0;
          }
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, depthBuf);
        gl.bufferData(gl.ARRAY_BUFFER, depths, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, gradBuf);
        gl.bufferData(gl.ARRAY_BUFFER, grads, gl.STATIC_DRAW);
      } catch (_) {}
    };

    const loadTex = (src) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        resolve(tex);
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });

    let layers = null;
    let ready = false;
    Promise.all([
      loadTex('media/statue-head.png'),
      loadTex('media/statue-jaw.png'),
      loadTex('media/statue-cup.png'),
    ]).then(([head, jaw, cup]) => {
      if (!head || !jaw || !cup) return;
      if (baseImgEl.complete && baseImgEl.naturalWidth) buildDepthFromImg(baseImgEl);
      else baseImgEl.addEventListener('load', () => buildDepthFromImg(baseImgEl), { once: true });
      layers = { head, jaw, cup };
      ready = true;
      bgEl.classList.add('gl-ready');
    });

    const loc = {
      imgSize: gl.getUniformLocation(prog, 'u_imgSize'),
      mouth: gl.getUniformLocation(prog, 'u_mouth'),
      mouthScreen: gl.getUniformLocation(prog, 'u_mouthScreen'),
      zoom: gl.getUniformLocation(prog, 'u_zoom'),
      layerOffset: gl.getUniformLocation(prog, 'u_layerOffset'),
      layerZ: gl.getUniformLocation(prog, 'u_layerZ'),
      tilt: gl.getUniformLocation(prog, 'u_tilt'),
      aspect: gl.getUniformLocation(prog, 'u_aspect'),
      mode: gl.getUniformLocation(prog, 'u_mode'),
      mouthOpen: gl.getUniformLocation(prog, 'u_mouthOpen'),
      pulse: gl.getUniformLocation(prog, 'u_pulse'),
      imgAspect: gl.getUniformLocation(prog, 'u_imgAspect'),
      time: gl.getUniformLocation(prog, 'u_time'),
    };
    gl.uniform2f(loc.mouth, MOUTH_UV[0], MOUTH_UV[1]);

    const drawLayer = (tex, mode, ox, oy, oz) => {
      if (tex) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
      }
      gl.uniform1f(loc.mode, mode);
      gl.uniform2f(loc.layerOffset, ox, oy);
      gl.uniform1f(loc.layerZ, oz);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    };

    const t0 = performance.now();
    return {
      isReady: () => ready,
      render(state) {
        if (!ready || !layers) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
        const light = document.documentElement.dataset.theme === 'light';
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.clearColor(light ? 251 / 255 : 8 / 255, light ? 250 / 255 : 7 / 255, light ? 247 / 255 : 6 / 255, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.uniform2f(loc.imgSize, state.baseW, state.baseH);
        gl.uniform2f(loc.mouthScreen, state.mouthX, state.mouthY);
        gl.uniform1f(loc.zoom, state.zoom);
        gl.uniform2f(loc.tilt, state.tiltX, state.tiltY);
        gl.uniform1f(loc.aspect, w / Math.max(1, h));
        gl.uniform1f(loc.mouthOpen, state.mouthOpen);
        gl.uniform1f(loc.pulse, state.pulse);
        gl.uniform1f(loc.imgAspect, state.imgAspect);
        gl.uniform1f(loc.time, (performance.now() - t0) * 0.001);

        const open = state.mouthOpen;
        // 1. Round mouth cavity behind the jaw & mustache
        drawLayer(null, 0.0, 0.0, 0.0, -0.02);
        // 2. Jaw & beard drops smoothly without stretching
        drawLayer(layers.jaw, 1.0, 0.0, open * 0.040, open * 0.020);
        // 3. Upper head, sunglasses & shoulders (mode 2.0 enables lens sheen)
        drawLayer(layers.head, 2.0, 0.0, 0.0, 0.0);
        // 4. Cup, hand & straw lowers smoothly out of the way
        drawLayer(layers.cup, 1.0, -open * 0.022, open * 0.048, open * 0.035);
      },
    };
  }

  window.FrontrHeroGL = { createHeroGL, MOUTH_UV };
})();
