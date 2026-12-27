(function () {
  'use strict';

  const isLocalHost = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  const apiBaseUrl = isLocalHost
    ? 'http://localhost:5000/api'
    : 'https://duantotnghieps1-production.up.railway.app/api';

  const ROOM_PRESETS = [
    {
      id: 'living',
      label: 'Phòng khách',
      url: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85',
      defaultPos: { x: 50, y: 24, size: 170 }
    },
    {
      id: 'bedroom',
      label: 'Phòng ngủ',
      url: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1400&q=85',
      defaultPos: { x: 50, y: 28, size: 155 }
    },
    {
      id: 'dining',
      label: 'Phòng ăn',
      url: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1400&q=85',
      defaultPos: { x: 50, y: 26, size: 165 }
    },
    {
      id: 'workspace',
      label: 'Bàn làm việc',
      url: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1400&q=85',
      defaultPos: { x: 64, y: 48, size: 140 }
    }
  ];

  const LIGHT_TEMPS = {
    warm: { label: 'Vàng ấm (3000K)', color: '255, 200, 110', tint: 'sepia(0.15) saturate(1.15)' },
    neutral: { label: 'Trung tính (4000K)', color: '255, 238, 205', tint: 'none' },
    cool: { label: 'Trắng sáng (6500K)', color: '215, 238, 255', tint: 'hue-rotate(180deg) saturate(0.85)' }
  };

  const AMBIENT_MODES = {
    day: { overlay: 0.04, roomBrightness: 1 },
    evening: { overlay: 0.36, roomBrightness: 0.8 },
    night: { overlay: 0.62, roomBrightness: 0.58 }
  };

  const state = {
    viewMode: '3d',
    roomUrl: ROOM_PRESETS[0].url,
    lampX: 50, // %
    lampY: 26, // %
    lampSize: 165, // px
    lampRotate: 0, // deg
    brightness: 70, // %
    lightTemp: 'warm',
    ambient: 'evening',
    softBlend: true,
    products: [],
    activeCategory: '',
    activeProduct: null,
    aiSuggestion: { lightTemp: 'warm', brightness: 75, ambient: 'evening' }
  };

  const fmtVnd = (n) => new Intl.NumberFormat('vi-VN').format(Number(n) || 0) + 'đ';

  const esc = (s) => String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const els = {};

  function updateStageUI() {
    if (!els.lampWrap || !els.glow) return;

    els.lampWrap.style.left = `${state.lampX}%`;
    els.lampWrap.style.top = `${state.lampY}%`;
    els.lampWrap.style.width = `${state.lampSize}px`;
    els.lampWrap.style.height = `${state.lampSize}px`;
    els.lampWrap.style.transform = `translate(-50%, -50%) rotate(${state.lampRotate}deg)`;
    els.lampWrap.classList.toggle('soft-blend', state.softBlend);

    const temp = LIGHT_TEMPS[state.lightTemp] || LIGHT_TEMPS.warm;
    const amb = AMBIENT_MODES[state.ambient] || AMBIENT_MODES.evening;
    const intensity = state.brightness / 100;

    els.roomImg.style.filter = `brightness(${amb.roomBrightness})`;
    els.ambientOverlay.style.background = `rgba(12, 10, 8, ${amb.overlay})`;

    const glowDiameter = Math.round(state.lampSize * (2.2 + intensity * 1.8));
    els.glow.style.left = `${state.lampX}%`;
    els.glow.style.top = `${state.lampY}%`;
    els.glow.style.width = `${glowDiameter}px`;
    els.glow.style.height = `${glowDiameter}px`;
    els.glow.style.opacity = String(intensity * 0.92);
    els.glow.style.background = `radial-gradient(circle, rgba(${temp.color}, 0.85) 0%, rgba(${temp.color}, 0.35) 36%, rgba(${temp.color}, 0) 72%)`;

    if (els.sizeVal) els.sizeVal.textContent = `${state.lampSize}px`;
    if (els.brightVal) els.brightVal.textContent = `${state.brightness}%`;
    if (els.rotateVal) els.rotateVal.textContent = `${state.lampRotate}°`;

    if (window.LuniHome3DRoom) {
      window.LuniHome3DRoom.setLightTemp(state.lightTemp);
      window.LuniHome3DRoom.setAmbient(state.ambient);
      window.LuniHome3DRoom.setBrightness(state.brightness);
      window.LuniHome3DRoom.setSizePx(state.lampSize);
      window.LuniHome3DRoom.setRotation(state.lampRotate);
    }
  }

  function analyzeRoomImage(imgEl) {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = 48;
      canvas.height = 32;
      ctx.drawImage(imgEl, 0, 0, 48, 32);
      const data = ctx.getImageData(0, 0, 48, 32).data;

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let count = 0;
      for (let i = 0; i < data.length; i += 4) {
        sumR += data[i];
        sumG += data[i + 1];
        sumB += data[i + 2];
        count++;
      }

      const avgR = sumR / count;
      const avgG = sumG / count;
      const avgB = sumB / count;
      const luminance = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;
      const warmth = avgR - avgB;

      let brightnessLabel = 'Trung bình';
      let recommendedPower = '24W – 36W';
      let recommendedBrightness = 70;
      if (luminance < 95) {
        brightnessLabel = 'Thiếu sáng';
        recommendedPower = '36W – 48W';
        recommendedBrightness = 88;
      } else if (luminance > 165) {
        brightnessLabel = 'Sáng tự nhiên';
        recommendedPower = '12W – 24W';
        recommendedBrightness = 55;
      }

      let toneLabel = 'Trung tính';
      let recommendedTemp = 'neutral';
      let reason = 'Phòng có tông màu hài hòa, ánh sáng Trung tính (4000K) giúp nổi bật nội thất tự nhiên.';
      if (warmth > 18) {
        toneLabel = 'Tông ấm (Gỗ / Kem)';
        recommendedTemp = 'warm';
        reason = 'Không gian có sắc ấm, nên phối ánh sáng Vàng ấm (3000K) để tạo cảm giác thư giãn, sang trọng.';
      } else if (warmth < -6) {
        toneLabel = 'Tông lạnh (Xám / Trắng)';
        recommendedTemp = 'cool';
        reason = 'Phòng theo phong cách hiện đại tông sáng/lạnh, ánh sáng Trắng sáng (6500K) hoặc 4000K sẽ sắc nét nhất.';
      }

      state.aiSuggestion = {
        lightTemp: recommendedTemp,
        brightness: recommendedBrightness,
        ambient: luminance < 110 ? 'night' : 'evening'
      };

      if (els.aiBrightness) els.aiBrightness.textContent = brightnessLabel;
      if (els.aiTone) els.aiTone.textContent = toneLabel;
      if (els.aiAdvice) {
        els.aiAdvice.innerHTML = `<strong>Đề xuất AI:</strong> ${reason} Công suất khuyên dùng: <strong>${recommendedPower}</strong>.`;
      }
    } catch (e) {
      // Ảnh từ nguồn không hỗ trợ CORS pixel read -> dùng đề xuất mặc định
      if (els.aiBrightness) els.aiBrightness.textContent = 'Trung bình';
      if (els.aiTone) els.aiTone.textContent = 'Tông ấm';
      if (els.aiAdvice) {
        els.aiAdvice.innerHTML = '<strong>Đề xuất AI:</strong> Gợi ý ánh sáng <strong>Vàng ấm (3000K)</strong>, công suất <strong>24W – 36W</strong> để tạo điểm nhấn ấm cúng cho căn phòng.';
      }
    }
  }

  function setRoomImage(url, defaultPos) {
    state.roomUrl = url;
    if (url.startsWith('data:')) {
      els.roomImg.removeAttribute('crossorigin');
    } else {
      els.roomImg.crossOrigin = 'anonymous';
    }
    els.roomImg.onerror = () => {
      if (els.roomImg.hasAttribute('crossorigin')) {
        els.roomImg.removeAttribute('crossorigin');
        els.roomImg.src = url;
      }
    };
    els.roomImg.src = url;
    if (defaultPos) {
      state.lampX = defaultPos.x;
      state.lampY = defaultPos.y;
      state.lampSize = defaultPos.size;
      if (els.sizeRange) els.sizeRange.value = String(state.lampSize);
    }
    updateStageUI();
  }

  function selectProduct(product) {
    if (!product) return;
    state.activeProduct = product;
    const thumb = product.thumbnail || 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=600&q=80';
    els.lampImg.removeAttribute('crossorigin');
    els.lampImg.src = thumb;
    els.lampImg.alt = product.name || 'Đèn trang trí';

    if (els.activeThumb) els.activeThumb.src = thumb;
    if (els.activeName) els.activeName.textContent = product.name || 'Sản phẩm Lunihome';
    if (els.activePrice) els.activePrice.textContent = fmtVnd(product.price || 0);
    if (els.activeDetailLink) {
      els.activeDetailLink.href = `chi-tiet-san-pham.html?slug=${encodeURIComponent(product.slug || '')}`;
    }
    if (els.activeAddCartBtn) {
      els.activeAddCartBtn.dataset.id = String(product.id || '');
      els.activeAddCartBtn.dataset.name = product.name || '';
      els.activeAddCartBtn.dataset.stock = String(Number(product.stock) || 10);
    }

    document.querySelectorAll('.tryon-lamp-option').forEach((btn) => {
      btn.classList.toggle('active', String(btn.dataset.id) === String(product.id));
    });

    if (window.LuniHome3DRoom) {
      window.LuniHome3DRoom.setProduct(product);
    }
    const badge3d = document.getElementById('tryon3dBadge');
    if (badge3d) {
      badge3d.textContent = `Đang lắp 3D: ${product.name || 'Đèn trang trí'}`;
    }
  }

  function renderLampList(filterText = '') {
    if (!els.lampList) return;
    const q = filterText.trim().toLowerCase();
    const cat = state.activeCategory;
    const list = state.products.filter((p) => {
      const matchName = !q || String(p.name || '').toLowerCase().includes(q);
      const matchCat = !cat || String(p.category_slug || '').toLowerCase() === cat;
      return matchName && matchCat;
    });

    if (!list.length) {
      els.lampList.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:20px;font-size:12.5px;color:#8a7f75;">Không tìm thấy mẫu đèn phù hợp.</div>';
      return;
    }

    els.lampList.innerHTML = list.map((p) => `
      <button type="button" class="tryon-lamp-option ${state.activeProduct && state.activeProduct.id === p.id ? 'active' : ''}" data-id="${p.id}">
        <img src="${esc(p.thumbnail || '')}" alt="${esc(p.name)}" loading="lazy">
        <strong>${esc(p.name)}</strong>
        <span>${fmtVnd(p.price)}</span>
      </button>
    `).join('');

    els.lampList.querySelectorAll('.tryon-lamp-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = state.products.find((p) => String(p.id) === btn.dataset.id);
        if (found) selectProduct(found);
      });
    });
  }

  function bindDragging() {
    let dragging = false;

    const moveToPointer = (clientX, clientY) => {
      const rect = els.viewport.getBoundingClientRect();
      const xPct = ((clientX - rect.left) / rect.width) * 100;
      const yPct = ((clientY - rect.top) / rect.height) * 100;
      state.lampX = Math.min(95, Math.max(5, xPct));
      state.lampY = Math.min(92, Math.max(8, yPct));
      updateStageUI();
    };

    els.lampWrap.addEventListener('pointerdown', (e) => {
      dragging = true;
      els.lampWrap.setPointerCapture(e.pointerId);
      e.preventDefault();
    });

    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      moveToPointer(e.clientX, e.clientY);
    });

    window.addEventListener('pointerup', () => {
      dragging = false;
    });
  }

  function exportResultImage() {
    if (state.viewMode === '3d' && window.LuniHome3DRoom) {
      const png = window.LuniHome3DRoom.capturePng();
      if (png) {
        const link = document.createElement('a');
        link.download = `lunihome-3d-${Date.now()}.png`;
        link.href = png;
        link.click();
        return;
      }
    }
    const canvas = document.createElement('canvas');
    const W = 1280;
    const H = 800;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    try {
      const amb = AMBIENT_MODES[state.ambient] || AMBIENT_MODES.evening;
      ctx.save();
      ctx.filter = `brightness(${amb.roomBrightness})`;
      // Vẽ ảnh phòng (object-fit: cover)
      const img = els.roomImg;
      const imgRatio = img.naturalWidth / (img.naturalHeight || 1);
      const canvasRatio = W / H;
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
      if (imgRatio > canvasRatio) {
        sw = img.naturalHeight * canvasRatio;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / canvasRatio;
        sy = (img.naturalHeight - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
      ctx.restore();

      // Lớp tối ban đêm
      ctx.fillStyle = `rgba(12, 10, 8, ${amb.overlay})`;
      ctx.fillRect(0, 0, W, H);

      // Vầng sáng đèn
      const cx = (state.lampX / 100) * W;
      const cy = (state.lampY / 100) * H;
      const scale = W / (els.viewport.clientWidth || 800);
      const lampPx = state.lampSize * scale;
      const temp = LIGHT_TEMPS[state.lightTemp] || LIGHT_TEMPS.warm;
      const intensity = state.brightness / 100;
      const glowRadius = lampPx * (1.1 + intensity * 0.9);

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowRadius);
      grad.addColorStop(0, `rgba(${temp.color}, ${0.85 * intensity})`);
      grad.addColorStop(0.4, `rgba(${temp.color}, ${0.35 * intensity})`);
      grad.addColorStop(1, `rgba(${temp.color}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Vẽ đèn
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((state.lampRotate * Math.PI) / 180);
      if (state.softBlend) {
        ctx.beginPath();
        ctx.arc(0, 0, lampPx / 2, 0, Math.PI * 2);
        ctx.clip();
      }
      ctx.drawImage(els.lampImg, -lampPx / 2, -lampPx / 2, lampPx, lampPx);
      ctx.restore();

      const link = document.createElement('a');
      link.download = `lunihome-lap-thu-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      alert('Không thể xuất ảnh trực tiếp do giới hạn bảo mật ảnh nguồn. Hãy tải ảnh phòng từ máy của bạn để tải xuống PNG nhé!');
    }
  }

  async function init() {
    els.viewport = document.getElementById('tryonViewport');
    els.roomImg = document.getElementById('tryonRoomImg');
    els.ambientOverlay = document.getElementById('tryonAmbientOverlay');
    els.glow = document.getElementById('tryonGlow');
    els.lampWrap = document.getElementById('tryonLampWrap');
    els.lampImg = document.getElementById('tryonLampImg');
    els.sizeRange = document.getElementById('tryonSizeRange');
    els.brightRange = document.getElementById('tryonBrightRange');
    els.rotateRange = document.getElementById('tryonRotateRange');
    els.sizeVal = document.getElementById('tryonSizeVal');
    els.brightVal = document.getElementById('tryonBrightVal');
    els.rotateVal = document.getElementById('tryonRotateVal');
    els.softBlendCheck = document.getElementById('tryonSoftBlend');
    els.uploadInput = document.getElementById('tryonRoomUpload');
    els.lampList = document.getElementById('tryonLampList');
    els.lampSearch = document.getElementById('tryonLampSearch');
    els.activeThumb = document.getElementById('tryonActiveThumb');
    els.activeName = document.getElementById('tryonActiveName');
    els.activePrice = document.getElementById('tryonActivePrice');
    els.activeDetailLink = document.getElementById('tryonActiveDetail');
    els.activeAddCartBtn = document.getElementById('tryonActiveAddCart');
    els.aiBrightness = document.getElementById('tryonAiBrightness');
    els.aiTone = document.getElementById('tryonAiTone');
    els.aiAdvice = document.getElementById('tryonAiAdvice');

    if (!els.viewport) return;

    els.roomImg.addEventListener('load', () => analyzeRoomImage(els.roomImg));
    setRoomImage(ROOM_PRESETS[0].url, ROOM_PRESETS[0].defaultPos);
    bindDragging();

    // Khởi tạo Phòng 3D WebGL
    const wrap3d = document.getElementById('tryon3dWrap');
    const canvas3d = document.getElementById('tryon3dCanvas');
    const bar2d = document.getElementById('tryon2dBar');
    if (canvas3d && window.LuniHome3DRoom) {
      window.LuniHome3DRoom.init(canvas3d);
    }

    // Chuyển đổi qua lại giữa chế độ 3D và 2D
    document.querySelectorAll('[data-view-mode]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const mode = tab.dataset.viewMode;
        state.viewMode = mode;
        document.querySelectorAll('[data-view-mode]').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        if (wrap3d) wrap3d.hidden = mode !== '3d';
        if (els.viewport) els.viewport.hidden = mode !== '2d';
        if (bar2d) bar2d.hidden = mode !== '2d';
        if (mode === '3d' && window.LuniHome3DRoom) {
          setTimeout(() => window.LuniHome3DRoom.resize(), 40);
        }
      });
    });

    // Presets phòng mẫu
    document.querySelectorAll('.tryon-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = ROOM_PRESETS.find((r) => r.id === btn.dataset.room);
        if (!preset) return;
        document.querySelectorAll('.tryon-preset-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        setRoomImage(preset.url, preset.defaultPos);
      });
    });

    // Upload ảnh phòng thật từ máy khách
    if (els.uploadInput) {
      els.uploadInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          document.querySelectorAll('.tryon-preset-btn').forEach((b) => b.classList.remove('active'));
          setRoomImage(ev.target.result, { x: 50, y: 28, size: 165 });
        };
        reader.readAsDataURL(file);
      });
    }

    // Sliders
    els.sizeRange.addEventListener('input', () => {
      state.lampSize = Number(els.sizeRange.value);
      updateStageUI();
    });
    els.brightRange.addEventListener('input', () => {
      state.brightness = Number(els.brightRange.value);
      updateStageUI();
    });
    els.rotateRange.addEventListener('input', () => {
      state.lampRotate = Number(els.rotateRange.value);
      updateStageUI();
    });
    els.softBlendCheck.addEventListener('change', () => {
      state.softBlend = els.softBlendCheck.checked;
      updateStageUI();
    });

    // Nhiệt độ màu ánh sáng
    document.querySelectorAll('[data-light-temp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.lightTemp = btn.dataset.lightTemp;
        document.querySelectorAll('[data-light-temp]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        updateStageUI();
      });
    });

    // Chế độ phòng (Ban ngày / Chiều tối / Ban đêm)
    document.querySelectorAll('[data-ambient]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ambient = btn.dataset.ambient;
        document.querySelectorAll('[data-ambient]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        updateStageUI();
      });
    });

    // Áp dụng gợi ý AI
    const applyAiBtn = document.getElementById('tryonApplyAiBtn');
    if (applyAiBtn) {
      applyAiBtn.addEventListener('click', () => {
        state.lightTemp = state.aiSuggestion.lightTemp;
        state.brightness = state.aiSuggestion.brightness;
        state.ambient = state.aiSuggestion.ambient;
        els.brightRange.value = String(state.brightness);
        document.querySelectorAll('[data-light-temp]').forEach((b) => {
          b.classList.toggle('active', b.dataset.lightTemp === state.lightTemp);
        });
        document.querySelectorAll('[data-ambient]').forEach((b) => {
          b.classList.toggle('active', b.dataset.ambient === state.ambient);
        });
        updateStageUI();
      });
    }

    // Đặt lại vị trí
    const resetBtn = document.getElementById('tryonResetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        state.lampX = 50;
        state.lampY = 26;
        state.lampSize = 165;
        state.lampRotate = 0;
        els.sizeRange.value = '165';
        els.rotateRange.value = '0';
        if (window.LuniHome3DRoom) window.LuniHome3DRoom.resetCamera();
        updateStageUI();
      });
    }

    // Tải ảnh kết quả
    const downloadBtn = document.getElementById('tryonDownloadBtn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', exportResultImage);
    }

    // Tìm kiếm đèn trong panel & lọc nhanh theo loại đèn
    if (els.lampSearch) {
      els.lampSearch.addEventListener('input', () => renderLampList(els.lampSearch.value));
    }
    document.querySelectorAll('.tryon-cat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeCategory = btn.dataset.cat || '';
        document.querySelectorAll('.tryon-cat-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderLampList(els.lampSearch ? els.lampSearch.value : '');
      });
    });

    // Tải danh sách đèn thật từ MySQL
    try {
      const res = await fetch(`${apiBaseUrl}/products?limit=60`, { cache: 'no-store' });
      const json = await res.json();
      state.products = (json && json.success && Array.isArray(json.data) ? json.data : [])
        .filter((p) => Number(p.is_active ?? 1) !== 0);

      const urlSlug = new URLSearchParams(window.location.search).get('slug');
      const initialProduct = (urlSlug && state.products.find((p) => p.slug === urlSlug)) || state.products[0];
      if (initialProduct) selectProduct(initialProduct);
      renderLampList();
    } catch (err) {
      if (els.lampList) {
        els.lampList.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:20px;font-size:12.5px;color:#b54545;">Không tải được danh sách đèn từ máy chủ.</div>';
      }
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
