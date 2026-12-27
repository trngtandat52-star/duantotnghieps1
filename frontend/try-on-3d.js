(function () {
  'use strict';

  const TEMP_COLORS = {
    warm: { hex: 0xffb85c, emissive: 0xffcc7a },
    neutral: { hex: 0xfff0d6, emissive: 0xfff5e4 },
    cool: { hex: 0xd8ecff, emissive: 0xeaf5ff }
  };

  const AMBIENT_CFG = {
    day: { hemi: 0.95, sun: 0.9, bg: 0xdfd8ce },
    evening: { hemi: 0.42, sun: 0.25, bg: 0x26211c },
    night: { hemi: 0.14, sun: 0.04, bg: 0x12100e }
  };

  function createWoodTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#a8835b';
    ctx.fillRect(0, 0, 512, 512);
    const planks = 8;
    const h = 512 / planks;
    for (let i = 0; i < planks; i++) {
      const shade = (i % 2 === 0 ? 6 : -6) + ((i * 7) % 10 - 5);
      ctx.fillStyle = `rgb(${164 + shade}, ${126 + shade}, ${88 + shade})`;
      ctx.fillRect(0, i * h, 512, h - 2);
      ctx.fillStyle = 'rgba(60, 40, 20, 0.28)';
      ctx.fillRect(0, (i + 1) * h - 2, 512, 2);
      // Subtle grain lines
      ctx.strokeStyle = 'rgba(90, 60, 30, 0.12)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        const y = i * h + (g + 1) * (h / 7);
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(170, y + 2, 340, y - 2, 512, y);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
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
      { metal: 0xc99c4d, accent: 0x2b251f, shade: 0xfff8ee }, // Vàng đồng + Đen
      { metal: 0x26221e, accent: 0xc99c4d, shade: 0xf7f4ef }, // Đen nhám + Vàng
      { metal: 0xd9d4cc, accent: 0x5c534a, shade: 0xffffff }, // Trắng sứ + Xám ấm
      { metal: 0x9c6e44, accent: 0x2b251f, shade: 0xfff3de }  // Gỗ óc chó + Kem ấm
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
    let lampGroup = null;
    let lampPointLight = null;
    let lampSpotLight = null;
    let emissiveMaterials = [];
    let animId = null;
    let initialized = false;

    const orbit = {
      theta: 0.22,
      phi: 1.58,
      radius: 5.0,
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
      camera.position.set(x, Math.max(0.5, Math.min(2.95, y)), z);
      camera.lookAt(orbit.target);
    }

    function buildRoom() {
      const room = new THREE.Group();

      // Floor
      const floorMat = new THREE.MeshStandardMaterial({
        map: createWoodTexture(),
        roughness: 0.65,
        metalness: 0.05
      });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 6.4), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      room.add(floor);

      // Ceiling
      const ceilMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.92 });
      const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 6.4), ceilMat);
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.y = 3.2;
      room.add(ceiling);

      // Back wall
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xeae3d8, roughness: 0.9 });
      const backWall = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.2), wallMat);
      backWall.position.set(0, 1.6, -2.9);
      backWall.receiveShadow = true;
      room.add(backWall);

      // Left wall
      const sideWallMat = new THREE.MeshStandardMaterial({ color: 0xe4dccf, roughness: 0.92 });
      const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), sideWallMat);
      leftWall.rotation.y = Math.PI / 2;
      leftWall.position.set(-3.4, 1.6, 0.3);
      leftWall.receiveShadow = true;
      room.add(leftWall);

      // Right wall
      const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), sideWallMat);
      rightWall.rotation.y = -Math.PI / 2;
      rightWall.position.set(3.4, 1.6, 0.3);
      rightWall.receiveShadow = true;
      room.add(rightWall);

      // Baseboard trim
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
      const trimBack = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.12, 0.04), trimMat);
      trimBack.position.set(0, 0.06, -2.88);
      room.add(trimBack);

      // Area rug
      const rugMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc2, roughness: 0.95 });
      const rug = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.02, 2.5), rugMat);
      rug.position.set(0, 0.01, -0.5);
      rug.receiveShadow = true;
      room.add(rug);

      // Modern Sofa (against back wall)
      const sofaFabric = new THREE.MeshStandardMaterial({ color: 0x6f5b49, roughness: 0.88 });
      const sofaLegMat = new THREE.MeshStandardMaterial({ color: 0x2b251f, roughness: 0.5 });
      const sofaGroup = new THREE.Group();
      const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 0.95), sofaFabric);
      sofaBase.position.set(0, 0.3, -2.15);
      sofaBase.castShadow = true;
      sofaBase.receiveShadow = true;
      sofaGroup.add(sofaBase);

      const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.52, 0.22), sofaFabric);
      sofaBack.position.set(0, 0.66, -2.52);
      sofaBack.castShadow = true;
      sofaGroup.add(sofaBack);

      [-1.2, 1.2].forEach((x) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.95), sofaFabric);
        arm.position.set(x, 0.46, -2.15);
        arm.castShadow = true;
        sofaGroup.add(arm);
      });

      // Cushions
      const cushionMat = new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.85 });
      [-0.75, 0.75].forEach((x) => {
        const cush = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.14), cushionMat);
        cush.position.set(x, 0.64, -2.32);
        cush.rotation.x = -0.18;
        cush.castShadow = true;
        sofaGroup.add(cush);
      });

      // Sofa legs
      [[-1.15, -1.78], [1.15, -1.78], [-1.15, -2.52], [1.15, -2.52]].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.14, 10), sofaLegMat);
        leg.position.set(x, 0.07, z);
        sofaGroup.add(leg);
      });
      room.add(sofaGroup);

      // Round Coffee Table
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f6b47, roughness: 0.55 });
      const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 36), woodMat);
      tableTop.position.set(0, 0.43, -0.65);
      tableTop.castShadow = true;
      tableTop.receiveShadow = true;
      room.add(tableTop);

      const tablePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.4, 24), woodMat);
      tablePedestal.position.set(0, 0.2, -0.65);
      tablePedestal.castShadow = true;
      room.add(tablePedestal);

      // Side Wooden Cabinet (left of sofa - for bedside lamp)
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 0.52), woodMat);
      cabinet.position.set(-1.95, 0.34, -2.35);
      cabinet.castShadow = true;
      cabinet.receiveShadow = true;
      room.add(cabinet);

      // Framed Minimalist Wall Art on back wall
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x2b251f, roughness: 0.5 });
      const artMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.9 });
      [-0.65, 0.65].forEach((x) => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.82, 0.03), frameMat);
        frame.position.set(x, 1.92, -2.88);
        room.add(frame);
        const canvas = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.74, 0.035), artMat);
        canvas.position.set(x, 1.92, -2.875);
        room.add(canvas);
      });

      // Potted plant on right corner
      const potMat = new THREE.MeshStandardMaterial({ color: 0xd5c7b5, roughness: 0.8 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x4c6b48, roughness: 0.85 });
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.42, 18), potMat);
      pot.position.set(2.35, 0.21, -2.25);
      pot.castShadow = true;
      room.add(pot);
      const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 1), leafMat);
      foliage.position.set(2.35, 0.75, -2.25);
      foliage.castShadow = true;
      room.add(foliage);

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
        roughness: 0.28
      });
      const darkMetalMat = new THREE.MeshStandardMaterial({
        color: pal.accent,
        metalness: 0.52,
        roughness: 0.42
      });
      const glowMat = new THREE.MeshStandardMaterial({
        color: pal.shade,
        emissive: new THREE.Color(TEMP_COLORS[current.temp].emissive),
        emissiveIntensity: 1.4,
        roughness: 0.22
      });
      emissiveMaterials.push(glowMat);

      let lightPos = new THREE.Vector3(0, 2.8, -0.7);
      let basePos = new THREE.Vector3(0, 3.16, -0.7);

      if (type === 'pendant') {
        basePos.set(0, 3.2, -0.65);
        const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 24), darkMetalMat);
        canopy.position.y = -0.02;
        lampGroup.add(canopy);

        if (variant === 0) {
          // Chùm 3 đèn thả lệch tầng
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
          lightPos.set(0, 1.85, -0.65);
        } else if (variant === 1) {
          // Đèn thả chao vòm tối giản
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
          lightPos.set(0, 1.82, -0.65);
        } else {
          // Đèn thả chao nón kiến trúc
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
          lightPos.set(0, 1.84, -0.65);
        }
      } else if (type === 'wall') {
        basePos.set(0, 1.92, -2.84);
        if (variant === 0) {
          // Đèn tường hộp vuông cổ điển
          const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.04), brassMat);
          lampGroup.add(backPlate);
          const shade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.22), glowMat);
          shade.position.set(0, 0.03, 0.14);
          shade.castShadow = true;
          lampGroup.add(shade);
        } else if (variant === 1) {
          // Đèn tường khối trụ đứng hắt 2 đầu (Up-Down)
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
          // Đèn tường vòng tròn hào quang LED
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 16, 40), brassMat);
          ring.position.set(0, 0, 0.08);
          lampGroup.add(ring);
          const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 12, 40), glowMat);
          halo.position.set(0, 0, 0.05);
          lampGroup.add(halo);
        }
        lightPos.set(0, 1.95, -2.52);
      } else if (type === 'table') {
        basePos.set(0, 0.46, -0.65);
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
        lightPos.set(0, 0.92, -0.65);
      } else if (type === 'bedside') {
        basePos.set(-1.95, 0.68, -2.35);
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
        lightPos.set(-1.95, 0.92, -2.35);
      } else if (type === 'floor') {
        basePos.set(1.75, 0, -1.6);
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
        lightPos.set(1.31, 1.95, -1.6);
      } else {
        // Đèn trần với 3 kiểu dáng khác nhau
        basePos.set(0, 3.16, -0.75);
        if (variant === 0) {
          // 2 vòng LED đồng tâm
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 28), brassMat);
          lampGroup.add(hub);
          const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 16, 48), brassMat);
          ringOuter.rotation.x = Math.PI / 2;
          ringOuter.position.y = -0.16;
          lampGroup.add(ringOuter);
          const ringOuterGlow = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.022, 12, 48), glowMat);
          ringOuterGlow.rotation.x = Math.PI / 2;
          ringOuterGlow.position.y = -0.18;
          lampGroup.add(ringOuterGlow);
          const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 16, 40), glowMat);
          ringInner.rotation.x = Math.PI / 2;
          ringInner.position.y = -0.28;
          lampGroup.add(ringInner);
        } else if (variant === 1) {
          // Đèn mâm ốp trần LED tròn phẳng viền kim loại
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.08, 40), brassMat);
          rim.position.y = -0.04;
          lampGroup.add(rim);
          const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.06, 40), glowMat);
          diffuser.position.y = -0.06;
          lampGroup.add(diffuser);
        } else {
          // Đèn chùm 6 bóng cầu hiện đại (Sputnik)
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
        lightPos.set(0, 2.78, -0.75);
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
        mat.emissiveIntensity = 0.25 + power * 1.85;
      });
    }

    function focusCameraForType(type) {
      if (!orbit.target) return;
      if (type === 'ceiling') {
        orbit.target.set(0, 2.05, -0.8);
        orbit.phi = 1.66;
        orbit.theta = 0.2;
        orbit.radius = 4.8;
      } else if (type === 'pendant') {
        orbit.target.set(0, 1.75, -0.75);
        orbit.phi = 1.52;
        orbit.theta = 0.22;
        orbit.radius = 4.9;
      } else if (type === 'wall') {
        orbit.target.set(0, 1.65, -2.0);
        orbit.phi = 1.48;
        orbit.theta = 0.12;
        orbit.radius = 4.6;
      } else if (type === 'bedside') {
        orbit.target.set(-1.3, 1.05, -1.9);
        orbit.phi = 1.38;
        orbit.theta = 0.35;
        orbit.radius = 4.3;
      } else if (type === 'floor') {
        orbit.target.set(0.9, 1.3, -1.3);
        orbit.phi = 1.44;
        orbit.theta = -0.25;
        orbit.radius = 4.7;
      } else {
        orbit.target.set(0, 1.05, -0.8);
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
        scene.background = new THREE.Color(0x26211c);

        const w = el.clientWidth || 720;
        const h = el.clientHeight || 450;
        camera = new THREE.PerspectiveCamera(56, w / h, 0.1, 30);
        orbit.target = new THREE.Vector3(0, 1.95, -0.85);
        updateCamera();

        renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        el.innerHTML = '';
        el.appendChild(renderer.domElement);

        hemiLight = new THREE.HemisphereLight(0xfff6e8, 0x4a3d31, 0.45);
        scene.add(hemiLight);

        sunLight = new THREE.DirectionalLight(0xfff1dc, 0.25);
        sunLight.position.set(3.2, 2.8, 2.4);
        sunLight.castShadow = true;
        scene.add(sunLight);

        lampPointLight = new THREE.PointLight(0xffb85c, 3.8, 9, 1.6);
        lampPointLight.castShadow = true;
        scene.add(lampPointLight);

        lampSpotLight = new THREE.SpotLight(0xffb85c, 4.5, 10, Math.PI / 2.6, 0.65, 1.4);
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
