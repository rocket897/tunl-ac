// Live hot-reloaded game module (v12: REAL Osaka-Research Agent3D WASM + Three.js WebGL Engine!)
window.registerLiveMod({
  name: 'Agent3D WASM WebGL Engine!',
  announce: true,

  onInit(G) {
    if (!G.custom.stars) {
      G.custom.stars = Array.from({ length: 55 }, () => ({
        x: Math.random(),
        y: Math.random() * 0.42,
        r: 0.7 + Math.random() * 1.6,
        spd: 0.0002 + Math.random() * 0.0006,
        phase: Math.random() * Math.PI * 2
      }));
    }
    if (!G.custom.lasers) G.custom.lasers = [];
    if (!G.custom.shockwaves) G.custom.shockwaves = [];
    if (!G.custom.pendingExplosions) G.custom.pendingExplosions = [];
    if (!G.custom.coins) G.custom.coins = [];
    if (!G.custom.bolts) G.custom.bolts = [];
    if (!G.custom.pendingZaps) G.custom.pendingZaps = [];
    if (!G.custom.meteors) G.custom.meteors = [];
    if (!G.custom.crates) G.custom.crates = [];
    if (typeof G.custom.laserTimer !== 'number') G.custom.laserTimer = 0;
    if (typeof G.custom.laserCooldown !== 'number') G.custom.laserCooldown = 0;
    if (typeof G.custom.shieldHits !== 'number') G.custom.shieldHits = 0;
    if (typeof G.custom.droneTick !== 'number') G.custom.droneTick = 0;
    if (typeof G.custom.feverCharge !== 'number') G.custom.feverCharge = 50;
    if (typeof G.custom.feverTimer !== 'number') G.custom.feverTimer = 0;
    if (typeof G.custom.camX !== 'number') G.custom.camX = 0;
    if (typeof G.custom.mode3D !== 'boolean') G.custom.mode3D = true;
    if (typeof G.custom.coinCount !== 'number') {
      G.custom.coinCount = Number(localStorage.getItem('neonBreakerCoins') || 0);
    }

    G.custom.mode3D = true;

    const stageWrap = document.getElementById('stageWrap');
    let badge = document.getElementById('agent3dBadge');
    if (!badge && stageWrap) {
      badge = document.createElement('div');
      badge.id = 'agent3dBadge';
      badge.className = 'agent3d-badge';
      badge.textContent = 'Agent3D WASM · Loading...';
      stageWrap.appendChild(badge);
    }

    // Boot Osaka-Research Agent3D WASM + Three.js WebGL Engine once and persist across hot-reloads!
    async function bootAgent3DEngine() {
      if (G.custom.a3d && G.custom.a3d.ready) {
        if (badge) badge.textContent = G.custom.a3d.statusText;
        return;
      }
      if (G.custom.a3dBooting) return;
      G.custom.a3dBooting = true;

      try {
        const t0 = performance.now();
        if (badge) badge.textContent = 'Agent3D WASM · Fetching engine...';

        const [THREE, gltfMod, agent3dMod] = await Promise.all([
          import('https://esm.sh/three@0.170.0'),
          import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js'),
          import('/agent3d/edge.mjs')
        ]);

        const { GLTFLoader } = gltfMod;
        const { loadAgent3D } = agent3dMod;

        if (badge) badge.textContent = 'Agent3D WASM · Compiling Rust CAD meshes...';
        const engine = await loadAgent3D(fetch('/agent3d/agent3d.wasm'));
        const gltfLoader = new GLTFLoader();

        // Build real watertight PBR CAD meshes using Osaka-Research Agent3D-Pipe!
        const recipes = {
          brick: `
            p = box(1.0, 0.48, 0.36, z0=0)
              | bevel(top_rim, 0.06, segs=2)
              | mat("brick", color=(0.95,0.95,1.0), metallic=0.35, roughness=0.25)
          `,
          armorBrick: `
            p = box(1.0, 0.48, 0.44, z0=0)
              | bevel(top_rim, 0.05, segs=2)
              | cut(box(0.56, 0.22, 0.22, at=(0,0,0.42)))
              | mat("armor", color=(0.92,0.95,1.0), metallic=0.82, roughness=0.2)
          `,
          bombBrick: `
            p = box(0.96, 0.46, 0.36, z0=0)
              | bevel(vertical, 0.06, segs=2)
              | add(torus(0.18, 0.055, segs=18, rings=10, at=(0,0,0.38)))
              | mat("bomb", color=(0.98,0.22,0.18), metallic=0.65, roughness=0.22, emissive=(1.0,0.35,0.08), emissive_strength=1.5)
          `,
          paddle: `
            p = box(1.0, 0.28, 0.22, z0=0)
              | bevel(vertical, 0.06, segs=2)
              | bevel(top_rim, 0.035, segs=2)
              | add(cyl(0.05, 0.24, segs=12, axis=y, at=(-0.38, 0.12, 0.17)))
              | add(cyl(0.05, 0.24, segs=12, axis=y, at=(0.38, 0.12, 0.17)))
              | mat("paddle", color=(0.35,0.78,1.0), metallic=0.85, roughness=0.18, emissive=(0.18,0.48,0.95), emissive_strength=0.9)
          `,
          ball: `
            p = sphere(0.5, segs=18, rings=12)
              | mat("ball", color=(0.92,0.98,1.0), metallic=0.2, roughness=0.1, emissive=(0.35,0.85,1.0), emissive_strength=1.6)
          `,
          ufo: `
            p = torus(0.72, 0.22, segs=24, rings=12, at=(0,0,0))
              | add(sphere(0.42, segs=18, rings=10, at=(0,0,0.16)))
              | add(cone(0.30, 0.12, 0.26, at=(0,0,-0.20)))
              | mat("ufo", color=(0.72,0.32,0.98), metallic=0.88, roughness=0.18, emissive=(0.55,0.16,0.95), emissive_strength=1.1)
          `,
          drone: `
            p = cone(0.32, 0.05, 0.78)
              | rot(-90, 0, 0)
              | add(box(1.05, 0.26, 0.12, at=(0,-0.1,0)))
              | mat("drone", color=(0.2,0.92,0.84), metallic=0.85, roughness=0.2, emissive=(0.12,0.75,0.7), emissive_strength=1.0)
          `,
          coin: `
            p = gear(10, module=0.09, h=0.18, bore=0.18)
              | mat("gold", color=(1.0,0.84,0.22), metallic=0.94, roughness=0.16, emissive=(0.92,0.62,0.05), emissive_strength=0.85)
          `,
          crate: `
            p = box(0.72, 0.72, 0.72)
              | bevel(all, 0.08, segs=2)
              | mat("crate", color=(0.98,0.62,0.12), metallic=0.55, roughness=0.28, emissive=(0.85,0.42,0.05), emissive_strength=0.75)
          `
        };

        const templates = {};
        let builtCount = 0;
        let watertightCount = 0;

        async function parseGlbBytes(u8) {
          return new Promise((resolve, reject) => {
            const ab = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
            gltfLoader.parse(ab, '', (gltf) => resolve(gltf.scene), reject);
          });
        }

        const session = engine.createSession();
        try {
          for (const [key, code] of Object.entries(recipes)) {
            try {
              session.tx('reset');
              const obs = session.eval(code, { strict: true });
              const glb = session.exportBytes('glb');
              const sceneObj = await parseGlbBytes(glb);
              templates[key] = sceneObj;
              builtCount += 1;
              if (obs && obs.text && obs.text.includes('WT=ok')) watertightCount += 1;
            } catch (err) {
              console.warn(`[Agent3D mesh ${key}]`, err);
            }
          }
        } finally {
          session.free();
        }

        const elapsedMs = Math.round(performance.now() - t0);

        // Setup Three.js WebGL Renderer mounted cleanly inside #stageWrap
        const oldGl = document.getElementById('agent3dWebGL');
        if (oldGl) oldGl.remove();
        const oldHud = document.getElementById('agent3dHud');
        if (oldHud) oldHud.remove();

        const glCanvas = document.createElement('canvas');
        glCanvas.id = 'agent3dWebGL';
        glCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;';
        stageWrap.appendChild(glCanvas);

        const hudCanvas = document.createElement('canvas');
        hudCanvas.id = 'agent3dHud';
        hudCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:6;';
        stageWrap.appendChild(hudCanvas);

        const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(G.W, G.H, false);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.25;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x050816);
        scene.fog = new THREE.FogExp2(0x070b1e, 0.015);

        const camera = new THREE.PerspectiveCamera(48, G.W / G.H, 0.1, 140);

        // Lights
        scene.add(new THREE.HemisphereLight(0x88ccff, 0x1e1038, 1.35));
        const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
        keyLight.position.set(8, 22, 16);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xf472b6, 1.4);
        rimLight.position.set(-14, 12, -14);
        scene.add(rimLight);

        const ballLight = new THREE.PointLight(0x38bdf8, 4.5, 12, 1.6);
        scene.add(ballLight);

        const ufoLight = new THREE.PointLight(0xc084fc, 0, 12, 1.6);
        scene.add(ufoLight);

        // World dimensions
        const WORLD_W = 14;
        const WORLD_D = 20;

        // Glowing Arena Floor + Grid
        const floorMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(WORLD_W, WORLD_D),
          new THREE.MeshStandardMaterial({ color: 0x090f24, metalness: 0.75, roughness: 0.3 })
        );
        floorMesh.rotation.x = -Math.PI / 2;
        scene.add(floorMesh);

        const gridHelper = new THREE.GridHelper(WORLD_D, 20, 0x38bdf8, 0x1e3a5f);
        gridHelper.scale.set(WORLD_W / WORLD_D, 1, 1);
        gridHelper.position.y = 0.02;
        scene.add(gridHelper);

        // Glowing Side Rails & Back Wall
        const railMatL = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.2, metalness: 0.8, roughness: 0.2 });
        const railMatR = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xf472b6, emissiveIntensity: 1.2, metalness: 0.8, roughness: 0.2 });
        const railMatB = new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0xa78bfa, emissiveIntensity: 1.1, metalness: 0.8, roughness: 0.2 });

        const railL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, WORLD_D + 0.2), railMatL);
        railL.position.set(-WORLD_W / 2 - 0.09, 0.28, 0);
        scene.add(railL);

        const railR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, WORLD_D + 0.2), railMatR);
        railR.position.set(WORLD_W / 2 + 0.09, 0.28, 0);
        scene.add(railR);

        const railB = new THREE.Mesh(new THREE.BoxGeometry(WORLD_W + 0.36, 0.65, 0.22), railMatB);
        railB.position.set(0, 0.32, -WORLD_D / 2 - 0.11);
        scene.add(railB);

        // Retro Synthwave Horizon Sun + Starfield Points
        const sunMesh = new THREE.Mesh(
          new THREE.CircleGeometry(6.5, 40),
          new THREE.MeshBasicMaterial({ color: 0xf472b6 })
        );
        sunMesh.position.set(0, 4.2, -WORLD_D / 2 - 14);
        scene.add(sunMesh);

        const starGeo = new THREE.BufferGeometry();
        const starPos = new Float32Array(240 * 3);
        for (let i = 0; i < 240; i++) {
          starPos[i * 3] = (Math.random() - 0.5) * 60;
          starPos[i * 3 + 1] = 2 + Math.random() * 26;
          starPos[i * 3 + 2] = -12 - Math.random() * 45;
        }
        starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
        const starField = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.25 }));
        scene.add(starField);

        // Energy Shield Translucent Wall
        const shieldWall = new THREE.Mesh(
          new THREE.BoxGeometry(WORLD_W - 0.2, 0.9, 0.16),
          new THREE.MeshStandardMaterial({
            color: 0x2dd4bf,
            emissive: 0x2dd4bf,
            emissiveIntensity: 1.4,
            transparent: true,
            opacity: 0.45,
            roughness: 0.1
          })
        );
        shieldWall.position.set(0, 0.45, WORLD_D / 2 - 0.25);
        shieldWall.visible = false;
        scene.add(shieldWall);

        // Helper to clone an Agent3D template cleanly
        function cloneTemplate(name, fallbackGeo, fallbackColor) {
          const tpl = templates[name];
          if (tpl) {
            const clone = tpl.clone(true);
            clone.traverse((child) => {
              if (child.isMesh && child.material) {
                child.material = child.material.clone();
              }
            });
            return clone;
          }
          return new THREE.Mesh(fallbackGeo, new THREE.MeshStandardMaterial({ color: fallbackColor, metalness: 0.6, roughness: 0.3 }));
        }

        function setObjectColor(obj, hexColor, emissiveIntensity = 0.45) {
          const col = new THREE.Color(hexColor);
          obj.traverse((child) => {
            if (child.isMesh && child.material) {
              child.material.color.copy(col);
              if (child.material.emissive) {
                child.material.emissive.copy(col);
                child.material.emissiveIntensity = emissiveIntensity;
              }
            }
          });
        }

        // Core Agent3D-generated dynamic entities
        const paddleObj = cloneTemplate('paddle', new THREE.BoxGeometry(1, 0.25, 0.3), 0x38bdf8);
        scene.add(paddleObj);

        const ufoObj = cloneTemplate('ufo', new THREE.SphereGeometry(0.6, 16, 12), 0xa855f7);
        ufoObj.visible = false;
        scene.add(ufoObj);

        const ufoBeam = new THREE.Mesh(
          new THREE.ConeGeometry(1.15, 2.5, 20, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
        );
        ufoBeam.visible = false;
        scene.add(ufoBeam);

        const droneL = cloneTemplate('drone', new THREE.ConeGeometry(0.3, 0.7, 10), 0xa78bfa);
        const droneR = cloneTemplate('drone', new THREE.ConeGeometry(0.3, 0.7, 10), 0x2dd4bf);
        setObjectColor(droneL, '#a78bfa', 0.8);
        setObjectColor(droneR, '#2dd4bf', 0.8);
        scene.add(droneL);
        scene.add(droneR);

        // Reusable pools for bricks, balls, lasers, coins, powerups, crates
        const pools = {
          bricks: new Map(), // brick ref -> { obj, kind }
          balls: [],
          lasers: [],
          coins: [],
          powerups: [],
          crates: [],
          shockwaves: []
        };

        const laserGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8);
        laserGeo.rotateX(Math.PI / 2);
        const puGeo = new THREE.OctahedronGeometry(0.36, 0);
        const waveGeo = new THREE.RingGeometry(0.85, 1.0, 28);
        waveGeo.rotateX(-Math.PI / 2);

        const statusText = `Agent3D WASM · ${builtCount} CAD GLBs · WT=${watertightCount}/${builtCount} · ${elapsedMs}ms`;
        if (badge) badge.textContent = statusText;

        G.custom.a3d = {
          ready: true,
          THREE,
          renderer,
          scene,
          camera,
          glCanvas,
          hudCanvas,
          hudCtx: hudCanvas.getContext('2d'),
          WORLD_W,
          WORLD_D,
          ballLight,
          ufoLight,
          gridHelper,
          shieldWall,
          paddleObj,
          ufoObj,
          ufoBeam,
          droneL,
          droneR,
          pools,
          templates,
          cloneTemplate,
          setObjectColor,
          laserGeo,
          puGeo,
          waveGeo,
          statusText,
          lastW: 0,
          lastH: 0
        };

        G.toast(`Agent3D WASM Live! (${builtCount} PBR GLBs)`);
        G.playTone(587, 0.1, 'triangle', 0.08);
        setTimeout(() => G.playTone(880, 0.14, 'triangle', 0.08), 90);
      } catch (err) {
        console.error('[Agent3D boot failed]', err);
        if (badge) badge.textContent = 'Agent3D Error: ' + (err.message || err);
      } finally {
        G.custom.a3dBooting = false;
      }
    }

    bootAgent3DEngine();

    // Game helper functions
    function spawnUfo() {
      const fromLeft = Math.random() < 0.5;
      G.custom.ufo = {
        x: fromLeft ? -34 : G.W + 34,
        y: Math.max(150, G.H * 0.42),
        vx: fromLeft ? 2.2 : -2.2,
        w: 58,
        h: 22,
        hp: 3,
        maxHp: 3,
        hitFlash: 0,
        bob: 0
      };
      G.playTone(320, 0.14, 'sine', 0.08);
      setTimeout(() => G.playTone(460, 0.14, 'sine', 0.08), 110);
      G.addPopup(G.W / 2, Math.max(140, G.H * 0.36), 'AGENT3D UFO INCOMING!', '#e879f9', 1.2);
    }
    G.custom.spawnUfo = spawnUfo;
    G.custom.ufoCooldown = G.custom.ufoCooldown || 120;

    function dropCrate() {
      G.custom.crates.push({
        x: 40 + Math.random() * Math.max(80, G.W - 80),
        y: 10,
        vy: 1.55,
        sway: Math.random() * Math.PI * 2
      });
    }
    G.custom.dropCrate = dropCrate;

    function seedBombBricks(count = 3) {
      const candidates = G.bricks.filter((b) => !b.isBomb);
      for (let i = 0; i < count && candidates.length > 0; i++) {
        const idx = Math.floor(Math.random() * candidates.length);
        const pick = candidates.splice(idx, 1)[0];
        pick.isBomb = true;
        pick.color = '#ef4444';
        pick.hp = 1;
      }
    }
    G.custom.seedBombBricks = seedBombBricks;

    // Live Shop + Agent3D Toggle Bar
    const shop = document.createElement('div');
    shop.className = 'shop-bar';
    shop.innerHTML = `
      <span class="coin-pill" id="coinDisplay">¢ ${G.custom.coinCount}</span>
      <button class="shop-btn can-afford" id="toggle3DBtn" type="button">A3D: ON</button>
      <button class="shop-btn" id="buyShield" type="button">Shield 25¢</button>
      <button class="shop-btn" id="buyFire" type="button">Fire 35¢</button>
      <button class="shop-btn" id="buyMulti" type="button">Multi 40¢</button>
      <button class="shop-btn" id="buyNuke" type="button">Nuke 55¢</button>
    `;
    G.modBar.appendChild(shop);

    const coinDisplay = shop.querySelector('#coinDisplay');
    const toggle3DBtn = shop.querySelector('#toggle3DBtn');
    const buyShield = shop.querySelector('#buyShield');
    const buyFire = shop.querySelector('#buyFire');
    const buyMulti = shop.querySelector('#buyMulti');
    const buyNuke = shop.querySelector('#buyNuke');

    toggle3DBtn.addEventListener('click', () => {
      G.custom.mode3D = !G.custom.mode3D;
      toggle3DBtn.textContent = G.custom.mode3D ? 'A3D: ON' : 'A3D: 2D';
      if (G.custom.a3d) {
        G.custom.a3d.glCanvas.style.display = G.custom.mode3D ? 'block' : 'none';
        G.custom.a3d.hudCanvas.style.display = G.custom.mode3D ? 'block' : 'none';
      }
      if (badge) badge.style.display = G.custom.mode3D ? 'block' : 'none';
      G.playTone(G.custom.mode3D ? 680 : 420, 0.08, 'sine', 0.08);
    });

    function syncShopUI() {
      const c = G.custom.coinCount || 0;
      coinDisplay.textContent = `¢ ${c}`;
      localStorage.setItem('neonBreakerCoins', String(c));
      const setBtn = (btn, cost) => {
        btn.disabled = c < cost;
        btn.classList.toggle('can-afford', c >= cost);
      };
      setBtn(buyShield, 25);
      setBtn(buyFire, 35);
      setBtn(buyMulti, 40);
      setBtn(buyNuke, 55);
    }
    G.custom.syncShopUI = syncShopUI;
    syncShopUI();

    buyShield.addEventListener('click', () => {
      if (G.custom.coinCount < 25) return;
      G.custom.coinCount -= 25;
      G.custom.shieldHits = Math.min(5, (G.custom.shieldHits || 0) + 2);
      G.playTone(620, 0.14, 'sine', 0.1);
      G.addPopup(G.W / 2, G.H * 0.72, 'SHIELD UP!', '#2dd4bf', 1.1);
      syncShopUI();
    });

    buyFire.addEventListener('click', () => {
      if (G.custom.coinCount < 35) return;
      G.custom.coinCount -= 35;
      G.fireTimer = Math.max(G.fireTimer, 480);
      G.playTone(760, 0.14, 'triangle', 0.1);
      G.addPopup(G.W / 2, G.H * 0.72, 'FIREBALL!', '#fb923c', 1.1);
      syncShopUI();
    });

    buyMulti.addEventListener('click', () => {
      if (G.custom.coinCount < 40) return;
      G.custom.coinCount -= 40;
      const base = G.balls[0];
      if (base && G.balls.length < 9) {
        for (const delta of [-0.35, 0.35]) {
          const ang = Math.atan2(base.vy, base.vx) + delta;
          G.balls.push({
            x: base.x,
            y: base.y,
            r: base.r,
            vx: Math.cos(ang) * base.speed,
            vy: Math.sin(ang) * base.speed,
            speed: base.speed,
            stuck: false,
            trail: []
          });
        }
      } else {
        G.spawnBall(false);
        G.spawnBall(false);
      }
      G.playTone(840, 0.14, 'sine', 0.1);
      G.addPopup(G.W / 2, G.H * 0.72, 'MULTI-BALL!', '#c084fc', 1.1);
      syncShopUI();
    });

    buyNuke.addEventListener('click', () => {
      if (G.custom.coinCount < 55) return;
      G.custom.coinCount -= 55;
      G.shake = 14;
      G.playTone(95, 0.35, 'sawtooth', 0.13);
      G.addPopup(G.W / 2, G.H * 0.45, 'ORBITAL NUKE!', '#f43f5e', 1.4);
      const hits = Math.min(10, G.bricks.length);
      for (let k = 0; k < hits; k++) {
        const bi = Math.floor(Math.random() * G.bricks.length);
        const br = G.bricks[bi];
        if (!br) break;
        const bx = br.x + br.w / 2;
        const by = br.y + br.h / 2;
        G.custom.bolts.push({ x1: G.W / 2, y1: 0, x2: bx, y2: by, life: 1.2 });
        G.custom.shockwaves.push({ x: bx, y: by, r: 8, maxR: 60, alpha: 0.9 });
        G.damageBrick(bi, 3, bx, by);
      }
      syncShopUI();
    });

    G.custom.padKeys = { left: false, right: false, fire: false };

    if (G.legendEl) {
      G.legendEl.innerHTML = `
        <span class="pill"><i class="dot" style="background:#38bdf8"></i>W: Wide</span>
        <span class="pill"><i class="dot" style="background:#c084fc"></i>M: Multi</span>
        <span class="pill"><i class="dot" style="background:#fb923c"></i>F: Fire</span>
        <span class="pill"><i class="dot" style="background:#f43f5e"></i>L: Lasers</span>
        <span class="pill"><i class="dot" style="background:#2dd4bf"></i>S: Shield</span>
        <span class="pill"><i class="dot" style="background:#fde047"></i>Agent3D CAD</span>
      `;
    }

    // Mobile keypad
    const old = document.getElementById('mobileKeypad');
    if (old) old.remove();

    const keypad = document.createElement('div');
    keypad.id = 'mobileKeypad';
    keypad.className = 'mobile-keypad';
    keypad.innerHTML = `
      <button class="kp-btn" id="kpLeft" type="button" aria-label="Move Left">◀ LEFT</button>
      <button class="kp-btn kp-center" id="kpAction" type="button" aria-label="Fire or Launch">⚡ FIRE</button>
      <button class="kp-btn" id="kpRight" type="button" aria-label="Move Right">RIGHT ▶</button>
    `;

    const app = document.querySelector('.app');
    const legend = document.getElementById('legend');
    if (app && legend) app.insertBefore(keypad, legend);
    else if (app) app.appendChild(keypad);

    const leftBtn = keypad.querySelector('#kpLeft');
    const rightBtn = keypad.querySelector('#kpRight');
    const actionBtn = keypad.querySelector('#kpAction');

    function fireTwinLasers() {
      if (G.state !== 'playing') return;
      if (G.custom.laserCooldown > 0) return;
      const rapid = G.custom.laserTimer > 0;
      G.custom.laserCooldown = rapid ? 9 : 26;
      const py = G.paddle.y - 4;
      G.custom.lasers.push(
        { x: G.paddle.x + 10, y: py, vy: -11.5, color: rapid ? '#f43f5e' : '#38bdf8' },
        { x: G.paddle.x + G.paddle.w - 10, y: py, vy: -11.5, color: rapid ? '#f43f5e' : '#38bdf8' }
      );
      G.playTone(rapid ? 920 : 720, 0.05, 'sawtooth', 0.045);
    }

    function bindHold(btn, dir) {
      const start = (e) => {
        e.preventDefault();
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        G.custom.padKeys[dir] = true;
        btn.classList.add('pressed');
      };
      const end = (e) => {
        e.preventDefault();
        G.custom.padKeys[dir] = false;
        btn.classList.remove('pressed');
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointercancel', end);
      btn.addEventListener('lostpointercapture', end);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    bindHold(leftBtn, 'left');
    bindHold(rightBtn, 'right');

    actionBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { actionBtn.setPointerCapture(e.pointerId); } catch (_) {}
      actionBtn.classList.add('pressed');
      G.custom.padKeys.fire = true;
      if (G.state !== 'playing') {
        const startBtn = document.getElementById('startBtn');
        if (startBtn) startBtn.click();
        return;
      }
      let launched = false;
      for (const b of G.balls) {
        if (b.stuck) {
          b.stuck = false;
          launched = true;
        }
      }
      if (launched) G.playTone(580, 0.08, 'sine', 0.08);
      else fireTwinLasers();
    });
    const endAction = (e) => {
      e.preventDefault();
      G.custom.padKeys.fire = false;
      actionBtn.classList.remove('pressed');
    };
    actionBtn.addEventListener('pointerup', endAction);
    actionBtn.addEventListener('pointercancel', endAction);
    actionBtn.addEventListener('lostpointercapture', endAction);
    actionBtn.addEventListener('contextmenu', (e) => e.preventDefault());

    G.custom.fireTwinLasers = fireTwinLasers;
  },

  onCleanup(G) {
    if (G.custom.padKeys) {
      G.custom.padKeys.left = false;
      G.custom.padKeys.right = false;
      G.custom.padKeys.fire = false;
    }
    const old = document.getElementById('mobileKeypad');
    if (old) old.remove();
  },

  onLevelBuild(G, lvl) {
    if (G.custom.seedBombBricks) G.custom.seedBombBricks(Math.min(5, 2 + lvl));
  },

  onBrickBreak(G, br) {
    if (!br) return;
    const cx = br.x + br.w / 2;
    const cy = br.y + br.h / 2;
    if (br.isBomb) {
      G.custom.pendingExplosions.push({ x: cx, y: cy, radius: Math.max(92, G.W * 0.24) });
    }
    if (Math.random() < 0.38) G.custom.pendingZaps.push({ x: cx, y: cy });
    if (G.custom.feverTimer > 0) {
      G.score += 15;
      G.updateHUD();
    } else {
      G.custom.feverCharge = Math.min(100, (G.custom.feverCharge || 0) + 12);
      if (G.custom.feverCharge >= 100) {
        G.custom.feverCharge = 0;
        G.custom.feverTimer = 460;
        G.custom.laserTimer = Math.max(G.custom.laserTimer, 460);
        G.shake = 8;
        G.playTone(523, 0.1, 'triangle', 0.1);
        setTimeout(() => G.playTone(659, 0.1, 'triangle', 0.1), 80);
        setTimeout(() => G.playTone(784, 0.15, 'triangle', 0.1), 160);
        G.addPopup(G.W / 2, G.H * 0.48, 'HYPERDRIVE FEVER 2X!', '#f472b6', 1.5);
      }
    }
    if (Math.random() < 0.45) {
      G.custom.coins.push({
        x: cx,
        y: cy,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -1.4 - Math.random() * 1.1,
        val: br.isBomb ? 15 : 5,
        spin: Math.random() * Math.PI * 2
      });
    }
  },

  onPowerupSpawn(G, x, y) {
    if (Math.random() > G.config.powerupChance + 0.05) return true;
    const types = [
      { kind: 'W', color: '#38bdf8' },
      { kind: 'M', color: '#c084fc' },
      { kind: 'F', color: '#fb923c' },
      { kind: 'L', color: '#f43f5e' },
      { kind: 'S', color: '#2dd4bf' },
      { kind: '+', color: '#4ade80' }
    ];
    const pick = types[Math.floor(Math.random() * types.length)];
    G.powerups.push({ x, y, vy: 2.6, r: 12, kind: pick.kind, color: pick.color });
    return true;
  },

  onPowerupCollect(G, p) {
    if (p.kind === 'L') {
      G.custom.laserTimer = 420;
      G.playTone(880, 0.12, 'sawtooth', 0.07);
      G.addPopup(p.x, G.H * 0.72, 'RAPID LASERS!', '#f43f5e', 1.1);
      return true;
    }
    if (p.kind === 'S') {
      G.custom.shieldHits = Math.min(5, (G.custom.shieldHits || 0) + 2);
      G.playTone(540, 0.14, 'sine', 0.09);
      G.addPopup(p.x, G.H * 0.72, 'ENERGY SHIELD!', '#2dd4bf', 1.1);
      return true;
    }
    return false;
  },

  onStep(G) {
    const targetCam = ((G.paddle.x + G.paddle.w / 2) / G.W - 0.5) * 2.2;
    G.custom.camX = (G.custom.camX || 0) + (targetCam - (G.custom.camX || 0)) * 0.08;

    function hitUfo(dmg, hx, hy) {
      const u = G.custom.ufo;
      if (!u) return;
      u.hp -= dmg;
      u.hitFlash = 8;
      G.emitParticles(hx, hy, '#e879f9', 12);
      G.playTone(560, 0.08, 'square', 0.07);
      if (u.hp <= 0) {
        G.shake = 10;
        G.score += 250;
        G.updateHUD();
        G.emitParticles(u.x, u.y, '#c084fc', 30);
        G.playTone(180, 0.28, 'sawtooth', 0.11);
        G.addPopup(G.W / 2, G.H * 0.45, 'UFO DESTROYED! +250', '#e879f9', 1.4);
        G.custom.shockwaves.push({ x: u.x, y: u.y, r: 12, maxR: 110, alpha: 1 });
        for (let k = 0; k < 5; k++) {
          G.custom.coins.push({
            x: u.x + (Math.random() - 0.5) * 28,
            y: u.y,
            vx: (Math.random() - 0.5) * 3,
            vy: -2.2 - Math.random() * 1.5,
            val: 10,
            spin: Math.random() * 6
          });
        }
        G.powerups.push({ x: u.x, y: u.y, vy: 2.5, r: 12, kind: 'L', color: '#f43f5e' });
        G.custom.ufo = null;
        G.custom.ufoCooldown = 650;
      }
    }

    if (G.custom.ufo) {
      const u = G.custom.ufo;
      u.bob += 0.07;
      u.x += u.vx;
      u.y += Math.sin(u.bob) * 0.65;
      if (u.hitFlash > 0) u.hitFlash -= 1;
      if (u.x < 34 && u.vx < 0) u.vx = Math.abs(u.vx);
      if (u.x > G.W - 34 && u.vx > 0) u.vx = -Math.abs(u.vx);
      for (const b of G.balls) {
        if (!b.stuck && Math.abs(b.x - u.x) <= u.w / 2 + b.r && Math.abs(b.y - u.y) <= u.h / 2 + b.r) {
          b.vy = -b.vy;
          hitUfo(1, b.x, b.y);
          break;
        }
      }
    } else {
      G.custom.ufoCooldown = (G.custom.ufoCooldown || 0) - 1;
      if (G.custom.ufoCooldown <= 0 && G.custom.spawnUfo) G.custom.spawnUfo();
    }

    const zaps = G.custom.pendingZaps || [];
    if (zaps.length > 0) {
      const zbatch = zaps.splice(0, 3);
      for (const z of zbatch) {
        let bestIdx = -1;
        let bestDist = 170;
        for (let bi = 0; bi < G.bricks.length; bi++) {
          const br = G.bricks[bi];
          const d = Math.hypot(br.x + br.w / 2 - z.x, br.y + br.h / 2 - z.y);
          if (d > 8 && d < bestDist) {
            bestDist = d;
            bestIdx = bi;
          }
        }
        if (bestIdx >= 0) {
          const target = G.bricks[bestIdx];
          const tx = target.x + target.w / 2;
          const ty = target.y + target.h / 2;
          G.custom.bolts.push({ x1: z.x, y1: z.y, x2: tx, y2: ty, life: 1 });
          G.playTone(1180, 0.06, 'sawtooth', 0.05);
          G.damageBrick(bestIdx, 1, tx, ty);
        }
      }
    }
    for (let i = G.custom.bolts.length - 1; i >= 0; i--) {
      G.custom.bolts[i].life -= 0.1;
      if (G.custom.bolts[i].life <= 0) G.custom.bolts.splice(i, 1);
    }

    const pending = G.custom.pendingExplosions || [];
    if (pending.length > 0) {
      const batch = pending.splice(0, pending.length);
      for (const ex of batch) {
        G.shake = 10;
        G.score += 50;
        G.emitParticles(ex.x, ex.y, '#f97316', 24);
        G.playTone(110, 0.24, 'sawtooth', 0.12);
        G.addPopup(G.W / 2, G.H * 0.42, 'BOOM! +50', '#fb923c', 1.15);
        G.custom.shockwaves.push({ x: ex.x, y: ex.y, r: 10, maxR: ex.radius, alpha: 1 });
        for (let bi = G.bricks.length - 1; bi >= 0; bi--) {
          const br = G.bricks[bi];
          const cx = br.x + br.w / 2;
          const cy = br.y + br.h / 2;
          if (Math.hypot(cx - ex.x, cy - ex.y) <= ex.radius) G.damageBrick(bi, 2, cx, cy);
        }
      }
      G.updateHUD();
    }

    for (let i = G.custom.shockwaves.length - 1; i >= 0; i--) {
      const w = G.custom.shockwaves[i];
      w.r += (w.maxR - w.r) * 0.22 + 3.5;
      w.alpha -= 0.055;
      if (w.alpha <= 0) G.custom.shockwaves.splice(i, 1);
    }

    const pcx = G.paddle.x + G.paddle.w / 2;
    for (let i = G.custom.coins.length - 1; i >= 0; i--) {
      const c = G.custom.coins[i];
      c.vy = Math.min(4.6, c.vy + 0.1);
      c.x += c.vx;
      c.y += c.vy;
      c.spin += 0.18;
      if (Math.hypot(pcx - c.x, G.paddle.y - c.y) < 110) c.x += (pcx - c.x) * 0.09;
      if (
        c.y + 9 >= G.paddle.y &&
        c.y - 9 <= G.paddle.y + G.paddle.h + 6 &&
        c.x >= G.paddle.x - 10 &&
        c.x <= G.paddle.x + G.paddle.w + 10
      ) {
        G.custom.coinCount += c.val;
        if (G.custom.syncShopUI) G.custom.syncShopUI();
        G.playTone(1040, 0.06, 'sine', 0.07);
        G.addPopup(G.W / 2, G.H * 0.78, `+${c.val}¢`, '#fde047', 0.7);
        G.custom.coins.splice(i, 1);
        continue;
      }
      if (c.y > G.H + 16) G.custom.coins.splice(i, 1);
    }

    const pk = G.custom.padKeys;
    if (pk) {
      const stepPx = Math.max(7.5, G.W * 0.02);
      if (pk.left) {
        G.paddle.targetX = Math.max(8, G.paddle.targetX - stepPx);
        G.paddle.x += (G.paddle.targetX - G.paddle.x) * 0.55;
      }
      if (pk.right) {
        G.paddle.targetX = Math.min(G.W - G.paddle.w - 8, G.paddle.targetX + stepPx);
        G.paddle.x += (G.paddle.targetX - G.paddle.x) * 0.55;
      }
      if (pk.fire && G.custom.fireTwinLasers) G.custom.fireTwinLasers();
    }

    if (G.custom.laserCooldown > 0) G.custom.laserCooldown -= 1;
    if (G.custom.laserTimer > 0) {
      G.custom.laserTimer -= 1;
      if (G.custom.laserTimer % 12 === 0 && G.custom.fireTwinLasers) {
        G.custom.laserCooldown = 0;
        G.custom.fireTwinLasers();
      }
    }

    if (G.custom.feverTimer > 0) {
      G.custom.feverTimer -= 1;
      if (G.custom.feverTimer === 0) G.config.paddleColors = ['#38bdf8', '#a78bfa', '#f472b6'];
    }

    G.custom.crateTimer = (G.custom.crateTimer || 0) + 1;
    if (G.custom.crateTimer >= 580 && G.custom.dropCrate) {
      G.custom.crateTimer = 0;
      G.custom.dropCrate();
    }
    for (let i = G.custom.crates.length - 1; i >= 0; i--) {
      const cr = G.custom.crates[i];
      cr.sway += 0.06;
      cr.y += cr.vy;
      cr.x += Math.sin(cr.sway) * 0.9;
      if (
        cr.y + 13 >= G.paddle.y &&
        cr.y - 13 <= G.paddle.y + G.paddle.h + 6 &&
        cr.x >= G.paddle.x - 14 &&
        cr.x <= G.paddle.x + G.paddle.w + 14
      ) {
        const roll = Math.floor(Math.random() * 4);
        G.playTone(700, 0.1, 'triangle', 0.1);
        setTimeout(() => G.playTone(1050, 0.14, 'triangle', 0.1), 90);
        if (roll === 0) {
          G.custom.coinCount += 50;
          if (G.custom.syncShopUI) G.custom.syncShopUI();
          G.addPopup(G.W / 2, G.H * 0.72, 'JACKPOT +50¢!', '#fde047', 1.3);
        } else if (roll === 1) {
          G.custom.laserTimer = Math.max(G.custom.laserTimer, 480);
          G.addPopup(G.W / 2, G.H * 0.72, 'LASER STORM!', '#f43f5e', 1.3);
        } else if (roll === 2) {
          G.custom.shieldHits = Math.min(5, (G.custom.shieldHits || 0) + 3);
          G.addPopup(G.W / 2, G.H * 0.72, 'SUPER SHIELD!', '#2dd4bf', 1.3);
        } else {
          if (G.balls.length < 9) { G.spawnBall(false); G.spawnBall(false); }
          G.addPopup(G.W / 2, G.H * 0.72, 'BONUS BALLS!', '#c084fc', 1.3);
        }
        G.custom.crates.splice(i, 1);
        continue;
      }
      if (cr.y > G.H + 24) G.custom.crates.splice(i, 1);
    }

    G.custom.droneTick = (G.custom.droneTick || 0) + 1;
    if (G.custom.droneTick % 75 === 0) {
      const ly = G.paddle.y - 18;
      const lx = Math.max(14, G.paddle.x - 18);
      const rx = Math.min(G.W - 14, G.paddle.x + G.paddle.w + 18);
      G.custom.lasers.push(
        { x: lx, y: ly, vy: -9.5, color: '#a78bfa' },
        { x: rx, y: ly, vy: -9.5, color: '#2dd4bf' }
      );
      G.playTone(980, 0.04, 'sine', 0.03);
    }

    for (let li = G.custom.lasers.length - 1; li >= 0; li--) {
      const l = G.custom.lasers[li];
      l.y += l.vy;
      if (l.y < -14) { G.custom.lasers.splice(li, 1); continue; }
      if (G.custom.ufo) {
        const u = G.custom.ufo;
        if (Math.abs(l.x - u.x) <= u.w / 2 && Math.abs(l.y - u.y) <= u.h / 2 + 6) {
          hitUfo(1, l.x, l.y);
          G.custom.lasers.splice(li, 1);
          continue;
        }
      }
      let hit = false;
      for (let bi = G.bricks.length - 1; bi >= 0; bi--) {
        const br = G.bricks[bi];
        if (l.x >= br.x && l.x <= br.x + br.w && l.y <= br.y + br.h && l.y + 12 >= br.y) {
          G.damageBrick(bi, 1, l.x, l.y);
          hit = true;
          break;
        }
      }
      if (hit) G.custom.lasers.splice(li, 1);
    }

    if (G.custom.shieldHits > 0) {
      const shieldY = G.H - 10;
      for (const b of G.balls) {
        if (!b.stuck && b.vy > 0 && b.y + b.r >= shieldY) {
          b.y = shieldY - b.r - 1;
          b.vy = -Math.abs(b.vy);
          G.custom.shieldHits -= 1;
          G.shake = 4;
          G.playTone(620, 0.14, 'sine', 0.1);
          G.addPopup(G.W / 2, G.H * 0.84, G.custom.shieldHits > 0 ? `SHIELD (${G.custom.shieldHits})` : 'SHIELD BROKEN!', '#2dd4bf', 1);
        }
      }
    }
  },

  onDrawForeground(G, ctx) {
    const a3d = G.custom.a3d;
    if (!G.custom.mode3D || !a3d || !a3d.ready) return;

    const now = performance.now();
    const { THREE, renderer, scene, camera, WORLD_W, WORLD_D, pools, cloneTemplate, setObjectColor } = a3d;

    // Keep WebGL & HUD overlay synced to container size
    if (a3d.lastW !== G.W || a3d.lastH !== G.H) {
      a3d.lastW = G.W;
      a3d.lastH = G.H;
      renderer.setSize(G.W, G.H, false);
      camera.aspect = G.W / G.H;
      camera.updateProjectionMatrix();
      a3d.hudCanvas.width = Math.floor(G.W * G.dpr);
      a3d.hudCanvas.height = Math.floor(G.H * G.dpr);
      a3d.hudCtx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    }

    const toX = (gx) => (gx / G.W - 0.5) * WORLD_W;
    const toZ = (gy) => (gy / G.H - 0.5) * WORLD_D;
    const scaleX = WORLD_W / G.W;
    const scaleZ = WORLD_D / G.H;

    // Fit full 3D arena comfortably in portrait or landscape!
    const vFovRad = (camera.fov * Math.PI) / 180;
    const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * camera.aspect);
    const distNeeded = (WORLD_W * 0.54) / Math.max(0.24, Math.tan(hFovRad / 2));
    const camSway = G.custom.camX || 0;
    const shakeX = G.shake > 0.3 ? (Math.random() - 0.5) * G.shake * 0.04 : 0;
    const shakeY = G.shake > 0.3 ? (Math.random() - 0.5) * G.shake * 0.04 : 0;

    camera.position.set(camSway + shakeX, Math.max(13, distNeeded * 0.62) + shakeY, WORLD_D * 0.5 + Math.max(11, distNeeded * 0.62));
    camera.lookAt(camSway * 0.3, 0, 0.8);

    // Sync Bricks (Agent3D beveled / armored / bomb CAD GLBs!)
    const activeSet = new Set(G.bricks);
    for (const [br, entry] of pools.bricks.entries()) {
      if (!activeSet.has(br)) {
        scene.remove(entry.obj);
        pools.bricks.delete(br);
      }
    }
    for (const br of G.bricks) {
      const wantKind = br.isBomb ? 'bombBrick' : (br.hp > 1 ? 'armorBrick' : 'brick');
      let entry = pools.bricks.get(br);
      if (!entry || entry.kind !== wantKind) {
        if (entry) scene.remove(entry.obj);
        const obj = cloneTemplate(wantKind, new THREE.BoxGeometry(1, 0.38, 0.48), br.color);
        if (!br.isBomb) setObjectColor(obj, br.color, br.hp > 1 ? 0.55 : 0.4);
        scene.add(obj);
        entry = { obj, kind: wantKind };
        pools.bricks.set(br, entry);
      }
      entry.obj.position.set(toX(br.x + br.w / 2), 0.05, toZ(br.y + br.h / 2));
      entry.obj.scale.set(br.w * scaleX * 0.96, 1.35, br.h * scaleZ * 1.9);
      if (br.isBomb) {
        const s = 1 + 0.06 * Math.sin(now * 0.015);
        entry.obj.scale.multiplyScalar(s);
      }
    }

    // Sync Agent3D Hover Paddle
    const pw = G.paddle.w * scaleX;
    a3d.paddleObj.position.set(toX(G.paddle.x + G.paddle.w / 2), 0.16, toZ(G.paddle.y + G.paddle.h / 2));
    a3d.paddleObj.scale.set(pw, 1.6, 1.8);
    if (G.custom.feverTimer > 0) {
      const hue = ((now * 0.25) % 360) / 360;
      const col = new THREE.Color().setHSL(hue, 0.95, 0.62);
      setObjectColor(a3d.paddleObj, col, 1.1);
    } else if (G.custom.laserTimer > 0) {
      setObjectColor(a3d.paddleObj, '#f43f5e', 0.95);
    } else {
      setObjectColor(a3d.paddleObj, '#38bdf8', 0.85);
    }

    // Sync Agent3D Wingman Auto-Drones
    const bob = Math.sin(now * 0.008) * 0.22;
    const dZ = toZ(G.paddle.y - 16);
    a3d.droneL.position.set(toX(Math.max(14, G.paddle.x - 18)), 0.72 + bob, dZ);
    a3d.droneR.position.set(toX(Math.min(G.W - 14, G.paddle.x + G.paddle.w + 18)), 0.72 - bob, dZ);
    a3d.droneL.scale.setScalar(0.65);
    a3d.droneR.scale.setScalar(0.65);

    // Sync Agent3D Balls + Dynamic PointLight
    while (pools.balls.length < G.balls.length) {
      const m = cloneTemplate('ball', new THREE.SphereGeometry(0.5, 16, 12), 0x7dd3fc);
      scene.add(m);
      pools.balls.push(m);
    }
    for (let i = 0; i < pools.balls.length; i++) {
      const obj = pools.balls[i];
      if (i < G.balls.length) {
        const b = G.balls[i];
        obj.visible = true;
        obj.position.set(toX(b.x), 0.42, toZ(b.y));
        const rScale = b.r * scaleX * 2.1;
        obj.scale.setScalar(rScale);
        obj.rotation.x += 0.08;
        obj.rotation.y += 0.1;
        setObjectColor(obj, G.fireTimer > 0 ? '#fb923c' : '#7dd3fc', G.fireTimer > 0 ? 1.8 : 1.3);
        if (i === 0) {
          a3d.ballLight.position.set(obj.position.x, 1.4, obj.position.z);
          a3d.ballLight.color.set(G.fireTimer > 0 ? 0xfb923c : 0x38bdf8);
        }
      } else {
        obj.visible = false;
      }
    }

    // Sync Agent3D UFO Mothership + Tractor Beam
    if (G.custom.ufo) {
      const u = G.custom.ufo;
      a3d.ufoObj.visible = true;
      a3d.ufoBeam.visible = true;
      const ux = toX(u.x);
      const uz = toZ(u.y);
      const uy = 2.0 + Math.sin(u.bob) * 0.25;
      a3d.ufoObj.position.set(ux, uy, uz);
      a3d.ufoObj.scale.setScalar(1.3);
      a3d.ufoObj.rotation.y += 0.05;
      setObjectColor(a3d.ufoObj, u.hitFlash > 0 ? '#ffffff' : '#c084fc', u.hitFlash > 0 ? 2.5 : 1.0);
      a3d.ufoBeam.position.set(ux, uy * 0.5, uz);
      a3d.ufoLight.position.set(ux, uy, uz);
      a3d.ufoLight.intensity = 4.5;
    } else {
      a3d.ufoObj.visible = false;
      a3d.ufoBeam.visible = false;
      a3d.ufoLight.intensity = 0;
    }

    // Sync Lasers
    const lasers = G.custom.lasers || [];
    while (pools.lasers.length < lasers.length) {
      const m = new THREE.Mesh(a3d.laserGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      scene.add(m);
      pools.lasers.push(m);
    }
    for (let i = 0; i < pools.lasers.length; i++) {
      const m = pools.lasers[i];
      if (i < lasers.length) {
        const l = lasers[i];
        m.visible = true;
        m.position.set(toX(l.x), 0.45, toZ(l.y));
        m.material.color.set(l.color);
      } else {
        m.visible = false;
      }
    }

    // Sync Agent3D Involute Gear Coins!
    const coins = G.custom.coins || [];
    while (pools.coins.length < coins.length) {
      const m = cloneTemplate('coin', new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12), 0xfde047);
      scene.add(m);
      pools.coins.push(m);
    }
    for (let i = 0; i < pools.coins.length; i++) {
      const m = pools.coins[i];
      if (i < coins.length) {
        const c = coins[i];
        m.visible = true;
        m.position.set(toX(c.x), 0.45, toZ(c.y));
        m.scale.setScalar(0.52);
        m.rotation.set(Math.PI / 2, c.spin, 0);
      } else {
        m.visible = false;
      }
    }

    // Sync Power-ups
    while (pools.powerups.length < G.powerups.length) {
      const m = new THREE.Mesh(a3d.puGeo, new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.2, metalness: 0.7, roughness: 0.2 }));
      scene.add(m);
      pools.powerups.push(m);
    }
    for (let i = 0; i < pools.powerups.length; i++) {
      const m = pools.powerups[i];
      if (i < G.powerups.length) {
        const p = G.powerups[i];
        m.visible = true;
        m.position.set(toX(p.x), 0.5, toZ(p.y));
        m.rotation.y = now * 0.005;
        m.rotation.x = now * 0.003;
        m.material.color.set(p.color);
        m.material.emissive.set(p.color);
      } else {
        m.visible = false;
      }
    }

    // Sync Agent3D Mystery Crates
    const crates = G.custom.crates || [];
    while (pools.crates.length < crates.length) {
      const m = cloneTemplate('crate', new THREE.BoxGeometry(0.7, 0.7, 0.7), 0xf59e0b);
      scene.add(m);
      pools.crates.push(m);
    }
    for (let i = 0; i < pools.crates.length; i++) {
      const m = pools.crates[i];
      if (i < crates.length) {
        const cr = crates[i];
        m.visible = true;
        m.position.set(toX(cr.x), 0.75, toZ(cr.y));
        m.scale.setScalar(0.95);
        m.rotation.y = now * 0.003;
        m.rotation.z = Math.sin(cr.sway) * 0.25;
      } else {
        m.visible = false;
      }
    }

    // Sync Shockwaves
    const waves = G.custom.shockwaves || [];
    while (pools.shockwaves.length < waves.length) {
      const m = new THREE.Mesh(a3d.waveGeo, new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
      scene.add(m);
      pools.shockwaves.push(m);
    }
    for (let i = 0; i < pools.shockwaves.length; i++) {
      const m = pools.shockwaves[i];
      if (i < waves.length) {
        const w = waves[i];
        m.visible = true;
        m.position.set(toX(w.x), 0.08, toZ(w.y));
        m.scale.setScalar(Math.max(0.2, w.r * scaleX));
        m.material.opacity = Math.max(0, w.alpha);
      } else {
        m.visible = false;
      }
    }

    // Energy Shield Wall
    a3d.shieldWall.visible = G.custom.shieldHits > 0;
    if (a3d.shieldWall.visible) {
      a3d.shieldWall.material.opacity = 0.32 + 0.16 * Math.sin(now * 0.01);
    }

    // Render real WebGL 3D scene!
    renderer.render(scene, camera);

    // Draw crisp HUD overlay (Fever Gauge + Popups + Lightning) on top of WebGL
    const hctx = a3d.hudCtx;
    hctx.clearRect(0, 0, G.W, G.H);

    // Fever Gauge
    const pct = G.custom.feverTimer > 0 ? (G.custom.feverTimer / 460) : ((G.custom.feverCharge || 0) / 100);
    hctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    hctx.fillRect(14, 10, G.W - 28, 6);
    const fg = hctx.createLinearGradient(14, 10, G.W - 14, 10);
    fg.addColorStop(0, '#38bdf8');
    fg.addColorStop(0.5, '#c084fc');
    fg.addColorStop(1, '#f472b6');
    hctx.fillStyle = fg;
    hctx.fillRect(14, 10, (G.W - 28) * Math.max(0, Math.min(1, pct)), 6);

    if (G.custom.feverTimer > 0) {
      const hue = (now * 0.25) % 360;
      hctx.strokeStyle = `hsla(${hue}, 95%, 65%, 0.78)`;
      hctx.lineWidth = 4;
      hctx.strokeRect(2, 2, G.W - 4, G.H - 4);
    }

    // Project 3D Chain Lightning bolts through Three.js camera onto HUD overlay!
    const tmpV = new THREE.Vector3();
    function project3D(wx, wy, wz) {
      tmpV.set(wx, wy, wz).project(camera);
      return {
        x: (tmpV.x * 0.5 + 0.5) * G.W,
        y: (-tmpV.y * 0.5 + 0.5) * G.H
      };
    }

    for (const b of (G.custom.bolts || [])) {
      const p1 = project3D(toX(b.x1), 0.55, toZ(b.y1));
      const p2 = project3D(toX(b.x2), 0.55, toZ(b.y2));
      hctx.save();
      hctx.strokeStyle = `rgba(125, 211, 252, ${Math.max(0, b.life).toFixed(2)})`;
      hctx.shadowColor = '#38bdf8';
      hctx.shadowBlur = 14;
      hctx.lineWidth = 3;
      hctx.beginPath();
      hctx.moveTo(p1.x, p1.y);
      hctx.lineTo((p1.x + p2.x) / 2 + (Math.random() - 0.5) * 20, (p1.y + p2.y) / 2 + (Math.random() - 0.5) * 14);
      hctx.lineTo(p2.x, p2.y);
      hctx.stroke();
      hctx.restore();
    }

    // Project 3D particle sparks
    for (const pt of G.particles) {
      const pp = project3D(toX(pt.x), 0.5, toZ(pt.y));
      hctx.globalAlpha = Math.max(0, pt.life);
      hctx.fillStyle = pt.color;
      hctx.beginPath();
      hctx.arc(pp.x, pp.y, pt.r, 0, Math.PI * 2);
      hctx.fill();
    }
    hctx.globalAlpha = 1;

    // Project 3D popups onto HUD overlay
    for (const p of G.popups) {
      hctx.save();
      hctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      hctx.font = '800 15px sans-serif';
      hctx.textAlign = 'center';
      hctx.shadowColor = '#000000';
      hctx.shadowBlur = 8;
      hctx.fillStyle = p.color;
      hctx.fillText(p.text, p.x, p.y);
      hctx.restore();
    }
  }
});
