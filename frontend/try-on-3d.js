(function () {
  'use strict';

  const TEMP_COLORS = {
    warm: { hex: 0xffb85c, emissive: 0xffcc7a },
    neutral: { hex: 0xfff0d6, emissive: 0xfff5e4 },
    cool: { hex: 0xd8ecff, emissive: 0xeaf5ff }
  };

  const AMBIENT_CFG = {
    day: { hemi: 1.05, sun: 1.15, windowGlow: 0xfff7ea, bg: 0xd9d2c7 },
    evening: { hemi: 0.48, sun: 0.35, windowGlow: 0xffb478, bg: 0x2a241f },
    night: { hemi: 0.16, sun: 0.06, windowGlow: 0x26344a, bg: 0x111318 }
  };

  function createLightOakTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c8aa84';
    ctx.fillRect(0, 0, 512, 512);
    const planks = 10;
    const h = 512 / planks;
    for (let i = 0; i < planks; i++) {
      const shade = ((i * 13) % 14) - 7;
      ctx.fillStyle = `rgb(${198 + shade}, ${168 + shade}, ${132 + shade})`;
      ctx.fillRect(0, i * h, 512, h - 1.5);
      // Plank seam
      ctx.fillStyle = 'rgba(95, 70, 45, 0.22)';
      ctx.fillRect(0, (i + 1) * h - 1.5, 512, 1.5);
      // Vertical joint
      const vx = ((i * 173) % 420) + 40;
      ctx.fillRect(vx, i * h, 1.5, h);
      // Fine grain
      ctx.strokeStyle = 'rgba(115, 84, 52, 0.1)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 5; g++) {
        ctx.beginPath();
        const y = i * h + (g + 1) * (h / 6);
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(170, y + 1.5, 340, y - 1.5, 512, y);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.5, 3.5);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createMarbleTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f3efe8';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(165, 152, 136, 0.28)';
    for (let i = 0; i < 14; i++) {
      ctx.lineWidth = 0.8 + (i % 3) * 0.6;
      ctx.beginPath();
      const y0 = (i * 23) % 256;
      ctx.moveTo(0, y0);
      ctx.bezierCurveTo(80, y0 + 25, 170, y0 - 20, 256, (y0 + 35) % 256);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createRugTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e5ded2';
    ctx.fillRect(0, 0, 256, 256);
    // Subtle woven grid + geometric border
    ctx.fillStyle = 'rgba(150, 136, 118, 0.12)';
    for (let y = 0; y < 256; y += 6) {
      ctx.fillRect(0, y, 256, 1);
    }
    for (let x = 0; x < 256; x += 8) {
      ctx.fillRect(x, 0, 1, 256);
    }
    ctx.strokeStyle = 'rgba(140, 122, 100, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 228, 228);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createAbstractArtTexture(styleIdx) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f5f0e7';
    ctx.fillRect(0, 0, 256, 320);

    if (styleIdx === 0) {
      // Minimalist Japandi arch + sun
      ctx.fillStyle = '#d5b996';
      ctx.beginPath();
      ctx.arc(128, 175, 72, Math.PI, 0);
      ctx.lineTo(200, 275);
      ctx.lineTo(56, 275);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a46b4b';
      ctx.beginPath();
      ctx.arc(155, 110, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#362e27';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(46, 230);
      ctx.bezierCurveTo(110, 180, 150, 250, 210, 195);
      ctx.stroke();
    } else {
      // Organic minimalist shapes
      ctx.fillStyle = '#c5b8a5';
      ctx.beginPath();
      ctx.ellipse(112, 165, 62, 86, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5f6b5c';
      ctx.beginPath();
      ctx.arc(165, 200, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2d2620';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(128, 140, 56, 0.4, 3.8);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function detectLampType(product) {
    const text = [
      product?.category_slug,
      product?.category_name,
      product?.name
    ].join(' ').toLowerCase();
    if (text.includes('tha') || text.includes('thả') || text.includes('pendant')) return 'pendant';
    if (text.includes('tuong') || text.includes('tường') || text.includes('wall')) return 'wall';
    if (text.includes('ban') || text.includes('bàn') || text.includes('desk')) return 'table';
    if (text.includes('ngu') || text.includes('ngủ') || text.includes('moon')) return 'bedside';
    if (text.includes('decor') || text.includes('cây') || text.includes('floor')) return 'floor';
    return 'ceiling';
  }

  function pickStyleProfile(product) {
    const idNum = Number(product?.id) || 1;
    const name = String(product?.name || '').toLowerCase();
    const palettes = [
      { metal: 0xc99c4d, accent: 0x2b251f, shade: 0xfff8ee },
      { metal: 0x26221e, accent: 0xc99c4d, shade: 0xf7f4ef },
      { metal: 0xd9d4cc, accent: 0x5c534a, shade: 0xffffff },
      { metal: 0x9c6e44, accent: 0x2b251f, shade: 0xfff3de }
    ];
    let idx = idNum % palettes.length;
    if (name.includes('philips') || name.includes('cube') || name.includes('white')) idx = 2;
    else if (name.includes('panasonic') || name.includes('beam') || name.includes('black')) idx = 1;
    else if (name.includes('classic') || name.includes('vintage') || name.includes('wood')) idx = 3;
    return {
      palette: palettes[idx],
      variant: idNum % 3
    };
  }

  window.LuniHome3DRoom = (function () {
    let container = null;
    let scene = null;
    let camera = null;
    let renderer = null;
    let hemiLight = null;
    let sunLight = null;
    let windowPaneMat = null;
    let lampGroup = null;
    let lampPointLight = null;
    let lampSpotLight = null;
    let emissiveMaterials = [];
    let animId = null;
    let initialized = false;

    const orbit = {
      theta: 0.22,
      phi: 1.56,
      radius: 4.9,
      target: null,
      dragging: false,
      lastX: 0,
      lastY: 0
    };

    const current = {
      temp: 'warm',
      ambient: 'evening',
      brightness: 70,
      scale: 1,
      rotateDeg: 0,
      lampType: 'ceiling'
    };

    function updateCamera() {
      if (!camera || !orbit.target) return;
      const x = orbit.target.x + orbit.radius * Math.sin(orbit.phi) * Math.sin(orbit.theta);
      const y = orbit.target.y + orbit.radius * Math.cos(orbit.phi);
      const z = orbit.target.z + orbit.radius * Math.sin(orbit.phi) * Math.cos(orbit.theta);
      camera.position.set(x, Math.max(0.45, Math.min(2.9, y)), z);
      camera.lookAt(orbit.target);
    }

    function buildRoom() {
      const room = new THREE.Group();

      // 1. Light Scandinavian Oak Floor
      const floorMat = new THREE.MeshStandardMaterial({
        map: createLightOakTexture(),
        roughness: 0.52,
        metalness: 0.04
      });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 6.8), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      room.add(floor);

      // 2. Ceiling with recessed architectural tray (trần giật cấp)
      const ceilMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.9 });
      const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 6.8), ceilMat);
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.y = 3.25;
      room.add(ceiling);

      // Recessed tray frame around ceiling perimeter
      const soffitMat = new THREE.MeshStandardMaterial({ color: 0xf0ebe2, roughness: 0.88 });
      [
        [7.6, 0.14, 0.55, 0, 3.18, -2.7],
        [7.6, 0.14, 0.55, 0, 3.18, 2.7],
        [0.55, 0.14, 5.4, -3.52, 3.18, 0],
        [0.55, 0.14, 5.4, 3.52, 3.18, 0]
      ].forEach(([w, h, d, x, y, z]) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), soffitMat);
        bar.position.set(x, y, z);
        room.add(bar);
      });

      // 3. Soft warm plaster walls
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1ece3, roughness: 0.92 });
      const sideWallMat = new THREE.MeshStandardMaterial({ color: 0xebe5da, roughness: 0.92 });

      const backWall = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.25), wallMat);
      backWall.position.set(0, 1.625, -2.95);
      backWall.receiveShadow = true;
      room.add(backWall);

      const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 3.25), sideWallMat);
      leftWall.rotation.y = Math.PI / 2;
      leftWall.position.set(-3.6, 1.625, 0.4);
      leftWall.receiveShadow = true;
      room.add(leftWall);

      const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 3.25), sideWallMat);
      rightWall.rotation.y = -Math.PI / 2;
      rightWall.position.set(3.6, 1.625, 0.4);
      rightWall.receiveShadow = true;
      room.add(rightWall);

      // Baseboard trim
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xfbf9f5, roughness: 0.65 });
      const trimBack = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.11, 0.03), trimMat);
      trimBack.position.set(0, 0.055, -2.93);
      room.add(trimBack);

      // 4. Slatted Oak Accent Panel (Lam gỗ sau sofa - phong cách nội thất hiện đại)
      const slatBackMat = new THREE.MeshStandardMaterial({ color: 0x3b3128, roughness: 0.85 });
      const slatWoodMat = new THREE.MeshStandardMaterial({ color: 0xb99165, roughness: 0.58 });
      const slatBack = new THREE.Mesh(new THREE.BoxGeometry(1.45, 3.1, 0.02), slatBackMat);
      slatBack.position.set(-2.35, 1.6, -2.93);
      room.add(slatBack);
      for (let i = 0; i < 16; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.045, 3.1, 0.045), slatWoodMat);
        slat.position.set(-3.02 + i * 0.09, 1.6, -2.91);
        slat.castShadow = true;
        slat.receiveShadow = true;
        room.add(slat);
      }

      // 5. Floor-to-ceiling Window + Sheer Linen Curtains on Right Wall
      windowPaneMat = new THREE.MeshBasicMaterial({ color: 0xffb478 });
      const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.55), windowPaneMat);
      winGlass.rotation.y = -Math.PI / 2;
      winGlass.position.set(3.58, 1.55, -0.3);
      room.add(winGlass);

      const mullionMat = new THREE.MeshStandardMaterial({ color: 0x2a2521, roughness: 0.45, metalness: 0.4 });
      [-1.9, -0.3, 1.3].forEach((z) => {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.6, 0.06), mullionMat);
        vBar.position.set(3.56, 1.55, z);
        room.add(vBar);
      });
      [0.28, 2.84].forEach((y) => {
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 3.28), mullionMat);
        hBar.position.set(3.56, y, -0.3);
        room.add(hBar);
      });

      // Sheer curtains flanking the window
      const curtainMat = new THREE.MeshStandardMaterial({
        color: 0xf7f3ec,
        roughness: 0.95,
        transparent: true,
        opacity: 0.88
      });
      [-1.95, 1.35].forEach((zBase) => {
        for (let fold = 0; fold < 4; fold++) {
          const panel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 3.0, 12), curtainMat);
          panel.position.set(3.42, 1.5, zBase + (fold - 1.5) * 0.11);
          panel.castShadow = true;
          room.add(panel);
        }
      });

      // 6. Woven Area Rug
      const rugMat = new THREE.MeshStandardMaterial({ map: createRugTexture(), roughness: 0.95 });
      const rug = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.022, 2.8), rugMat);
      rug.position.set(0.1, 0.011, -0.65);
      rug.receiveShadow = true;
      room.add(rug);

      // 7. Plush Cream Bouclé Modular Sofa (mềm mại, chia múi hiện đại)
      const boucleMat = new THREE.MeshStandardMaterial({ color: 0xe6ded2, roughness: 0.92 });
      const walnutMat = new THREE.MeshStandardMaterial({ color: 0x5c432d, roughness: 0.55 });
      const sofaGroup = new THREE.Group();

      // Wooden plinth
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.96), walnutMat);
      plinth.position.set(0.15, 0.16, -2.18);
      plinth.castShadow = true;
      sofaGroup.add(plinth);

      // 3 plush seat cushions
      [-0.75, 0.15, 1.05].forEach((x) => {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.24, 0.86), boucleMat);
        seat.position.set(x, 0.32, -2.15);
        seat.castShadow = true;
        seat.receiveShadow = true;
        sofaGroup.add(seat);

        const backCush = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 0.22), boucleMat);
        backCush.position.set(x, 0.62, -2.48);
        backCush.rotation.x = -0.14;
        backCush.castShadow = true;
        backCush.receiveShadow = true;
        sofaGroup.add(backCush);
      });

      // Rounded sofa armrests
      [-1.24, 1.54].forEach((x) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 0.96), boucleMat);
        arm.position.set(x, 0.42, -2.18);
        arm.castShadow = true;
        sofaGroup.add(arm);
        const armTop = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.96, 16), boucleMat);
        armTop.rotation.x = Math.PI / 2;
        armTop.position.set(x, 0.64, -2.18);
        sofaGroup.add(armTop);
      });

      // Accent throw pillows (Terracotta & Sage)
      const terraMat = new THREE.MeshStandardMaterial({ color: 0xb67a58, roughness: 0.88 });
      const sageMat = new THREE.MeshStandardMaterial({ color: 0x7b8875, roughness: 0.88 });
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.13), terraMat);
      p1.position.set(-0.92, 0.58, -2.28);
      p1.rotation.set(-0.2, 0.28, 0.1);
      p1.castShadow = true;
      sofaGroup.add(p1);

      const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.13), sageMat);
      p2.position.set(1.18, 0.57, -2.28);
      p2.rotation.set(-0.22, -0.32, -0.08);
      p2.castShadow = true;
      sofaGroup.add(p2);

      // Tapered walnut legs
      [[-1.18, -1.78], [1.48, -1.78], [-1.18, -2.56], [1.48, -2.56]].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.018, 0.14, 10), walnutMat);
        leg.position.set(x, 0.07, z);
        sofaGroup.add(leg);
      });
      room.add(sofaGroup);

      // 8. Designer Marble & Fluted Oak Nesting Coffee Tables + Decor
      const marbleMat = new THREE.MeshStandardMaterial({
        map: createMarbleTexture(),
        roughness: 0.25,
        metalness: 0.08
      });
      const oakMat = new THREE.MeshStandardMaterial({ color: 0xb88f62, roughness: 0.55 });

      // Main coffee table
      const mainTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.045, 42), marbleMat);
      mainTop.position.set(0.05, 0.43, -0.7);
      mainTop.castShadow = true;
      mainTop.receiveShadow = true;
      room.add(mainTop);

      const mainBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.41, 24), oakMat);
      mainBase.position.set(0.05, 0.205, -0.7);
      mainBase.castShadow = true;
      room.add(mainBase);

      // Smaller nesting side table
      const subTop = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 32), oakMat);
      subTop.position.set(0.82, 0.34, -0.45);
      subTop.castShadow = true;
      subTop.receiveShadow = true;
      room.add(subTop);
      const subBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.32, 20), walnutMat);
      subBase.position.set(0.82, 0.16, -0.45);
      room.add(subBase);

      // Coffee table decor: art book + ceramic vase
      const bookMat = new THREE.MeshStandardMaterial({ color: 0x3b352f, roughness: 0.7 });
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.24), bookMat);
      book.position.set(-0.18, 0.47, -0.58);
      book.rotation.y = 0.25;
      book.castShadow = true;
      room.add(book);

      const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.35 });
      const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.085, 0.22, 20), ceramicMat);
      vase.position.set(0.26, 0.56, -0.78);
      vase.castShadow = true;
      room.add(vase);

      // 9. Fluted Sideboard Cabinet (left side - for bedside/moon lamp)
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.68, 0.5), oakMat);
      cabinet.position.set(-2.05, 0.34, -2.36);
      cabinet.castShadow = true;
      cabinet.receiveShadow = true;
      room.add(cabinet);
      const cabTop = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.03, 0.54), marbleMat);
      cabTop.position.set(-2.05, 0.695, -2.36);
      room.add(cabTop);

      // 10. Framed Abstract Paintings (with real painted textures!)
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x332b24, roughness: 0.45 });
      [
        { x: -0.32, tex: createAbstractArtTexture(0) },
        { x: 0.62, tex: createAbstractArtTexture(1) }
      ].forEach(({ x, tex }) => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.035), frameMat);
        frame.position.set(x, 1.9, -2.92);
        frame.castShadow = true;
        room.add(frame);
        const art = new THREE.Mesh(
          new THREE.PlaneGeometry(0.62, 0.82),
          new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })
        );
        art.position.set(x, 1.9, -2.9);
        room.add(art);
      });

      // 11. Realistic Indoor Olive / Fiddle-Leaf Plant (multi-branch + layered leaves)
      const planterMat = new THREE.MeshStandardMaterial({ color: 0xd8cec0, roughness: 0.78 });
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d4734, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x4b6947, roughness: 0.72, side: THREE.DoubleSide });
      const plantGroup = new THREE.Group();
      plantGroup.position.set(2.45, 0, -2.25);

      const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.42, 24), planterMat);
      planter.position.y = 0.21;
      planter.castShadow = true;
      plantGroup.add(planter);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.035, 1.05, 10), trunkMat);
      trunk.position.y = 0.85;
      trunk.rotation.z = 0.06;
      plantGroup.add(trunk);

      const leafCoords = [
        [0, 1.42, 0, 0.2, 0.1],
        [-0.22, 1.24, 0.12, 0.5, 0.4],
        [0.24, 1.28, -0.08, -0.4, -0.3],
        [-0.14, 1.08, -0.22, 0.3, -0.5],
        [0.18, 1.12, 0.22, -0.3, 0.5],
        [0.04, 1.52, -0.12, -0.2, -0.2],
        [-0.26, 1.38, -0.06, 0.6, -0.2],
        [0.26, 1.4, 0.1, -0.5, 0.3]
      ];
      leafCoords.forEach(([lx, ly, lz, rx, rz]) => {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), leafMat);
        leaf.scale.set(1.15, 0.42, 0.82);
        leaf.position.set(lx, ly, lz);
        leaf.rotation.set(rx, lx * 2, rz);
        leaf.castShadow = true;
        plantGroup.add(leaf);
      });
      room.add(plantGroup);

      scene.add(room);
    }

    function buildLampModel(type, product) {
      if (lampGroup) {
        scene.remove(lampGroup);
      }
      emissiveMaterials = [];
      lampGroup = new THREE.Group();
      current.lampType = type;

      const profile = pickStyleProfile(product);
      const pal = profile.palette;
      const variant = profile.variant;

      const brassMat = new THREE.MeshStandardMaterial({
        color: pal.metal,
        metalness: 0.72,
        roughness: 0.26
      });
      const darkMetalMat = new THREE.MeshStandardMaterial({
        color: pal.accent,
        metalness: 0.52,
        roughness: 0.4
      });
      const glowMat = new THREE.MeshStandardMaterial({
        color: pal.shade,
        emissive: new THREE.Color(TEMP_COLORS[current.temp].emissive),
        emissiveIntensity: 1.45,
        roughness: 0.2
      });
      emissiveMaterials.push(glowMat);

      let lightPos = new THREE.Vector3(0.05, 2.8, -0.7);
      let basePos = new THREE.Vector3(0.05, 3.22, -0.7);

      if (type === 'pendant') {
        basePos.set(0.05, 3.24, -0.7);
        const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 24), darkMetalMat);
        canopy.position.y = -0.02;
        lampGroup.add(canopy);

        if (variant === 0) {
          [[-0.28, -0.95], [0, -1.25], [0.28, -1.08]].forEach(([x, y]) => {
            const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, Math.abs(y), 8), darkMetalMat);
            cord.position.set(x, y / 2, 0);
            lampGroup.add(cord);
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 16), brassMat);
            cap.position.set(x, y, 0);
            lampGroup.add(cap);
            const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 24), glowMat);
            globe.position.set(x, y - 0.14, 0);
            globe.castShadow = true;
            lampGroup.add(globe);
          });
          lightPos.set(0.05, 1.88, -0.7);
        } else if (variant === 1) {
          const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.05, 10), darkMetalMat);
          cord.position.y = -0.54;
          lampGroup.add(cord);
          const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.12, 20), brassMat);
          collar.position.y = -1.08;
          lampGroup.add(collar);
          const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.58), brassMat);
          dome.position.y = -1.36;
          dome.castShadow = true;
          lampGroup.add(dome);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 24), glowMat);
          bulb.position.y = -1.28;
          lampGroup.add(bulb);
          lightPos.set(0.05, 1.85, -0.7);
        } else {
          const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.02, 10), darkMetalMat);
          cord.position.y = -0.51;
          lampGroup.add(cord);
          const cone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.34, 32, 1, true), darkMetalMat);
          cone.position.y = -1.16;
          cone.castShadow = true;
          lampGroup.add(cone);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 20), glowMat);
          bulb.position.y = -1.26;
          lampGroup.add(bulb);
          lightPos.set(0.05, 1.86, -0.7);
        }
      } else if (type === 'wall') {
        basePos.set(0.15, 1.92, -2.89);
        if (variant === 0) {
          const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.04), brassMat);
          lampGroup.add(backPlate);
          const shade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.22), glowMat);
          shade.position.set(0, 0.03, 0.14);
          shade.castShadow = true;
          lampGroup.add(shade);
        } else if (variant === 1) {
          const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.44, 24), darkMetalMat);
          body.position.set(0, 0, 0.11);
          body.castShadow = true;
          lampGroup.add(body);
          const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 24), glowMat);
          topCap.position.set(0, 0.22, 0.11);
          lampGroup.add(topCap);
          const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 24), glowMat);
          botCap.position.set(0, -0.22, 0.11);
          lampGroup.add(botCap);
        } else {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 16, 40), brassMat);
          ring.position.set(0, 0, 0.08);
          lampGroup.add(ring);
          const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 12, 40), glowMat);
          halo.position.set(0, 0, 0.05);
          lampGroup.add(halo);
        }
        lightPos.set(0.15, 1.95, -2.55);
      } else if (type === 'table') {
        basePos.set(0.05, 0.46, -0.7);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.04, 24), brassMat);
        base.position.y = 0.02;
        lampGroup.add(base);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.34, 16), brassMat);
        stem.position.y = 0.21;
        lampGroup.add(stem);
        if (variant === 0) {
          const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.24, 28), glowMat);
          shade.position.y = 0.44;
          shade.castShadow = true;
          lampGroup.add(shade);
        } else {
          const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), darkMetalMat);
          dome.position.y = 0.44;
          dome.castShadow = true;
          lampGroup.add(dome);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 18, 18), glowMat);
          bulb.position.y = 0.38;
          lampGroup.add(bulb);
        }
        lightPos.set(0.05, 0.92, -0.7);
      } else if (type === 'bedside') {
        basePos.set(-2.05, 0.71, -2.36);
        const woodBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 24), brassMat);
        woodBase.position.y = 0.03;
        lampGroup.add(woodBase);
        const globe = new THREE.Mesh(
          variant === 1 ? new THREE.CylinderGeometry(0.14, 0.14, 0.3, 24) : new THREE.SphereGeometry(0.19, 28, 28),
          glowMat
        );
        globe.position.y = 0.23;
        globe.castShadow = true;
        lampGroup.add(globe);
        lightPos.set(-2.05, 0.96, -2.36);
      } else if (type === 'floor') {
        basePos.set(1.9, 0, -1.65);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 24), darkMetalMat);
        base.position.y = 0.02;
        lampGroup.add(base);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.85, 14), brassMat);
        pole.position.y = 0.94;
        pole.castShadow = true;
        lampGroup.add(pole);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.55, 12), brassMat);
        arm.rotation.z = Math.PI / 3;
        arm.position.set(-0.22, 1.98, 0);
        lampGroup.add(arm);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 24), glowMat);
        globe.position.set(-0.44, 1.98, 0);
        lampGroup.add(globe);
        lightPos.set(1.46, 1.95, -1.65);
      } else {
        basePos.set(0.05, 3.22, -0.75);
        if (variant === 0) {
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 28), brassMat);
          lampGroup.add(hub);
          const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 16, 48), brassMat);
          ringOuter.rotation.x = Math.PI / 2;
          ringOuter.position.y = -0.16;
          lampGroup.add(ringOuter);
          const ringOuterGlow = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.022, 12, 48), glowMat);
          ringOuterGlow.rotation.x = Math.PI / 2;
          ringOuterGlow.position.y = -0.18;
          lampGroup.add(ringOuterGlow);
          const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 16, 40), glowMat);
          ringInner.rotation.x = Math.PI / 2;
          ringInner.position.y = -0.28;
          lampGroup.add(ringInner);
        } else if (variant === 1) {
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.08, 40), brassMat);
          rim.position.y = -0.04;
          lampGroup.add(rim);
          const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.06, 40), glowMat);
          diffuser.position.y = -0.06;
          lampGroup.add(diffuser);
        } else {
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 14), brassMat);
          stem.position.y = -0.17;
          lampGroup.add(stem);
          for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2;
            const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 10), brassMat);
            arm.rotation.z = Math.PI / 2;
            arm.rotation.y = ang;
            arm.position.set(Math.cos(ang) * 0.23, -0.34, Math.sin(ang) * 0.23);
            lampGroup.add(arm);
            const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 20), glowMat);
            orb.position.set(Math.cos(ang) * 0.46, -0.34, Math.sin(ang) * 0.46);
            lampGroup.add(orb);
          }
        }
        lightPos.set(0.05, 2.82, -0.75);
      }

      lampGroup.position.copy(basePos);
      lampGroup.scale.setScalar(current.scale);
      lampGroup.rotation.y = (current.rotateDeg * Math.PI) / 180;
      scene.add(lampGroup);

      if (lampPointLight) lampPointLight.position.copy(lightPos);
      if (lampSpotLight) {
        lampSpotLight.position.copy(lightPos);
        lampSpotLight.target.position.set(lightPos.x, 0, lightPos.z);
      }
      applyLighting();
    }

    function applyLighting() {
      if (!scene) return;
      const amb = AMBIENT_CFG[current.ambient] || AMBIENT_CFG.evening;
      const temp = TEMP_COLORS[current.temp] || TEMP_COLORS.warm;
      const power = current.brightness / 100;

      scene.background = new THREE.Color(amb.bg);
      if (hemiLight) hemiLight.intensity = amb.hemi;
      if (sunLight) sunLight.intensity = amb.sun;
      if (windowPaneMat) windowPaneMat.color.setHex(amb.windowGlow);

      if (lampPointLight) {
        lampPointLight.color.setHex(temp.hex);
        lampPointLight.intensity = power * 5.2;
      }
      if (lampSpotLight) {
        lampSpotLight.color.setHex(temp.hex);
        lampSpotLight.intensity = power * 6.5;
      }
      emissiveMaterials.forEach((mat) => {
        mat.emissive.setHex(temp.emissive);
        mat.emissiveIntensity = 0.25 + power * 1.9;
      });
    }

    function focusCameraForType(type) {
      if (!orbit.target) return;
      if (type === 'ceiling') {
        orbit.target.set(0.05, 2.0, -0.8);
        orbit.phi = 1.66;
        orbit.theta = 0.22;
        orbit.radius = 4.9;
      } else if (type === 'pendant') {
        orbit.target.set(0.05, 1.72, -0.75);
        orbit.phi = 1.52;
        orbit.theta = 0.22;
        orbit.radius = 4.9;
      } else if (type === 'wall') {
        orbit.target.set(0.1, 1.68, -2.0);
        orbit.phi = 1.48;
        orbit.theta = 0.14;
        orbit.radius = 4.6;
      } else if (type === 'bedside') {
        orbit.target.set(-1.35, 1.08, -1.9);
        orbit.phi = 1.38;
        orbit.theta = 0.35;
        orbit.radius = 4.3;
      } else if (type === 'floor') {
        orbit.target.set(0.95, 1.32, -1.35);
        orbit.phi = 1.44;
        orbit.theta = -0.25;
        orbit.radius = 4.7;
      } else {
        orbit.target.set(0.05, 1.05, -0.8);
        orbit.phi = 1.34;
        orbit.theta = 0.25;
        orbit.radius = 4.5;
      }
      updateCamera();
    }

    function bindControls(dom) {
      dom.addEventListener('pointerdown', (e) => {
        orbit.dragging = true;
        orbit.lastX = e.clientX;
        orbit.lastY = e.clientY;
        dom.setPointerCapture(e.pointerId);
      });
      dom.addEventListener('pointermove', (e) => {
        if (!orbit.dragging) return;
        const dx = e.clientX - orbit.lastX;
        const dy = e.clientY - orbit.lastY;
        orbit.lastX = e.clientX;
        orbit.lastY = e.clientY;
        orbit.theta -= dx * 0.0065;
        orbit.phi = Math.max(0.65, Math.min(2.05, orbit.phi - dy * 0.005));
        updateCamera();
      });
      dom.addEventListener('pointerup', () => { orbit.dragging = false; });
      dom.addEventListener('wheel', (e) => {
        e.preventDefault();
        orbit.radius = Math.max(2.6, Math.min(6.4, orbit.radius + e.deltaY * 0.003));
        updateCamera();
      }, { passive: false });
    }

    function resize() {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 450;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }

    function animate() {
      animId = requestAnimationFrame(animate);
      if (renderer && scene && camera) {
        renderer.render(scene, camera);
      }
    }

    return {
      init(el) {
        if (initialized || !el || typeof THREE === 'undefined') return false;
        container = el;
        initialized = true;

        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x2a241f);

        const w = el.clientWidth || 720;
        const h = el.clientHeight || 450;
        camera = new THREE.PerspectiveCamera(56, w / h, 0.1, 30);
        orbit.target = new THREE.Vector3(0.05, 1.95, -0.85);
        updateCamera();

        renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        el.innerHTML = '';
        el.appendChild(renderer.domElement);

        hemiLight = new THREE.HemisphereLight(0xfff6e8, 0x5c4d3e, 0.5);
        scene.add(hemiLight);

        sunLight = new THREE.DirectionalLight(0xffe8c8, 0.35);
        sunLight.position.set(4.5, 2.6, 0.4);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.set(1024, 1024);
        scene.add(sunLight);

        lampPointLight = new THREE.PointLight(0xffb85c, 3.8, 10, 1.5);
        lampPointLight.castShadow = true;
        lampPointLight.shadow.mapSize.set(1024, 1024);
        scene.add(lampPointLight);

        lampSpotLight = new THREE.SpotLight(0xffb85c, 4.5, 10, Math.PI / 2.5, 0.65, 1.35);
        lampSpotLight.castShadow = true;
        scene.add(lampSpotLight);
        scene.add(lampSpotLight.target);

        buildRoom();
        buildLampModel('ceiling');
        bindControls(renderer.domElement);
        window.addEventListener('resize', resize);
        animate();
        return true;
      },
      setProduct(product) {
        if (!initialized) return;
        const type = detectLampType(product);
        buildLampModel(type, product);
        focusCameraForType(type);
      },
      setLightTemp(temp) {
        current.temp = temp;
        applyLighting();
      },
      setAmbient(amb) {
        current.ambient = amb;
        applyLighting();
      },
      setBrightness(val) {
        current.brightness = Number(val) || 0;
        applyLighting();
      },
      setSizePx(px) {
        current.scale = Math.max(0.65, Math.min(1.55, (Number(px) || 165) / 165));
        if (lampGroup) lampGroup.scale.setScalar(current.scale);
      },
      setRotation(deg) {
        current.rotateDeg = Number(deg) || 0;
        if (lampGroup) lampGroup.rotation.y = (current.rotateDeg * Math.PI) / 180;
      },
      resetCamera() {
        focusCameraForType(current.lampType);
      },
      resize,
      capturePng() {
        if (!renderer) return null;
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      }
    };
  })();
})();
