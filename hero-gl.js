(() => {
  const MOUTH_UV = [0.586, 0.488];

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
      uniform float u_mouthOpen;
      uniform vec2 u_tilt;
      uniform float u_aspect;
      uniform float u_imgAspect;
      uniform float u_time;

      void main() {
        v_uv = a_uv;
        v_grad = a_grad;
        v_depth = a_depth;

        float breath = sin(u_time * 1.25) * 0.0025;
        float sway = cos(u_time * 0.7) * 0.008;

        // Continuous seamless mesh deformation for jaw/beard & cup (zero cutout seam)
        vec2 jd = (a_uv - vec2(u_mouth.x, u_mouth.y + 0.045)) * vec2(u_imgAspect, 1.0);
        float belowMouth = smoothstep(-0.005, 0.032, a_uv.y - u_mouth.y);
        float jawWeight = belowMouth * exp(-dot(jd, jd) * 42.0);

        vec2 cd = (a_uv - vec2(0.49, 0.68)) * vec2(u_imgAspect, 1.0);
        float cupWeight = exp(-dot(cd, cd) * 24.0);

        // Mouth cavity pushes inward in Z as it opens
        vec2 md = (a_uv - u_mouth) * vec2(u_imgAspect, 1.0);
        float cavity = exp(-dot(md, md) * 480.0) * u_mouthOpen;

        float z = a_depth * 0.14 + jawWeight * u_mouthOpen * 0.015 - cavity * 0.10;

        vec2 deformedUv = a_uv;
        vec2 screenPos = u_mouthScreen + (deformedUv - u_mouth) * (u_imgSize * u_zoom);
        screenPos.y += breath * (1.0 - smoothstep(0.25, 0.9, a_uv.y));
        screenPos.y += (jawWeight * 0.036 + cupWeight * 0.018) * u_mouthOpen * u_zoom;

        vec2 ndc = vec2(screenPos.x * 2.0 - 1.0, 1.0 - screenPos.y * 2.0);

        float rx = u_tilt.y * 0.09 + sin(u_time * 0.95) * 0.008;
        float ry = u_tilt.x * 0.12 + sway;
        float cx = cos(rx), sx = sin(rx);
        float cy = cos(ry), sy = sin(ry);

        vec3 p = vec3(ndc.x * u_aspect, ndc.y, z);
        vec3 pivot = vec3((u_mouthScreen.x * 2.0 - 1.0) * u_aspect, 1.0 - u_mouthScreen.y * 2.0, 0.05);
        p -= pivot;
        float px1 = p.x * cy + p.z * sy;
        float pz1 = -p.x * sy + p.z * cy;
        float py2 = p.y * cx - pz1 * sx;
        float pz2 = p.y * sx + pz1 * cx;
        p = vec3(px1, py2, pz2) + pivot;

        float persp = 1.0 / (1.0 - p.z * 0.45);
        gl_Position = vec4((p.x / u_aspect) * persp, p.y * persp, 0.0, 1.0);
      }`;

    const fsSrc = `
      precision mediump float;
      varying vec2 v_uv;
      varying vec2 v_grad;
      varying float v_depth;
      uniform sampler2D u_tex;
      uniform vec2 u_mouth;
      uniform float u_mouthOpen;
      uniform float u_pulse;
      uniform vec2 u_tilt;
      uniform float u_imgAspect;
      uniform float u_time;

      void main() {
        vec4 texel = texture2D(u_tex, clamp(v_uv, 0.0, 1.0));
        float lum = max(texel.r, max(texel.g, texel.b));

        // Soft studio edge feathering
        float edgeAlpha = smoothstep(0.025, 0.11, lum);
        float bottomFade = smoothstep(0.96, 0.79, v_uv.y);
        float sideFade = smoothstep(0.02, 0.14, v_uv.x) * smoothstep(0.98, 0.88, v_uv.x);
        float a = edgeAlpha * bottomFade * sideFade;
        if (a <= 0.005) discard;

        // Subtle 3D relief lighting + cool teal rim light
        vec3 n = normalize(vec3(-v_grad.x * 1.8, v_grad.y * 1.8, 1.0));
        vec3 lightDir = normalize(vec3(-0.35 + u_tilt.x * 0.7, 0.50 - u_tilt.y * 0.5, 0.80));
        float ndotl = clamp(dot(n, lightDir), 0.0, 1.0);
        float rim = pow(clamp(1.0 - n.z, 0.0, 1.0), 2.0) * (0.35 + 0.20 * sin(u_time * 1.1 + v_uv.y * 2.5));
        vec3 col = texel.rgb * (0.88 + 0.16 * ndotl) + vec3(0.094, 0.768, 0.764) * rim * 0.18 * v_depth;

        // Subtle specular reflection across both round sunglasses lenses
        vec2 l1 = (v_uv - vec2(0.548, 0.356)) * vec2(u_imgAspect, 1.0);
        vec2 l2 = (v_uv - vec2(0.635, 0.354)) * vec2(u_imgAspect, 1.0);
        float inLens = max(smoothstep(0.044, 0.036, length(l1)), smoothstep(0.044, 0.036, length(l2)));
        if (inLens > 0.01) {
          float diag = (v_uv.x - 0.59) * 1.4 + (v_uv.y - 0.355) * 0.9 - u_tilt.x * 0.14 + u_tilt.y * 0.06;
          float sheen = exp(-diag * diag * 420.0) * 0.26;
          col += vec3(0.75, 0.96, 0.96) * sheen * inLens;
        }

        // Natural anatomical mouth opening (dark shadow + subtle teal portal depth inside lips)
        vec2 md = (v_uv - vec2(u_mouth.x, u_mouth.y + 0.006)) * vec2(u_imgAspect * 0.78, 1.15);
        float mr = length(md);
        float openR = 0.008 + u_mouthOpen * 0.022;
        float cavityMask = smoothstep(openR * 1.35, openR * 0.55, mr) * clamp(u_mouthOpen * 1.25, 0.0, 1.0);
        if (cavityMask > 0.01) {
          float core = smoothstep(openR, 0.0, mr);
          float innerGlow = exp(-mr * 52.0) * (0.16 + u_pulse * 0.45);
          vec3 mouthCol = vec3(0.02, 0.018, 0.018) + vec3(0.094, 0.768, 0.764) * innerGlow * (1.0 - core * 0.25);
          col = mix(col, mouthCol, cavityMask * 0.92);
        }

        gl_FragColor = vec4(col, a);
      }`;

    const bgVsSrc = `
      precision mediump float;
      attribute vec2 a_pos;
      varying vec2 v_pos;
      void main() {
        v_pos = a_pos * 0.5 + 0.5;
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }`;

    const bgFsSrc = `
      precision mediump float;
      varying vec2 v_pos;
      uniform vec2 u_center;
      uniform float u_time;
      uniform float u_aspect;
      uniform float u_light;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 base = u_light > 0.5 ? vec3(0.984, 0.980, 0.969) : vec3(0.031, 0.027, 0.024);
        vec2 d = (v_pos - vec2(u_center.x, u_center.y)) * vec2(u_aspect, 1.0);
        float halo = exp(-dot(d, d) * 3.8);
        vec3 glowCol = u_light > 0.5 ? vec3(0.05, 0.43, 0.43) : vec3(0.094, 0.768, 0.764);
        vec3 col = base + glowCol * halo * (u_light > 0.5 ? 0.05 : 0.085);

        for (int i = 0; i < 18; i++) {
          float fi = float(i);
          float rx = hash(vec2(fi, 1.3));
          float ry = hash(vec2(fi, 7.9));
          float spd = 0.012 + hash(vec2(fi, 3.7)) * 0.018;
          vec2 mp = vec2(
            fract(rx + sin(u_time * 0.25 + fi) * 0.02),
            fract(ry - u_time * spd)
          );
          vec2 md = (v_pos - mp) * vec2(u_aspect, 1.0);
          float r = length(md);
          float size = 0.0018 + hash(vec2(fi, 5.1)) * 0.0022;
          float mote = smoothstep(size * 2.2, 0.0, r) * (0.12 + 0.14 * sin(u_time * 1.4 + fi * 2.1));
          col += mix(vec3(0.85, 0.83, 0.80), glowCol, hash(vec2(fi, 9.2)) > 0.65 ? 1.0 : 0.0) * mote;
        }

        gl_FragColor = vec4(col, 1.0);
      }`;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const link = (v, f) => {
      const vs = compile(gl.VERTEX_SHADER, v);
      const fs = compile(gl.FRAGMENT_SHADER, f);
      if (!vs || !fs) return null;
      const p = gl.createProgram();
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
    };

    const prog = link(vsSrc, fsSrc);
    const bgProg = link(bgVsSrc, bgFsSrc);
    if (!prog || !bgProg) return null;

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const GRID = 80;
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

    const depthBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, depthBuf);
    gl.bufferData(gl.ARRAY_BUFFER, depths, gl.STATIC_DRAW);

    const gradBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, gradBuf);
    gl.bufferData(gl.ARRAY_BUFFER, grads, gl.STATIC_DRAW);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    let tex = null;
    let ready = false;

    const initFromImg = (img) => {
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
          const dx = (u - 0.58) * 1.15, dy = (v - 0.50) * 1.0;
          const bustMask = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) * 1.3);
          const faceDx = (u - 0.59) / 0.14, faceDy = (v - 0.40) / 0.16;
          const faceBump = Math.max(0, 1 - (faceDx * faceDx + faceDy * faceDy)) * 0.42;
          raw[i] = (lum * 0.7 + 0.3) * bustMask + faceBump;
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
            grads[idx] = (depths[y * dw + xr] - depths[y * dw + xl]) * 5.0;
            grads[idx + 1] = (depths[yd * dw + x] - depths[yu * dw + x]) * 5.0;
          }
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, depthBuf);
        gl.bufferData(gl.ARRAY_BUFFER, depths, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, gradBuf);
        gl.bufferData(gl.ARRAY_BUFFER, grads, gl.STATIC_DRAW);

        tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

        ready = true;
        bgEl.classList.add('gl-ready');
      } catch (_) {}
    };

    const bustImg = new Image();
    bustImg.onload = () => initFromImg(bustImg);
    bustImg.src = baseImgEl.getAttribute('src') || 'media/hero-statue.jpg';

    const loc = {
      aUv: gl.getAttribLocation(prog, 'a_uv'),
      aDepth: gl.getAttribLocation(prog, 'a_depth'),
      aGrad: gl.getAttribLocation(prog, 'a_grad'),
      imgSize: gl.getUniformLocation(prog, 'u_imgSize'),
      mouth: gl.getUniformLocation(prog, 'u_mouth'),
      mouthScreen: gl.getUniformLocation(prog, 'u_mouthScreen'),
      zoom: gl.getUniformLocation(prog, 'u_zoom'),
      mouthOpen: gl.getUniformLocation(prog, 'u_mouthOpen'),
      pulse: gl.getUniformLocation(prog, 'u_pulse'),
      tilt: gl.getUniformLocation(prog, 'u_tilt'),
      aspect: gl.getUniformLocation(prog, 'u_aspect'),
      imgAspect: gl.getUniformLocation(prog, 'u_imgAspect'),
      time: gl.getUniformLocation(prog, 'u_time'),
    };
    const bgLoc = {
      aPos: gl.getAttribLocation(bgProg, 'a_pos'),
      center: gl.getUniformLocation(bgProg, 'u_center'),
      time: gl.getUniformLocation(bgProg, 'u_time'),
      aspect: gl.getUniformLocation(bgProg, 'u_aspect'),
      light: gl.getUniformLocation(bgProg, 'u_light'),
    };

    const t0 = performance.now();
    return {
      isReady: () => ready,
      render(state) {
        if (!ready || !tex) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
        const aspect = w / Math.max(1, h);
        const now = (performance.now() - t0) * 0.001;
        const light = document.documentElement.dataset.theme === 'light' ? 1.0 : 0.0;

        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

        gl.useProgram(bgProg);
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
        gl.enableVertexAttribArray(bgLoc.aPos);
        gl.vertexAttribPointer(bgLoc.aPos, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(bgLoc.center, state.mouthX, state.mouthY);
        gl.uniform1f(bgLoc.time, now);
        gl.uniform1f(bgLoc.aspect, aspect);
        gl.uniform1f(bgLoc.light, light);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
        gl.enableVertexAttribArray(loc.aUv);
        gl.vertexAttribPointer(loc.aUv, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, depthBuf);
        gl.enableVertexAttribArray(loc.aDepth);
        gl.vertexAttribPointer(loc.aDepth, 1, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, gradBuf);
        gl.enableVertexAttribArray(loc.aGrad);
        gl.vertexAttribPointer(loc.aGrad, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);

        gl.uniform2f(loc.imgSize, state.baseW, state.baseH);
        gl.uniform2f(loc.mouth, MOUTH_UV[0], MOUTH_UV[1]);
        gl.uniform2f(loc.mouthScreen, state.mouthX, state.mouthY);
        gl.uniform1f(loc.zoom, state.zoom);
        gl.uniform1f(loc.mouthOpen, state.mouthOpen);
        gl.uniform1f(loc.pulse, state.pulse);
        gl.uniform2f(loc.tilt, state.tiltX, state.tiltY);
        gl.uniform1f(loc.aspect, aspect);
        gl.uniform1f(loc.imgAspect, state.imgAspect);
        gl.uniform1f(loc.time, now);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      },
    };
  }

  window.FrontrHeroGL = { createHeroGL, MOUTH_UV };
})();
