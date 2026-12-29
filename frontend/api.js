/**
 * LuniHome Frontend API Client & Auto-Integration SDK
 * Kết nối giao diện HTML với RESTful API Node.js/Express & MySQL
 */

const isLocalHost = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
const API_BASE_URL = isLocalHost
  ? 'http://localhost:5000/api'
  : 'https://duantotnghieps1-production.up.railway.app/api';
const ADMIN_API_BASE_URL = isLocalHost
  ? 'http://localhost:5000/api'
  : 'https://duantotnghieps1-production.up.railway.app/api';

// Hiệu ứng ảnh sản phẩm bay vòng cung vào giỏ hàng + thẻ Mini-Cart trượt góc trên phải
window.showAddToCartSuccess = function (item, buttonEl) {
  if (!document.getElementById('luniFlyCartStyles')) {
    const styleTag = document.createElement('style');
    styleTag.id = 'luniFlyCartStyles';
    styleTag.textContent = `
      .luni-fly-thumb {
        position: fixed;
        z-index: 99999;
        width: 58px;
        height: 58px;
        border-radius: 50%;
        object-fit: cover;
        border: 2px solid #2b251f;
        box-shadow: 0 10px 26px rgba(43, 37, 31, 0.25);
        pointer-events: none;
        will-change: transform, opacity;
        background: #ffffff;
      }
      .luni-cart-pop {
        animation: luniCartPop 0.48s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes luniCartPop {
        0% { transform: scale(1); }
        35% { transform: scale(1.24); }
        70% { transform: scale(0.94); }
        100% { transform: scale(1); }
      }
      .luni-cart-ripple {
        position: fixed;
        z-index: 99998;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        border: 2px solid #c8963e;
        pointer-events: none;
        transform: translate(-50%, -50%) scale(0.6);
        opacity: 0.9;
        animation: luniCartRipple 0.55s ease-out forwards;
      }
      @keyframes luniCartRipple {
        to {
          transform: translate(-50%, -50%) scale(2.1);
          opacity: 0;
        }
      }
      .luni-mini-cart-toast {
        position: fixed;
        top: 84px;
        right: 20px;
        z-index: 99990;
        width: 340px;
        max-width: calc(100vw - 28px);
        background: #ffffff;
        border: 1px solid #e5ddd0;
        border-radius: 10px;
        box-shadow: 0 14px 34px rgba(43, 37, 31, 0.14);
        overflow: hidden;
        opacity: 0;
        transform: translateY(-14px) scale(0.98);
        pointer-events: none;
        transition: opacity 0.24s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .luni-mini-cart-toast.show {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
      }
      .luni-mct-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 14px;
        background: #faf8f4;
        border-bottom: 1px solid #f0eae0;
        font-size: 12.5px;
        font-weight: 700;
        color: #1f7a4c;
      }
      .luni-mct-head-left {
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .luni-mct-close {
        background: none;
        border: none;
        color: #8c8277;
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
        padding: 0 2px;
      }
      .luni-mct-close:hover { color: #2b251f; }
      .luni-mct-body {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
      }
      .luni-mct-thumb {
        width: 52px;
        height: 52px;
        border-radius: 7px;
        object-fit: cover;
        border: 1px solid #eae4da;
        background: #faf8f4;
        flex-shrink: 0;
      }
      .luni-mct-info {
        flex: 1;
        min-width: 0;
      }
      .luni-mct-name {
        font-size: 13.5px;
        font-weight: 600;
        color: #2b251f;
        line-height: 1.35;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .luni-mct-price {
        font-size: 12.5px;
        font-weight: 700;
        color: #9f7228;
        margin-top: 3px;
      }
      .luni-mct-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        padding: 0 14px 12px;
      }
      .luni-mct-btn {
        height: 36px;
        border-radius: 7px;
        font-size: 12.5px;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        text-decoration: none;
        transition: background 0.15s ease, border-color 0.15s ease;
      }
      .luni-mct-btn-outline {
        background: #ffffff;
        color: #2b251f;
        border: 1px solid #d9d0c3;
      }
      .luni-mct-btn-outline:hover {
        border-color: #2b251f;
        background: #f6f2eb;
      }
      .luni-mct-btn-dark {
        background: #2b251f;
        color: #ffffff;
        border: 1px solid #2b251f;
      }
      .luni-mct-btn-dark:hover {
        background: #a87d38;
        border-color: #a87d38;
      }
      .luni-mct-progress {
        height: 3px;
        background: #f0eae0;
        width: 100%;
        overflow: hidden;
      }
      .luni-mct-progress-bar {
        height: 100%;
        width: 100%;
        background: #c8963e;
        transform-origin: left center;
        animation: luniMctShrink 3.5s linear forwards;
      }
      @keyframes luniMctShrink {
        from { transform: scaleX(1); }
        to { transform: scaleX(0); }
      }
      .luni-btn-added-subtle {
        background: #2b251f !important;
        color: #ffffff !important;
        border-color: #2b251f !important;
      }
    `;
    document.head.appendChild(styleTag);
  }

  if (!buttonEl && item && item.name) {
    const escaped = CSS.escape ? CSS.escape(item.name) : item.name;
    buttonEl = document.querySelector(`.add-to-cart-btn[data-name="${escaped}"]`) ||
      document.querySelector('.action-row .add-to-cart-btn') ||
      document.querySelector('.product-info-block .add-to-cart-btn') ||
      document.querySelector('.add-to-cart-btn');
  }

  // 1. Phản hồi nhẹ trên nút bấm (không chớp xanh gắt)
  if (buttonEl && !buttonEl.dataset.isAnimating) {
    buttonEl.dataset.isAnimating = 'true';
    const originalContent = buttonEl.innerHTML;
    const hasText = buttonEl.textContent.trim().length > 0;
    buttonEl.classList.add('luni-btn-added-subtle');
    buttonEl.innerHTML = hasText
      ? '<i class="fa-solid fa-check"></i> Đã thêm'
      : '<i class="fa-solid fa-check"></i>';
    setTimeout(() => {
      buttonEl.innerHTML = originalContent;
      buttonEl.classList.remove('luni-btn-added-subtle');
      delete buttonEl.dataset.isAnimating;
    }, 1400);
  }

  // 2. Ảnh sản phẩm bay vòng cung vào biểu tượng Giỏ hàng trên Header
  const cartLink = document.querySelector('.header-actions a[href*="gio-hang"]') || document.getElementById('cartCount');
  const sourceImgEl =
    buttonEl?.closest('.product-card')?.querySelector('img') ||
    document.getElementById('mainProductImage') ||
    document.querySelector('.main-image img');
  const imgSrc =
    (item && item.image) ||
    (sourceImgEl && sourceImgEl.src) ||
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=300&q=80';

  const triggerCartPop = () => {
    const badge = document.getElementById('cartCount');
    const popTarget = cartLink || badge;
    if (popTarget) {
      popTarget.classList.remove('luni-cart-pop');
      void popTarget.offsetWidth;
      popTarget.classList.add('luni-cart-pop');
      setTimeout(() => popTarget.classList.remove('luni-cart-pop'), 500);

      const rect = popTarget.getBoundingClientRect();
      const ripple = document.createElement('div');
      ripple.className = 'luni-cart-ripple';
      ripple.style.left = `${rect.left + rect.width / 2}px`;
      ripple.style.top = `${rect.top + rect.height / 2}px`;
      document.body.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
    }
  };

  if (cartLink && (buttonEl || sourceImgEl)) {
    const startRect = (buttonEl || sourceImgEl).getBoundingClientRect();
    const endRect = cartLink.getBoundingClientRect();
    const startX = startRect.left + startRect.width / 2 - 29;
    const startY = startRect.top + startRect.height / 2 - 29;
    const endX = endRect.left + endRect.width / 2 - 29;
    const endY = endRect.top + endRect.height / 2 - 29;

    const flyEl = document.createElement('img');
    flyEl.src = imgSrc;
    flyEl.alt = '';
    flyEl.className = 'luni-fly-thumb';
    flyEl.style.left = `${startX}px`;
    flyEl.style.top = `${startY}px`;
    document.body.appendChild(flyEl);

    const dx = endX - startX;
    const dy = endY - startY;
    const midX = dx * 0.45;
    const midY = Math.min(dy * 0.45 - 90, -70);

    if (typeof flyEl.animate === 'function') {
      const anim = flyEl.animate(
        [
          { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
          { transform: `translate(${midX}px, ${midY}px) scale(0.85)`, opacity: 0.95, offset: 0.45 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.22)`, opacity: 0.2 }
        ],
        { duration: 560, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
      );
      anim.onfinish = () => {
        flyEl.remove();
        triggerCartPop();
      };
    } else {
      flyEl.remove();
      triggerCartPop();
    }
  } else {
    triggerCartPop();
  }

  // 3. Thẻ Mini-Cart trượt xuống ở góc trên phải
  let toast = document.getElementById('luniMiniCartToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'luniMiniCartToast';
    toast.className = 'luni-mini-cart-toast';
    document.body.appendChild(toast);
  }

  const productName = (item && item.name) ? item.name : 'Sản phẩm';
  const safeName = String(productName).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const qty = Number(item && item.quantity) || 1;
  const priceNum = Number(item && item.price) || 0;
  const priceText = priceNum > 0
    ? `${new Intl.NumberFormat('vi-VN').format(priceNum)} đ${qty > 1 ? ` × ${qty}` : ''}`
    : (qty > 1 ? `Số lượng: ${qty}` : 'Đã lưu vào giỏ hàng');

  toast.innerHTML = `
    <div class="luni-mct-head">
      <span class="luni-mct-head-left"><i class="fa-solid fa-circle-check"></i> Đã thêm vào giỏ hàng</span>
      <button type="button" class="luni-mct-close" title="Đóng" aria-label="Đóng">&times;</button>
    </div>
    <div class="luni-mct-body">
      <img class="luni-mct-thumb" src="${imgSrc}" alt="">
      <div class="luni-mct-info">
        <div class="luni-mct-name">${safeName}</div>
        <div class="luni-mct-price">${priceText}</div>
      </div>
    </div>
    <div class="luni-mct-actions">
      <a href="gio-hang.html" class="luni-mct-btn luni-mct-btn-outline">Xem giỏ hàng</a>
      <a href="thanh-toan.html" class="luni-mct-btn luni-mct-btn-dark">Thanh toán</a>
    </div>
    <div class="luni-mct-progress"><div class="luni-mct-progress-bar"></div></div>
  `;

  const closeBtn = toast.querySelector('.luni-mct-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => toast.classList.remove('show'));
  }

  if (window._cartToastTimeout) clearTimeout(window._cartToastTimeout);
  toast.classList.remove('show');
  requestAnimationFrame(() => toast.classList.add('show'));

  window._cartToastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 3500);
};

const LunihomeAPI = {
  // Quản lý Token & Session
  auth: {
    getToken() {
      return localStorage.getItem('lunihome_token') || null;
    },
    getUser() {
      try {
        const u = localStorage.getItem('lunihome_user');
        return u ? JSON.parse(u) : null;
      } catch (e) {
        return null;
      }
    },
    setSession(token, user) {
      if (token) localStorage.setItem('lunihome_token', token);
      if (user) localStorage.setItem('lunihome_user', JSON.stringify(user));
    },
    clearSession() {
      localStorage.removeItem('lunihome_token');
      localStorage.removeItem('lunihome_user');
    },
    handleUnauthorized(response) {
      if (response.status !== 401) return;

      this.clearSession();
      LunihomeAPI.cart.reset();
      const returnUrl = window.location.pathname.endsWith('/dang-nhap.html')
        ? 'index.html'
        : window.location.href;
      window.location.href = 'dang-nhap.html?redirect=' + encodeURIComponent(returnUrl);
    },
    isLoggedIn() {
      return !!this.getToken();
    },

    // Gọi API Đăng ký
    async register(data) {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const json = await res.json();
      if (json.success && json.token) {
        LunihomeAPI.auth.setSession(json.token, json.user);
      }
      return json;
    },

    async verifyEmail(data) {
      const res = await fetch(`${API_BASE_URL}/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(typeof data === 'string' ? { token: data } : data)
      });
      return await res.json();
    },

    async resendVerification(email) {
      const res = await fetch(`${API_BASE_URL}/auth/resend-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      return await res.json();
    },

    // Gọi API Đăng nhập
    async login(email, password) {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const json = await res.json();
        if (json.success && json.token) {
          LunihomeAPI.auth.setSession(json.token, json.user);
        }
        return json;
      } catch (error) {
        throw new Error('Không thể kết nối máy chủ. Kiểm tra backend và kết nối mạng.');
      }
    },

    // Lấy thông tin cá nhân hiện tại
    async getMe() {
      const token = this.getToken();
      if (!token) return null;
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return await res.json();
    },

    async updateProfile(data) {
      const token = this.getToken();
      const res = await fetch(`${API_BASE_URL}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      return await res.json();
    },

    // Đổi mật khẩu
    async changePassword(currentPassword, newPassword) {
      const token = this.getToken();
      const res = await fetch(`${API_BASE_URL}/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      return await res.json();
    },

    // Quên mật khẩu
    async forgotPassword(email) {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      return await res.json();
    },

    async resetPassword(email, code, newPassword) {
      const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, newPassword })
      });
      return await res.json();
    },

    // Đăng xuất
    logout() {
      LunihomeAPI.cart.reset();
      this.clearSession();
      alert('Đã đăng xuất thành công.');
      window.location.href = 'dang-nhap.html';
    }
  },

  // Quản lý Giỏ hàng (Cart)
  cart: {
    _items: [],
    _loadedFor: null,
    _loading: null,

    _formatItems(items) {
      return items.map(item => ({
        cartItemId: Number(item.cartItemId),
        id: Number(item.id),
        name: item.name,
        slug: item.slug,
        price: Number(item.price) || 0,
        image: item.thumbnail || '',
        quantity: Number(item.quantity) || 1,
        variantSize: item.variantSize || '',
        variantColor: item.variantColor || '',
        variant: [item.variantSize, item.variantColor].filter(Boolean).join(' • ') || 'Mặc định',
        stock: Number(item.stock) || 0
      }));
    },

    async _request(path, method = 'GET', body) {
      const token = LunihomeAPI.auth.getToken();
      const headers = { 'Authorization': 'Bearer ' + token };
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const response = await fetch(`${API_BASE_URL}/cart${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        LunihomeAPI.auth.handleUnauthorized(response);
        throw new Error(result.message || 'Không thể cập nhật giỏ hàng.');
      }
      return result;
    },

    async load(force = false) {
      if (!LunihomeAPI.auth.isLoggedIn()) {
        this.reset();
        return [];
      }
      const user = LunihomeAPI.auth.getUser();
      if (!user || !user.id) throw new Error('Không xác định được tài khoản để tải giỏ hàng.');
      const userId = String(user.id);
      if (!force && this._loadedFor === userId) return this._items;
      if (this._loading) return this._loading;

      this._loading = (async () => {
        const result = await this._request('');
        this._items = this._formatItems(result.data || []);
        const legacyKey = `lunihome_cart_${userId}`;
        const legacyValue = localStorage.getItem(legacyKey);
        if (legacyValue) {
          let legacyItems;
          try {
            legacyItems = JSON.parse(legacyValue);
          } catch (error) {
            throw new Error('Giỏ hàng cũ không đọc được; dữ liệu cũ được giữ nguyên để khôi phục.');
          }

          if (Array.isArray(legacyItems) && legacyItems.length) {
            const remainingItems = legacyItems.slice();
            for (const item of legacyItems) {
              let productId = Number(item.id);
              if (!Number.isSafeInteger(productId) || productId < 1 || productId > 1000000) {
                const products = await LunihomeAPI.products.getAll({ search: item.name || '', limit: 20 });
                const match = products.success && Array.isArray(products.data)
                  ? products.data.find(product => product.name === item.name)
                  : null;
                productId = Number(match && match.id);
              }
              if (!Number.isSafeInteger(productId) || productId < 1) {
                throw new Error(`Không thể chuyển sản phẩm "${item.name || 'không rõ tên'}" vào giỏ hàng MySQL.`);
              }
              const migrated = await this._request('/items', 'POST', {
                productId,
                quantity: Number(item.quantity) || 1,
                variantSize: item.variantSize || '',
                variantColor: item.variantColor || ''
              });
              this._items = this._formatItems(migrated.data || []);
              remainingItems.shift();
              if (remainingItems.length) {
                localStorage.setItem(legacyKey, JSON.stringify(remainingItems));
              } else {
                localStorage.removeItem(legacyKey);
              }
            }
            localStorage.removeItem('lunihome_cart');
            localStorage.removeItem('lunihome_cart_count');
            const refreshed = await this._request('');
            this._items = this._formatItems(refreshed.data || []);
          }
        }

        this._loadedFor = userId;
        this.updateHeaderBadge();
        return this._items;
      })();

      try {
        return await this._loading;
      } finally {
        this._loading = null;
      }
    },

    getItems() {
      return LunihomeAPI.auth.isLoggedIn() ? this._items : [];
    },

    async syncStock() {
      await this.load(true);
      return this._items;
    },

    async add(item, clickedBtn) {
      if (!LunihomeAPI.auth.isLoggedIn()) {
        alert('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng!');
        const currentUrl = encodeURIComponent(window.location.href);
        window.location.href = 'dang-nhap.html?redirect=' + currentUrl;
        return false;
      }

      await this.load();
      let productId = Number(item.id);
      if (!Number.isSafeInteger(productId) || productId < 1 || productId > 1000000) {
        const products = await LunihomeAPI.products.getAll({ search: item.name || '', limit: 20 });
        const match = products.success && Array.isArray(products.data)
          ? products.data.find(product => product.name === item.name)
          : null;
        productId = Number(match && match.id);
      }
      if (!Number.isSafeInteger(productId) || productId < 1) {
        throw new Error(`Không thể xác định mã MySQL của sản phẩm "${item.name || ''}".`);
      }

      const result = await this._request('/items', 'POST', {
        productId,
        quantity: Number(item.quantity) || 1,
        variantSize: item.variantSize || '',
        variantColor: item.variantColor || ''
      });
      this._items = this._formatItems(result.data || []);
      this.updateHeaderBadge();
      window.dispatchEvent(new CustomEvent('lunihome:cart-updated', {
        detail: { items: this._items, action: 'add' }
      }));
      if (typeof window.showAddToCartSuccess === 'function') {
        window.showAddToCartSuccess(item, clickedBtn || item.clickedBtn);
      }
      return true;
    },

    async remove(itemIdOrName) {
      await this.load();
      const item = this._items.find(i => i.cartItemId === Number(itemIdOrName)) ||
        this._items.find(i => i.name === itemIdOrName);
      if (!item) return;
      const result = await this._request(`/items/${item.cartItemId}`, 'DELETE');
      this._items = this._formatItems(result.data || []);
      this.updateHeaderBadge();
      window.dispatchEvent(new CustomEvent('lunihome:cart-updated', {
        detail: { items: this._items, action: 'remove' }
      }));
    },

    async updateQty(itemIdOrName, qty) {
      await this.load();
      const item = this._items.find(i => i.cartItemId === Number(itemIdOrName)) ||
        this._items.find(i => i.name === itemIdOrName);
      if (!item) return;
      const quantity = Math.min(Math.max(Number(qty) || 1, 1), item.stock);
      const result = await this._request(`/items/${item.cartItemId}`, 'PUT', { quantity });
      this._items = this._formatItems(result.data || []);
      this.updateHeaderBadge();
      window.dispatchEvent(new CustomEvent('lunihome:cart-updated', {
        detail: { items: this._items, action: 'quantity' }
      }));
    },

    async clear() {
      if (LunihomeAPI.auth.isLoggedIn()) {
        const result = await this._request('', 'DELETE');
        this._items = this._formatItems(result.data || []);
      } else {
        this._items = [];
      }
      this._loadedFor = null;
      this.updateHeaderBadge();
    },

    reset() {
      this._items = [];
      this._loadedFor = null;
      this._loading = null;
      this.updateHeaderBadge();
    },

    getTotal() {
      return this.getItems().reduce((sum, i) => sum + (Number(i.price) * Number(i.quantity)), 0);
    },
    getCount() {
      if (!LunihomeAPI.auth.isLoggedIn()) return 0;
      return this.getItems().reduce((sum, i) => sum + Number(i.quantity), 0);
    },
    updateHeaderBadge() {
      const el = document.getElementById('cartCount');
      if (el) el.textContent = this.getCount();
    }
  },

  // API Sổ địa chỉ giao hàng (nhiều địa chỉ như TikTok Shop / Shopee)
  addresses: {
    async _req(path = '', method = 'GET', body = null) {
      const token = LunihomeAPI.auth.getToken();
      if (!token) throw new Error('Vui lòng đăng nhập để quản lý địa chỉ giao hàng.');
      const opts = {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        cache: 'no-store'
      };
      if (body !== null) opts.body = JSON.stringify(body);
      const res = await fetch(`${API_BASE_URL}/addresses${path}`, opts);
      return await res.json();
    },
    async getAll() {
      return await this._req('', 'GET');
    },
    async create(data) {
      return await this._req('', 'POST', data);
    },
    async update(id, data) {
      return await this._req(`/${id}`, 'PUT', data);
    },
    async setDefault(id) {
      return await this._req(`/${id}/default`, 'PATCH');
    },
    async remove(id) {
      return await this._req(`/${id}`, 'DELETE');
    }
  },

  // API Sản phẩm
  products: {
    async getAll(params = {}) {
      const query = new URLSearchParams(params).toString();
      const url = `${API_BASE_URL}/products${query ? `?${query}` : ''}`;
      const res = await fetch(url, { cache: 'no-store' });
      const json = await res.json();
      const showHidden = params.include_hidden === true || params.include_hidden === 'true' || params.status === 'all' || params.status === 'hidden';
      if (!showHidden && json && json.success && Array.isArray(json.data)) {
        json.data = json.data.filter(p => Number(p.is_active ?? 1) !== 0);
      }
      return json;
    },

    async getBySlug(slug) {
      const res = await fetch(`${API_BASE_URL}/products/${encodeURIComponent(slug)}`, { cache: 'no-store' });
      return await res.json();
    },

    async addReview(productId, reviewData) {
      const token = LunihomeAPI.auth.getToken();
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_BASE_URL}/products/${productId}/reviews`, {
        method: 'POST',
        headers,
        body: JSON.stringify(reviewData)
      });
      return await res.json();
    },

    async create(data) {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${ADMIN_API_BASE_URL}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      return await res.json();
    },

    async update(id, data) {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${ADMIN_API_BASE_URL}/products/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      return await res.json();
    },

    async toggleVisibility(id, isActive) {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${ADMIN_API_BASE_URL}/products/${id}/toggle-status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(isActive !== undefined ? { is_active: isActive ? 1 : 0 } : {})
      });
      return await res.json();
    },

    async hide(id) {
      return await this.toggleVisibility(id, 0);
    },

    async show(id) {
      return await this.toggleVisibility(id, 1);
    },

    async delete(id) {
      // Backend được cấu hình nghiêm ngặt chỉ ẩn sản phẩm (is_active = 0) chứ không xóa khỏi database
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${ADMIN_API_BASE_URL}/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return await res.json();
    }
  },

  // API Danh mục
  categories: {
    async getAll() {
      const res = await fetch(`${API_BASE_URL}/categories`);
      return await res.json();
    },
    async getBySlug(slug) {
      const res = await fetch(`${API_BASE_URL}/categories/${encodeURIComponent(slug)}`);
      return await res.json();
    },
    async create(data) {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${ADMIN_API_BASE_URL}/categories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      return await res.json();
    },
    async update(id, data) {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${ADMIN_API_BASE_URL}/categories/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      return await res.json();
    },
    async delete(id) {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${ADMIN_API_BASE_URL}/categories/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return await res.json();
    }
  },

  // API Thương hiệu
  brands: {
    async getAll() {
      const res = await fetch(`${API_BASE_URL}/brands`);
      return await res.json();
    }
  },

  // API Banner trang chủ
  banners: {
    async getAll() {
      const res = await fetch(`${API_BASE_URL}/banners`);
      return await res.json();
    }
  },

  posts: {
    async getAll(params = {}) {
      const query = new URLSearchParams(params).toString();
      const res = await fetch(`${API_BASE_URL}/posts${query ? `?${query}` : ''}`);
      return await res.json();
    },
    async getBySlug(slug) {
      const res = await fetch(`${API_BASE_URL}/posts/${encodeURIComponent(slug)}`);
      return await res.json();
    }
  },

  stores: {
    async getAll() {
      const res = await fetch(`${API_BASE_URL}/stores`);
      return await res.json();
    }
  },

  wishlist: {
    async getAll() {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${API_BASE_URL}/wishlist`, {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      LunihomeAPI.auth.handleUnauthorized(res);
      return await res.json();
    },
    async add(productId) {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${API_BASE_URL}/wishlist`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({ productId })
      });
      LunihomeAPI.auth.handleUnauthorized(res);
      return await res.json();
    },
    async remove(productId) {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${API_BASE_URL}/wishlist/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
        headers: { 'Authorization': 'Bearer ' + token }
      });
      LunihomeAPI.auth.handleUnauthorized(res);
      return await res.json();
    }
  },

  // API Đơn hàng
  orders: {
    async getAll(status) {
      const token = LunihomeAPI.auth.getToken();
      const url = status ? `${ADMIN_API_BASE_URL}/orders?status=${encodeURIComponent(status)}` : `${ADMIN_API_BASE_URL}/orders`;
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return await res.json();
    },

    async updateStatus(id, orderStatus, paymentStatus) {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${ADMIN_API_BASE_URL}/orders/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ orderStatus, paymentStatus })
      });
      return await res.json();
    },

    async create(orderData) {
      const token = LunihomeAPI.auth.getToken();
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify(orderData)
      });
      return await res.json();
    },

    async createStripeCheckout(orderData) {
      const token = LunihomeAPI.auth.getToken();
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_BASE_URL}/orders/stripe/checkout`, {
        method: 'POST',
        headers,
        body: JSON.stringify(orderData)
      });
      return await res.json();
    },

    async getStripeCheckoutStatus(sessionId) {
      const res = await fetch(
        `${API_BASE_URL}/orders/stripe/session/${encodeURIComponent(sessionId)}`
      );
      return await res.json();
    },

    async getMyOrders() {
      const token = LunihomeAPI.auth.getToken();
      if (!token) return { success: false, message: 'Chưa đăng nhập' };

      const res = await fetch(`${API_BASE_URL}/orders/my-orders`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return await res.json();
    },

    async getByCode(code) {
      const token = LunihomeAPI.auth.getToken();
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_BASE_URL}/orders/${encodeURIComponent(code)}`, { headers });
      return await res.json();
    },

    async cancel(id, reason) {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${API_BASE_URL}/orders/${id}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });
      return await res.json();
    }
  },

  // API Mã giảm giá
  coupons: {
    async getAll() {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${ADMIN_API_BASE_URL}/coupons`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return await res.json();
    },
    async create(data) {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${ADMIN_API_BASE_URL}/coupons`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      return await res.json();
    },
    async update(id, data) {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${ADMIN_API_BASE_URL}/coupons/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      return await res.json();
    },
    async delete(id) {
      const token = LunihomeAPI.auth.getToken();
      const res = await fetch(`${ADMIN_API_BASE_URL}/coupons/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return await res.json();
    },
    async apply(code, subtotal) {
      const res = await fetch(`${API_BASE_URL}/coupons/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal })
      });
      return await res.json();
    }
  },

  // API Quản lý tồn kho (Inventory Management)
  inventory: {
    async getOverview() {
      const token = LunihomeAPI.auth.getToken();
      try {
        const res = await fetch(`${ADMIN_API_BASE_URL}/admin/inventory`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) return data;
      } catch (e) {
        console.warn('Endpoint /admin/inventory chưa sẵn sàng, dùng fallback qua products.getAll');
      }

      // Fallback nếu server chưa có route
      const prodRes = await LunihomeAPI.products.getAll({ limit: 200 });
      if (prodRes.success && prodRes.data) {
        const prods = prodRes.data;
        let totalStock = 0;
        let totalInventoryValue = 0;
        let outOfStockCount = 0;
        let lowStockCount = 0;
        let abundantStockCount = 0;

        const formatted = prods.map(p => {
          const stock = Number(p.stock) || 0;
          const price = Number(p.price) || 0;
          const totalValue = stock * price;
          totalStock += stock;
          totalInventoryValue += totalValue;

          let status = 'abundant';
          if (stock === 0) {
            outOfStockCount++;
            status = 'out_of_stock';
          } else if (stock <= 10) {
            lowStockCount++;
            status = 'low_stock';
          } else {
            abundantStockCount++;
          }

          return {
            ...p,
            stock,
            price,
            totalValue,
            status,
            category_name: p.category_name || (p.category ? p.category.name : 'Chung')
          };
        });

        return {
          success: true,
          stats: {
            totalProducts: prods.length,
            totalStock,
            totalInventoryValue,
            outOfStockCount,
            lowStockCount,
            abundantStockCount
          },
          products: formatted
        };
      }
      return { success: false, message: 'Không thể tải dữ liệu tồn kho' };
    },

    async adjustStock(productId, type, quantity, note) {
      const token = LunihomeAPI.auth.getToken();
      try {
        const res = await fetch(`${ADMIN_API_BASE_URL}/admin/inventory/adjust`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ productId, type, quantity, note })
        });
        const data = await res.json();
        if (data.success) return data;
      } catch (e) {
        console.warn('Fallback update stock qua products.update');
      }

      // Fallback
      let newStock = Number(quantity);
      if (type === 'import' || type === 'export') {
        const prodDetail = await LunihomeAPI.products.getById(productId);
        if (prodDetail && prodDetail.success && prodDetail.data) {
          const cur = Number(prodDetail.data.stock) || 0;
          newStock = type === 'import' ? cur + Number(quantity) : Math.max(0, cur - Number(quantity));
        }
      }
      return await LunihomeAPI.products.update(productId, { stock: newStock });
    },

    async getLogs(productId = null, limit = 50) {
      const token = LunihomeAPI.auth.getToken();
      try {
        const url = productId
          ? `${ADMIN_API_BASE_URL}/admin/inventory/logs?productId=${productId}&limit=${limit}`
          : `${ADMIN_API_BASE_URL}/admin/inventory/logs?limit=${limit}`;
        const res = await fetch(url, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        return await res.json();
      } catch (e) {
        return { success: false, logs: [] };
      }
    }
  }
};

document.addEventListener('DOMContentLoaded', function () {
  // 1. Cập nhật trạng thái đăng nhập trên Header
  const user = LunihomeAPI.auth.getUser();
  const helloWrap = document.querySelector('.hello');
  const accountMenu = document.querySelector('.account-menu');

  if (user && helloWrap) {
    const strongName = helloWrap.querySelector('strong');
    if (strongName) {
      strongName.textContent = user.name || user.email;
    }

    if (accountMenu) {
      if (user.role === 'admin' && !accountMenu.querySelector('.admin-panel-link')) {
        const adminLink = document.createElement('a');
        adminLink.className = 'admin-panel-link';
        adminLink.href = 'https://lunihome-admin.vercel.app';
        adminLink.target = '_blank';
        adminLink.style.color = '#c99c42';
        adminLink.style.fontWeight = '700';
        adminLink.innerHTML = '<i class="fa-solid fa-gauge-high"></i> Trang Quản trị (Admin)';
        accountMenu.insertBefore(adminLink, accountMenu.firstChild);
      }

      const oldLogin = accountMenu.querySelector('a[href="dang-nhap.html"]');
      const oldReg = accountMenu.querySelector('a[href="dang-ky.html"]');
      if (oldLogin) {
        oldLogin.innerHTML = '<i class="fa-solid fa-key"></i> Đổi mật khẩu';
        oldLogin.setAttribute('href', 'doi-pass.html');
      }
      if (oldReg) {
        oldReg.innerHTML = '<i class="fa-solid fa-right-from-bracket"></i> Đăng xuất';
        oldReg.setAttribute('href', '#');
        oldReg.addEventListener('click', function (e) {
          e.preventDefault();
          LunihomeAPI.auth.logout();
        });
      }
    }
  }

  // 1.1 Tự động đồng bộ Danh mục từ Database MySQL lên Menu Header & Grid Trang chủ
  if (LunihomeAPI.categories && typeof LunihomeAPI.categories.getAll === 'function') {
    LunihomeAPI.categories.getAll().then(res => {
      if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
        // Cập nhật dropdown Menu Danh mục ở tất cả các trang
        document.querySelectorAll('.nav-item .dropdown').forEach(dd => {
          const parentLink = dd.parentElement ? dd.parentElement.querySelector('a') : null;
          if (parentLink && (parentLink.textContent.includes('Danh mục') || parentLink.dataset.mobileDropdown !== undefined)) {
            dd.innerHTML = res.data.map(c => `<a href="danh-muc.html?slug=${encodeURIComponent(c.slug)}">${c.name}</a>`).join('');
          }
        });

        // Cập nhật Grid danh mục trên trang chủ
        const catGrid = document.querySelector('.category-grid');
        if (catGrid) {
          catGrid.innerHTML = res.data.map(c => `
            <a class="category-card" href="danh-muc.html?slug=${encodeURIComponent(c.slug)}">
              <div class="category-image">
                <img src="${c.image || 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80'}" alt="${c.name}" loading="lazy">
              </div>
              <h3>${c.name}</h3>
            </a>
          `).join('');
        }
      }
    }).catch(() => {
      // Giữ nguyên HTML tĩnh dự phòng nếu backend offline
    });
  }

  const brandGrids = document.querySelectorAll('.brand-grid');
  if (brandGrids.length) {
    LunihomeAPI.brands.getAll().then(result => {
      if (!result.success || !Array.isArray(result.data) || result.data.length === 0) return;

      brandGrids.forEach(grid => {
        grid.replaceChildren(...result.data.map(brand => {
          const card = document.createElement('a');
          card.className = 'brand-card';
          card.href = `san-pham.html?brand=${encodeURIComponent(brand.slug || '')}`;

          if (brand.logo) {
            const image = document.createElement('img');
            image.src = brand.logo;
            image.alt = brand.name || 'Thương hiệu';
            image.loading = 'lazy';
            image.addEventListener('error', () => {
              image.remove();
            }, { once: true });
            card.appendChild(image);
          }

          const copy = document.createElement('span');
          copy.className = 'brand-card-copy';
          const title = document.createElement('strong');
          title.textContent = brand.name || 'Thương hiệu';
          copy.appendChild(title);
          if (brand.description) {
            const description = document.createElement('small');
            description.textContent = brand.description;
            copy.appendChild(description);
          }
          card.appendChild(copy);
          return card;
        }));
      });
    }).catch(error => {
      console.error('Không thể tải thương hiệu từ MySQL:', error);
    });
  }

  function createPostCard(post) {
    const card = document.createElement('article');
    card.className = 'post-card';
    const postUrl = `chi-tiet-bai-viet.html?slug=${encodeURIComponent(post.slug || post.id)}`;

    const imageLink = document.createElement('a');
    imageLink.className = 'post-image';
    imageLink.href = postUrl;

    const image = document.createElement('img');
    image.src = post.thumbnail || 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80';
    image.alt = post.title || 'Bài viết Lunihome';
    image.loading = 'lazy';
    imageLink.appendChild(image);

    const content = document.createElement('div');
    content.className = 'post-content';
    const category = document.createElement('small');
    category.textContent = post.category || 'Lunihome';

    const heading = document.createElement('h3');
    const title = document.createElement('a');
    title.href = postUrl;
    title.textContent = post.title || 'Bài viết Lunihome';
    heading.appendChild(title);

    const excerpt = document.createElement('p');
    excerpt.textContent = post.excerpt || '';
    content.append(category, heading, excerpt);
    card.append(imageLink, content);
    return card;
  }

  const postGrid = document.querySelector('.post-grid');
  if (postGrid) {
    const url = new URL(window.location.href);
    const isBlogListing = url.pathname.endsWith('/bai-viet.html');
    const isHomePage = document.body.classList.contains('home-page');
    const postLimit = isHomePage ? 3 : isBlogListing ? 6 : 12;
    const parsedPage = Number.parseInt(url.searchParams.get('page'), 10);
    const requestedPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const params = { limit: postLimit };
    if (isBlogListing) params.page = requestedPage;
    const searchTerm = url.searchParams.get('q') || url.searchParams.get('search');
    if (isBlogListing && searchTerm) params.search = searchTerm;
    const pagination = isBlogListing ? document.querySelector('.paging') : null;

    function renderPostPagination(currentPage, totalPages) {
      if (!pagination) return;
      if (totalPages <= 1) {
        pagination.innerHTML = '';
        pagination.style.display = 'none';
        return;
      }

      pagination.innerHTML = Array.from({ length: totalPages }, (_, index) => {
        const page = index + 1;
        const pageUrl = new URL(window.location.href);
        if (page === 1) pageUrl.searchParams.delete('page');
        else pageUrl.searchParams.set('page', String(page));
        const href = `${pageUrl.pathname}${pageUrl.search}`.replace(/&/g, '&amp;');
        const active = page === currentPage;
        return `<a href="${href}" class="${active ? 'active' : ''}"${active ? ' aria-current="page"' : ''}>${page}</a>`;
      }).join('');
      pagination.style.display = 'flex';
    }

    function updatePostPageUrl(page) {
      const pageUrl = new URL(window.location.href);
      if (page === 1) pageUrl.searchParams.delete('page');
      else pageUrl.searchParams.set('page', String(page));
      window.history.replaceState({}, '', `${pageUrl.pathname}${pageUrl.search}${pageUrl.hash}`);
    }

    LunihomeAPI.posts.getAll(params).then(async result => {
      if (!result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || 'Không thể tải bài viết.');
      }

      const totalPages = Math.max(1, Number(result.totalPages) || 1);
      const safePage = Math.min(requestedPage, totalPages);
      if (safePage !== requestedPage) {
        params.page = safePage;
        updatePostPageUrl(safePage);
        result = await LunihomeAPI.posts.getAll(params);
      }

      if (!result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || 'Không thể tải bài viết.');
      }
      if (result.data.length === 0) {
        postGrid.innerHTML = '<div class="empty-state">Chưa có bài viết phù hợp.</div>';
        renderPostPagination(1, 1);
        return;
      }

      postGrid.replaceChildren(...result.data.map(createPostCard));
      renderPostPagination(safePage, totalPages);
    }).catch(error => {
      console.error('Không thể tải bài viết từ MySQL:', error);
      postGrid.innerHTML = '<div class="empty-state">Không thể tải bài viết. Vui lòng thử lại.</div>';
      renderPostPagination(1, 1);
    });
  }

  const postDetail = document.querySelector('.detail-panel');
  if (postDetail) {
    const slug = new URLSearchParams(window.location.search).get('slug');
    if (slug) {
      LunihomeAPI.posts.getBySlug(slug).then(result => {
        if (!result.success || !result.data) return;

        const post = result.data;
        const title = document.querySelector('.page-banner h1');
        const breadcrumbTitle = document.querySelector('.breadcrumbs span');
        if (title) title.textContent = post.title || 'Bài viết Lunihome';
        if (breadcrumbTitle) breadcrumbTitle.textContent = post.title || 'Bài viết Lunihome';
        document.title = `${post.title || 'Bài viết'} | Lunihome`;

        postDetail.replaceChildren();
        if (post.thumbnail) {
          const image = document.createElement('img');
          image.src = post.thumbnail;
          image.alt = post.title || 'Bài viết Lunihome';
          image.style.cssText = 'border-radius:18px;margin-bottom:20px;';
          postDetail.appendChild(image);
        }

        const metadata = document.createElement('div');
        metadata.style.cssText = 'color:var(--muted);font-size:13px;margin-bottom:18px;';
        const date = new Date(post.created_at);
        metadata.textContent = [post.category, Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('vi-VN')]
          .filter(Boolean)
          .join(' • ');
        postDetail.appendChild(metadata);

        const parsedContent = new DOMParser().parseFromString(post.content || post.excerpt || '', 'text/html');
        const allowedTags = new Set(['A', 'BLOCKQUOTE', 'BR', 'EM', 'H2', 'H3', 'H4', 'LI', 'OL', 'P', 'STRONG', 'UL']);
        function copySafeContent(node) {
          if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent || '');
          if (node.nodeType !== Node.ELEMENT_NODE) return document.createDocumentFragment();

          const fragment = document.createDocumentFragment();
          const tagName = node.tagName.toUpperCase();
          const element = allowedTags.has(tagName)
            ? document.createElement(tagName.toLowerCase())
            : fragment;

          if (tagName === 'A') {
            const href = node.getAttribute('href');
            if (href) {
              try {
                const url = new URL(href, window.location.href);
                if (url.protocol === 'http:' || url.protocol === 'https:') element.href = url.href;
              } catch (error) {
                console.warn('Đường dẫn trong bài viết không hợp lệ:', error);
              }
            }
          }

          Array.from(node.childNodes).forEach(child => element.appendChild(copySafeContent(child)));
          return element;
        }
        Array.from(parsedContent.body.childNodes).forEach(node => {
          postDetail.appendChild(copySafeContent(node));
        });

        const relatedList = document.querySelector('.summary-list');
        if (relatedList && Array.isArray(result.related)) {
          relatedList.replaceChildren(...result.related.map(relatedPost => {
            const item = document.createElement('div');
            item.className = 'summary-item related-post-item';
            const link = document.createElement('a');
            link.href = `chi-tiet-bai-viet.html?slug=${encodeURIComponent(relatedPost.slug || relatedPost.id)}`;
            link.textContent = relatedPost.title || 'Bài viết Lunihome';
            item.appendChild(link);
            if (relatedPost.excerpt) {
              const excerpt = document.createElement('p');
              excerpt.className = 'related-post-excerpt';
              excerpt.textContent = relatedPost.excerpt;
              item.appendChild(excerpt);
            }
            return item;
          }));
        }
      }).catch(error => {
        console.error('Không thể tải chi tiết bài viết từ MySQL:', error);
      });
    }
  }

  const storeList = document.querySelector('.store-list');
  if (storeList) {
    const renderStoreMessage = message => {
      const notice = document.createElement('div');
      notice.className = 'store-state';
      notice.textContent = message;
      storeList.replaceChildren(notice);
    };

    LunihomeAPI.stores.getAll().then(result => {
      if (!result.success || !Array.isArray(result.data) || result.data.length === 0) {
        renderStoreMessage('Hiện chưa có cửa hàng đang hoạt động. Vui lòng liên hệ Lunihome để được hỗ trợ.');
        return;
      }

      const createStoreDetail = (label, value, iconName, href) => {
        const row = document.createElement('div');
        row.className = 'store-detail-row';
        const icon = document.createElement('i');
        icon.className = `fa-solid ${iconName}`;
        icon.setAttribute('aria-hidden', 'true');
        const copy = document.createElement('div');
        const detailLabel = document.createElement('span');
        detailLabel.className = 'store-detail-label';
        detailLabel.textContent = label;
        const detailValue = document.createElement(href ? 'a' : 'span');
        detailValue.className = 'store-detail-value';
        detailValue.textContent = value;
        if (href) detailValue.href = href;
        copy.append(detailLabel, detailValue);
        row.append(icon, copy);
        return row;
      };

      storeList.replaceChildren(...result.data.map((store, index) => {
        const card = document.createElement('article');
        card.className = 'store-card';

        const cardHeader = document.createElement('div');
        cardHeader.className = 'store-card-header';
        const iconBadge = document.createElement('span');
        iconBadge.className = 'store-card-icon';
        const storeIcon = document.createElement('i');
        storeIcon.className = 'fa-solid fa-store';
        iconBadge.appendChild(storeIcon);
        const name = document.createElement('h3');
        name.textContent = store.name || store.ten_cua_hang || `Cửa hàng Lunihome ${index + 1}`;
        cardHeader.append(iconBadge, name);

        const details = document.createElement('div');
        details.className = 'store-card-details';
        const address = store.address || store.dia_chi;
        const hours = store.opening_hours || store.gio_mo_cua;
        const phone = store.phone || store.so_dien_thoai;
        const email = store.email;
        if (address) details.appendChild(createStoreDetail('ĐỊA CHỈ', address, 'fa-location-dot'));
        if (hours) details.appendChild(createStoreDetail('GIỜ MỞ CỬA', hours, 'fa-clock'));
        if (phone) {
          details.appendChild(createStoreDetail(
            'ĐIỆN THOẠI',
            phone,
            'fa-phone',
            `tel:${phone.replace(/[^\d+]/g, '')}`
          ));
        }
        if (email) details.appendChild(createStoreDetail('EMAIL', email, 'fa-envelope', `mailto:${email}`));
        card.append(cardHeader, details);

        const mapLinkValue = store.map_link || store.lien_ket_ban_do;
        if (mapLinkValue) {
          try {
            const mapUrl = new URL(mapLinkValue, window.location.href);
            if (mapUrl.protocol === 'http:' || mapUrl.protocol === 'https:') {
              const mapLink = document.createElement('a');
              mapLink.className = 'store-map-link';
              mapLink.href = mapUrl.href;
              mapLink.target = '_blank';
              mapLink.rel = 'noopener noreferrer';
              mapLink.append(document.createTextNode('Chỉ đường '));
              const mapIcon = document.createElement('i');
              mapIcon.className = 'fa-solid fa-arrow-up-right-from-square';
              mapIcon.setAttribute('aria-hidden', 'true');
              mapLink.appendChild(mapIcon);
              card.appendChild(mapLink);
            }
          } catch (error) {
            console.warn('Đường dẫn bản đồ cửa hàng không hợp lệ:', error);
          }
        }

        return card;
      }));
    }).catch(error => {
      console.error('Không thể tải cửa hàng từ MySQL:', error);
      renderStoreMessage('Chưa thể tải danh sách cửa hàng. Vui lòng thử lại sau hoặc liên hệ Lunihome.');
    });
  }

  // 2. Tự động xử lý Form Đăng nhập (dang-nhap.html)
  if (window.location.pathname.includes('dang-nhap.html') && !window.LuniHomeScriptAuthForms) {
    const loginForm = document.querySelector('.auth-card form');
    if (loginForm) {
      loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const emailInput = loginForm.querySelector('input[type="email"]');
        const passInput = loginForm.querySelector('input[type="password"]');
        const submitBtn = loginForm.querySelector('button[type="submit"]');

        if (!emailInput?.value || !passInput?.value) {
          alert('Vui lòng nhập đầy đủ Email và Mật khẩu!');
          return;
        }

        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Đang xử lý...';

        try {
          const res = await LunihomeAPI.auth.login(emailInput.value, passInput.value);
          if (res.success) {
            alert('Đăng nhập thành công! Chào mừng ' + (res.user.name || 'bạn'));
            const redirectParam = new URLSearchParams(window.location.search).get('redirect');
            let targetUrl = 'index.html';
            if (redirectParam) {
              try {
                targetUrl = decodeURIComponent(redirectParam);
              } catch (err) {
                targetUrl = redirectParam;
              }
            }
            window.location.href = targetUrl;
          } else {
            alert('Đăng nhập thất bại: ' + res.message);
          }
        } catch (err) {
          alert('Lỗi kết nối máy chủ API! Hãy đảm bảo Backend đã chạy (npm start).');
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
        }
      });
    }
  }

  // 3. Tự động xử lý Form Đăng ký (dang-ky.html)
  if (window.location.pathname.includes('dang-ky.html') && !window.LuniHomeScriptAuthForms) {
    const regForm = document.querySelector('.auth-card form');
    if (regForm) {
      regForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const inputs = regForm.querySelectorAll('input');
        const email = inputs[0]?.value;
        const name = inputs[1]?.value;
        const pass = inputs[2]?.value;
        const rePass = inputs[3]?.value;
        const address = inputs[4]?.value;
        const phone = inputs[5]?.value;
        const submitBtn = regForm.querySelector('button[type="submit"]');

        if (!email || !name || !pass) {
          alert('Vui lòng nhập Họ tên, Email và Mật khẩu!');
          return;
        }

        if (pass !== rePass) {
          alert('Mật khẩu nhập lại không khớp!');
          return;
        }

        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Đang tạo tài khoản...';

        try {
          const res = await LunihomeAPI.auth.register({ name, email, password: pass, phone, address });
          if (res.success) {
            alert('Đăng ký thành công! Bạn đã được đăng nhập tự động.');
            const redirectParam = new URLSearchParams(window.location.search).get('redirect');
            let targetUrl = 'index.html';
            if (redirectParam) {
              try {
                targetUrl = decodeURIComponent(redirectParam);
              } catch (err) {
                targetUrl = redirectParam;
              }
            }
            window.location.href = targetUrl;
          } else {
            alert('Đăng ký thất bại: ' + res.message);
          }
        } catch (err) {
          alert('Lỗi kết nối máy chủ API!');
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
        }
      });
    }
  }

  // 4. Tự động xử lý Đổi mật khẩu (doi-pass.html)
  if (window.location.pathname.includes('doi-pass.html') && !window.LuniHomeScriptAuthForms) {
    const user = LunihomeAPI.auth.getUser();
    const changeForm = document.querySelector('.auth-card form');
    if (user && changeForm) {
      const emailInput = changeForm.querySelector('input[type="email"]');
      if (emailInput) emailInput.value = user.email;
    }

    if (changeForm) {
      changeForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const passInputs = changeForm.querySelectorAll('input[type="password"]');
        const currentPass = passInputs[0]?.value;
        const newPass = passInputs[1]?.value;
        const confirmPass = passInputs[2]?.value;

        if (!currentPass || !newPass) {
          alert('Vui lòng nhập đầy đủ mật khẩu cũ và mới!');
          return;
        }

        if (newPass !== confirmPass) {
          alert('Mật khẩu xác nhận không khớp!');
          return;
        }

        try {
          const res = await LunihomeAPI.auth.changePassword(currentPass, newPass);
          if (res.success) {
            alert('Đổi mật khẩu thành công!');
            changeForm.reset();
          } else {
            alert('Lỗi: ' + res.message);
          }
        } catch (err) {
          alert('Lỗi kết nối API!');
        }
      });
    }
  }

  // 6. Tự động tải sản phẩm từ API lên Trang chủ (index.html)
  const isHomePage = window.location.pathname.endsWith('index.html') || window.location.pathname === '/' || window.location.pathname.endsWith('/');
  if (isHomePage) {
    const productGrids = document.querySelectorAll('.product-grid');
    const carousel = document.querySelector('[data-banner-carousel]');

    if (carousel) {
      const track = carousel.querySelector('.hero-track');
      const previousButton = carousel.querySelector('.hero-prev');
      const nextButton = carousel.querySelector('.hero-next');
      const dots = carousel.querySelector('.hero-dots');
      const fallbackImage = track.querySelector('.hero-image').src;
      const description = 'Khám phá bộ sưu tập đèn trang trí hiện đại cho phòng khách, phòng ngủ, bàn làm việc và những góc decor yêu thích.';
      let activeIndex = 0;
      let autoplay;

      function getBannerLink(link) {
        const value = typeof link === 'string' ? link.trim() : '';
        const categoryMatch = value.match(/^\/danh-muc\/([^/?#]+)/);
        if (categoryMatch) return `danh-muc.html?slug=${encodeURIComponent(categoryMatch[1])}`;
        if (!value) return 'san-pham.html';

        try {
          const url = new URL(value, window.location.href);
          if (url.protocol === 'http:' || url.protocol === 'https:') return url.href;
        } catch (error) {
          console.warn('Đường dẫn banner không hợp lệ:', error);
        }

        return 'san-pham.html';
      }

      function createSlide(banner) {
        const slide = document.createElement('article');
        slide.className = 'hero-slide';

        const image = document.createElement('img');
        image.className = 'hero-image';
        image.src = banner.hinh_anh || fallbackImage;
        image.alt = banner.ten_banner || 'Banner Lunihome';

        const content = document.createElement('div');
        content.className = 'hero-content';

        const tag = document.createElement('div');
        tag.className = 'hero-tag';
        const icon = document.createElement('i');
        icon.className = 'fa-solid fa-sparkles';
        icon.setAttribute('aria-hidden', 'true');
        tag.append(icon, document.createTextNode(' Lunihome Collection'));

        const title = document.createElement('h1');
        title.textContent = banner.ten_banner || 'Thắp sáng không gian, nâng tầm phong cách.';

        const text = document.createElement('p');
        text.textContent = description;

        const link = document.createElement('a');
        link.className = 'btn btn-primary';
        link.href = getBannerLink(banner.lien_ket);
        link.append(
          document.createTextNode('Khám phá sản phẩm '),
          Object.assign(document.createElement('i'), {
            className: 'fa-solid fa-arrow-right'
          })
        );

        content.append(tag, title, text, link);
        slide.append(image, content);
        return slide;
      }

      function showSlide(index) {
        activeIndex = (index + track.children.length) % track.children.length;
        track.style.transform = `translateX(-${activeIndex * 100}%)`;
        dots.querySelectorAll('.hero-dot').forEach((dot, dotIndex) => {
          dot.setAttribute('aria-current', dotIndex === activeIndex ? 'true' : 'false');
        });
      }

      function renderBanners(banners) {
        track.replaceChildren(...banners.map(createSlide));
        previousButton.hidden = banners.length < 2;
        nextButton.hidden = banners.length < 2;
        dots.hidden = banners.length < 2;
        dots.replaceChildren(...banners.map((banner, index) => {
          const dot = document.createElement('button');
          dot.className = 'hero-dot';
          dot.type = 'button';
          dot.setAttribute('aria-label', `Chuyển đến banner ${index + 1}`);
          dot.setAttribute('aria-current', index === 0 ? 'true' : 'false');
          dot.addEventListener('click', () => {
            showSlide(index);
            startAutoplay();
          });
          return dot;
        }));
        showSlide(0);
      }

      function stopAutoplay() {
        if (autoplay) clearInterval(autoplay);
        autoplay = null;
      }

      function startAutoplay() {
        stopAutoplay();
        if (track.children.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        autoplay = setInterval(() => showSlide(activeIndex + 1), 5000);
      }

      async function loadBanners() {
        try {
          const result = await LunihomeAPI.banners.getAll();
          if (!result.success || !Array.isArray(result.data) || result.data.length === 0) {
            console.warn('Không có banner trong MySQL; đang dùng banner mẫu.');
            return;
          }

          renderBanners(result.data);
          startAutoplay();
        } catch (error) {
          console.error('Không thể tải banner từ MySQL; đang dùng banner mẫu:', error);
        }
      }

      renderBanners([
        {
          ten_banner: 'Thắp sáng không gian, nâng tầm phong cách.',
          hinh_anh: fallbackImage,
          lien_ket: 'san-pham.html'
        },
        {
          ten_banner: 'Không gian sống cùng ánh sáng ấm',
          hinh_anh: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=80',
          lien_ket: 'danh-muc.html?slug=den-tha'
        }
      ]);
      previousButton.addEventListener('click', () => {
        showSlide(activeIndex - 1);
        startAutoplay();
      });
      nextButton.addEventListener('click', () => {
        showSlide(activeIndex + 1);
        startAutoplay();
      });
      carousel.addEventListener('mouseenter', stopAutoplay);
      carousel.addEventListener('mouseleave', startAutoplay);
      carousel.addEventListener('focusin', stopAutoplay);
      carousel.addEventListener('focusout', event => {
        if (!carousel.contains(event.relatedTarget)) startAutoplay();
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopAutoplay();
        else startAutoplay();
      });

      startAutoplay();
      loadBanners();
    }

    function renderDbError(msg = 'Không thể kết nối cơ sở dữ liệu MySQL!') {
      return `
        <div style="grid-column: 1/-1; text-align: center; padding: 40px 20px; background: rgba(239, 68, 68, 0.06); border: 2px dashed #ef4444; border-radius: 12px; color: #ef4444;">
          <i class="fa-solid fa-triangle-exclamation" style="font-size: 32px; margin-bottom: 10px; display: inline-block;"></i>
          <div style="font-size: 16px; font-weight: 700; margin-bottom: 6px;">${msg}</div>
          <p style="color: var(--muted); font-size: 13px;">Không có dữ liệu từ Database 'lunihome'. Vui lòng khởi động Backend (port 5000) & MySQL.</p>
        </div>
      `;
    }

    function renderCard(p) {
      const priceNum = Number(p.price || 0);
      const origNum = Number(p.original_price || 0);
      const hasDiscount = origNum > priceNum && priceNum > 0;
      const discountPct = hasDiscount ? Math.round((1 - priceNum / origNum) * 100) : 0;
      const badgeLabel = p.badge || (discountPct >= 5 ? `-${discountPct}%` : '');
      const isOutOfStock = Number(p.stock) <= 0;
      return `
        <article class="product-card">
          <a class="product-image" href="chi-tiet-san-pham.html?slug=${encodeURIComponent(p.slug)}">
            ${badgeLabel ? `<span class="badge">${badgeLabel}</span>` : ''}
            <button class="favorite" type="button" data-product="${p.name}" data-product-id="${p.id}" aria-label="Yêu thích"><i class="fa-regular fa-heart"></i></button>
            <img src="${p.thumbnail || ''}" alt="${p.name}" loading="lazy">
          </a>
          <div class="product-info">
            <span class="product-brand">${p.brand_name || 'LumiHome'}</span>
            <a class="product-name" href="chi-tiet-san-pham.html?slug=${encodeURIComponent(p.slug)}">${p.name}</a>
            <div class="product-meta">
              <span class="rating">★★★★★</span>
              <span>${p.review_count || 0} đánh giá</span>
              ${isOutOfStock ? '<span class="stock-pill out">Hết hàng</span>' : ''}
            </div>
            <div class="product-bottom">
              <div class="price-wrap">
                <span class="price">${priceNum.toLocaleString('vi-VN')}đ</span>
                ${hasDiscount ? `<span class="price-old">${origNum.toLocaleString('vi-VN')}đ</span>` : ''}
              </div>
              <button class="cart-btn add-to-cart-btn" type="button" data-id="${p.id}" data-name="${p.name}" data-stock="${p.stock}" ${isOutOfStock ? 'disabled style="opacity:0.4;cursor:not-allowed;" title="Hết hàng"' : 'title="Thêm vào giỏ hàng"'}><i class="fa-solid fa-cart-plus"></i></button>
            </div>
          </div>
        </article>
      `;
    }

    // Tải Sản phẩm mới (Grid 1 - 4 sản phẩm / hàng)
    if (productGrids[0]) {
      LunihomeAPI.products.getAll({ limit: 4, sort: 'newest' }).then(res => {
        if (res && res.success && res.data && res.data.length > 0) {
          productGrids[0].innerHTML = res.data.map(renderCard).join('');
        } else {
          productGrids[0].innerHTML = renderDbError('Không tìm thấy sản phẩm trong Database lunihome');
        }
      }).catch(err => {
        productGrids[0].innerHTML = renderDbError('Mất kết nối CSDL MySQL (Backend offline)!');
      });
    }

    // Tải Sản phẩm xem nhiều / nổi bật (Grid 2 - 4 sản phẩm / hàng)
    if (productGrids[1]) {
      LunihomeAPI.products.getAll({ limit: 4, sort: 'popular' }).then(res => {
        if (res && res.success && res.data && res.data.length > 0) {
          productGrids[1].innerHTML = res.data.map(renderCard).join('');
        } else {
          productGrids[1].innerHTML = renderDbError('Không tìm thấy sản phẩm trong Database lunihome');
        }
      }).catch(err => {
        productGrids[1].innerHTML = renderDbError('Mất kết nối CSDL MySQL (Backend offline)!');
      });
    }
  }

  // ============================================================
  // 7 & 8. BỘ LỌC TƯƠNG TÁC SẢN PHẨM (san-pham.html & danh-muc.html)
  // Cho phép click chọn Giá, Thương hiệu, Phong cách, v.v. và hiển thị sản phẩm tức thì
  // ============================================================
  async function setupCatalogFiltering(isCategoryPage = false) {
    const urlParams = new URLSearchParams(window.location.search);
    const categorySlug = isCategoryPage ? (urlParams.get('slug') || 'den-tran') : null;
    const queryBrand = urlParams.get('brand') || '';
    const requestedPage = Number.parseInt(urlParams.get('page'), 10);
    const pageSize = 12;
    let currentPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    let filteredProducts = [];

    const productGrid = document.querySelector('.product-grid');
    const toolbarCount = document.querySelector('.product-toolbar strong');
    const sortSelect = document.querySelector('.sort-box select');
    const pageTitle = document.querySelector('h1');
    const filterPanel = document.querySelector('.filter-panel');
    const pagingEl = document.querySelector('.paging');

    if (!productGrid || !filterPanel) return;

    async function hydrateCatalogFilters() {
      try {
        const [brandResult, categoryResult] = await Promise.all([
          LunihomeAPI.brands.getAll(),
          LunihomeAPI.categories.getAll()
        ]);

        const brandBlock = [...filterPanel.querySelectorAll('.filter-block')]
          .find(block => block.querySelector('h3')?.textContent.trim().toLowerCase().includes('thương hiệu'));
        if (brandBlock && brandResult.success && Array.isArray(brandResult.data)) {
          const visibleBrands = brandResult.data.filter(brand => brand.status !== 'an');
          if (visibleBrands.length) {
            const brandList = brandBlock.querySelector('.filter-list');
            if (brandList) {
              brandList.replaceChildren(...visibleBrands.map(brand => {
                const chip = document.createElement('span');
                chip.className = 'chip';
                chip.textContent = brand.name || 'Thương hiệu';
                chip.dataset.slug = brand.slug || '';
                return chip;
              }));
            }
          }
        }

        const categoryBlock = [...filterPanel.querySelectorAll('.filter-block')]
          .find(block => {
            const title = block.querySelector('h3')?.textContent.trim().toLowerCase() || '';
            return title.includes('loại đèn');
          });
        if (categoryBlock && categoryResult.success && Array.isArray(categoryResult.data)) {
          const visibleCategories = categoryResult.data.filter(category => category.status !== 'an');
          if (visibleCategories.length) {
            const categoryList = categoryBlock.querySelector('.filter-list');
            if (categoryList) {
              categoryList.replaceChildren(...visibleCategories.map(category => {
                const chip = document.createElement('span');
                chip.className = 'chip';
                chip.textContent = category.name || 'Loại đèn';
                chip.dataset.slug = category.slug || '';
                return chip;
              }));
            }
          }
        }
      } catch (error) {
        console.warn('Không thể cập nhật bộ lọc từ MySQL, giữ bộ lọc tĩnh:', error);
      }
    }

    await hydrateCatalogFilters();

    // Tạo nút xóa tất cả bộ lọc trong panel
    let resetWrap = filterPanel.querySelector('.filter-reset-wrap');
    if (!resetWrap) {
      resetWrap = document.createElement('div');
      resetWrap.className = 'filter-reset-wrap';
      resetWrap.style.display = 'none';
      resetWrap.innerHTML = `
        <button class="filter-reset-btn" type="button" title="Xóa các lựa chọn lọc">
          <i class="fa-solid fa-rotate-left"></i> Xóa tất cả bộ lọc
        </button>
      `;
      filterPanel.appendChild(resetWrap);
    }
    const resetBtn = resetWrap.querySelector('.filter-reset-btn');

    function updateResetBtn() {
      const activeChips = filterPanel.querySelectorAll('.chip.active');
      if (resetWrap) {
        resetWrap.style.display = activeChips.length > 0 ? 'flex' : 'none';
      }
    }

    function renderProductCard(p) {
      const priceNum = Number(p.price || 0);
      const origNum = Number(p.original_price || 0);
      const hasDiscount = origNum > priceNum && priceNum > 0;
      const discountPct = hasDiscount ? Math.round((1 - priceNum / origNum) * 100) : 0;
      const badgeLabel = p.badge || (discountPct >= 5 ? `-${discountPct}%` : '');
      const isOutOfStock = Number(p.stock) <= 0;
      return `
        <article class="product-card">
          <a class="product-image" href="chi-tiet-san-pham.html?slug=${encodeURIComponent(p.slug || '')}">
            ${badgeLabel ? `<span class="badge">${badgeLabel}</span>` : ''}
            <button class="favorite" type="button" data-product="${p.name}" data-product-id="${p.id}" aria-label="Yêu thích"><i class="fa-regular fa-heart"></i></button>
            <img src="${p.thumbnail || 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80'}" alt="${p.name}" loading="lazy">
          </a>
          <div class="product-info">
            <span class="product-brand">${p.brand_name || 'LumiHome'}</span>
            <a class="product-name" href="chi-tiet-san-pham.html?slug=${encodeURIComponent(p.slug || '')}">${p.name}</a>
            <div class="product-meta">
              <span class="rating">★★★★★</span>
              <span>${p.review_count || 0} đánh giá</span>
              ${isOutOfStock ? '<span class="stock-pill out">Hết hàng</span>' : ''}
            </div>
            <div class="product-bottom">
              <div class="price-wrap">
                <span class="price">${priceNum.toLocaleString('vi-VN')}đ</span>
                ${hasDiscount ? `<span class="price-old">${origNum.toLocaleString('vi-VN')}đ</span>` : ''}
              </div>
              <button class="cart-btn add-to-cart-btn" type="button" data-id="${p.id}" data-name="${p.name}" data-stock="${p.stock}" ${isOutOfStock ? 'disabled style="opacity:0.4;cursor:not-allowed;" title="Hết hàng"' : 'title="Thêm vào giỏ hàng"'}><i class="fa-solid fa-cart-plus"></i></button>
            </div>
          </div>
        </article>
      `;
    }

    function updatePageUrl(page, mode) {
      const url = new URL(window.location.href);
      if (page === 1) url.searchParams.delete('page');
      else url.searchParams.set('page', String(page));
      window.history[`${mode}State`]({}, '', `${url.pathname}${url.search}${url.hash}`);
    }

    function renderCurrentPage(page, pushUrl = false, scrollToResults = false) {
      const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
      const requestedPageNumber = page;
      currentPage = Math.min(Math.max(1, page), totalPages);
      const start = (currentPage - 1) * pageSize;
      productGrid.innerHTML = filteredProducts
        .slice(start, start + pageSize)
        .map(renderProductCard)
        .join('');

      if (pagingEl) {
        pagingEl.style.display = totalPages > 1 ? 'flex' : 'none';
        pagingEl.innerHTML = totalPages > 1
          ? Array.from({ length: totalPages }, (_, index) => {
            const pageNumber = index + 1;
            const url = new URL(window.location.href);
            if (pageNumber === 1) url.searchParams.delete('page');
            else url.searchParams.set('page', String(pageNumber));
            const href = `${url.pathname}${url.search}${url.hash}`.replace(/&/g, '&amp;');
            const active = pageNumber === currentPage;
            return `<a href="${href}" data-page="${pageNumber}" class="${active ? 'active' : ''}"${active ? ' aria-current="page"' : ''}>${pageNumber}</a>`;
          }).join('')
          : '';
      }

      if (pushUrl) updatePageUrl(currentPage, 'push');
      else if (currentPage !== requestedPageNumber) updatePageUrl(currentPage, 'replace');
      if (scrollToResults) productGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (typeof attachFavoriteEvents === 'function') attachFavoriteEvents();
    }

    if (pagingEl) {
      pagingEl.addEventListener('click', function (event) {
        const link = event.target.closest('a[data-page]');
        if (!link) return;
        event.preventDefault();
        const page = Number(link.dataset.page);
        if (page !== currentPage) renderCurrentPage(page, true, true);
      });
    }

    window.addEventListener('popstate', function () {
      const page = Number.parseInt(new URLSearchParams(window.location.search).get('page'), 10);
      renderCurrentPage(Number.isSafeInteger(page) && page > 0 ? page : 1);
    });

    // Gắn sự kiện click cho từng chip lọc
    filterPanel.querySelectorAll('.chip').forEach(chip => {
      chip.addEventListener('click', function (e) {
        e.preventDefault();
        const block = chip.closest('.filter-block');
        const wasActive = chip.classList.contains('active');

        // Bỏ chọn các chip cùng nhóm
        if (block) {
          block.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        }

        // Bật/tắt chip vừa chọn
        if (!wasActive) {
          chip.classList.add('active');
        }

        updateResetBtn();
        applyFilterLogic(true);
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        filterPanel.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        updateResetBtn();
        applyFilterLogic(true);
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        applyFilterLogic(true);
      });
    }

    function getSelectedFilters() {
      const filters = {
        price: '',
        brand: '',
        style: '',
        category: '',
        space: ''
      };

      filterPanel.querySelectorAll('.filter-block').forEach(block => {
        const titleEl = block.querySelector('h3');
        if (!titleEl) return;
        const title = titleEl.textContent.trim().toLowerCase();
        const activeChip = block.querySelector('.chip.active');
        if (!activeChip) return;

        const val = activeChip.textContent.trim();
        if (title.includes('giá')) filters.price = val;
        else if (title.includes('thương hiệu')) filters.brand = val;
        else if (title.includes('phong cách')) filters.style = val;
        else if (title.includes('loại đèn')) filters.category = val;
        else if (title.includes('không gian')) filters.space = val;
      });

      return filters;
    }

    async function applyFilterLogic(resetPage = false) {
      const previousPage = currentPage;
      if (resetPage) currentPage = 1;
      const filters = getSelectedFilters();
      const sortVal = sortSelect ? sortSelect.value : '';

      productGrid.style.opacity = '0.6';

      try {
        const params = { limit: 100 };
        if (categorySlug) params.category = categorySlug;
        if (filters.price) params.priceRange = filters.price;
        if (filters.brand) params.brand = filters.brand;
        else if (queryBrand) params.brand = queryBrand;
        if (filters.style) params.style = filters.style;
        if (filters.category) params.category = filters.category;
        if (filters.space) params.space = filters.space;

        if (sortVal === 'Giá tăng dần') params.sort = 'price_asc';
        else if (sortVal === 'Giá giảm dần') params.sort = 'price_desc';
        else if (sortVal === 'Phổ biến') params.sort = 'popular';
        else params.sort = 'newest';

        const res = await LunihomeAPI.products.getAll(params);
        let products = (res && res.success && res.data) ? res.data : [];

        // Lọc đối chiếu thêm phía client để kết quả hiển thị tức thì chuẩn xác
        if (filters.price) {
          const pStr = filters.price.toLowerCase();
          products = products.filter(p => {
            const price = Number(p.price) || 0;
            if (pStr.includes('dưới 500k')) return price < 500000;
            if (pStr.includes('500k - 1m')) return price >= 500000 && price <= 1000000;
            if (pStr.includes('1m - 2m')) return price >= 1000000 && price <= 2000000;
            if (pStr.includes('trên 2m')) return price > 2000000;
            return true;
          });
        }

        if (filters.brand) {
          const bStr = filters.brand.toLowerCase();
          products = products.filter(p => {
            const bName = (p.brand_name || '').toLowerCase();
            const pName = (p.name || '').toLowerCase();
            return bName.includes(bStr) || pName.includes(bStr);
          });
        } else if (queryBrand) {
          const brandTerm = queryBrand.toLowerCase();
          products = products.filter(p =>
            (p.brand_slug || '').toLowerCase() === brandTerm ||
            (p.brand_name || '').toLowerCase().includes(brandTerm)
          );
        }

        if (filters.category) {
          const cStr = filters.category.toLowerCase();
          products = products.filter(p => {
            const cName = (p.category_name || '').toLowerCase();
            const pName = (p.name || '').toLowerCase();
            return cName.includes(cStr) || pName.includes(cStr);
          });
        }

        if (filters.style) {
          const sStr = filters.style.toLowerCase();
          let kws = [sStr];
          if (sStr.includes('hiện đại')) kws = ['hiện đại', 'modern', 'tối giản', 'led', 'aurora', 'elegant'];
          else if (sStr.includes('scandinavian')) kws = ['scandinavian', 'bắc âu', 'tối giản', 'gỗ', 'moon', 'cozy'];
          else if (sStr.includes('vintage')) kws = ['vintage', 'classic', 'cổ điển', 'pha lê', 'crystal'];
          else if (sStr.includes('industrial')) kws = ['industrial', 'công nghiệp', 'nhôm', 'thép', 'classic', 'study'];

          products = products.filter(p => {
            const text = `${p.name || ''} ${p.short_description || ''} ${p.description || ''}`.toLowerCase();
            return kws.some(k => text.includes(k));
          });
        }

        if (filters.space) {
          const spStr = filters.space.toLowerCase();
          let kws = [spStr];
          if (spStr.includes('phòng khách')) kws = ['phòng khách', 'trần', 'pha lê', 'chùm', 'aurora', 'elegant'];
          else if (spStr.includes('phòng ngủ')) kws = ['phòng ngủ', 'ngủ', 'ấm áp', 'dịu', 'moon'];
          else if (spStr.includes('bếp')) kws = ['bếp', 'ăn', 'thả', 'quầy bar', 'modern', 'crystal'];
          else if (spStr.includes('văn phòng')) kws = ['văn phòng', 'làm việc', 'bàn', 'chống cận', 'cozy', 'study'];

          products = products.filter(p => {
            const text = `${p.name || ''} ${p.short_description || ''} ${p.description || ''} ${p.category_name || ''}`.toLowerCase();
            return kws.some(k => text.includes(k));
          });
        }

        // Cập nhật tên danh mục
        if (isCategoryPage && pageTitle) {
          if (products.length > 0 && products[0].category_name) {
            pageTitle.textContent = products[0].category_name;
          } else if (categorySlug) {
            const catMap = {
              'den-tran': 'Đèn trần',
              'den-tha': 'Đèn thả',
              'den-ban': 'Đèn bàn',
              'den-tuong': 'Đèn tường',
              'den-ngu': 'Đèn ngủ',
              'den-decor': 'Đèn decor'
            };
            if (catMap[categorySlug]) pageTitle.textContent = catMap[categorySlug];
          }
        } else if (queryBrand && pageTitle && products.length && products[0].brand_name) {
          pageTitle.textContent = `Thương hiệu ${products[0].brand_name}`;
        }

        if (toolbarCount) {
          toolbarCount.textContent = `${products.length} sản phẩm`;
        }

        if (products.length > 0) {
          filteredProducts = products;
          renderCurrentPage(currentPage);
          if (resetPage || previousPage !== currentPage) updatePageUrl(currentPage, 'replace');
        } else {
          filteredProducts = [];
          productGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 48px 20px; background: #fffdfa; border: 1.5px dashed #eedfca; border-radius: 16px;">
              <i class="fa-solid fa-filter-circle-xmark" style="font-size: 38px; color: #d6a963; margin-bottom: 12px; display: inline-block;"></i>
              <div style="font-size: 17px; font-weight: 700; color: #2b251f; margin-bottom: 6px;">Không tìm thấy sản phẩm phù hợp</div>
              <p style="color: #72675f; font-size: 13px; margin-bottom: 16px;">Không có sản phẩm nào đáp ứng tất cả bộ lọc bạn vừa chọn.</p>
              <button class="filter-reset-btn" type="button" id="btnEmptyReset"><i class="fa-solid fa-rotate-left"></i> Xóa tất cả bộ lọc</button>
            </div>
          `;
          const emptyBtn = document.getElementById('btnEmptyReset');
          if (emptyBtn) {
            emptyBtn.addEventListener('click', function () {
              filterPanel.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
              updateResetBtn();
              applyFilterLogic(true);
            });
          }
          if (pagingEl) {
            pagingEl.style.display = 'none';
            pagingEl.innerHTML = '';
          }
        }

      } catch (err) {
        console.error('Lỗi khi lọc sản phẩm:', err);
      } finally {
        productGrid.style.opacity = '1';
      }
    }

    updateResetBtn();
    applyFilterLogic();
  }

  // 7. Khởi tạo bộ lọc cho Trang tất cả sản phẩm (san-pham.html)
  if (window.location.pathname.includes('san-pham.html')) {
    setupCatalogFiltering(false);
  }

  // 8. Khởi tạo bộ lọc cho Trang danh mục (danh-muc.html)
  if (window.location.pathname.includes('danh-muc.html')) {
    setupCatalogFiltering(true);
  }

  // 9. Tự động tải Chi tiết sản phẩm từ API (chi-tiet-san-pham.html)
  if (window.location.pathname.includes('chi-tiet-san-pham.html') && !window.LuniHomeScriptAuthForms) {
    const urlParams = new URLSearchParams(window.location.search);
    const slug = urlParams.get('slug');

    if (slug) {
      LunihomeAPI.products.getBySlug(slug).then(res => {
        if (res && res.success && res.data) {
          const p = res.data;

          // Cập nhật cả tiêu đề Banner và tiêu đề Sản phẩm
          document.querySelectorAll('h1').forEach(h1 => {
            h1.textContent = p.name;
          });
          const breadcrumbSpan = document.querySelector('.breadcrumbs span:last-child');
          if (breadcrumbSpan) breadcrumbSpan.textContent = p.name;
          document.title = `${p.name} | Lunihome`;

          const brandEl = document.querySelector('.product-brand');
          const priceEl = document.getElementById('productPrice');
          const stockEl = document.getElementById('productStock');
          const mainImg = document.querySelector('.main-image img');
          const descEl = document.querySelector('.feature-list');

          if (brandEl) brandEl.textContent = `${p.brand_name || 'LumiHome'} • ${p.category_name || 'Đèn trang trí'}`;
          if (priceEl) {
            priceEl.textContent = Number(p.price).toLocaleString('vi-VN') + 'đ';
            priceEl.dataset.basePrice = p.price;
          }
          const pStock = Number(p.stock !== undefined ? p.stock : 10);
          window.currentDetailProduct = p;
          const qtyInput = document.querySelector('.qty-input');
          const addBtn = document.querySelector('.add-to-cart-btn');
          const buyBtn = document.querySelector('.buy-now-btn');

          if (qtyInput) {
            qtyInput.max = pStock;
            qtyInput.dataset.max = pStock;
            qtyInput.dataset.stock = pStock;
            qtyInput.dataset.productId = p.id;
          }

          if (addBtn) {
            addBtn.dataset.productId = p.id;
            addBtn.dataset.stock = pStock;
            addBtn.dataset.name = p.name;
          }
          if (buyBtn) {
            buyBtn.dataset.productId = p.id;
            buyBtn.dataset.stock = pStock;
            buyBtn.dataset.name = p.name;
          }

          if (stockEl) {
            if (pStock <= 0) {
              stockEl.innerHTML = `<span style="color:#e11d48;font-weight:700;"><i class="fa-solid fa-circle-xmark"></i> Tạm hết hàng</span>`;
              if (addBtn) {
                addBtn.disabled = true;
                addBtn.style.opacity = '0.5';
                addBtn.style.cursor = 'not-allowed';
                addBtn.innerHTML = '<i class="fa-solid fa-ban"></i> Hết hàng';
              }
              if (buyBtn) {
                buyBtn.disabled = true;
                buyBtn.style.opacity = '0.5';
                buyBtn.style.cursor = 'not-allowed';
                buyBtn.innerHTML = '<i class="fa-solid fa-ban"></i> Hết hàng';
              }
              if (qtyInput) {
                qtyInput.value = 0;
                qtyInput.disabled = true;
              }
            } else {
              stockEl.innerHTML = `<span class="rating"><i class="fa-solid fa-boxes-stacked"></i> Còn <strong>${pStock}</strong> sản phẩm trong kho</span>`;
            }
          }
          if (mainImg && p.thumbnail) mainImg.src = p.thumbnail;

          // Hiển thị biến thể Công suất / Kích thước (thay vì size M/L/XL)
          const sizeOptionsContainer = document.getElementById('sizeVariantOptions');
          const sizeLabel = document.getElementById('sizeVariantLabel');
          if (sizeOptionsContainer) {
            const sizes = Array.isArray(p.variants_size) ? p.variants_size : (p.variants_size ? JSON.parse(p.variants_size) : ['12W', '24W', '36W']);
            if (sizeLabel) sizeLabel.textContent = 'Chọn công suất / Kích thước';
            if (sizes && sizes.length > 0) {
              sizeOptionsContainer.innerHTML = sizes.map((s, idx) => `
                <button class="variant-btn ${idx === 0 ? 'active' : ''}" type="button" data-value="${s}">${s}</button>
              `).join('');
            }
          }

          // Hiển thị biến thể Màu ánh sáng / Màu sắc
          const colorOptionsContainer = document.getElementById('colorVariantOptions');
          const colorLabel = document.getElementById('colorVariantLabel');
          if (colorOptionsContainer) {
            const colors = Array.isArray(p.variants_color) ? p.variants_color : (p.variants_color ? JSON.parse(p.variants_color) : ['Vàng ấm (3000K)', 'Trung tính (4000K)', 'Trắng sáng (6500K)']);
            if (colorLabel) colorLabel.textContent = 'Màu ánh sáng / Màu sắc';
            if (colors && colors.length > 0) {
              colorOptionsContainer.innerHTML = colors.map((c, idx) => `
                <button class="variant-btn ${idx === 0 ? 'active' : ''}" type="button" data-value="${c}">${c}</button>
              `).join('');
            }
          }

          // Cập nhật thông số kỹ thuật nếu có bảng
          const specTable = document.querySelector('.spec-table');
          if (specTable && p.specifications) {
            let specs = p.specifications;
            if (typeof specs === 'string') {
              try { specs = JSON.parse(specs); } catch (e) { }
            }
            if (typeof specs === 'object') {
              specTable.innerHTML = Object.entries(specs).map(([key, val]) => `
                <tr><th>${key}</th><td>${val}</td></tr>
              `).join('');
            }
          }
        }
      }).catch(e => console.log('Không thể lấy chi tiết từ API'));
    }
  }

  // Đồng bộ số lượng giỏ hàng trên Header ngay khi tải trang
  if (LunihomeAPI.cart) {
    if (LunihomeAPI.auth.isLoggedIn()) {
      LunihomeAPI.cart.load().catch(error => console.error('Không thể tải giỏ hàng:', error));
    } else {
      LunihomeAPI.cart.updateHeaderBadge();
    }
  }

  // Lắng nghe sự kiện bấm nút Thêm vào giỏ hàng và Mua ngay trên toàn trang
  document.addEventListener('click', async function (e) {
    if (e.defaultPrevented) return;
    const btn = e.target.closest('.add-to-cart-btn');
    if (btn) {
      e.preventDefault();
      if (!LunihomeAPI.auth.isLoggedIn()) {
        alert('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng!');
        const currentUrl = encodeURIComponent(window.location.href);
        window.location.href = 'dang-nhap.html?redirect=' + currentUrl;
        return;
      }
      const card = btn.closest('.product-card');
      const name = btn.dataset.name || card?.querySelector('.product-name')?.textContent?.trim() || document.querySelector('.product-info-block h1')?.textContent?.trim() || document.querySelector('h1')?.textContent?.trim() || 'Sản phẩm';
      const priceText = card?.querySelector('.price')?.textContent?.replace(/[^\d]/g, '') || document.getElementById('productPrice')?.textContent?.replace(/[^\d]/g, '') || '1290000';
      const img = card?.querySelector('img')?.src || document.querySelector('.main-image img')?.src || '';
      const qtyInput = document.querySelector('.qty-input');
      const qty = qtyInput ? (Number(qtyInput.value) || 1) : 1;

      // Lấy công suất và màu sắc đã chọn (nếu có trên trang)
      const activeSizeBtn = document.querySelector('#sizeVariantOptions .variant-btn.active');
      const activeColorBtn = document.querySelector('#colorVariantOptions .variant-btn.active');
      let activeSize = activeSizeBtn ? (activeSizeBtn.dataset.value || activeSizeBtn.textContent.trim()) : '';
      let activeColor = activeColorBtn ? (activeColorBtn.dataset.value || activeColorBtn.textContent.trim()) : '';

      const prodStock = btn.dataset.stock !== undefined
        ? Number(btn.dataset.stock)
        : (window.currentDetailProduct?.name === name ? Number(window.currentDetailProduct.stock) : 99);
      const prodId = btn.dataset.id || btn.dataset.productId || (window.currentDetailProduct?.name === name ? window.currentDetailProduct.id : null);

      const itemVariant = [activeSize, activeColor].filter(Boolean).join(' • ') || 'Mặc định';
      try {
        await LunihomeAPI.cart.add({
          id: prodId,
          name,
          price: Number(priceText) || 1290000,
          image: img,
          quantity: qty,
          stock: prodStock,
          variant: itemVariant,
          variantSize: activeSize,
          variantColor: activeColor,
          clickedBtn: btn
        }, btn);
      } catch (error) {
        console.error('Lỗi thêm sản phẩm vào giỏ hàng:', error);
        alert(error.message || 'Không thể thêm sản phẩm vào giỏ hàng.');
      }
      return;
    }

    // Lắng nghe nút Mua ngay trên trang chi tiết sản phẩm
    const buyNowBtn = e.target.closest('.buy-now-btn, .action-row .btn-secondary');
    if (buyNowBtn && buyNowBtn.textContent.includes('Mua ngay')) {
      e.preventDefault();
      if (!LunihomeAPI.auth.isLoggedIn()) {
        alert('Vui lòng đăng nhập để mua hàng!');
        const currentUrl = encodeURIComponent(window.location.href);
        window.location.href = 'dang-nhap.html?redirect=' + currentUrl;
        return;
      }
      const name = document.querySelector('.product-info-block h1')?.textContent?.trim() || document.querySelector('h1')?.textContent?.trim() || 'Sản phẩm';
      const priceText = document.getElementById('productPrice')?.textContent?.replace(/[^\d]/g, '') || '1290000';
      const img = document.querySelector('.main-image img')?.src || '';
      const qtyInput = document.querySelector('.qty-input');
      const qty = qtyInput ? (Number(qtyInput.value) || 1) : 1;

      // Lấy công suất và màu sắc đã chọn
      const activeSizeBtn = document.querySelector('#sizeVariantOptions .variant-btn.active');
      const activeColorBtn = document.querySelector('#colorVariantOptions .variant-btn.active');
      let activeSize = activeSizeBtn ? (activeSizeBtn.dataset.value || activeSizeBtn.textContent.trim()) : '';
      let activeColor = activeColorBtn ? (activeColorBtn.dataset.value || activeColorBtn.textContent.trim()) : '';

      const variant = `${activeSize} • ${activeColor}`;
      const prodStock = buyNowBtn.dataset.stock !== undefined
        ? Number(buyNowBtn.dataset.stock)
        : (window.currentDetailProduct?.name === name ? Number(window.currentDetailProduct.stock) : 99);
      const prodId = buyNowBtn.dataset.id || buyNowBtn.dataset.productId || (window.currentDetailProduct?.name === name ? window.currentDetailProduct.id : null);

      try {
        await LunihomeAPI.cart.add({
        id: prodId,
        name,
        price: Number(priceText) || 1290000,
        image: img,
        quantity: qty,
        stock: prodStock,
        variant: variant,
        variantSize: activeSize,
        variantColor: activeColor
        });
        window.location.href = 'thanh-toan.html';
      } catch (error) {
        console.error('Lỗi thêm sản phẩm vào giỏ hàng:', error);
        alert(error.message || 'Không thể thêm sản phẩm vào giỏ hàng.');
      }
    }
  });

  // 10. Tự động liên kết và đồng bộ Giỏ hàng (gio-hang.html)
  if (window.location.pathname.includes('gio-hang.html') && !document.getElementById('cartTableBody')) {
    const cartTbody = document.querySelector('.cart-table tbody');
    const subtotalEl = document.querySelector('.summary-list .summary-item:first-child strong');
    const discountEl = document.querySelector('.summary-list .summary-item:nth-child(3) strong');
    const totalEl = document.querySelector('.summary-total span:last-child');
    const couponInput = document.getElementById('couponCode');
    const couponBtn = document.querySelector('.coupon-box button');
    let currentDiscount = 0;

    function renderCart() {
      const items = LunihomeAPI.cart.getItems();
      if (!cartTbody) return;

      if (items.length === 0) {
        cartTbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 40px; color: var(--muted);">Giỏ hàng của bạn đang trống.<br><a href="san-pham.html" class="btn btn-primary" style="margin-top:12px; display:inline-block;">Tiếp tục mua sắm</a></td></tr>`;
        if (subtotalEl) subtotalEl.textContent = '0đ';
        if (totalEl) totalEl.textContent = '0đ';
        return;
      }

      cartTbody.innerHTML = items.map((item, index) => {
        const maxStock = Number(item.stock !== undefined ? item.stock : 99);
        const isMax = item.quantity >= maxStock;
        return `
        <tr data-cart-item-id="${item.cartItemId}">
          <td>
            <div class="cart-product">
              <img src="${item.image}" alt="${item.name}">
              <div>
                <strong>${item.name}</strong>
                <div style="color:var(--muted);font-size:13px">Phân loại: ${item.variant || 'Mặc định'}</div>
                <div style="color:${isMax ? '#e11d48' : 'var(--muted)'};font-size:12px;margin-top:3px;">
                  <i class="fa-solid fa-boxes-stacked"></i> Tồn kho: <strong>${maxStock}</strong>
                  ${isMax ? '<span style="color:#e11d48;font-weight:600;margin-left:4px;">(Đạt giới hạn tồn kho)</span>' : ''}
                </div>
              </div>
            </div>
          </td>
          <td>${Number(item.price).toLocaleString('vi-VN')}đ</td>
          <td>
            <div class="quantity-control">
              <button type="button" class="cart-minus" data-cart-item-id="${item.cartItemId}">-</button>
              <input class="qty-input" type="number" value="${item.quantity}" min="1" max="${maxStock}" data-cart-item-id="${item.cartItemId}" data-stock="${maxStock}">
              <button type="button" class="cart-plus ${isMax ? 'disabled' : ''}" data-cart-item-id="${item.cartItemId}" ${isMax ? 'disabled style="opacity:0.35;cursor:not-allowed;" title="Đã đạt số lượng tồn kho tối đa"' : ''}>+</button>
            </div>
          </td>
          <td><strong>${Number(item.price * item.quantity).toLocaleString('vi-VN')}đ</strong></td>
          <td><button type="button" class="remove-link cart-remove" data-cart-item-id="${item.cartItemId}" title="Xóa khỏi giỏ hàng" aria-label="Xóa ${item.name || 'sản phẩm'} khỏi giỏ hàng"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button></td>
        </tr>
      `}).join('');

      updateTotals();
    }

    function updateTotals() {
      const subtotal = LunihomeAPI.cart.getTotal();
      if (subtotalEl) subtotalEl.textContent = Number(subtotal).toLocaleString('vi-VN') + 'đ';
      if (discountEl) discountEl.textContent = '-' + Number(currentDiscount).toLocaleString('vi-VN') + 'đ';
      const finalTotal = Math.max(0, subtotal - currentDiscount);
      if (totalEl) totalEl.textContent = Number(finalTotal).toLocaleString('vi-VN') + 'đ';
    }

    // Đồng bộ tồn kho mới nhất từ Database trước khi hiển thị
    LunihomeAPI.cart.syncStock().then(renderCart).catch(error => {
      console.error('Không thể tải giỏ hàng:', error);
    });

    // Xử lý tăng / giảm / xóa trong bảng giỏ hàng
    if (cartTbody) {
      cartTbody.addEventListener('click', async function (e) {
        const plusBtn = e.target.closest('.cart-plus');
        const minusBtn = e.target.closest('.cart-minus');
        const removeBtn = e.target.closest('.cart-remove');

        if (plusBtn) {
          const cartItemId = Number(plusBtn.dataset.cartItemId);
          const items = LunihomeAPI.cart.getItems();
          const item = items.find(i => i.cartItemId === cartItemId);
          if (item) {
            const maxStock = Number(item.stock !== undefined ? item.stock : 99);
            if (item.quantity >= maxStock) {
              alert(`Sản phẩm "${item.name}" trong kho chỉ còn tối đa ${maxStock} sản phẩm! Không thể thêm tiếp.`);
              return;
            }
            await LunihomeAPI.cart.updateQty(item.cartItemId, item.quantity + 1);
            renderCart();
          }
        } else if (minusBtn) {
          const cartItemId = Number(minusBtn.dataset.cartItemId);
          const items = LunihomeAPI.cart.getItems();
          const item = items.find(i => i.cartItemId === cartItemId);
          if (item && item.quantity > 1) {
            await LunihomeAPI.cart.updateQty(item.cartItemId, item.quantity - 1);
            renderCart();
          }
        } else if (removeBtn) {
          e.preventDefault();
          const cartItemId = Number(removeBtn.dataset.cartItemId);
          const item = LunihomeAPI.cart.getItems().find(i => i.cartItemId === cartItemId);
          if (item && confirm(`Bạn có chắc muốn xóa "${item.name}" khỏi giỏ hàng?`)) {
            await LunihomeAPI.cart.remove(cartItemId);
            renderCart();
          }
        }
      });

      // Bắt sự kiện khi người dùng tự gõ số lượng vào ô input
      cartTbody.addEventListener('change', async function (e) {
        const input = e.target.closest('.qty-input');
        if (!input) return;
        const cartItemId = Number(input.dataset.cartItemId);
        const item = LunihomeAPI.cart.getItems().find(cartItem => cartItem.cartItemId === cartItemId);
        const maxStock = Number(input.dataset.stock || 99);
        let val = parseInt(input.value) || 1;
        if (val > maxStock) {
          alert(`Sản phẩm "${item ? item.name : 'Sản phẩm'}" trong kho chỉ còn tối đa ${maxStock} sản phẩm! Không thể mua vượt quá tồn kho.`);
          val = maxStock;
          input.value = val;
        } else if (val < 1) {
          val = 1;
          input.value = val;
        }
        await LunihomeAPI.cart.updateQty(cartItemId, val);
        renderCart();
      });
    }

    // Xử lý áp dụng mã giảm giá qua API Backend
    if (couponBtn && couponInput) {
      couponBtn.addEventListener('click', async function (e) {
        e.preventDefault();
        const code = couponInput.value.trim();
        const subtotal = LunihomeAPI.cart.getTotal();

        if (!code) {
          alert('Vui lòng nhập mã giảm giá (VD: LUNI10, GIAM100K)!');
          return;
        }

        try {
          const res = await LunihomeAPI.coupons.apply(code, subtotal);
          if (res.success) {
            currentDiscount = Number(res.discountAmount) || 0;
            alert(`Áp dụng thành công mã "${code}"! Giảm ${Number(currentDiscount).toLocaleString('vi-VN')}đ.`);
            updateTotals();
          } else {
            alert('Mã không hợp lệ: ' + res.message);
          }
        } catch (err) {
          alert('Lỗi kết nối kiểm tra mã giảm giá!');
        }
      });
    }
  }

  // 11. Tự động xử lý Thanh toán đặt hàng (thanh-toan.html)
  if (window.location.pathname.includes('thanh-toan.html') && !window.LuniHomeScriptAuthForms) {
    if (!LunihomeAPI.auth.isLoggedIn()) {
      alert('Vui lòng đăng nhập để tiến hành thanh toán!');
      window.location.href = 'dang-nhap.html?redirect=thanh-toan.html';
      return;
    }
    const user = LunihomeAPI.auth.getUser();
    const nameInput = document.querySelector('input[value="Nguyễn Thị Lan"]');
    const phoneInput = document.querySelector('input[type="tel"]');
    const addressInput = document.querySelector('input[value="123 Nguyễn Văn Linh, Quận 7, TP.HCM"]');
    const submitBtn = document.querySelector('.auth-card a.btn-primary');
    const couponInput = document.getElementById('couponCode');
    const couponBtn = document.querySelector('.coupon-box button');
    const summaryList = document.querySelector('.summary-list');
    let checkoutDiscount = 0;

    // Tự điền thông tin người dùng nếu đã đăng nhập
    if (user) {
      if (nameInput && user.name) nameInput.value = user.name;
      if (phoneInput && user.phone) phoneInput.value = user.phone;
      if (addressInput && user.address) addressInput.value = user.address;
    }

    // Hiển thị danh sách sản phẩm thực tế từ Giỏ hàng sang Thanh toán
    function renderCheckoutSummary() {
      const items = LunihomeAPI.cart.getItems();
      if (summaryList && items.length > 0) {
        summaryList.innerHTML = items.map(i => `
          <div class="summary-item">
            <span>${i.name} (x${i.quantity})</span>
            <strong>${Number(i.price * i.quantity).toLocaleString('vi-VN')}đ</strong>
          </div>
        `).join('');
      }

      updateCheckoutTotals();
    }

    function updateCheckoutTotals() {
      const subtotal = LunihomeAPI.cart.getTotal();
      const totals = document.querySelectorAll('.summary-total');
      if (totals.length >= 3) {
        totals[0].innerHTML = `<span>Tổng cộng</span><span>${Number(subtotal).toLocaleString('vi-VN')}đ</span>`;
        totals[1].innerHTML = `<span>Giảm giá</span><span>-${Number(checkoutDiscount).toLocaleString('vi-VN')}đ</span>`;
        totals[2].innerHTML = `<span>Thành tiền</span><span>${Number(Math.max(0, subtotal - checkoutDiscount)).toLocaleString('vi-VN')}đ</span>`;
      }
    }

    renderCheckoutSummary();

    // Xử lý áp dụng mã giảm giá
    if (couponBtn && couponInput) {
      couponBtn.addEventListener('click', async function (e) {
        e.preventDefault();
        const code = couponInput.value.trim();
        const subtotal = LunihomeAPI.cart.getTotal();
        if (!code) {
          alert('Vui lòng nhập mã giảm giá (VD: LUNI10, GIAM100K)!');
          return;
        }

        try {
          const res = await LunihomeAPI.coupons.apply(code, subtotal);
          if (res.success) {
            checkoutDiscount = Number(res.discountAmount) || 0;
            alert(`Áp dụng thành công mã "${code}"! Giảm ${Number(checkoutDiscount).toLocaleString('vi-VN')}đ.`);
            updateCheckoutTotals();
          } else {
            alert('Mã không hợp lệ: ' + res.message);
          }
        } catch (err) {
          alert('Lỗi kiểm tra mã giảm giá!');
        }
      });
    }

    // Xử lý gửi đơn hàng thực tế lên CSDL MySQL qua API
    if (submitBtn) {
      submitBtn.addEventListener('click', async function (e) {
        e.preventDefault();
        const customerName = (nameInput ? nameInput.value : '') || 'Khách hàng';
        const customerPhone = (phoneInput ? phoneInput.value : '') || '0901234567';
        const shippingAddress = (addressInput ? addressInput.value : '') || 'TP. Hồ Chí Minh';
        const note = document.querySelector('.textarea-field')?.value || '';
        const cartItems = LunihomeAPI.cart.getItems();

        if (cartItems.length === 0) {
          alert('Giỏ hàng của bạn đang trống! Vui lòng chọn sản phẩm trước khi thanh toán.');
          return;
        }

        // Kiểm tra tồn kho trước khi thanh toán
        for (const item of cartItems) {
          const maxStock = Number(item.stock !== undefined ? item.stock : 99);
          if (Number(item.quantity) > maxStock) {
            alert(`Sản phẩm "${item.name}" trong kho chỉ còn ${maxStock} sản phẩm (bạn đang đặt ${item.quantity}). Vui lòng quay lại giỏ hàng để điều chỉnh số lượng!`);
            window.location.href = 'gio-hang.html';
            return;
          }
        }

        const orderData = {
          customerName,
          customerPhone,
          shippingAddress,
          note,
          paymentMethod: 'COD',
          items: cartItems.map(i => ({
            productId: (i.id && Number(i.id) < 1000000) ? Number(i.id) : null,
            productName: i.name,
            productImage: i.image || '',
            variantSize: i.variantSize || (i.variant ? i.variant.split('•')[0].trim() : 'Tiêu chuẩn'),
            variantColor: i.variantColor || (i.variant && i.variant.includes('•') ? i.variant.split('•')[1].trim() : 'Mặc định'),
            price: Number(i.price) || 0,
            quantity: Number(i.quantity) || 1
          }))
        };

        submitBtn.textContent = 'Đang xử lý đơn...';
        try {
          const res = await LunihomeAPI.orders.create(orderData);
          if (res.success) {
            const order = res.order || {};
            const orderCode = res.orderCode || order.orderCode || order.order_code || 'LUNI';
            const totalAmount = res.totalAmount || order.totalAmount || order.total_amount || 0;
            const paymentMethod = res.paymentMethod || order.paymentMethod || 'COD';
            alert(`Đặt hàng thành công! Mã đơn của bạn là: ${orderCode}`);
            await LunihomeAPI.cart.clear();
            const params = new URLSearchParams({
              code: orderCode,
              total: String(totalAmount),
              payment: paymentMethod
            });
            window.location.href = 'cam-on.html?' + params.toString();
          } else {
            alert('Đặt hàng thất bại: ' + res.message);
            submitBtn.textContent = 'Xác nhận thanh toán';
          }
        } catch (err) {
          alert('Lỗi kết nối API khi tạo đơn hàng!');
          submitBtn.textContent = 'Xác nhận thanh toán';
        }
      });
    }
  }

  // 12. Tự động tải Lịch sử đơn hàng (lich-su-don-hang.html)
  if (window.location.pathname.includes('lich-su-don-hang.html') && !window.LuniHomeScriptAuthForms) {
    if (LunihomeAPI.auth.isLoggedIn()) {
      LunihomeAPI.orders.getMyOrders().then(res => {
        if (res && res.success && res.data && res.data.length > 0) {
          const container = document.querySelector('.container.section');
          if (container) {
            const heading = container.querySelector('h1');
            const breadcrumb = container.querySelector('.breadcrumbs');
            const oldCards = container.querySelectorAll('.order-card');
            oldCards.forEach(c => c.remove());

            res.data.forEach(order => {
              const card = document.createElement('div');
              card.className = 'order-card';
              card.style.marginTop = '20px';
              card.innerHTML = `
                <div class="order-header">
                  <div>
                    <strong>Đơn #${order.order_code}</strong>
                    <div class="order-meta">
                      <span>Ngày đặt: ${new Date(order.created_at).toLocaleDateString('vi-VN')}</span>
                      <span>Người nhận: ${order.customer_name}</span>
                    </div>
                  </div>
                  <span class="status-badge ${order.order_status === 'completed' ? 'status-done' : 'status-pending'}">
                    ${order.order_status === 'completed' ? 'Hoàn thành' : 'Đang xử lý'}
                  </span>
                </div>
                <div style="padding: 16px; border-bottom: 1px solid var(--border);">
                  <p><strong>Địa chỉ:</strong> ${order.shipping_address}</p>
                  <p><strong>Tổng tiền:</strong> <span style="color:var(--primary); font-weight:700;">${Number(order.total_amount).toLocaleString('vi-VN')}đ</span></p>
                </div>
              `;
              container.appendChild(card);
            });
          }
        }
      }).catch(e => console.log('Chưa có lịch sử đơn'));
    }
  }
});

// Xuất biến toàn cục cho các trang dùng
window.LunihomeAPI = LunihomeAPI;
