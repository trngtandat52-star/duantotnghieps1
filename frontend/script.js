(function () {
  window.LuniHomeScriptAuthForms = true;
  const rawPageName = window.location.pathname.split('/').filter(Boolean).pop() || 'index.html';
  const pageName = rawPageName.endsWith('.html') ? rawPageName : `${rawPageName}.html`;
  const isLocalHost = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  const apiBaseUrl = isLocalHost
    ? 'http://localhost:5000/api'
    : 'https://duantotnghieps1-production.up.railway.app/api';
  document.documentElement.classList.add('mysql-ready');

  // Tự động kích hoạt LuniAI Chatbot trên toàn bộ website
  if (!document.querySelector('script[src*="ai-chat.js"]')) {
    const chatScript = document.createElement('script');
    chatScript.src = 'ai-chat.js';
    chatScript.defer = true;
    document.body.appendChild(chatScript);
  }

  // Tự động kích hoạt Bong bóng Hotline trên toàn bộ website
  if (!document.querySelector('script[src*="hotline.js"]')) {
    const hotlineScript = document.createElement('script');
    hotlineScript.src = 'hotline.js';
    hotlineScript.defer = true;
    document.body.appendChild(hotlineScript);
  }

  const formatCurrency = function (value) {
    const num = Number(value) || 0;
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num).replace('₫', 'đ');
  };

  const getQueryParam = function (name) {
    const url = new URL(window.location.href);
    return url.searchParams.get(name) || '';
  };

  const escapeHtml = function (value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  const updateHeaderUser = function () {
    const hello = document.querySelector('.hello strong');
    const user = (() => {
      try {
        return JSON.parse(localStorage.getItem('lunihome_user') || 'null');
      } catch (error) {
        return null;
      }
    })();

    if (hello) {
      hello.textContent = user && user.name ? user.name.split(' ')[0] : 'Khách hàng';
    }

    const accountMenu = document.querySelector('.account-menu');
    if (accountMenu) {
      const adminUrl = isLocalHost ? 'http://localhost:3001' : 'https://lunihome-admin.vercel.app';
      const adminMenuItem = user && user.role === 'admin'
        ? `<a href="${adminUrl}" class="admin-panel-link" target="_blank" rel="noopener noreferrer" style="color:#b58636;font-weight:700;"><i class="fa-solid fa-gauge-high"></i>Trang Quản trị (Admin)</a>`
        : '';
      accountMenu.innerHTML = user
        ? `${adminMenuItem}
           <a href="cap-nhat-tai-khoan.html"><i class="fa-solid fa-user-pen"></i>Cập nhật tài khoản</a>
           <a href="doi-pass.html"><i class="fa-solid fa-key"></i>Đổi mật khẩu</a>
           <a href="lich-su-don-hang.html"><i class="fa-solid fa-receipt"></i>Lịch sử đơn hàng</a>
           <a href="yeu-thich.html"><i class="fa-regular fa-heart"></i>Sản phẩm yêu thích</a>
           <a href="#" data-logout><i class="fa-solid fa-right-from-bracket"></i>Đăng xuất</a>`
        : `<a href="dang-nhap.html"><i class="fa-solid fa-right-to-bracket"></i>Đăng nhập</a>
           <a href="dang-ky.html"><i class="fa-solid fa-user-plus"></i>Đăng ký</a>
           <a href="lich-su-don-hang.html"><i class="fa-solid fa-receipt"></i>Lịch sử đơn hàng</a>
           <a href="yeu-thich.html"><i class="fa-regular fa-heart"></i>Sản phẩm yêu thích</a>`;
      const logoutLink = accountMenu.querySelector('[data-logout]');
      if (logoutLink) {
        logoutLink.addEventListener('click', function (event) {
          event.preventDefault();
          if (window.LunihomeAPI && window.LunihomeAPI.auth) {
            window.LunihomeAPI.auth.logout();
          } else {
            localStorage.removeItem('lunihome_token');
            localStorage.removeItem('lunihome_user');
            window.location.href = 'dang-nhap.html';
          }
        });
      }
    }

    const cartCount = document.getElementById('cartCount');
    if (cartCount) {
      const apiCart = window.LunihomeAPI && window.LunihomeAPI.cart;
      if (apiCart) {
        cartCount.textContent = String(apiCart.getCount());
      } else {
        cartCount.textContent = '0';
      }
    }
  };

  const bindHeaderDropdown = function () {
    const accountWrap = document.getElementById('accountWrap');
    const accountBtn = document.getElementById('accountBtn');
    if (accountWrap && accountBtn) {
      accountBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        accountWrap.classList.toggle('open');
        accountBtn.setAttribute('aria-expanded', String(accountWrap.classList.contains('open')));
      });
      document.addEventListener('click', function () {
        accountWrap.classList.remove('open');
        accountBtn.setAttribute('aria-expanded', 'false');
      });
    }

    const mainNav = document.getElementById('mainNav');
    const mobileToggle = document.getElementById('mobileToggle');
    if (mainNav && mobileToggle) {
      mobileToggle.addEventListener('click', function () {
        mainNav.classList.toggle('open');
      });
    }

    document.querySelectorAll('[data-mobile-dropdown]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        const item = link.closest('.nav-item');
        if (!item) return;

        const wasOpen = item.classList.contains('dropdown-open');
        document.querySelectorAll('.nav-item.dropdown-open').forEach(function (openItem) {
          openItem.classList.remove('dropdown-open');
        });
        if (!wasOpen) item.classList.add('dropdown-open');
      });
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('.nav-item')) {
        document.querySelectorAll('.nav-item.dropdown-open').forEach(function (item) {
          item.classList.remove('dropdown-open');
        });
      }
    });
  };

  const renderMainNavigation = function () {
    const mainNav = document.getElementById('mainNav');
    if (!mainNav) return;

    const productPages = ['san-pham.html', 'danh-muc.html', 'tim-kiem.html', 'chi-tiet-san-pham.html'];
    const isActive = function (pages) {
      return pages.includes(pageName) ? ' active' : '';
    };

    mainNav.innerHTML = `
      <div class="container nav-inner">
        <div class="nav-item${isActive(['index.html'])}"><a class="nav-link" href="index.html">Trang chủ</a></div>
        <div class="nav-item${isActive(productPages)}"><a class="nav-link" href="san-pham.html">Sản phẩm</a></div>
        <div class="nav-item"><a class="nav-link" href="#" data-mobile-dropdown>Danh mục <i class="fa-solid fa-chevron-down"></i></a><div class="dropdown" id="navCategoryDropdown"><a href="danh-muc.html?slug=den-tran">Đèn trần</a><a href="danh-muc.html?slug=den-tha">Đèn thả</a><a href="danh-muc.html?slug=den-ban">Đèn bàn</a><a href="danh-muc.html?slug=den-tuong">Đèn tường</a><a href="danh-muc.html?slug=den-ngu">Đèn ngủ</a><a href="danh-muc.html?slug=den-decor">Đèn decor</a></div></div>
        <div class="nav-item${isActive(['lap-thu-den.html'])}"><a class="nav-link" href="lap-thu-den.html">Lắp thử đèn</a></div>
        <div class="nav-item${isActive(['gioi-thieu.html'])}"><a class="nav-link" href="gioi-thieu.html">Giới thiệu</a></div>
        <div class="nav-item${isActive(['he-thong-cua-hang.html'])}"><a class="nav-link" href="he-thong-cua-hang.html">Hệ thống cửa hàng</a></div>
        <div class="nav-item${isActive(['thuong-hieu.html'])}"><a class="nav-link" href="thuong-hieu.html">Thương hiệu</a></div>
      </div>
    `;

    // Đồng bộ danh mục đang hiển thị từ MySQL (ẩn các danh mục có status = 'an')
    fetch(`${apiBaseUrl}/categories`, { cache: 'no-store' })
      .then(function (res) { return res.json(); })
      .then(function (json) {
        if (!json || !json.success || !Array.isArray(json.data)) return;
        const visibleCats = json.data.filter(function (c) {
          return String(c.status || 'hien').toLowerCase() !== 'an';
        });
        const hiddenSlugs = new Set(
          json.data
            .filter(function (c) { return String(c.status || 'hien').toLowerCase() === 'an'; })
            .map(function (c) { return String(c.slug || '').trim().toLowerCase(); })
        );

        const navDropdown = document.getElementById('navCategoryDropdown');
        if (navDropdown && visibleCats.length > 0) {
          navDropdown.innerHTML = visibleCats
            .map(function (c) {
              return `<a href="danh-muc.html?slug=${encodeURIComponent(c.slug || '')}">${escapeHtml(c.name || '')}</a>`;
            })
            .join('');
        }

        if (hiddenSlugs.size > 0) {
          document.querySelectorAll('a[href*="danh-muc.html?slug="]').forEach(function (link) {
            try {
              const url = new URL(link.getAttribute('href'), window.location.href);
              const slug = String(url.searchParams.get('slug') || '').trim().toLowerCase();
              if (hiddenSlugs.has(slug)) {
                const card = link.closest('.category-card, .cat-card');
                if (card) card.style.display = 'none';
                else link.style.display = 'none';
              }
            } catch (e) {}
          });
        }
      })
      .catch(function () {});
  };

  const renderFooterNavigation = function () {
    const footer = document.querySelector('footer');
    const footerInner = document.querySelector('.footer-inner');
    if (!footer || !footerInner || footer.dataset.luniFooterBuilt === 'true') return;
    footer.dataset.luniFooterBuilt = 'true';

    if (!document.getElementById('luniFooterCleanStyle')) {
      const st = document.createElement('style');
      st.id = 'luniFooterCleanStyle';
      st.textContent = `
        footer.luni-footer {
          background: #1c1a17 !important;
          color: #c9c3ba !important;
          border-top: 1px solid #2d2924 !important;
          margin-top: 56px;
          padding: 0 !important;
          font-size: 13.5px;
        }
        footer.luni-footer .footer-inner {
          display: grid !important;
          grid-template-columns: 1.45fr 1fr 1fr 1fr !important;
          gap: 36px 40px !important;
          padding: 52px 0 42px !important;
          align-items: start !important;
          text-align: left !important;
        }
        footer.luni-footer .footer-brand-col {
          text-align: left !important;
          max-width: 340px;
        }
        footer.luni-footer .footer-logo {
          display: inline-flex !important;
          justify-content: flex-start !important;
          margin-bottom: 12px !important;
        }
        footer.luni-footer .footer-logo-img {
          height: 44px !important;
          width: auto !important;
          display: block;
        }
        footer.luni-footer .footer-desc {
          color: #a39c92 !important;
          font-size: 13px !important;
          line-height: 1.65 !important;
          margin: 0 0 18px !important;
          text-align: left !important;
        }
        footer.luni-footer .footer-contact {
          display: flex !important;
          flex-direction: column !important;
          gap: 8px !important;
          align-items: flex-start !important;
          font-size: 13px !important;
          color: #cbc5bc !important;
          margin-bottom: 18px;
        }
        footer.luni-footer .footer-contact > div {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          line-height: 1.45;
        }
        footer.luni-footer .footer-contact i {
          color: #c8a263 !important;
          width: 15px;
          margin-top: 3px;
          text-align: center;
          flex-shrink: 0;
        }
        footer.luni-footer .footer-socials {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        footer.luni-footer .footer-social-link {
          width: 32px;
          height: 32px;
          border-radius: 5px;
          border: 1px solid #35302a;
          color: #b5afa5;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 13px;
          text-decoration: none;
          transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
        }
        footer.luni-footer .footer-social-link:hover {
          border-color: #c8a263;
          color: #ffffff;
          background: rgba(200, 162, 99, 0.12);
        }
        footer.luni-footer .footer-col-title {
          font-size: 12px !important;
          font-weight: 700 !important;
          text-transform: uppercase !important;
          letter-spacing: 0.08em !important;
          color: #f3efe9 !important;
          margin: 4px 0 16px !important;
        }
        footer.luni-footer .footer-col-links {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        footer.luni-footer .footer-col-links a {
          color: #a8a196 !important;
          font-size: 13px !important;
          text-decoration: none !important;
          line-height: 1.4;
          transition: color 0.15s ease;
          width: fit-content;
        }
        footer.luni-footer .footer-col-links a:hover,
        footer.luni-footer .footer-col-links a[aria-current="page"] {
          color: #ffffff !important;
        }
        footer.luni-footer .footer-bottom {
          border-top: 1px solid #2c2823;
          padding: 18px 0;
        }
        footer.luni-footer .footer-bottom-inner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
          font-size: 12.5px;
          color: #8a8379;
        }
        footer.luni-footer .footer-payments {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        footer.luni-footer .footer-pay-pill {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.03em;
          color: #b5afa5;
          padding: 3px 9px;
          border-radius: 4px;
          border: 1px solid #332e29;
          background: #23201c;
        }
        footer.luni-footer .copyright {
          display: none !important;
        }
        /* Đồng bộ .page-banner của các trang phụ sang nền trắng tối giản */
        .page-banner {
          background: #ffffff !important;
          background-image: none !important;
          color: #181818 !important;
          min-height: 0 !important;
          padding: 28px 0 20px !important;
          border-bottom: 1px solid #ececec !important;
        }
        .page-banner::before,
        .page-banner::after {
          display: none !important;
        }
        .page-banner .breadcrumbs {
          color: #767676 !important;
          font-size: 12.5px !important;
          margin-bottom: 6px !important;
        }
        .page-banner .breadcrumbs a {
          color: #555555 !important;
        }
        .page-banner h1 {
          color: #181818 !important;
          font-size: clamp(22px, 2.2vw, 27px) !important;
          font-weight: 700 !important;
          letter-spacing: -0.02em;
          margin: 0 !important;
          text-shadow: none !important;
        }
        /* Mobile responsive lõi áp dụng toàn site ngay cả khi style.css cũ bị cache */
        html, body { overflow-x: clip; max-width: 100%; }
        @media (max-width: 900px) {
          .header-main {
            display: grid !important;
            grid-template-columns: auto 1fr !important;
            grid-template-rows: auto auto !important;
            gap: 10px 12px !important;
            padding: 10px 0 12px !important;
            min-height: 0 !important;
          }
          .header-main .logo { grid-column: 1; grid-row: 1; }
          .header-main .logo-img { height: 38px !important; max-width: 130px !important; }
          .header-main .header-actions { grid-column: 2; grid-row: 1; justify-content: flex-end !important; gap: 8px !important; }
          .header-main .search-box { grid-column: 1 / -1 !important; grid-row: 2 !important; max-width: 100% !important; width: 100% !important; }
          .header-main .search-box form { height: 38px !important; min-height: 38px !important; }
          .header-main .search-box input { height: 36px !important; line-height: 36px !important; font-size: 14px !important; }
          .header-main .search-box button { height: 38px !important; width: 42px !important; }
          .header-actions .hello { display: none !important; }
          .mobile-toggle { display: inline-flex !important; align-items: center; justify-content: center; width: 36px; height: 36px; }
          .product-grid, .products-grid, .catalog-grid, .home-products-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 12px !important;
          }
        }
        @media (max-width: 960px) {
          footer.luni-footer .footer-inner {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 32px 24px !important;
          }
          footer.luni-footer .footer-brand-col {
            grid-column: 1 / -1;
            max-width: none;
          }
        }
        @media (max-width: 560px) {
          footer.luni-footer .footer-inner {
            grid-template-columns: 1fr !important;
            padding: 36px 0 28px !important;
          }
          footer.luni-footer .footer-bottom-inner {
            flex-direction: column;
            align-items: flex-start;
          }
        }
      `;
      document.head.appendChild(st);
    }

    footer.classList.add('luni-footer');

    const columns = [
      {
        title: 'Danh mục đèn',
        links: [
          { label: 'Đèn trần', href: 'danh-muc.html?slug=den-tran' },
          { label: 'Đèn thả', href: 'danh-muc.html?slug=den-tha' },
          { label: 'Đèn bàn', href: 'danh-muc.html?slug=den-ban' },
          { label: 'Đèn tường', href: 'danh-muc.html?slug=den-tuong' },
          { label: 'Đèn ngủ', href: 'danh-muc.html?slug=den-ngu' },
          { label: 'Đèn decor', href: 'danh-muc.html?slug=den-decor' }
        ]
      },
      {
        title: 'Hỗ trợ mua hàng',
        links: [
          { label: 'Hướng dẫn mua hàng', href: 'huong-dan-mua-hang.html' },
          { label: 'Chính sách bảo hành & đổi trả', href: 'chinh-sach.html' },
          { label: 'Tra cứu đơn hàng', href: 'lich-su-don-hang.html' },
          { label: 'Lắp thử đèn 3D', href: 'lap-thu-den.html' }
        ]
      },
      {
        title: 'Về LumiHome',
        links: [
          { label: 'Giới thiệu', href: 'gioi-thieu.html' },
          { label: 'Hệ thống cửa hàng', href: 'he-thong-cua-hang.html' },
          { label: 'Thương hiệu', href: 'thuong-hieu.html' },
          { label: 'Bài viết & Tư vấn', href: 'bai-viet.html' },
          { label: 'Liên hệ', href: 'lien-he.html' }
        ]
      }
    ];

    footerInner.innerHTML = `
      <div class="footer-brand-col">
        <div class="footer-logo">
          <a href="index.html"><img src="logo.png" alt="LumiHome" class="footer-logo-img"></a>
        </div>
        <p class="footer-desc">Đèn trang trí và giải pháp chiếu sáng nội thất cho không gian sống ấm cúng, tinh tế.</p>
        <div class="footer-contact">
          <div><i class="fa-solid fa-location-dot"></i><span>123 Nguyễn Văn Linh, Quận 7, TP. Hồ Chí Minh</span></div>
          <div><i class="fa-solid fa-phone"></i><span>0901 234 567 (08:00 – 21:00 mỗi ngày)</span></div>
          <div><i class="fa-solid fa-envelope"></i><span>hello@lumihome.ap.vn</span></div>
        </div>
        <div class="footer-socials" aria-label="Mạng xã hội">
          <a class="footer-social-link" href="lien-he.html" title="Facebook" aria-label="Facebook"><i class="fa-brands fa-facebook-f"></i></a>
          <a class="footer-social-link" href="lien-he.html" title="Instagram" aria-label="Instagram"><i class="fa-brands fa-instagram"></i></a>
          <a class="footer-social-link" href="lien-he.html" title="YouTube" aria-label="YouTube"><i class="fa-brands fa-youtube"></i></a>
          <a class="footer-social-link" href="lien-he.html" title="TikTok" aria-label="TikTok"><i class="fa-brands fa-tiktok"></i></a>
        </div>
      </div>
      ${columns.map(function (col) {
        return `
          <div class="footer-nav-col">
            <h2 class="footer-col-title">${col.title}</h2>
            <nav class="footer-col-links" aria-label="${col.title}">
              ${col.links.map(function (item) {
                const currentAttr = pageName === item.href ? ' aria-current="page"' : '';
                return `<a href="${item.href}"${currentAttr}>${item.label}</a>`;
              }).join('')}
            </nav>
          </div>
        `;
      }).join('')}
    `;

    if (!footer.querySelector('.footer-bottom')) {
      const bottom = document.createElement('div');
      bottom.className = 'footer-bottom';
      bottom.innerHTML = `
        <div class="container footer-bottom-inner">
          <span>© 2026 LumiHome. Bảo lưu mọi quyền.</span>
          <div class="footer-payments">
            <span class="footer-pay-pill">COD</span>
            <span class="footer-pay-pill">VISA</span>
            <span class="footer-pay-pill">Mastercard</span>
            <span class="footer-pay-pill">Stripe</span>
          </div>
        </div>
      `;
      footer.appendChild(bottom);
    }
  };

  const bindSearchForm = function () {
    const searchForm = document.getElementById('searchForm');
    const searchInput = document.getElementById('searchInput');
    if (searchForm && searchInput) {
      searchInput.placeholder = 'Tìm theo tên sản phẩm...';
      searchInput.setAttribute('aria-label', 'Tìm theo tên sản phẩm');
      searchInput.setAttribute('autocomplete', 'off');

      const searchBox = searchForm.closest('.search-box');
      let dropdown = searchBox ? searchBox.querySelector('.search-suggest-dropdown') : null;
      if (searchBox && !dropdown) {
        dropdown = document.createElement('div');
        dropdown.className = 'search-suggest-dropdown';
        dropdown.id = 'searchSuggestDropdown';
        dropdown.hidden = true;
        searchBox.appendChild(dropdown);
      }

      let debounceTimer = null;
      let requestSeq = 0;

      const closeDropdown = function () {
        if (dropdown) dropdown.hidden = true;
      };

      const normalizeVi = function (str) {
        return String(str || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd');
      };

      const fetchSuggestions = async function (keyword) {
        if (!dropdown) return;
        const q = keyword.trim();
        if (!q) {
          closeDropdown();
          return;
        }

        const seq = ++requestSeq;
        try {
          const res = await fetch(`${apiBaseUrl}/products?search=${encodeURIComponent(q)}&searchByName=true&limit=100`, { cache: 'no-store' });
          const json = await res.json();
          if (seq !== requestSeq) return;

          const normQ = normalizeVi(q);
          const rawItems = (json && json.success && Array.isArray(json.data) ? json.data : [])
            .filter(function (p) { return Number(p.is_active ?? 1) !== 0; });

          // Chỉ giữ sản phẩm có tên chứa từ khóa tương tự, ưu tiên từ bắt đầu bằng từ khóa
          const scored = rawItems
            .map(function (p) {
              const nameNorm = normalizeVi(p.name || '');
              const words = nameNorm.split(/\s+/);
              const startsName = nameNorm.startsWith(normQ);
              const startsWord = words.some(function (w) { return w.startsWith(normQ); });
              const contains = nameNorm.includes(normQ);
              if (!contains) return null;
              const score = startsName ? 3 : (startsWord ? 2 : 1);
              return { product: p, score };
            })
            .filter(Boolean)
            .sort(function (a, b) { return b.score - a.score; });

          // Nếu gõ 1 ký tự thì chỉ hiện các sản phẩm có từ bắt đầu bằng ký tự đó cho gọn & chuẩn xác
          const filtered = normQ.length === 1
            ? scored.filter(function (item) { return item.score >= 2; })
            : scored;

          const matchedProducts = filtered.map(function (item) { return item.product; });

          if (matchedProducts.length === 0) {
            dropdown.innerHTML = `<div class="search-suggest-empty">Không tìm thấy sản phẩm cho “${escapeHtml(q)}”</div>`;
            dropdown.hidden = false;
            return;
          }

          const topItems = matchedProducts.slice(0, 6);
          const rowsHtml = topItems.map(function (p) {
            const thumb = p.thumbnail || 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=200&q=80';
            const meta = [p.brand_name, p.category_name].filter(Boolean).join(' • ') || 'LumiHome';
            return `
              <a class="search-suggest-item" href="chi-tiet-san-pham.html?slug=${encodeURIComponent(p.slug || '')}">
                <img src="${escapeHtml(thumb)}" alt="${escapeHtml(p.name || '')}" loading="lazy">
                <div class="search-suggest-info">
                  <div class="search-suggest-name">${escapeHtml(p.name || '')}</div>
                  <div class="search-suggest-meta">${escapeHtml(meta)}</div>
                </div>
                <div class="search-suggest-price">${formatCurrency(p.price || 0)}</div>
              </a>
            `;
          }).join('');

          const totalCount = matchedProducts.length;
          dropdown.innerHTML = `
            <div class="search-suggest-list">${rowsHtml}</div>
            <a class="search-suggest-all" href="tim-kiem.html?q=${encodeURIComponent(q)}">
              Xem tất cả ${totalCount} kết quả cho “${escapeHtml(q)}” <i class="fa-solid fa-arrow-right"></i>
            </a>
          `;
          dropdown.hidden = false;
        } catch (err) {
          if (seq === requestSeq) closeDropdown();
        }
      };

      searchInput.addEventListener('input', function () {
        const val = searchInput.value;
        if (debounceTimer) clearTimeout(debounceTimer);
        if (!val.trim()) {
          closeDropdown();
          return;
        }
        debounceTimer = setTimeout(function () {
          fetchSuggestions(val);
        }, 180);
      });

      searchInput.addEventListener('focus', function () {
        if (searchInput.value.trim()) {
          fetchSuggestions(searchInput.value);
        }
      });

      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeDropdown();
      });

      document.addEventListener('click', function (e) {
        if (searchBox && !searchBox.contains(e.target)) {
          closeDropdown();
        }
      });

      searchForm.addEventListener('submit', function (e) {
        closeDropdown();
        if (!searchInput.value.trim()) {
          e.preventDefault();
          searchInput.focus();
          return;
        }
        searchInput.value = searchInput.value.trim();
      });
    }
  };

  let favoritesBound = false;
  const bindFavorites = function () {
    if (favoritesBound) return;
    favoritesBound = true;
    const favoriteIds = new Set();
    const updateButtons = function () {
      document.querySelectorAll('.favorite').forEach(function (btn) {
        const selected = favoriteIds.has(Number(btn.dataset.productId));
        const icon = btn.querySelector('i');
        btn.classList.toggle('is-active', selected);
        if (icon) {
          icon.classList.toggle('fa-regular', !selected);
          icon.classList.toggle('fa-solid', selected);
        }
      });
    };
    const observer = new MutationObserver(updateButtons);
    observer.observe(document.body, { childList: true, subtree: true });

    if (window.LunihomeAPI && window.LunihomeAPI.auth.isLoggedIn()) {
      window.LunihomeAPI.wishlist.getAll().then(async function (response) {
        if (!response.success || !Array.isArray(response.data)) {
          throw new Error(response.message || 'Không thể tải sản phẩm yêu thích.');
        }
        response.data.forEach(function (item) { favoriteIds.add(Number(item.id)); });
        updateButtons();

        const legacyValue = localStorage.getItem('lunihome_favorites');
        if (legacyValue) {
          const legacyNames = JSON.parse(legacyValue);
          if (!Array.isArray(legacyNames)) {
            throw new Error('Dữ liệu yêu thích cũ không hợp lệ; dữ liệu cũ được giữ nguyên.');
          }
          for (const legacyName of new Set(legacyNames)) {
            const productName = String(legacyName || '').trim();
            if (!productName) continue;
            const products = await window.LunihomeAPI.products.getAll({ search: productName, limit: 20 });
            const product = products.success && Array.isArray(products.data)
              ? products.data.find(function (item) { return item.name === productName; })
              : null;
            if (!product) throw new Error(`Không tìm thấy sản phẩm yêu thích cũ "${productName}".`);
            const saved = await window.LunihomeAPI.wishlist.add(product.id);
            if (!saved.success) throw new Error(saved.message || `Không thể chuyển "${productName}" sang MySQL.`);
          }
          localStorage.removeItem('lunihome_favorites');
          const refreshed = await window.LunihomeAPI.wishlist.getAll();
          if (!refreshed.success || !Array.isArray(refreshed.data)) {
            throw new Error(refreshed.message || 'Không thể tải lại danh sách yêu thích.');
          }
          favoriteIds.clear();
          refreshed.data.forEach(function (item) { favoriteIds.add(Number(item.id)); });
          updateButtons();
        }
      }).catch(function (error) {
        console.error('Lỗi tải sản phẩm yêu thích:', error);
      });
    }

    document.addEventListener('click', async function (e) {
      const btn = e.target.closest('.favorite');
      if (!btn) return;
      e.preventDefault();
      if (!window.LunihomeAPI || !window.LunihomeAPI.auth.isLoggedIn()) {
        alert('Vui lòng đăng nhập để lưu sản phẩm yêu thích.');
        window.location.href = 'dang-nhap.html?redirect=' + encodeURIComponent(window.location.href);
        return;
      }

      try {
        let productId = Number(btn.dataset.productId);
        if (!Number.isSafeInteger(productId) || productId < 1) {
          const productName = btn.dataset.product || btn.closest('.product-card')?.querySelector('.product-name')?.textContent?.trim();
          const products = await window.LunihomeAPI.products.getAll({ search: productName || '', limit: 20 });
          const match = products.success && Array.isArray(products.data)
            ? products.data.find(function (item) { return item.name === productName; })
            : null;
          productId = Number(match && match.id);
        }
        if (!Number.isSafeInteger(productId) || productId < 1) {
          throw new Error('Không xác định được mã sản phẩm để lưu yêu thích.');
        }

        const response = favoriteIds.has(productId)
          ? await window.LunihomeAPI.wishlist.remove(productId)
          : await window.LunihomeAPI.wishlist.add(productId);
        if (!response.success) throw new Error(response.message || 'Không thể cập nhật sản phẩm yêu thích.');
        if (favoriteIds.has(productId)) favoriteIds.delete(productId);
        else favoriteIds.add(productId);
        updateButtons();
      } catch (error) {
        console.error('Lỗi cập nhật sản phẩm yêu thích:', error);
        alert(error.message || 'Không thể cập nhật sản phẩm yêu thích.');
      }
    });
  };

  const bindThumbnailGallery = function () {
    if (!document.getElementById('luniGalleryTransitionStyle')) {
      const st = document.createElement('style');
      st.id = 'luniGalleryTransitionStyle';
      st.textContent = `
        .gallery .main-image {
          position: relative;
          overflow: hidden;
        }
        .gallery .main-image img {
          will-change: transform, opacity;
        }
        .gallery-rise-clone {
          position: fixed;
          z-index: 9999;
          object-fit: cover;
          pointer-events: none;
          box-shadow: 0 14px 36px rgba(24, 24, 24, 0.18);
          will-change: left, top, width, height, border-radius, opacity;
        }
        .gallery-nav-btn {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          z-index: 4;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.7);
          background: rgba(24, 24, 24, 0.52);
          color: #ffffff;
          font-size: 16px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          opacity: 0;
          transition: opacity 0.2s ease, background 0.15s ease, transform 0.15s ease;
        }
        .gallery .main-image:hover .gallery-nav-btn {
          opacity: 1;
        }
        .gallery-nav-btn:hover {
          background: rgba(24, 24, 24, 0.82);
        }
        .gallery-nav-prev { left: 12px; }
        .gallery-nav-next { right: 12px; }
        .gallery .thumb-item {
          transition: transform 0.18s ease, opacity 0.18s ease, border-color 0.18s ease;
        }
        .gallery .thumb-item.active {
          transform: translateY(-2px);
        }
      `;
      document.head.appendChild(st);
    }

    const switchGalleryImage = function (gallery, targetThumb) {
      const thumbs = Array.from(gallery.querySelectorAll('.thumb-item')).filter(function (t) {
        return !t.hidden;
      });
      if (!thumbs.length || !targetThumb) return;

      thumbs.forEach(function (item) { item.classList.remove('active'); });
      targetThumb.classList.add('active');

      const img = targetThumb.querySelector('img');
      const mainWrap = gallery.querySelector('.main-image');
      const mainImg = mainWrap ? mainWrap.querySelector('img') : null;
      if (!img || !mainImg || !mainWrap) return;
      if (mainImg.src === img.src) return;

      const thumbRect = img.getBoundingClientRect();
      const mainRect = mainWrap.getBoundingClientRect();

      // Dọn các bản bay cũ nếu bấm nhanh liên tiếp
      document.querySelectorAll('.gallery-rise-clone').forEach(function (el) { el.remove(); });

      if (typeof mainImg.animate === 'function' && thumbRect.width > 0 && mainRect.width > 0) {
        const clone = document.createElement('img');
        clone.src = img.src;
        clone.alt = '';
        clone.className = 'gallery-rise-clone';
        clone.style.left = `${thumbRect.left}px`;
        clone.style.top = `${thumbRect.top}px`;
        clone.style.width = `${thumbRect.width}px`;
        clone.style.height = `${thumbRect.height}px`;
        clone.style.borderRadius = '8px';
        document.body.appendChild(clone);

        // Làm mờ nhẹ ảnh cũ lùi về sau
        mainImg.animate(
          [
            { opacity: 1, transform: 'scale(1)' },
            { opacity: 0.35, transform: 'scale(0.97)' }
          ],
          { duration: 240, easing: 'ease-out', fill: 'forwards' }
        );

        // Ảnh nhỏ từ bên dưới bay phóng to mượt lên đúng khung ảnh chính
        const riseAnim = clone.animate(
          [
            {
              left: `${thumbRect.left}px`,
              top: `${thumbRect.top}px`,
              width: `${thumbRect.width}px`,
              height: `${thumbRect.height}px`,
              borderRadius: '8px',
              opacity: 0.92
            },
            {
              left: `${mainRect.left}px`,
              top: `${mainRect.top}px`,
              width: `${mainRect.width}px`,
              height: `${mainRect.height}px`,
              borderRadius: '10px',
              opacity: 1
            }
          ],
          { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
        );

        riseAnim.onfinish = function () {
          mainImg.src = img.src;
          mainImg.getAnimations().forEach(function (a) { a.cancel(); });
          mainImg.style.opacity = '1';
          mainImg.style.transform = '';
          clone.remove();
        };
      } else {
        mainImg.src = img.src;
      }
    };

    const ensureGalleryArrows = function () {
      document.querySelectorAll('.gallery').forEach(function (gallery) {
        const mainWrap = gallery.querySelector('.main-image');
        const thumbs = Array.from(gallery.querySelectorAll('.thumb-item')).filter(function (t) {
          return !t.hidden;
        });
        if (!mainWrap) return;
        let prevBtn = mainWrap.querySelector('.gallery-nav-prev');
        let nextBtn = mainWrap.querySelector('.gallery-nav-next');
        if (thumbs.length > 1) {
          if (!prevBtn) {
            prevBtn = document.createElement('button');
            prevBtn.type = 'button';
            prevBtn.className = 'gallery-nav-btn gallery-nav-prev';
            prevBtn.setAttribute('aria-label', 'Ảnh trước');
            prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left"></i>';
            mainWrap.appendChild(prevBtn);
          }
          if (!nextBtn) {
            nextBtn = document.createElement('button');
            nextBtn.type = 'button';
            nextBtn.className = 'gallery-nav-btn gallery-nav-next';
            nextBtn.setAttribute('aria-label', 'Ảnh tiếp theo');
            nextBtn.innerHTML = '<i class="fa-solid fa-chevron-right"></i>';
            mainWrap.appendChild(nextBtn);
          }
        }
      });
    };

    document.addEventListener('click', function (e) {
      const thumbItem = e.target.closest('.thumb-item');
      if (thumbItem) {
        const gallery = thumbItem.closest('.gallery');
        if (gallery) {
          ensureGalleryArrows();
          switchGalleryImage(gallery, thumbItem);
        }
        return;
      }

      const navBtn = e.target.closest('.gallery-nav-btn');
      if (navBtn) {
        const gallery = navBtn.closest('.gallery');
        if (!gallery) return;
        const thumbs = Array.from(gallery.querySelectorAll('.thumb-item')).filter(function (t) {
          return !t.hidden;
        });
        if (thumbs.length < 2) return;
        const curIdx = Math.max(0, thumbs.findIndex(function (t) { return t.classList.contains('active'); }));
        const step = navBtn.classList.contains('gallery-nav-next') ? 1 : -1;
        const targetIdx = (curIdx + step + thumbs.length) % thumbs.length;
        switchGalleryImage(gallery, thumbs[targetIdx]);
      }
    });

    // Chờ danh sách ảnh nhỏ render xong để gắn mũi tên chuyển ảnh
    setTimeout(ensureGalleryArrows, 800);
    setTimeout(ensureGalleryArrows, 2000);
  };

  const syncSelectedVariantUI = function (changedGroup) {
    const product = window.currentDetailProduct;
    if (!product) return;

    const activeVariants = Array.isArray(product.variants)
      ? product.variants.filter(function (v) { return v && v.trang_thai !== 'an'; })
      : [];

    const sizeButtons = Array.from(document.querySelectorAll('#sizeVariantOptions .variant-btn'));
    const colorButtons = Array.from(document.querySelectorAll('#colorVariantOptions .variant-btn'));
    const activeSizeBtn = document.querySelector('#sizeVariantOptions .variant-btn.active');
    const activeColorBtn = document.querySelector('#colorVariantOptions .variant-btn.active');
    let selectedSize = activeSizeBtn ? (activeSizeBtn.dataset.value || activeSizeBtn.textContent.trim()) : '';
    let selectedColor = activeColorBtn ? (activeColorBtn.dataset.value || activeColorBtn.textContent.trim()) : '';

    let matchedVariant = null;
    if (activeVariants.length > 0) {
      // Ưu tiên 1: khớp chính xác cả kích thước và màu sắc
      matchedVariant = activeVariants.find(function (v) {
        return String(v.kich_thuoc || '').trim() === selectedSize && String(v.mau_sac || '').trim() === selectedColor;
      });

      // Ưu tiên 2: nếu Admin chưa tạo đủ mọi cặp chéo, lấy theo nhóm vừa chọn mà KHÔNG đổi nút còn lại của khách
      if (!matchedVariant) {
        if (changedGroup === 'color') {
          matchedVariant = activeVariants.find(function (v) {
            return String(v.mau_sac || '').trim() === selectedColor;
          });
        } else {
          matchedVariant = activeVariants.find(function (v) {
            return String(v.kich_thuoc || '').trim() === selectedSize;
          });
        }
        if (!matchedVariant) matchedVariant = activeVariants[0];
      }
    }

    const variantStock = matchedVariant
      ? Math.max(0, Number(matchedVariant.so_luong_ton) || 0)
      : Math.max(0, Number(product.stock) || 0);

    const productPrice = document.getElementById('productPrice');
    let displayPrice = Number(product.price || 0);
    if (matchedVariant && Number(matchedVariant.gia) > 0) {
      displayPrice = Number(matchedVariant.gia);
    } else if (productPrice) {
      const basePrice = Number(productPrice.dataset.basePrice || product.price || 0);
      const activeSizeIndex = sizeButtons.findIndex(function (item) {
        return item.classList.contains('active');
      });
      let multiplier = 1;
      if (activeSizeIndex === 1) multiplier = 1.15;
      else if (activeSizeIndex === 2) multiplier = 1.35;
      displayPrice = Math.round((basePrice * multiplier) / 10000) * 10000;
    }
    if (productPrice) {
      productPrice.textContent = formatCurrency(displayPrice);
    }

    const origPriceEl = document.getElementById('productOriginalPrice');
    const discountBadgeEl = document.getElementById('productDiscountBadge');
    const origPrice = Number(product.original_price || 0);
    if (origPriceEl && discountBadgeEl) {
      if (origPrice > displayPrice && displayPrice > 0) {
        const pct = Math.round((1 - displayPrice / origPrice) * 100);
        origPriceEl.textContent = formatCurrency(origPrice);
        origPriceEl.hidden = false;
        if (pct >= 1) {
          discountBadgeEl.textContent = `-${pct}%`;
          discountBadgeEl.hidden = false;
        } else {
          discountBadgeEl.hidden = true;
        }
      } else {
        origPriceEl.hidden = true;
        discountBadgeEl.hidden = true;
      }
    }

    const stockNode = document.getElementById('productStock');
    if (stockNode) {
      if (variantStock > 0) {
        stockNode.innerHTML = `<span class="rating"><i class="fa-solid fa-boxes-stacked"></i> Còn ${variantStock} sản phẩm</span>`;
      } else {
        stockNode.innerHTML = `<span style="color:#c74949;font-weight:600;"><i class="fa-solid fa-circle-xmark"></i> Biến thể này hiện hết hàng</span>`;
      }
    }

    const qtyInput = document.querySelector('.qty-input');
    if (qtyInput) {
      const maxQty = Math.max(1, variantStock);
      qtyInput.max = String(maxQty);
      qtyInput.dataset.max = String(variantStock);
      qtyInput.dataset.stock = String(variantStock);
      const curVal = Number(qtyInput.value) || 1;
      qtyInput.value = String(variantStock > 0 ? Math.min(Math.max(curVal, 1), variantStock) : 1);
      qtyInput.disabled = variantStock <= 0;
    }

    const addToCartButton = document.querySelector('.product-detail .add-to-cart-btn');
    const buyNowButton = document.querySelector('.product-detail .buy-now-btn');
    [addToCartButton, buyNowButton].filter(Boolean).forEach(function (button) {
      button.dataset.stock = String(variantStock);
      button.dataset.price = String(displayPrice);
      if (matchedVariant && matchedVariant.id) {
        button.dataset.variantId = String(matchedVariant.id);
      }
      button.disabled = variantStock <= 0;
      button.style.opacity = variantStock <= 0 ? '0.45' : '';
      button.style.cursor = variantStock <= 0 ? 'not-allowed' : '';
    });
  };

  const bindVariantButtons = function () {
    document.addEventListener('click', function (e) {
      const btn = e.target.closest('.variant-btn');
      if (!btn) return;
      const group = btn.parentElement;
      if (!group) return;
      group.querySelectorAll('.variant-btn').forEach(function (item) {
        item.classList.remove('active');
      });
      btn.classList.add('active');

      const changedGroup = group.id === 'colorVariantOptions' ? 'color' : 'size';
      syncSelectedVariantUI(changedGroup);
    });
  };

  const bindQtyInputs = function () {
    document.querySelectorAll('.qty-input').forEach(function (input) {
      input.addEventListener('change', function () {
        const max = Number(input.dataset.max || input.dataset.stock || input.max || 99);
        const min = Number(input.dataset.min || input.min || 1);
        let value = Number(input.value) || min;
        if (value > max) {
          alert('Số lượng không được vượt quá số lượng tồn kho!');
          value = max;
        }
        value = Math.min(Math.max(value, min), max);
        input.value = value;
      });
    });
  };

  const getCartItems = function () {
    if (window.LunihomeAPI && window.LunihomeAPI.cart) {
      return window.LunihomeAPI.cart.getItems();
    }
    return [];
  };

  const getStoredCoupon = function () {
    try {
      const raw = localStorage.getItem('lunihome_selected_coupon');
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  };

  const setStoredCoupon = function (couponData) {
    if (!couponData) {
      localStorage.removeItem('lunihome_selected_coupon');
      return;
    }
    localStorage.setItem('lunihome_selected_coupon', JSON.stringify(couponData));
  };

  const getCartSummary = function (items, couponData) {
    const subtotal = items.reduce(function (sum, item) {
      return sum + (Number(item.price) || 0) * (Number(item.quantity) || 1);
    }, 0);
    const shippingFee = subtotal >= 500000 ? 0 : 30000;
    const discountAmount = Number((couponData && couponData.discount_amount) || 0);
    const total = Math.max(0, subtotal - discountAmount + shippingFee);
    return {
      subtotal,
      shippingFee,
      discountAmount,
      total
    };
  };

  const applyCoupon = async function (code, subtotal) {
    const cleanCode = String(code || '').trim();
    if (!cleanCode) {
      alert('Vui lòng nhập mã giảm giá.');
      return null;
    }

    if (!window.LunihomeAPI || !window.LunihomeAPI.coupons) {
      alert('Hệ thống mã giảm giá chưa sẵn sàng.');
      return null;
    }

    const response = await window.LunihomeAPI.coupons.apply(cleanCode, subtotal);
    if (!response || !response.success) {
      alert(response && response.message ? response.message : 'Mã giảm giá không hợp lệ.');
      return null;
    }

    const couponInfo = response.coupon || {};
    const normalizedCoupon = {
      code: String(couponInfo.code || cleanCode).toUpperCase(),
      discount_amount: Number(couponInfo.discount_amount || 0)
    };
    setStoredCoupon(normalizedCoupon);
    return normalizedCoupon;
  };

  const SELECTED_CART_KEY = 'lunihome_selected_cart_ids';
  const PENDING_STRIPE_CART_KEY = 'lunihome_pending_stripe_cart_ids';

  const getSelectedCartIds = function () {
    try {
      const raw = localStorage.getItem(SELECTED_CART_KEY);
      if (raw === null) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : null;
    } catch (e) {
      return null;
    }
  };

  const setSelectedCartIds = function (ids) {
    try {
      if (ids === null) {
        localStorage.removeItem(SELECTED_CART_KEY);
      } else {
        localStorage.setItem(SELECTED_CART_KEY, JSON.stringify(ids.map(String)));
      }
    } catch (e) {
      // ignore storage errors
    }
  };

  const removePurchasedCartItems = async function (cartItemIds) {
    if (!window.LunihomeAPI || !window.LunihomeAPI.cart) return;
    const ids = Array.isArray(cartItemIds) ? cartItemIds.filter(Boolean) : [];
    if (!ids.length) {
      await window.LunihomeAPI.cart.clear();
      setSelectedCartIds(null);
      return;
    }
    for (let i = 0; i < ids.length; i += 1) {
      try {
        await window.LunihomeAPI.cart.remove(Number(ids[i]) || ids[i]);
      } catch (e) {
        console.warn('Không thể xóa mục giỏ hàng đã mua:', ids[i], e);
      }
    }
    setSelectedCartIds(null);
    try {
      await window.LunihomeAPI.cart.load(true);
    } catch (e) {
      // ignore reload error
    }
  };

  const renderCartPage = async function () {
    const tableBody = document.getElementById('cartTableBody');
    const emptyState = document.getElementById('cartEmptyState');
    const cartTable = document.getElementById('cartTable');
    const subtotalNode = document.getElementById('cartSubtotal');
    const shippingNode = document.getElementById('cartShippingFee');
    const discountNode = document.getElementById('cartDiscount');
    const discountRowNode = document.getElementById('cartDiscountRow');
    const couponBadgeNode = document.getElementById('cartCouponBadge');
    const totalNode = document.getElementById('cartTotal');
    const selectedCountNode = document.getElementById('cartSelectedCount');
    const selectAllCheckbox = document.getElementById('selectAllCart');
    const checkoutButton = document.getElementById('checkoutButton');
    const summaryCard = document.getElementById('cartSummaryCard');
    const cartLayout = document.querySelector('.cart-layout');

    if (!tableBody) return;
    if (summaryCard) summaryCard.style.display = 'none';
    if (cartLayout) cartLayout.classList.add('cart-layout-empty');
    if (!window.LunihomeAPI.auth.isLoggedIn()) {
      if (emptyState) {
        emptyState.style.display = 'block';
        emptyState.innerHTML = 'Vui lòng <a href="dang-nhap.html?redirect=gio-hang.html">đăng nhập</a> để xem giỏ hàng.';
      }
      if (cartTable) cartTable.style.display = 'none';
      return;
    }

    try {
      await window.LunihomeAPI.cart.load(true);
    } catch (error) {
      console.error('Lỗi tải giỏ hàng:', error);
      if (emptyState) {
        emptyState.style.display = 'block';
        emptyState.innerHTML = `Không thể tải giỏ hàng: ${escapeHtml(error.message)}. <a href="dang-nhap.html">Đăng nhập lại</a>`;
      }
      if (cartTable) cartTable.style.display = 'none';
      return;
    }

    const items = getCartItems();
    const summary = getCartSummary(items, null);

    if (!items.length) {
      tableBody.innerHTML = '';
      if (emptyState) emptyState.style.display = 'block';
      if (cartTable) cartTable.style.display = 'none';
      if (subtotalNode) subtotalNode.textContent = formatCurrency(0);
      if (shippingNode) shippingNode.textContent = formatCurrency(0);
      if (discountNode) discountNode.textContent = formatCurrency(0);
      if (totalNode) totalNode.textContent = formatCurrency(0);
      if (checkoutButton) {
        checkoutButton.setAttribute('href', 'gio-hang.html');
        checkoutButton.classList.add('disabled');
        checkoutButton.setAttribute('aria-disabled', 'true');
      }
      return;
    }

    if (emptyState) emptyState.style.display = 'none';
    if (cartTable) cartTable.style.display = 'table';
    if (summaryCard) summaryCard.style.display = 'block';
    if (cartLayout) cartLayout.classList.remove('cart-layout-empty');

    // Khởi tạo danh sách sản phẩm được chọn (mặc định chọn tất cả nếu chưa từng lưu)
    const allIds = items.map(function (it) { return String(it.cartItemId); });
    const savedIds = getSelectedCartIds();
    let selectedSet = savedIds === null
      ? new Set(allIds)
      : new Set(savedIds.filter(function (id) { return allIds.includes(id); }));
    setSelectedCartIds(Array.from(selectedSet));

    tableBody.innerHTML = items.map(function (item) {
      const productName = item.name || 'Sản phẩm';
      const qty = Number(item.quantity) || 1;
      const stock = item.stock !== undefined && item.stock !== null ? Number(item.stock) : 0;
      const image = item.image || 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80';
      const variantLabel = [item.variantSize, item.variantColor].filter(Boolean).join(' / ') || item.variant || 'Mặc định';
      const itemTotal = (Number(item.price) || 0) * qty;
      const isChecked = selectedSet.has(String(item.cartItemId));
      return `
        <tr data-item-name="${escapeHtml(productName)}" data-cart-item-id="${item.cartItemId}" class="${isChecked ? '' : 'cart-row-unselected'}">
          <td class="col-check">
            <input type="checkbox" class="cart-checkbox cart-item-check" data-cart-item-id="${item.cartItemId}" ${isChecked ? 'checked' : ''} aria-label="Chọn ${escapeHtml(productName)}">
          </td>
          <td>
            <div class="cart-product">
              <img src="${escapeHtml(image)}" alt="${escapeHtml(productName)}">
              <div>
                <strong>${escapeHtml(productName)}</strong>
                <div style="color:var(--muted);font-size:13px">Phân loại: ${escapeHtml(variantLabel)}</div>
              </div>
            </div>
          </td>
          <td>${formatCurrency(Number(item.price) || 0)}</td>
          <td>
            <div class="quantity-control">
              <button type="button" data-qty-action="decrease" data-name="${escapeHtml(productName)}" data-cart-item-id="${item.cartItemId}">-</button>
              <input class="qty-input" type="number" value="${qty}" min="1" max="${stock}" data-min="1" data-max="${stock}" data-name="${escapeHtml(productName)}" data-cart-item-id="${item.cartItemId}" data-stock="${stock}">
              <button type="button" data-qty-action="increase" data-name="${escapeHtml(productName)}" data-cart-item-id="${item.cartItemId}">+</button>
            </div>
          </td>
          <td>${formatCurrency(itemTotal)}</td>
          <td>
            <button type="button" class="remove-link cart-remove-btn" data-name="${escapeHtml(productName)}" data-cart-item-id="${item.cartItemId}" title="Xóa khỏi giỏ hàng" aria-label="Xóa ${escapeHtml(productName)} khỏi giỏ hàng">
              <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    let availableCoupons = [];
    const cartVoucherBox = document.getElementById('cartAvailableCouponsBox');
    const cartCouponInput = document.getElementById('couponCode');

    const getSelectedSubtotal = function () {
      const sel = items.filter(function (it) {
        return selectedSet.has(String(it.cartItemId));
      });
      return sel.length ? getCartSummary(sel, null).subtotal : 0;
    };

    const renderCartVouchersList = function (currentSubtotal) {
      if (!cartVoucherBox) return;
      if (!availableCoupons.length) {
        cartVoucherBox.innerHTML = '<div style="font-size:12px;color:#8c8277;">Hiện chưa có mã giảm giá khả dụng.</div>';
        return;
      }
      const activeCoupon = getStoredCoupon();
      const activeCode = activeCoupon && activeCoupon.code ? String(activeCoupon.code).toUpperCase() : '';
      cartVoucherBox.innerHTML = availableCoupons.map(function (c) {
        const minOrder = Number(c.min_order_amount) || 0;
        const eligible = currentSubtotal > 0 && currentSubtotal >= minOrder;
        const codeUpper = String(c.code || '').toUpperCase();
        const isSelected = activeCode && activeCode === codeUpper;
        const discountText = c.discount_type === 'percent'
          ? `Giảm ${Number(c.discount_value)}%`
          : `Giảm ${formatCurrency(c.discount_value)}`;
        const minText = minOrder > 0 ? `Đơn từ ${formatCurrency(minOrder)}` : 'Mọi đơn hàng';
        return `
          <button
            type="button"
            class="cart-voucher-chip ${isSelected ? 'is-selected' : ''}"
            data-cart-voucher="${escapeHtml(c.code)}"
            ${eligible || isSelected ? '' : 'disabled title="Chưa đạt giá trị đơn tối thiểu"'}
          >
            <div>
              <div class="cart-voucher-chip-code">${escapeHtml(c.code)}</div>
              <div class="cart-voucher-chip-desc">${discountText} • ${minText}</div>
            </div>
            <span class="cart-voucher-chip-tag">
              ${isSelected ? 'Bỏ chọn' : (eligible ? 'Áp dụng' : 'Chưa đủ')}
            </span>
          </button>
        `;
      }).join('');

      cartVoucherBox.querySelectorAll('.cart-voucher-chip').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const code = btn.getAttribute('data-cart-voucher') || '';
          const active = getStoredCoupon();
          if (active && String(active.code || '').toUpperCase() === code.toUpperCase()) {
            setStoredCoupon(null);
            if (cartCouponInput) cartCouponInput.value = '';
            syncCartSelectionUI();
            return;
          }
          const sub = getSelectedSubtotal();
          if (sub <= 0) {
            alert('Vui lòng chọn ít nhất 1 sản phẩm trước khi áp mã giảm giá.');
            return;
          }
          if (cartCouponInput) cartCouponInput.value = code;
          const applied = await applyCoupon(code, sub);
          if (applied) {
            syncCartSelectionUI();
          }
        });
      });
    };

    const syncCartSelectionUI = function () {
      const selectedItems = items.filter(function (it) {
        return selectedSet.has(String(it.cartItemId));
      });
      const baseSummary = selectedItems.length
        ? getCartSummary(selectedItems, null)
        : { subtotal: 0, shippingFee: 0, discountAmount: 0, total: 0 };

      let activeCoupon = getStoredCoupon();
      if (activeCoupon && selectedItems.length === 0) {
        activeCoupon = null;
        setStoredCoupon(null);
        if (cartCouponInput) cartCouponInput.value = '';
      } else if (activeCoupon && availableCoupons.length) {
        const matched = availableCoupons.find(function (c) {
          return String(c.code || '').toUpperCase() === String(activeCoupon.code || '').toUpperCase();
        });
        if (matched && baseSummary.subtotal < (Number(matched.min_order_amount) || 0)) {
          activeCoupon = null;
          setStoredCoupon(null);
          if (cartCouponInput) cartCouponInput.value = '';
        } else if (matched) {
          let recalcDiscount = matched.discount_type === 'percent'
            ? Math.round((baseSummary.subtotal * (Number(matched.discount_value) || 0)) / 100)
            : Number(matched.discount_value) || 0;
          if (matched.max_discount && Number(matched.max_discount) > 0) {
            recalcDiscount = Math.min(recalcDiscount, Number(matched.max_discount));
          }
          recalcDiscount = Math.min(recalcDiscount, baseSummary.subtotal);
          activeCoupon = { code: String(matched.code).toUpperCase(), discount_amount: recalcDiscount };
          setStoredCoupon(activeCoupon);
        }
      }

      const selectedSummary = selectedItems.length
        ? getCartSummary(selectedItems, activeCoupon)
        : { subtotal: 0, shippingFee: 0, discountAmount: 0, total: 0 };

      if (selectedCountNode) {
        selectedCountNode.textContent = `${selectedItems.length} / ${items.length} sản phẩm`;
      }
      if (subtotalNode) subtotalNode.textContent = formatCurrency(selectedSummary.subtotal);
      if (shippingNode) shippingNode.textContent = formatCurrency(selectedSummary.shippingFee);
      if (discountNode) discountNode.textContent = `-${formatCurrency(selectedSummary.discountAmount)}`;
      if (discountRowNode) {
        discountRowNode.style.display = selectedSummary.discountAmount > 0 ? 'flex' : 'none';
      }
      if (couponBadgeNode) {
        couponBadgeNode.textContent = activeCoupon && activeCoupon.code ? activeCoupon.code : '';
      }
      if (cartCouponInput && activeCoupon && activeCoupon.code && !cartCouponInput.value) {
        cartCouponInput.value = activeCoupon.code;
      }
      if (totalNode) totalNode.textContent = formatCurrency(selectedSummary.total);

      if (selectAllCheckbox) {
        selectAllCheckbox.checked = items.length > 0 && selectedItems.length === items.length;
        selectAllCheckbox.indeterminate = selectedItems.length > 0 && selectedItems.length < items.length;
      }

      if (checkoutButton) {
        if (selectedItems.length > 0) {
          checkoutButton.setAttribute('href', 'thanh-toan.html');
          checkoutButton.classList.remove('disabled');
          checkoutButton.setAttribute('aria-disabled', 'false');
          checkoutButton.innerHTML = `Tiến hành thanh toán (${selectedItems.length}) <i class="fa-solid fa-arrow-right"></i>`;
        } else {
          checkoutButton.setAttribute('href', '#');
          checkoutButton.classList.add('disabled');
          checkoutButton.setAttribute('aria-disabled', 'true');
          checkoutButton.innerHTML = 'Chọn sản phẩm để thanh toán';
        }
      }

      document.querySelectorAll('#cartTableBody tr[data-cart-item-id]').forEach(function (row) {
        const id = String(row.getAttribute('data-cart-item-id') || '');
        row.classList.toggle('cart-row-unselected', !selectedSet.has(id));
      });

      // Cập nhật thanh tiến độ miễn phí giao hàng (500.000đ)
      const shippingBanner = document.getElementById('cartShippingBanner');
      const shippingBannerText = document.getElementById('cartShippingBannerText');
      const shippingBannerPct = document.getElementById('cartShippingBannerPct');
      const shippingFill = document.getElementById('cartShippingFill');
      if (shippingBanner && shippingBannerText && shippingFill) {
        const freeShipThreshold = 500000;
        const pct = Math.min(100, Math.round((baseSummary.subtotal / freeShipThreshold) * 100));
        shippingBanner.style.display = 'block';
        shippingFill.style.width = `${pct}%`;
        if (shippingBannerPct) shippingBannerPct.textContent = `${pct}%`;
        if (baseSummary.subtotal >= freeShipThreshold) {
          shippingBanner.classList.add('is-free');
          shippingBannerText.innerHTML = '<i class="fa-solid fa-circle-check"></i> Chúc mừng! Đơn hàng của bạn được <strong>Miễn phí vận chuyển</strong> toàn quốc.';
        } else {
          shippingBanner.classList.remove('is-free');
          const remaining = freeShipThreshold - baseSummary.subtotal;
          shippingBannerText.innerHTML = `<i class="fa-solid fa-truck-fast"></i> Mua thêm <strong>${formatCurrency(remaining)}</strong> để được <strong>Miễn phí vận chuyển</strong>.`;
        }
      }

      renderCartVouchersList(baseSummary.subtotal);
    };

    syncCartSelectionUI();

    if (cartVoucherBox) {
      fetch(`${apiBaseUrl}/coupons/available`, { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          availableCoupons = res && res.success && Array.isArray(res.data) ? res.data : [];
          syncCartSelectionUI();
        })
        .catch(function () {
          availableCoupons = [];
          renderCartVouchersList(getSelectedSubtotal());
        });
    }

    document.querySelectorAll('.cart-item-check').forEach(function (cb) {
      cb.addEventListener('change', function () {
        const id = String(cb.dataset.cartItemId || '');
        if (cb.checked) selectedSet.add(id);
        else selectedSet.delete(id);
        setSelectedCartIds(Array.from(selectedSet));
        syncCartSelectionUI();
      });
    });

    if (selectAllCheckbox) {
      selectAllCheckbox.onchange = function () {
        if (selectAllCheckbox.checked) {
          selectedSet = new Set(allIds);
        } else {
          selectedSet = new Set();
        }
        document.querySelectorAll('.cart-item-check').forEach(function (cb) {
          cb.checked = selectAllCheckbox.checked;
        });
        setSelectedCartIds(Array.from(selectedSet));
        syncCartSelectionUI();
      };
    }

    if (checkoutButton && !checkoutButton.dataset.selectGuardBound) {
      checkoutButton.dataset.selectGuardBound = 'true';
      checkoutButton.addEventListener('click', function (e) {
        const currentSelected = getSelectedCartIds();
        if (Array.isArray(currentSelected) && currentSelected.length === 0) {
          e.preventDefault();
          alert('Vui lòng tick chọn ít nhất 1 sản phẩm để thanh toán.');
        }
      });
    }

    document.querySelectorAll('.cart-remove-btn').forEach(function (button) {
      button.addEventListener('click', async function (e) {
        e.preventDefault();
        const name = button.dataset.name;
        if (!name) return;
        if (window.LunihomeAPI && window.LunihomeAPI.cart) {
          try {
            await window.LunihomeAPI.cart.remove(Number(button.dataset.cartItemId) || name);
          } catch (error) {
            alert(error.message || 'Không thể xóa sản phẩm khỏi giỏ hàng.');
            return;
          }
        } else {
          alert('Kết nối giỏ hàng chưa sẵn sàng.');
          return;
        }
        await renderCartPage();
        updateHeaderUser();
      });
    });

    document.querySelectorAll('[data-qty-action]').forEach(function (button) {
      button.addEventListener('click', async function (e) {
        e.preventDefault();
        const input = button.parentElement.querySelector('.qty-input');
        if (!input) return;
        const itemName = input.dataset.name || '';
        const max = Number(input.dataset.max || input.dataset.stock || 99);
        const current = Number(input.value) || 1;
        const nextValue = button.dataset.qtyAction === 'increase' ? current + 1 : current - 1;
        const finalValue = Math.min(Math.max(nextValue, 1), max);
        input.value = String(finalValue);
        if (itemName) {
          const itemsList = getCartItems();
          const item = itemsList.find(function (cartItem) {
            return cartItem.cartItemId === Number(input.dataset.cartItemId);
          });
          if (item) {
            const corrected = Math.min(Math.max(finalValue, 1), Number(item.stock || max));
            if (window.LunihomeAPI && window.LunihomeAPI.cart) {
              try {
                await window.LunihomeAPI.cart.updateQty(item.cartItemId, corrected);
              } catch (error) {
                alert(error.message || 'Không thể cập nhật số lượng.');
              }
            } else {
              alert('Kết nối giỏ hàng chưa sẵn sàng.');
            }
            await renderCartPage();
          }
        }
      });
    });

    document.querySelectorAll('.qty-input').forEach(function (input) {
      input.addEventListener('change', async function () {
        const itemName = input.dataset.name || '';
        const max = Number(input.dataset.max || input.dataset.stock || 99);
        let value = Number(input.value) || 1;
        value = Math.max(1, Math.min(value, max));
        input.value = String(value);
        if (itemName) {
          const itemsList = getCartItems();
          const item = itemsList.find(function (cartItem) {
            return cartItem.cartItemId === Number(input.dataset.cartItemId);
          });
          if (item) {
            if (window.LunihomeAPI && window.LunihomeAPI.cart) {
              try {
                await window.LunihomeAPI.cart.updateQty(item.cartItemId, value);
              } catch (error) {
                alert(error.message || 'Không thể cập nhật số lượng.');
                return;
              }
            } else {
              alert('Kết nối giỏ hàng chưa sẵn sàng.');
            }
            await renderCartPage();
          }
        }
      });
    });

    const applyCouponBtn = document.getElementById('applyCouponBtn');
    if (applyCouponBtn) {
      applyCouponBtn.onclick = async function () {
        const couponInput = document.getElementById('couponCode');
        const code = couponInput ? couponInput.value.trim() : '';
        if (!code) {
          setStoredCoupon(null);
          syncCartSelectionUI();
          return;
        }
        const sub = getSelectedSubtotal();
        if (sub <= 0) {
          alert('Vui lòng chọn ít nhất 1 sản phẩm trước khi áp mã giảm giá.');
          return;
        }
        const coupon = await applyCoupon(code, sub);
        if (coupon) {
          syncCartSelectionUI();
        }
      };
    }

    document.querySelectorAll('.coupon-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        const input = document.getElementById('couponCode');
        if (!input) return;
        input.value = chip.dataset.code || '';
      });
    });
  };

  const renderProductCard = function (product) {
    const id = product.id || '';
    const name = product.name || 'Sản phẩm';
    const image = product.thumbnail || product.image || product.images?.[0] || 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80';
    const price = Number(product.price || 0);
    const rating = Number(product.rating || 5);
    const reviewCount = Number(product.review_count || product.reviews || 0);
    const slug = encodeURIComponent(product.slug || name);

    return `
      <article class="product-card">
        <a class="product-image" href="chi-tiet-san-pham.html?slug=${slug}">
          <button class="favorite" type="button" data-product="${escapeHtml(name)}" data-product-id="${id}"><i class="fa-regular fa-heart"></i></button>
          <img src="${image}" alt="${escapeHtml(name)}" loading="lazy">
        </a>
        <div class="product-info">
          <span class="product-brand">${escapeHtml(product.brand_name || 'Lunihome')}</span>
          <a class="product-name" href="chi-tiet-san-pham.html?slug=${slug}">${escapeHtml(name)}</a>
          <div class="product-meta">
            <span class="rating">${'★'.repeat(Math.min(5, Math.round(rating)))}${'☆'.repeat(Math.max(0, 5 - Math.min(5, Math.round(rating))))}</span>
            <span>${reviewCount} đánh giá</span>
          </div>
          <div class="product-bottom">
            <span class="price">${formatCurrency(price)}</span>
            <button class="cart-btn add-to-cart-btn" data-id="${id}" data-name="${escapeHtml(name)}" data-price="${price}" data-stock="${product.stock || 99}" data-image="${escapeHtml(image)}" type="button"><i class="fa-solid fa-cart-plus"></i></button>
          </div>
        </div>
      </article>
    `;
  };

  const renderProductGrid = function (products, container) {
    if (!container) return;
    if (!products || !products.length) {
      container.innerHTML = '<div class="empty-state">Không tìm thấy sản phẩm phù hợp.</div>';
      return;
    }
    container.innerHTML = products.map(renderProductCard).join('');
  };

  const buildPagination = function (page, totalPages) {
    const pages = [];
    for (let i = 1; i <= totalPages; i += 1) {
      const active = i === page ? 'active' : '';
      const url = new URL(window.location.href);
      if (i === 1) url.searchParams.delete('page');
      else url.searchParams.set('page', String(i));
      pages.push(`<a href="${escapeHtml(`${url.pathname}${url.search}`)}" class="${active}"${active ? ' aria-current="page"' : ''}>${i}</a>`);
    }
    return pages.join('');
  };

  const initProductListPage = async function () {
    const grid = document.querySelector('.product-grid');
    if (!grid) return;

    const requestedPage = Number.parseInt(getQueryParam('page'), 10);
    const pageQuery = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const path = pageName;
    const keyword = path === 'tim-kiem.html' ? getQueryParam('q').trim() : '';
    const isNameSearch = path === 'tim-kiem.html' && Boolean(keyword);
    const params = {
      page: isNameSearch ? 1 : pageQuery,
      limit: isNameSearch ? 100 : 6
    };

    if (path === 'danh-muc.html') {
      const slug = getQueryParam('slug') || 'den-tran';
      params.category = slug;
    }
    if (path === 'tim-kiem.html') {
      const searchInput = document.getElementById('searchInput');
      const searchHeading = document.querySelector('.page-banner h1');
      if (searchInput) searchInput.value = keyword;
      if (searchHeading) {
        searchHeading.textContent = keyword
          ? `Kết quả tìm kiếm sản phẩm: “${keyword}”`
          : 'Tìm kiếm theo tên sản phẩm';
      }
      if (keyword) {
        params.search = keyword;
        params.searchByName = 'true';
      }
    }
    if (path === 'san-pham.html') {
      if (getQueryParam('sort')) params.sort = getQueryParam('sort');
    }
    if (path === 'index.html') {
      params.is_featured = 'true';
      params.limit = 3;
    }

    const api = window.LunihomeAPI;
    if (!api || !api.products) {
      return;
    }

    try {
      let res = await api.products.getAll(params);
      if (res && res.success && Array.isArray(res.data)) {
        const paginationContainer = document.querySelector('.paging');
        if (isNameSearch) {
          const matchingProducts = res.data.filter(function (product) {
            return String(product.name || '').toLowerCase().includes(keyword.toLowerCase());
          });
          const pageSize = 6;
          const totalPages = Math.max(1, Math.ceil(matchingProducts.length / pageSize));
          const safePage = Math.min(pageQuery, totalPages);
          if (safePage !== pageQuery) {
            const url = new URL(window.location.href);
            url.searchParams.set('page', String(safePage));
            window.history.replaceState({}, '', `${url.pathname}${url.search}`);
          }
          const toolbarCount = document.querySelector('.product-toolbar strong');
          if (toolbarCount) toolbarCount.textContent = `${matchingProducts.length} sản phẩm`;
          const start = (safePage - 1) * pageSize;
          renderProductGrid(matchingProducts.slice(start, start + pageSize), grid);
          if (paginationContainer) {
            paginationContainer.innerHTML = totalPages > 1
              ? buildPagination(safePage, totalPages)
              : '';
            paginationContainer.style.display = totalPages > 1 ? 'flex' : 'none';
          }
          return;
        }

        const totalPages = Math.max(1, Number(res.totalPages) || 1);
        const safePage = Math.min(pageQuery, totalPages);
        if (safePage !== pageQuery) {
          params.page = safePage;
          const url = new URL(window.location.href);
          url.searchParams.set('page', String(safePage));
          window.history.replaceState({}, '', `${url.pathname}${url.search}`);
          res = await api.products.getAll(params);
        }
        const toolbarCount = document.querySelector('.product-toolbar strong');
        if (toolbarCount && Number.isFinite(Number(res.total))) {
          toolbarCount.textContent = `${Number(res.total)} sản phẩm`;
        }
        renderProductGrid(res.data, grid);
        if (paginationContainer) {
          paginationContainer.innerHTML = totalPages > 1
            ? buildPagination(safePage, totalPages)
            : '';
          paginationContainer.style.display = totalPages > 1 ? 'flex' : 'none';
        }
      } else {
        grid.innerHTML = '<div class="empty-state">Không thể tải danh sách sản phẩm.</div>';
      }
    } catch (error) {
      console.error('Lỗi tải sản phẩm:', error);
      grid.innerHTML = '<div class="empty-state">Lỗi kết nối máy chủ sản phẩm.</div>';
    }
  };

  const initProductDetailPage = async function () {
    const slug = getQueryParam('slug');
    if (!slug || !document.querySelector('.product-detail')) return;

    const api = window.LunihomeAPI;
    if (!api || !api.products) return;

    try {
      const response = await api.products.getBySlug(slug);
      if (!response || !response.success || !response.data) {
        document.querySelector('.product-detail').innerHTML = '<div class="empty-state">Không tìm thấy sản phẩm.</div>';
        return;
      }

      const product = response.data;
      window.currentDetailProduct = product;
      const fallbackImage = 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80';
      const rawGallery = (Array.isArray(product.images) ? product.images : [])
        .filter((image) => typeof image === 'string' && image.trim())
        .map((image) => image.trim());
      const thumbUrl = typeof product.thumbnail === 'string' ? product.thumbnail.trim() : '';
      const images = thumbUrl
        ? [thumbUrl, ...rawGallery.filter((image) => image !== thumbUrl)]
        : rawGallery;
      if (!images.length) images.push(fallbackImage);
      const specs = product.specifications && typeof product.specifications === 'object' ? product.specifications : {};
      const activeVariants = Array.isArray(product.variants)
        ? product.variants.filter((v) => v && v.trang_thai !== 'an')
        : [];
      const variantSizes = [...new Set(activeVariants.map((v) => String(v.kich_thuoc || '').trim()).filter(Boolean))];
      const variantColors = [...new Set(activeVariants.map((v) => String(v.mau_sac || '').trim()).filter(Boolean))];
      const sizeOptions = variantSizes.length
        ? variantSizes
        : (Array.isArray(product.variants_size) ? product.variants_size : ['12W', '24W', '36W']);
      const colorOptions = variantColors.length
        ? variantColors
        : (Array.isArray(product.variants_color) ? product.variants_color : ['Ánh sáng Vàng 3000K', 'Trung tính 4000K', 'Trắng sáng 6500K']);
      const price = Number(product.price || 0);

      document.title = `${product.name} | Lunihome`;
      const pageTitle = document.querySelector('.page-banner h1');
      if (pageTitle) pageTitle.textContent = product.name;

      const breadcrumbs = document.querySelector('.breadcrumbs');
      if (breadcrumbs) {
        breadcrumbs.innerHTML = `<a href="index.html">Trang chủ</a> / <a href="san-pham.html">Sản phẩm</a> / <span>${escapeHtml(product.name)}</span>`;
      }

      const productBrand = document.querySelector('.product-brand');
      if (productBrand) productBrand.textContent = `${escapeHtml(product.brand_name || 'LuniHome')} • ${escapeHtml(product.category_name || 'Sản phẩm')}`;

      const productNameNode = document.querySelector('.product-info-block h1');
      if (productNameNode) productNameNode.textContent = product.name;

      const priceNode = document.getElementById('productPrice');
      if (priceNode) {
        priceNode.dataset.basePrice = String(price);
        priceNode.textContent = formatCurrency(price);
      }

      const metaRow = document.querySelector('.meta-row');
      if (metaRow) {
        metaRow.innerHTML = `<span class="rating">★★★★★</span><span>${Number(product.review_count || 0)} đánh giá</span><span>${Number(product.views || 0)} lượt xem</span>`;
      }

      const stockNode = document.getElementById('productStock');
      if (stockNode) {
        stockNode.innerHTML = `<span class="rating"><i class="fa-solid fa-boxes-stacked"></i> Còn ${Number(product.stock || 0)} sản phẩm</span>`;
      }

      const mainImage = document.querySelector('.main-image img');
      if (mainImage) {
        mainImage.src = images[0];
        mainImage.alt = product.name;
        mainImage.addEventListener('error', function () {
          if (mainImage.src !== fallbackImage) mainImage.src = fallbackImage;
        }, { once: true });
      }

      const thumbList = document.querySelector('.thumb-list');
      if (thumbList) {
        if (images.length <= 1) {
          thumbList.innerHTML = '';
        } else {
          thumbList.innerHTML = images.map((img, index) => `
            <button class="thumb-item ${index === 0 ? 'active' : ''}" type="button" aria-label="Xem ảnh ${index + 1} của ${escapeHtml(product.name)}"><img src="${escapeHtml(img)}" alt="${escapeHtml(product.name)} ${index + 1}"></button>
          `).join('');
          thumbList.querySelectorAll('img').forEach((image) => {
            image.addEventListener('error', function () {
              image.closest('.thumb-item').hidden = true;
            }, { once: true });
          });
        }
      }

      const sizeOptionsNode = document.getElementById('sizeVariantOptions');
      if (sizeOptionsNode) {
        sizeOptionsNode.innerHTML = sizeOptions.map((option, index) => `<button class="variant-btn ${index === 0 ? 'active' : ''}" type="button" data-value="${escapeHtml(option)}">${escapeHtml(option)}</button>`).join('');
      }

      const colorOptionsNode = document.getElementById('colorVariantOptions');
      if (colorOptionsNode) {
        colorOptionsNode.innerHTML = colorOptions.map((option, index) => `<button class="variant-btn ${index === 0 ? 'active' : ''}" type="button" data-value="${escapeHtml(option)}">${escapeHtml(option)}</button>`).join('');
      }

      const qtyInput = document.querySelector('.qty-input');
      const addToCartButton = document.querySelector('.product-detail .add-to-cart-btn');
      const buyNowButton = document.querySelector('.product-detail .buy-now-btn');
      [addToCartButton, buyNowButton].filter(Boolean).forEach((button) => {
        button.dataset.id = String(product.id || '');
        button.dataset.productId = String(product.id || '');
        button.dataset.stock = String(Number(product.stock) || 0);
        button.dataset.name = product.name;
        if (Number(product.stock) <= 0) button.disabled = true;
      });
      if (qtyInput) {
        qtyInput.max = String(Number(product.stock || 1));
        qtyInput.dataset.max = String(Number(product.stock || 1));
        qtyInput.value = '1';
      }

      const tryOnLink = document.getElementById('productTryOnLink');
      if (tryOnLink) {
        tryOnLink.href = `lap-thu-den.html?slug=${encodeURIComponent(product.slug || '')}`;
      }

      const favBtn = document.getElementById('detailFavoriteBtn');
      if (favBtn) {
        favBtn.dataset.product = product.name || '';
        favBtn.dataset.productId = String(product.id || '');
      }

      const descTextEl = document.getElementById('productDescriptionText');
      if (descTextEl) {
        const desc = (product.description || product.short_description || '').trim();
        descTextEl.textContent = desc || `${product.name} — Mẫu đèn trang trí chính hãng tại Lunihome, thiết kế tinh tế, ánh sáng êm dịu bảo vệ mắt và tiết kiệm điện năng.`;
      }

      // Đồng bộ giá bán và số lượng tồn kho ngay theo biến thể đầu tiên
      syncSelectedVariantUI('size');

      const specTable = document.querySelector('.spec-table');
      if (specTable) {
        const entries = Object.entries(specs);
        const rows = entries.length
          ? entries.map(([key, value]) => `<tr><th>${escapeHtml(key)}</th><td>${escapeHtml(value)}</td></tr>`).join('')
          : `<tr><th>Mô tả</th><td>${escapeHtml(product.short_description || product.description || 'Sản phẩm đang được cập nhật chi tiết.')}</td></tr>`;
        specTable.innerHTML = rows;
      }

      const updateReviewSummary = function (reviewsArr, avgOverride) {
        const avgEl = document.getElementById('reviewAvgScore');
        const starsEl = document.getElementById('reviewSummaryStars');
        const countEl = document.getElementById('reviewSummaryCount');
        const count = reviewsArr.length;
        const avg = avgOverride !== undefined
          ? Number(avgOverride)
          : (count > 0
              ? reviewsArr.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / count
              : Number(product.rating || 5));
        const safeAvg = Math.min(5, Math.max(1, Number.isFinite(avg) ? avg : 5));
        const rounded = Math.round(safeAvg);
        if (avgEl) avgEl.textContent = count > 0 ? safeAvg.toFixed(1) : '5.0';
        if (starsEl) starsEl.textContent = `${'★'.repeat(rounded)}${'☆'.repeat(5 - rounded)}`;
        if (countEl) countEl.textContent = count > 0 ? `Dựa trên ${count} đánh giá thực tế` : 'Chưa có đánh giá nào';
      };

      const renderReviewsHtml = function (reviewsArr) {
        updateReviewSummary(reviewsArr);
        if (!reviewList) return;
        reviewList.innerHTML = reviewsArr.length
          ? reviewsArr.map((review) => {
              const stars = Math.min(5, Math.max(1, Number(review.rating || 5)));
              const name = review.user_name || 'Khách hàng';
              const initial = name.trim().charAt(0).toUpperCase() || 'K';
              const dateStr = review.created_at
                ? new Date(review.created_at).toLocaleDateString('vi-VN')
                : '';
              return `
                <div class="review-item">
                  <div class="review-item-row">
                    <div class="review-avatar">${escapeHtml(initial)}</div>
                    <div class="review-body">
                      <div class="review-header">
                        <div>
                          <strong>${escapeHtml(name)}</strong>
                          ${dateStr ? `<small class="review-date">${escapeHtml(dateStr)}</small>` : ''}
                        </div>
                        <span class="review-stars">${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}</span>
                      </div>
                      <p>${escapeHtml(review.comment || '')}</p>
                    </div>
                  </div>
                </div>
              `;
            }).join('')
          : '<div class="review-empty">Chưa có đánh giá nào cho sản phẩm này. Hãy là người đầu tiên nhận xét!</div>';
      };

      const reviewList = document.querySelector('.review-list');
      let currentReviews = Array.isArray(response.reviews) ? response.reviews : [];
      renderReviewsHtml(currentReviews);

      // Gắn form gửi đánh giá sản phẩm (POST /api/products/:id/reviews)
      const reviewForm = document.getElementById('productReviewForm');
      const starPicker = document.getElementById('reviewStarPicker');
      const starText = document.getElementById('reviewStarText');
      const reviewNameInput = document.getElementById('reviewUserName');
      const reviewCommentInput = document.getElementById('reviewComment');
      const submitReviewBtn = document.getElementById('submitReviewBtn');

      const starLabels = {
        0: 'Chưa chọn sao',
        1: '1/5 — Chưa hài lòng',
        2: '2/5 — Tạm được',
        3: '3/5 — Bình thường',
        4: '4/5 — Hài lòng',
        5: '5/5 — Rất hài lòng'
      };
      let selectedRating = 5;

      const loggedUser = api.auth && api.auth.getUser ? api.auth.getUser() : null;
      if (reviewNameInput && loggedUser && loggedUser.name && !reviewNameInput.value) {
        reviewNameInput.value = loggedUser.name;
      }

      if (starPicker && !starPicker.dataset.bound) {
        starPicker.dataset.bound = 'true';
        const starButtons = starPicker.querySelectorAll('.star-pick');
        starButtons.forEach((btn) => {
          btn.addEventListener('click', () => {
            const clickedStar = Number(btn.dataset.star) || 1;
            // Nếu bấm lại đúng ngôi sao đang sáng ngoài cùng thì tự tắt sao đó (giảm xuống clickedStar - 1)
            selectedRating = clickedStar === selectedRating ? clickedStar - 1 : clickedStar;
            starButtons.forEach((b) => {
              b.classList.toggle('active', Number(b.dataset.star) <= selectedRating);
            });
            if (starText) starText.textContent = starLabels[selectedRating] || `${selectedRating}/5`;
          });
        });
      }

      if (reviewForm && !reviewForm.dataset.bound) {
        reviewForm.dataset.bound = 'true';
        reviewForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const comment = reviewCommentInput ? reviewCommentInput.value.trim() : '';
          const userName = reviewNameInput ? reviewNameInput.value.trim() : '';
          if (selectedRating < 1) {
            alert('Vui lòng chọn số sao đánh giá (từ 1 đến 5 sao).');
            return;
          }
          if (!comment) {
            alert('Vui lòng nhập nội dung nhận xét sản phẩm.');
            if (reviewCommentInput) reviewCommentInput.focus();
            return;
          }

          if (submitReviewBtn) {
            submitReviewBtn.disabled = true;
            submitReviewBtn.textContent = 'Đang gửi...';
          }
          try {
            const res = await api.products.addReview(product.id, {
              rating: selectedRating,
              comment,
              userName: userName || (loggedUser && loggedUser.name) || 'Khách hàng'
            });
            if (!res || !res.success) {
              alert((res && res.message) || 'Không thể gửi đánh giá lúc này.');
              return;
            }

            currentReviews = [
              {
                user_name: userName || (loggedUser && loggedUser.name) || 'Khách hàng',
                rating: selectedRating,
                comment,
                created_at: new Date().toISOString()
              },
              ...currentReviews
            ];
            renderReviewsHtml(currentReviews);
            if (reviewCommentInput) reviewCommentInput.value = '';

            // Cập nhật lại số lượt đánh giá và số sao trung bình ngay trên trang
            if (metaRow) {
              const avgStars = Math.min(5, Math.max(1, Math.round(Number(res.rating || selectedRating))));
              const newCount = Number(res.reviewCount || currentReviews.length);
              metaRow.innerHTML = `<span class="rating">${'★'.repeat(avgStars)}${'☆'.repeat(5 - avgStars)}</span><span>${newCount} đánh giá</span><span>${Number(product.views || 0)} lượt xem</span>`;
            }
            alert(res.message || 'Cảm ơn bạn đã gửi đánh giá!');
          } catch (err) {
            console.error('Lỗi gửi đánh giá:', err);
            alert('Lỗi kết nối máy chủ khi gửi đánh giá.');
          } finally {
            if (submitReviewBtn) {
              submitReviewBtn.disabled = false;
              submitReviewBtn.textContent = 'Gửi đánh giá';
            }
          }
        });
      }

      const relatedContainer = document.querySelector('.related-grid');
      if (relatedContainer && Array.isArray(response.related)) {
        relatedContainer.innerHTML = response.related.map(renderProductCard).join('');
        const prevBtn = document.getElementById('relatedPrevBtn');
        const nextBtn = document.getElementById('relatedNextBtn');
        if (prevBtn && nextBtn && !relatedContainer.dataset.carouselBound) {
          relatedContainer.dataset.carouselBound = 'true';
          const slideBy = function (dir) {
            const firstCard = relatedContainer.querySelector('.product-card');
            const step = firstCard ? (firstCard.offsetWidth + 18) * 2 : 560;
            relatedContainer.scrollBy({ left: dir * step, behavior: 'smooth' });
          };
          prevBtn.addEventListener('click', () => slideBy(-1));
          nextBtn.addEventListener('click', () => slideBy(1));
        }
      }
    } catch (error) {
      console.error('Lỗi tải chi tiết sản phẩm:', error);
      const panel = document.querySelector('.product-detail');
      if (panel) panel.innerHTML = '<div class="empty-state">Lỗi khi tải chi tiết sản phẩm.</div>';
    }
  };

  const initAuthForms = function () {
    const page = pageName;
    if (page === 'dang-ky.html') {
      const form = document.querySelector('.auth-card form');
      if (!form) return;
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const fields = {
          name: form.querySelector('[name="name"]')?.value.trim() || '',
          email: form.querySelector('[name="email"]')?.value.trim() || '',
          password: form.querySelector('[name="password"]')?.value || '',
          confirmPassword: form.querySelector('[name="confirmPassword"]')?.value || '',
          address: form.querySelector('[name="address"]')?.value.trim() || '',
          phone: form.querySelector('[name="phone"]')?.value.trim() || ''
        };

        if (!fields.name || !fields.email || !fields.password || !fields.confirmPassword) {
          alert('Vui lòng nhập đầy đủ thông tin bắt buộc.');
          return;
        }
        if (fields.password !== fields.confirmPassword) {
          alert('Mật khẩu nhập lại không khớp.');
          return;
        }
        if (!window.LunihomeAPI || !window.LunihomeAPI.auth) return;

        try {
          const res = await window.LunihomeAPI.auth.register({
            name: fields.name,
            email: fields.email,
            password: fields.password,
            address: fields.address,
            phone: fields.phone
          });

          if (res.success) {
            alert(res.message || 'Đăng ký thành công. Hãy xác thực email trước khi đăng nhập.');
            window.location.href = `xac-thuc-email.html?email=${encodeURIComponent(fields.email)}`;
          } else {
            alert(res.message || 'Đăng ký thất bại.');
          }
        } catch (error) {
          console.error('Lỗi đăng ký tài khoản:', error);
          alert('Không thể kết nối máy chủ để đăng ký. Vui lòng thử lại sau.');
        }
      });
    }

    if (page === 'dang-nhap.html') {
      const form = document.querySelector('.auth-card form');
      if (!form) return;
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const email = form.querySelector('input[type="email"]')?.value.trim();
        const password = form.querySelector('input[type="password"]')?.value;
        if (!email || !password) {
          alert('Vui lòng nhập email và mật khẩu.');
          return;
        }

        try {
          const res = await window.LunihomeAPI.auth.login(email, password);
          if (res.success) {
            const redirect = new URLSearchParams(window.location.search).get('redirect') || 'index.html';
            window.location.href = redirect;
          } else {
            alert(res.message || 'Đăng nhập thất bại.');
          }
        } catch (error) {
          console.error('Lỗi đăng nhập tài khoản:', error);
          alert(error.message || 'Không thể kết nối máy chủ để đăng nhập. Vui lòng thử lại sau.');
        }
      });
    }

    if (page === 'quen-mat-khau.html') {
      const requestForm = document.getElementById('requestPasswordResetForm');
      const resetForm = document.getElementById('resetPasswordForm');
      const emailInput = document.getElementById('resetRequestEmail');
      const requestButton = document.getElementById('requestPasswordResetButton');
      const requestMessage = document.getElementById('resetRequestMessage');
      const resetEmailInput = document.getElementById('resetPasswordEmail');
      const resetTargetEmail = document.getElementById('resetTargetEmail');
      const codeInput = document.getElementById('resetPasswordCode');
      const newPasswordInput = document.getElementById('resetNewPassword');
      const confirmPasswordInput = document.getElementById('resetConfirmPassword');
      const resetButton = document.getElementById('resetPasswordButton');
      const resetMessage = document.getElementById('resetPasswordMessage');
      const resendButton = document.getElementById('resendPasswordResetCodeButton');
      if (!requestForm || !resetForm) return;

      const showMessage = function (element, message, isError) {
        element.textContent = message;
        element.style.color = isError ? '#b42318' : 'var(--muted)';
        element.hidden = false;
      };

      const sendResetCode = async function (email, isResend) {
        const button = isResend ? resendButton : requestButton;
        const originalText = button.textContent;
        button.disabled = true;
        button.textContent = 'Đang gửi mã...';
        try {
          const res = await window.LunihomeAPI.auth.forgotPassword(email);
          if (!res.success) {
            showMessage(isResend ? resetMessage : requestMessage, res.message || 'Không thể gửi mã xác nhận.', true);
            return;
          }
          resetEmailInput.value = email;
          resetTargetEmail.textContent = email;
          if (!isResend) {
            requestForm.hidden = true;
            resetForm.hidden = false;
            codeInput.focus();
          }
          showMessage(
            resetMessage,
            res.message || 'Nếu email thuộc tài khoản, mã xác nhận sẽ được gửi.',
            false
          );
        } catch (error) {
          console.error('Lỗi gửi yêu cầu khôi phục mật khẩu:', error);
          showMessage(
            isResend ? resetMessage : requestMessage,
            'Không gửi được yêu cầu. Vui lòng kiểm tra kết nối và thử lại.',
            true
          );
        } finally {
          button.disabled = false;
          button.textContent = originalText;
        }
      };

      requestForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const email = emailInput.value.trim();
        if (!email) {
          showMessage(requestMessage, 'Vui lòng nhập email.', true);
          return;
        }
        await sendResetCode(email, false);
      });

      resendButton.addEventListener('click', async function () {
        await sendResetCode(resetEmailInput.value, true);
      });

      resetForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const email = resetEmailInput.value;
        const code = codeInput.value.trim();
        const newPassword = newPasswordInput.value;
        if (newPassword !== confirmPasswordInput.value) {
          showMessage(resetMessage, 'Mật khẩu nhập lại không khớp.', true);
          return;
        }
        resetButton.disabled = true;
        try {
          const res = await window.LunihomeAPI.auth.resetPassword(email, code, newPassword);
          if (!res.success) {
            showMessage(resetMessage, res.message || 'Không thể đặt lại mật khẩu.', true);
            return;
          }
          alert(res.message || 'Đặt lại mật khẩu thành công.');
          window.location.href = 'dang-nhap.html';
        } catch (error) {
          console.error('Lỗi đặt lại mật khẩu:', error);
          showMessage(resetMessage, 'Không thể kết nối máy chủ. Vui lòng thử lại sau.', true);
        } finally {
          resetButton.disabled = false;
        }
      });
    }

    if (page === 'xac-thuc-email.html') {
      const message = document.getElementById('emailVerificationMessage');
      const verificationForm = document.getElementById('verificationCodeForm');
      const resendButton = document.getElementById('resendVerificationButton');
      const emailInput = document.getElementById('verificationEmail');
      const codeInput = document.getElementById('verificationCode');
      const loginLink = document.getElementById('verificationLoginLink');
      const params = new URLSearchParams(window.location.search);
      const token = params.get('token');
      const email = params.get('email') || '';

      if (emailInput) emailInput.value = email;

      if (token) {
        (async function () {
          if (message) message.textContent = 'Đang xác thực email...';
          if (verificationForm) verificationForm.hidden = true;
          if (resendButton) resendButton.hidden = true;
          try {
            const result = await window.LunihomeAPI.auth.verifyEmail(token);
            if (message) message.textContent = result.message || 'Không thể xác thực email.';
            if (result.success) {
              if (loginLink) loginLink.hidden = false;
            } else {
              if (verificationForm) verificationForm.hidden = false;
              if (resendButton) resendButton.hidden = false;
            }
          } catch (error) {
            console.error('Lỗi xác thực email:', error);
            if (message) message.textContent = 'Không thể kết nối máy chủ để xác thực email.';
            if (verificationForm) verificationForm.hidden = false;
            if (resendButton) resendButton.hidden = false;
          }
        })();
      } else if (message) {
        message.textContent = email
          ? `Mã xác thực đã được gửi đến ${email}. Kiểm tra hộp thư đến và thư rác.`
          : 'Nhập email và mã 6 chữ số đã nhận để kích hoạt tài khoản.';
      }

      if (verificationForm) {
        verificationForm.addEventListener('submit', async function (event) {
          event.preventDefault();
          const submitButton = verificationForm.querySelector('button[type="submit"]');
          if (submitButton) submitButton.disabled = true;
          try {
            const result = await window.LunihomeAPI.auth.verifyEmail({
              email: emailInput ? emailInput.value.trim() : '',
              code: codeInput ? codeInput.value.trim() : ''
            });
            if (message) message.textContent = result.message || 'Không thể xác thực email.';
            if (result.success) {
              verificationForm.hidden = true;
              if (resendButton) resendButton.hidden = true;
              if (loginLink) loginLink.hidden = false;
            }
          } catch (error) {
            console.error('Lỗi xác thực email:', error);
            if (message) message.textContent = 'Không thể kết nối máy chủ để xác thực email.';
          } finally {
            if (submitButton) submitButton.disabled = false;
          }
        });
      }

      if (resendButton) {
        resendButton.addEventListener('click', async function () {
          const submittedEmail = emailInput ? emailInput.value.trim() : '';
          if (!submittedEmail) {
            if (message) message.textContent = 'Vui lòng nhập email trước khi yêu cầu mã mới.';
            return;
          }

          resendButton.disabled = true;
          try {
            const result = await window.LunihomeAPI.auth.resendVerification(submittedEmail);
            if (message) message.textContent = result.message || 'Không thể gửi lại mã xác thực.';
          } catch (error) {
            console.error('Lỗi gửi lại mã xác thực:', error);
            if (message) message.textContent = 'Không thể kết nối máy chủ để gửi lại mã.';
          } finally {
            resendButton.disabled = false;
          }
        });
      }
    }

    if (page === 'doi-pass.html') {
      const form = document.querySelector('.auth-card form');
      if (!form) return;
      const emailInput = form.querySelector('input[type="email"]');
      const user = window.LunihomeAPI.auth.getUser();
      if (emailInput && user) emailInput.value = user.email || '';
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const currentPassword = form.querySelectorAll('input[type="password"]')[0]?.value || '';
        const newPassword = form.querySelectorAll('input[type="password"]')[1]?.value || '';
        const confirm = form.querySelectorAll('input[type="password"]')[2]?.value || '';

        if (!currentPassword || !newPassword || !confirm) {
          alert('Vui lòng điền đủ thông tin.');
          return;
        }
        if (newPassword !== confirm) {
          alert('Mật khẩu mới không khớp.');
          return;
        }
        if (!window.LunihomeAPI.auth.isLoggedIn()) {
          alert('Bạn cần đăng nhập để đổi mật khẩu.');
          window.location.href = 'dang-nhap.html';
          return;
        }
        try {
          const res = await window.LunihomeAPI.auth.changePassword(currentPassword, newPassword);
          if (!res.success) {
            alert(res.message || 'Không thể đổi mật khẩu.');
            return;
          }
          window.LunihomeAPI.cart.reset();
          window.LunihomeAPI.auth.clearSession();
          alert(`${res.message || 'Đổi mật khẩu thành công.'} Vui lòng đăng nhập lại.`);
          window.location.href = 'dang-nhap.html';
        } catch (error) {
          console.error('Lỗi đổi mật khẩu:', error);
          alert(error.message || 'Không thể kết nối máy chủ để đổi mật khẩu.');
        }
      });
    }

    if (page === 'cap-nhat-tai-khoan.html') {
      const form = document.querySelector('.auth-card form');
      if (!form) return;
      if (!window.LunihomeAPI.auth.isLoggedIn()) {
        window.location.href = 'dang-nhap.html?redirect=cap-nhat-tai-khoan.html';
        return;
      }

      const user = window.LunihomeAPI.auth.getUser() || {};
      form.querySelector('[name="name"]').value = user.name || '';
      form.querySelector('[name="phone"]').value = user.phone || '';
      form.querySelector('[name="address"]').value = user.address || '';
      const emailInput = form.querySelector('[name="email"]');
      if (emailInput) emailInput.value = user.email || '';

      form.addEventListener('submit', async function (event) {
        event.preventDefault();
        const nameInput = form.querySelector('[name="name"]');
        const phoneInput = form.querySelector('[name="phone"]');
        const addressInput = form.querySelector('[name="address"]');
        const name = nameInput.value.trim();
        if (!name) {
          alert('Vui lòng nhập họ tên.');
          nameInput.focus();
          return;
        }
        const button = form.querySelector('[type="submit"]');
        if (button) button.disabled = true;
        try {
          const response = await window.LunihomeAPI.auth.updateProfile({
            name,
            phone: phoneInput.value.trim(),
            address: addressInput.value.trim()
          });
          if (!response.success || !response.user) {
            throw new Error(response.message || 'Không thể cập nhật thông tin tài khoản.');
          }
          window.LunihomeAPI.auth.setSession(window.LunihomeAPI.auth.getToken(), response.user);
          updateHeaderUser();
          alert(response.message || 'Cập nhật thông tin thành công.');
        } catch (error) {
          console.error('Lỗi cập nhật thông tin tài khoản:', error);
          alert(error.message || 'Không thể kết nối máy chủ để cập nhật tài khoản.');
        } finally {
          if (button) button.disabled = false;
        }
      });

      // Khởi tạo Sổ địa chỉ giao hàng trên trang Cập nhật tài khoản
      if (window.LunihomeAPI && window.LunihomeAPI.addresses) {
        const listEl = document.getElementById('accountAddressList');
        const toggleBtn = document.getElementById('toggleAccountNewAddrBtn');
        const boxEl = document.getElementById('accountNewAddrBox');
        const cancelBtn = document.getElementById('cancelAccountAddrBtn');
        const saveBtn = document.getElementById('saveAccountAddrBtn');
        const editIdEl = document.getElementById('accAddrEditId');
        const titleEl = document.getElementById('accAddrFormTitle');
        const nameEl = document.getElementById('accAddrName');
        const phoneEl = document.getElementById('accAddrPhone');
        const lineEl = document.getElementById('accAddrLine');
        const defEl = document.getElementById('accAddrDefault');
        const pillsWrap = document.getElementById('accAddrLabelPills');
        let accLabel = 'Nhà riêng';
        let cachedAddresses = [];

        if (pillsWrap) {
          pillsWrap.querySelectorAll('.addr-label-pill').forEach(function (btn) {
            btn.addEventListener('click', function () {
              pillsWrap.querySelectorAll('.addr-label-pill').forEach(function (b) { b.classList.remove('is-active'); });
              btn.classList.add('is-active');
              accLabel = btn.dataset.label || 'Nhà riêng';
            });
          });
        }

        const setPillLabel = function (lbl) {
          accLabel = lbl || 'Nhà riêng';
          if (!pillsWrap) return;
          pillsWrap.querySelectorAll('.addr-label-pill').forEach(function (b) {
            b.classList.toggle('is-active', (b.dataset.label || '') === accLabel);
          });
        };

        const openForm = function (addr) {
          if (!boxEl) return;
          boxEl.style.display = 'block';
          if (addr) {
            if (editIdEl) editIdEl.value = String(addr.id);
            if (titleEl) titleEl.textContent = 'Chỉnh sửa địa chỉ giao hàng';
            if (nameEl) nameEl.value = addr.recipient_name || '';
            if (phoneEl) phoneEl.value = addr.phone || '';
            if (lineEl) lineEl.value = addr.address_line || '';
            if (defEl) defEl.checked = Number(addr.is_default) === 1;
            setPillLabel(addr.label || 'Nhà riêng');
          } else {
            if (editIdEl) editIdEl.value = '';
            if (titleEl) titleEl.textContent = 'Thêm địa chỉ giao hàng mới';
            if (nameEl) nameEl.value = user.name || '';
            if (phoneEl) phoneEl.value = user.phone || '';
            if (lineEl) lineEl.value = '';
            if (defEl) defEl.checked = cachedAddresses.length === 0;
            setPillLabel('Nhà riêng');
          }
        };

        const loadAccountAddresses = async function () {
          if (!listEl) return;
          try {
            const res = await window.LunihomeAPI.addresses.getAll();
            cachedAddresses = res && res.success && Array.isArray(res.data) ? res.data : [];
            if (!cachedAddresses.length) {
              listEl.innerHTML = '<div class="addr-empty-note">Bạn chưa lưu địa chỉ giao hàng nào. Bấm "+ Thêm địa chỉ" để tạo mới.</div>';
              return;
            }
            listEl.innerHTML = cachedAddresses.map(function (a) {
              const isDef = Number(a.is_default) === 1;
              return `
                <div class="addr-manage-item" data-addr-id="${a.id}">
                  <div class="addr-manage-main">
                    <div class="addr-manage-top">
                      <strong>${escapeHtml(a.recipient_name)}</strong>
                      <span class="addr-sep">|</span>
                      <span>${escapeHtml(a.phone)}</span>
                      <span class="addr-tag">${escapeHtml(a.label || 'Nhà riêng')}</span>
                      ${isDef ? '<span class="addr-tag-default">Mặc định</span>' : ''}
                    </div>
                    <div class="addr-manage-line">${escapeHtml(a.address_line)}</div>
                  </div>
                  <div class="addr-manage-actions">
                    ${!isDef ? `<button type="button" class="addr-link-btn" data-addr-default="${a.id}">Đặt mặc định</button>` : ''}
                    <button type="button" class="addr-link-btn" data-addr-edit="${a.id}">Sửa</button>
                    <button type="button" class="addr-link-btn is-danger" data-addr-del="${a.id}">Xóa</button>
                  </div>
                </div>
              `;
            }).join('');

            listEl.querySelectorAll('[data-addr-default]').forEach(function (b) {
              b.addEventListener('click', async function () {
                await window.LunihomeAPI.addresses.setDefault(Number(b.dataset.addrDefault));
                await loadAccountAddresses();
              });
            });
            listEl.querySelectorAll('[data-addr-edit]').forEach(function (b) {
              b.addEventListener('click', function () {
                const target = cachedAddresses.find(function (x) { return String(x.id) === String(b.dataset.addrEdit); });
                if (target) openForm(target);
              });
            });
            listEl.querySelectorAll('[data-addr-del]').forEach(function (b) {
              b.addEventListener('click', async function () {
                if (!confirm('Bạn có chắc muốn xóa địa chỉ này?')) return;
                await window.LunihomeAPI.addresses.remove(Number(b.dataset.addrDel));
                await loadAccountAddresses();
              });
            });
          } catch (err) {
            listEl.innerHTML = '<div class="addr-empty-note">Không thể tải sổ địa chỉ lúc này.</div>';
          }
        };

        if (toggleBtn) toggleBtn.addEventListener('click', function () { openForm(null); });
        if (cancelBtn && boxEl) cancelBtn.addEventListener('click', function () { boxEl.style.display = 'none'; });
        if (saveBtn) {
          saveBtn.addEventListener('click', async function () {
            const payload = {
              recipient_name: nameEl ? nameEl.value.trim() : '',
              phone: phoneEl ? phoneEl.value.trim() : '',
              address_line: lineEl ? lineEl.value.trim() : '',
              label: accLabel,
              is_default: defEl ? defEl.checked : false
            };
            if (!payload.recipient_name || !payload.phone || !payload.address_line) {
              alert('Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ.');
              return;
            }
            saveBtn.disabled = true;
            try {
              const editId = editIdEl ? editIdEl.value.trim() : '';
              const res = editId
                ? await window.LunihomeAPI.addresses.update(Number(editId), payload)
                : await window.LunihomeAPI.addresses.create(payload);
              if (!res || !res.success) {
                alert((res && res.message) || 'Không thể lưu địa chỉ.');
              } else {
                if (boxEl) boxEl.style.display = 'none';
                await loadAccountAddresses();
              }
            } finally {
              saveBtn.disabled = false;
            }
          });
        }

        loadAccountAddresses();
      }
    }
  };

  const renderCheckoutPage = async function () {
    try {
      await window.LunihomeAPI.cart.load();
    } catch (error) {
      console.error('Lỗi tải giỏ hàng khi thanh toán:', error);
      alert(error.message || 'Không thể tải giỏ hàng.');
      window.location.href = 'gio-hang.html';
      return;
    }
    const allCartItems = getCartItems();
    const savedSelectedIds = getSelectedCartIds();
    const items = savedSelectedIds !== null
      ? allCartItems.filter(function (it) { return savedSelectedIds.includes(String(it.cartItemId)); })
      : allCartItems;
    if (!items.length) {
      alert('Vui lòng chọn ít nhất 1 sản phẩm trong giỏ hàng để thanh toán.');
      window.location.href = 'gio-hang.html';
      return;
    }
    const purchasedCartIds = items.map(function (it) { return it.cartItemId; }).filter(Boolean);

    const user = (() => {
      try {
        return JSON.parse(localStorage.getItem('lunihome_user') || 'null');
      } catch (error) {
        return null;
      }
    })();

    const customerNameInput = document.getElementById('customerName');
    const customerPhoneInput = document.getElementById('customerPhone');
    const shippingAddressInput = document.getElementById('shippingAddress');

    if (customerNameInput && user && user.name) customerNameInput.value = user.name;
    if (customerPhoneInput && user && user.phone) customerPhoneInput.value = user.phone;
    if (shippingAddressInput && user && user.address) shippingAddressInput.value = user.address;

    // Nạp Sổ địa chỉ giao hàng nhiều địa chỉ (giống TikTok Shop)
    if (window.LunihomeAPI && window.LunihomeAPI.auth.isLoggedIn() && window.LunihomeAPI.addresses) {
      const addrBook = document.getElementById('checkoutAddressBook');
      const addrListEl = document.getElementById('checkoutAddressList');
      const toggleNewBtn = document.getElementById('toggleNewCheckoutAddressBtn');
      const newBox = document.getElementById('newCheckoutAddressBox');
      const cancelNewBtn = document.getElementById('cancelNewCheckoutAddressBtn');
      const saveNewBtn = document.getElementById('saveNewCheckoutAddressBtn');
      const newNameEl = document.getElementById('newAddrName');
      const newPhoneEl = document.getElementById('newAddrPhone');
      const newLineEl = document.getElementById('newAddrLine');
      const newDefEl = document.getElementById('newAddrDefault');
      const newPillsWrap = document.getElementById('newAddrLabelPills');
      let newLabel = 'Nhà riêng';
      let savedAddresses = [];
      let selectedAddrId = null;

      const applyAddressToInputs = function (addr) {
        if (!addr) return;
        selectedAddrId = addr.id;
        if (customerNameInput) customerNameInput.value = addr.recipient_name || '';
        if (customerPhoneInput) customerPhoneInput.value = addr.phone || '';
        if (shippingAddressInput) shippingAddressInput.value = addr.address_line || '';
      };

      const renderCheckoutAddressList = function () {
        if (!addrBook || !addrListEl) return;
        addrBook.style.display = 'block';
        if (toggleNewBtn) toggleNewBtn.style.display = 'inline-block';

        if (!savedAddresses.length) {
          addrListEl.innerHTML = '<div class="addr-empty-note">Chưa có địa chỉ nào được lưu. Bạn có thể nhập trực tiếp bên dưới hoặc bấm "+ Thêm địa chỉ mới" để lưu dùng nhiều lần.</div>';
          return;
        }

        addrListEl.innerHTML = savedAddresses.map(function (a) {
          const isSelected = String(a.id) === String(selectedAddrId);
          const isDef = Number(a.is_default) === 1;
          return `
            <button type="button" class="checkout-addr-card ${isSelected ? 'is-selected' : ''}" data-select-addr="${a.id}">
              <span class="payment-radio-dot"></span>
              <span class="checkout-addr-body">
                <span class="checkout-addr-top">
                  <strong>${escapeHtml(a.recipient_name)}</strong>
                  <span class="addr-sep">|</span>
                  <span>${escapeHtml(a.phone)}</span>
                  <span class="addr-tag">${escapeHtml(a.label || 'Nhà riêng')}</span>
                  ${isDef ? '<span class="addr-tag-default">Mặc định</span>' : ''}
                </span>
                <span class="checkout-addr-line">${escapeHtml(a.address_line)}</span>
              </span>
            </button>
          `;
        }).join('');

        addrListEl.querySelectorAll('[data-select-addr]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const target = savedAddresses.find(function (x) { return String(x.id) === String(btn.dataset.selectAddr); });
            if (target) {
              applyAddressToInputs(target);
              renderCheckoutAddressList();
            }
          });
        });
      };

      if (newPillsWrap) {
        newPillsWrap.querySelectorAll('.addr-label-pill').forEach(function (btn) {
          btn.addEventListener('click', function () {
            newPillsWrap.querySelectorAll('.addr-label-pill').forEach(function (b) { b.classList.remove('is-active'); });
            btn.classList.add('is-active');
            newLabel = btn.dataset.label || 'Nhà riêng';
          });
        });
      }

      if (toggleNewBtn && newBox) {
        toggleNewBtn.addEventListener('click', function () {
          const isOpen = newBox.style.display === 'block';
          newBox.style.display = isOpen ? 'none' : 'block';
          if (!isOpen) {
            if (newNameEl && !newNameEl.value && user && user.name) newNameEl.value = user.name;
            if (newPhoneEl && !newPhoneEl.value && user && user.phone) newPhoneEl.value = user.phone;
            if (newLineEl) newLineEl.focus();
          }
        });
      }

      if (cancelNewBtn && newBox) {
        cancelNewBtn.addEventListener('click', function () {
          newBox.style.display = 'none';
        });
      }

      if (saveNewBtn) {
        saveNewBtn.addEventListener('click', async function () {
          const payload = {
            recipient_name: newNameEl ? newNameEl.value.trim() : '',
            phone: newPhoneEl ? newPhoneEl.value.trim() : '',
            address_line: newLineEl ? newLineEl.value.trim() : '',
            label: newLabel,
            is_default: newDefEl ? newDefEl.checked : false
          };
          if (!payload.recipient_name || !payload.phone || !payload.address_line) {
            alert('Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ mới.');
            return;
          }
          saveNewBtn.disabled = true;
          try {
            const res = await window.LunihomeAPI.addresses.create(payload);
            if (!res || !res.success || !res.data) {
              alert((res && res.message) || 'Không thể lưu địa chỉ mới.');
              return;
            }
            const listRes = await window.LunihomeAPI.addresses.getAll();
            savedAddresses = listRes && listRes.success && Array.isArray(listRes.data) ? listRes.data : [res.data];
            applyAddressToInputs(res.data);
            renderCheckoutAddressList();
            if (newLineEl) newLineEl.value = '';
            if (newDefEl) newDefEl.checked = false;
            if (newBox) newBox.style.display = 'none';
          } catch (err) {
            alert('Lỗi kết nối khi lưu địa chỉ mới.');
          } finally {
            saveNewBtn.disabled = false;
          }
        });
      }

      try {
        const addrRes = await window.LunihomeAPI.addresses.getAll();
        if (addrRes && addrRes.success && Array.isArray(addrRes.data)) {
          savedAddresses = addrRes.data;
          if (savedAddresses.length > 0) {
            const defaultAddr = savedAddresses.find(function (a) { return Number(a.is_default) === 1; }) || savedAddresses[0];
            applyAddressToInputs(defaultAddr);
          }
          renderCheckoutAddressList();
        }
      } catch (err) {
        console.warn('Không thể tải sổ địa chỉ:', err);
      }
    }

    const storedCoupon = getStoredCoupon();
    let selectedCoupon = null;
    if (storedCoupon && storedCoupon.code) {
      try {
        const couponResponse = await window.LunihomeAPI.coupons.apply(
          storedCoupon.code,
          getCartSummary(items, null).subtotal
        );
        if (couponResponse && couponResponse.success) {
          const coupon = couponResponse.coupon || {};
          selectedCoupon = {
            code: String(coupon.code || storedCoupon.code).toUpperCase(),
            discount_amount: Number(coupon.discount_amount) || 0
          };
          setStoredCoupon(selectedCoupon);
        } else {
          setStoredCoupon(null);
          alert(couponResponse && couponResponse.message ? couponResponse.message : 'Mã giảm giá không còn áp dụng được.');
        }
      } catch (error) {
        setStoredCoupon(null);
        console.error('Không thể xác thực lại mã giảm giá:', error);
        alert('Không thể xác thực mã giảm giá. Vui lòng nhập lại tại bước thanh toán.');
      }
    }
    const couponInput = document.getElementById('couponCode');
    if (couponInput && selectedCoupon) couponInput.value = selectedCoupon.code || '';

    const summary = getCartSummary(items, selectedCoupon);
    const checkoutItemsList = document.getElementById('checkoutItemsList');
    if (checkoutItemsList) {
      checkoutItemsList.innerHTML = items.map(function (item) {
        const qty = Number(item.quantity) || 1;
        const lineTotal = (Number(item.price) || 0) * qty;
        const thumb = item.image || 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=400&q=80';
        const variantText = [item.variantSize, item.variantColor].filter(Boolean).join(' / ') || item.variant || '';
        return `
          <div class="checkout-item-row">
            <div class="checkout-item-thumb">
              <img src="${escapeHtml(thumb)}" alt="${escapeHtml(item.name || 'Sản phẩm')}">
              <span class="checkout-item-qty">${qty}</span>
            </div>
            <div class="checkout-item-info">
              <div class="checkout-item-name">${escapeHtml(item.name || 'Sản phẩm')}</div>
              ${variantText ? `<div class="checkout-item-variant">${escapeHtml(variantText)}</div>` : ''}
            </div>
            <div class="checkout-item-price">${formatCurrency(lineTotal)}</div>
          </div>
        `;
      }).join('');
    }

    const checkoutSubtotal = document.getElementById('checkoutSubtotal');
    const checkoutShipping = document.getElementById('checkoutShipping');
    const checkoutDiscount = document.getElementById('checkoutDiscount');
    const checkoutDiscountRow = document.getElementById('checkoutDiscountRow');
    const checkoutCouponBadge = document.getElementById('checkoutCouponBadge');
    const checkoutTotal = document.getElementById('checkoutTotal');

    const updateCheckoutTotalsDOM = function (s, couponObj) {
      if (checkoutSubtotal) checkoutSubtotal.textContent = formatCurrency(s.subtotal);
      if (checkoutShipping) checkoutShipping.textContent = s.shippingFee > 0 ? formatCurrency(s.shippingFee) : 'Miễn phí';
      if (checkoutDiscount) checkoutDiscount.textContent = `-${formatCurrency(s.discountAmount)}`;
      if (checkoutDiscountRow) checkoutDiscountRow.style.display = s.discountAmount > 0 ? 'flex' : 'none';
      if (checkoutCouponBadge) checkoutCouponBadge.textContent = couponObj && couponObj.code ? couponObj.code : '';
      if (checkoutTotal) checkoutTotal.textContent = formatCurrency(s.total);
    };

    updateCheckoutTotalsDOM(summary, selectedCoupon);

    document.querySelectorAll('#paymentMethodOptions .chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('#paymentMethodOptions .chip').forEach(function (item) {
          item.classList.remove('active');
        });
        chip.classList.add('active');
      });
    });

    const checkoutQuery = new URLSearchParams(window.location.search);
    if (checkoutQuery.get('payment') === 'cancelled') {
      const cancelledSessionId = checkoutQuery.get('session_id');
      if (cancelledSessionId) {
        try {
          await window.LunihomeAPI.orders.getStripeCheckoutStatus(cancelledSessionId);
        } catch (error) {
          console.error('Không thể xác nhận hủy thanh toán Stripe:', error);
        }
      }
      alert('Bạn đã hủy thanh toán. Đơn chưa thanh toán đã được hủy và giỏ hàng vẫn được giữ lại.');
    }

    const applyCouponBtn = document.getElementById('applyCouponBtn');
    const refreshCheckoutSummary = function (couponObj) {
      const refreshedSummary = getCartSummary(items, couponObj);
      updateCheckoutTotalsDOM(refreshedSummary, couponObj);
    };

    if (applyCouponBtn) {
      applyCouponBtn.addEventListener('click', async function () {
        const code = couponInput ? couponInput.value : '';
        const result = await applyCoupon(code, summary.subtotal);
        if (result) {
          refreshCheckoutSummary(result);
        }
      });
    }

    // Tải danh sách voucher có thể bấm chọn trực tiếp
    let voucherListEl = document.getElementById('availableCouponsBox') || document.getElementById('availableVouchersList');
    if (!voucherListEl && couponInput) {
      const couponBox = couponInput.closest('.coupon-box');
      if (couponBox && couponBox.parentNode) {
        voucherListEl = document.createElement('div');
        voucherListEl.id = 'availableCouponsBox';
        voucherListEl.style.cssText = 'margin-top:10px;display:flex;flex-wrap:wrap;gap:8px;';
        couponBox.parentNode.insertBefore(voucherListEl, couponBox.nextSibling);
      }
    }
    if (voucherListEl) {
      fetch(`${apiBaseUrl}/coupons/available`, { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res || !res.success || !Array.isArray(res.data) || res.data.length === 0) {
            voucherListEl.innerHTML = '<span style="font-size:12px;color:#8a7d72;">Hiện chưa có mã giảm giá nào khả dụng.</span>';
            return;
          }
          const activeCode = (getStoredCoupon() && getStoredCoupon().code) || '';
          voucherListEl.innerHTML = res.data.map(function (c) {
            const minOrder = Number(c.min_order_amount) || 0;
            const eligible = summary.subtotal >= minOrder;
            const isSelected = activeCode && activeCode.toUpperCase() === String(c.code || '').toUpperCase();
            const discountText = c.discount_type === 'percent'
              ? `Giảm ${Number(c.discount_value)}%`
              : `Giảm ${formatCurrency(c.discount_value)}`;
            const minText = minOrder > 0 ? `Đơn từ ${formatCurrency(minOrder)}` : 'Mọi đơn hàng';
            return `
              <button
                type="button"
                class="voucher-card-btn"
                data-voucher-code="${escapeHtml(c.code)}"
                style="
                  display:flex;align-items:center;justify-content:space-between;gap:10px;
                  padding:9px 12px;border-radius:12px;text-align:left;cursor:${eligible ? 'pointer' : 'not-allowed'};
                  border:1.5px solid ${isSelected ? '#b58636' : (eligible ? '#e6d5bc' : '#eee6dc')};
                  background:${isSelected ? '#fdf6e7' : (eligible ? '#fffdfa' : '#f8f5f0')};
                  opacity:${eligible ? '1' : '0.6'};transition:all .15s;min-width:210px;flex:1 1 210px;
                "
                ${eligible ? '' : 'disabled title="Chưa đạt giá trị đơn tối thiểu"'}
              >
                <div>
                  <div style="font-weight:800;font-size:13px;color:#b58636;letter-spacing:.3px;">
                    <i class="fa-solid fa-ticket" style="margin-right:5px;"></i>${escapeHtml(c.code)}
                  </div>
                  <div style="font-size:12px;font-weight:600;color:#2b251f;margin-top:2px;">${discountText}</div>
                  <div style="font-size:11px;color:#72675f;">${minText}</div>
                </div>
                <span style="font-size:11px;font-weight:700;padding:4px 8px;border-radius:8px;background:${isSelected ? '#b58636' : '#f4e8d4'};color:${isSelected ? '#fff' : '#8a6220'};white-space:nowrap;">
                  ${isSelected ? 'Đang dùng' : (eligible ? 'Chọn' : 'Chưa đủ')}
                </span>
              </button>
            `;
          }).join('');

          voucherListEl.querySelectorAll('.voucher-card-btn:not([disabled])').forEach(function (btn) {
            btn.addEventListener('click', async function () {
              const code = btn.getAttribute('data-voucher-code') || '';
              if (couponInput) couponInput.value = code;
              const result = await applyCoupon(code, summary.subtotal);
              if (result) {
                refreshCheckoutSummary(result);
                voucherListEl.querySelectorAll('.voucher-card-btn').forEach(function (b) {
                  const matched = (b.getAttribute('data-voucher-code') || '').toUpperCase() === code.toUpperCase();
                  b.style.borderColor = matched ? '#b58636' : '#e6d5bc';
                  b.style.background = matched ? '#fdf6e7' : '#fffdfa';
                  const tag = b.querySelector('span');
                  if (tag && !b.disabled) {
                    tag.textContent = matched ? 'Đang dùng' : 'Chọn';
                    tag.style.background = matched ? '#b58636' : '#f4e8d4';
                    tag.style.color = matched ? '#fff' : '#8a6220';
                  }
                });
              }
            });
          });
        })
        .catch(function () {
          voucherListEl.innerHTML = '';
        });
    }

    const checkoutForm = document.getElementById('checkoutForm');
    if (checkoutForm) {
      let isSubmittingOrder = false;
      checkoutForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (isSubmittingOrder) return;

        const name = document.getElementById('customerName')?.value.trim();
        const rawPhone = document.getElementById('customerPhone')?.value.trim() || '';
        const phone = rawPhone.replace(/[\s.\-]/g, '');
        const shippingAddress = document.getElementById('shippingAddress')?.value.trim();
        const note = document.getElementById('note')?.value.trim() || '';
        const selectedPayment = document.querySelector('#paymentMethodOptions .chip.active')?.dataset.paymentMethod || 'COD';

        if (!name || !phone || !shippingAddress) {
          alert('Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ nhận hàng.');
          return;
        }
        if (!/^0\d{9,10}$/.test(phone)) {
          alert('Số điện thoại không hợp lệ. Vui lòng nhập 10 số bắt đầu bằng số 0.');
          document.getElementById('customerPhone')?.focus();
          return;
        }

        const submitBtn = checkoutForm.querySelector('button[type="submit"]');
        const originalBtnText = submitBtn ? submitBtn.innerHTML : 'Đặt hàng';
        isSubmittingOrder = true;
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Đang xử lý đơn hàng...';
        }

        const orderPayload = {
          customerName: name,
          customerEmail: user && user.email ? user.email : '',
          customerPhone: phone,
          shippingAddress: shippingAddress,
          paymentMethod: selectedPayment,
          note: note,
          couponCode: (getStoredCoupon() && getStoredCoupon().code) || '',
          items: items.map(function (item) {
            return {
              productId: item.id || null,
              productName: item.name,
              productImage: item.image,
              price: Number(item.price) || 0,
              quantity: Number(item.quantity) || 1,
              variantSize: item.variantSize || 'Tiêu chuẩn',
              variantColor: item.variantColor || 'Mặc định'
            };
          })
        };

        try {
          const response = selectedPayment === 'Stripe'
            ? await window.LunihomeAPI.orders.createStripeCheckout(orderPayload)
            : await window.LunihomeAPI.orders.create(orderPayload);
          if (!response || !response.success) {
            alert(response && response.message ? response.message : 'Đặt hàng thất bại.');
            isSubmittingOrder = false;
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.innerHTML = originalBtnText;
            }
            return;
          }

          if (selectedPayment === 'Stripe') {
            if (!response.checkoutUrl) {
              alert('Không nhận được liên kết thanh toán. Vui lòng thử lại.');
              isSubmittingOrder = false;
              if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnText;
              }
              return;
            }
            try {
              localStorage.setItem(PENDING_STRIPE_CART_KEY, JSON.stringify(purchasedCartIds));
            } catch (err) {}
            window.location.href = response.checkoutUrl;
            return;
          }

          localStorage.removeItem('lunihome_selected_coupon');
          await removePurchasedCartItems(purchasedCartIds);
          const order = response.order || {};
          const params = new URLSearchParams({
            code: order.orderCode || order.order_code || 'LUNI',
            total: String(order.totalAmount || order.total_amount || summary.total || 0),
            payment: order.paymentMethod || selectedPayment
          });
          window.location.href = 'cam-on.html?' + params.toString();
        } catch (err) {
          console.error('Lỗi gửi đơn hàng:', err);
          alert(err && err.message ? err.message : 'Không thể kết nối máy chủ để đặt hàng.');
          isSubmittingOrder = false;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnText;
          }
        }
      });
    }
  };

  const renderWishlistPage = async function () {
    const list = document.getElementById('wishlistItems');
    if (!list) return;
    if (!window.LunihomeAPI.auth.isLoggedIn()) {
      list.innerHTML = '<div class="empty-state">Vui lòng <a href="dang-nhap.html?redirect=yeu-thich.html">đăng nhập</a> để xem sản phẩm yêu thích.</div>';
      return;
    }

    if (!list.dataset.removeBound) {
      list.dataset.removeBound = 'true';
      list.addEventListener('click', async function (event) {
        const button = event.target.closest('.wishlist-remove-btn');
        if (!button) return;
        button.disabled = true;
        try {
          const result = await window.LunihomeAPI.wishlist.remove(button.dataset.productId);
          if (!result.success) throw new Error(result.message || 'Không thể xóa sản phẩm yêu thích.');
          await renderWishlistPage();
        } catch (error) {
          button.disabled = false;
          alert(error.message || 'Không thể xóa sản phẩm yêu thích.');
        }
      });
    }

    try {
      const response = await window.LunihomeAPI.wishlist.getAll();
      if (!response.success || !Array.isArray(response.data)) {
        throw new Error(response.message || 'Không thể tải sản phẩm yêu thích.');
      }
      if (!response.data.length) {
        list.innerHTML = '<div class="empty-state">Bạn chưa có sản phẩm yêu thích nào.</div>';
        return;
      }

      list.innerHTML = response.data.map(function (item) {
        const name = escapeHtml(item.name);
        const image = escapeHtml(item.thumbnail || '');
        const brand = escapeHtml(item.brand_name || '');
        const price = Number(item.price) || 0;
        const stock = Number(item.stock) || 0;
        return `
          <div class="wishlist-item" style="margin-top:18px">
            <img src="${image}" alt="${name}">
            <div class="wishlist-content">
              <h3>${name}</h3>
              <p style="color:var(--muted)">${brand} • ${formatCurrency(price)}</p>
            </div>
            <div class="wishlist-actions">
              <button class="btn btn-primary add-to-cart-btn" data-id="${Number(item.id)}" data-name="${name}" data-price="${price}" data-stock="${stock}" data-image="${image}" type="button" ${stock <= 0 ? 'disabled' : ''}>Thêm giỏ</button>
              <button class="btn btn-secondary wishlist-remove-btn" data-product-id="${Number(item.id)}" type="button">Xóa</button>
            </div>
          </div>
        `;
      }).join('');
    } catch (error) {
      console.error('Lỗi tải trang yêu thích:', error);
      list.innerHTML = `<div class="empty-state">Không thể tải danh sách yêu thích: ${escapeHtml(error.message)}</div>`;
    }
  };

  const renderThankYouPage = async function () {
    const query = new URLSearchParams(window.location.search);
    const sessionId = query.get('session_id');
    const orderCode = query.get('code') || 'LUNI';
    const total = query.get('total') || '0';
    const payment = query.get('payment') || 'COD';

    const codeNode = document.getElementById('thankOrderCode');
    const totalNode = document.getElementById('thankOrderTotal');
    const paymentNode = document.getElementById('thankOrderPayment');
    const messageNode = document.querySelector('.auth-card > p');

    if (sessionId) {
      if (messageNode) messageNode.textContent = 'Đang xác nhận thanh toán với Stripe...';
      try {
        let result;
        for (let attempt = 0; attempt < 5; attempt += 1) {
          result = await window.LunihomeAPI.orders.getStripeCheckoutStatus(sessionId);
          if (!result.success || result.paymentStatus !== 'pending') break;
          await new Promise((resolve) => setTimeout(resolve, 1500));
        }

        if (!result || !result.success) {
          throw new Error(result && result.message ? result.message : 'Không thể xác nhận thanh toán.');
        }
        if (codeNode) codeNode.textContent = result.orderCode;
        if (totalNode) totalNode.textContent = formatCurrency(Number(result.totalAmount) || 0);
        if (paymentNode) paymentNode.textContent = 'Stripe';

        if (result.paymentStatus === 'paid') {
          if (messageNode) messageNode.textContent = 'Thanh toán thành công. Đơn hàng của bạn đã được tiếp nhận.';
          localStorage.removeItem('lunihome_selected_coupon');
          let stripePurchasedIds = [];
          try {
            const rawIds = localStorage.getItem(PENDING_STRIPE_CART_KEY);
            if (rawIds) stripePurchasedIds = JSON.parse(rawIds);
            localStorage.removeItem(PENDING_STRIPE_CART_KEY);
          } catch (e) {}
          await removePurchasedCartItems(stripePurchasedIds);
        } else if (result.paymentStatus === 'failed') {
          if (messageNode) messageNode.textContent = 'Thanh toán chưa thành công. Vui lòng liên hệ cửa hàng để được hỗ trợ.';
        } else if (messageNode) {
          messageNode.textContent = 'Thanh toán đang được xác nhận. Vui lòng kiểm tra lại lịch sử đơn hàng sau ít phút.';
        }
      } catch (error) {
        console.error('Lỗi xác nhận thanh toán Stripe:', error);
        if (messageNode) messageNode.textContent = error.message || 'Không thể xác nhận thanh toán.';
      }
      return;
    }

    if (codeNode) codeNode.textContent = orderCode;
    if (totalNode) totalNode.textContent = formatCurrency(Number(total || 0));
    if (paymentNode) paymentNode.textContent = payment;
  };

  const renderOrderHistoryPage = async function () {
    const list = document.getElementById('orderHistoryList');
    const tabsWrap = document.getElementById('orderStatusTabs');
    if (!list) return;
    bindOrderCancellation(list);

    if (!window.LunihomeAPI || !window.LunihomeAPI.auth.isLoggedIn()) {
      if (tabsWrap) tabsWrap.style.display = 'none';
      list.innerHTML = `
        <div class="cart-card">
          <div class="cart-empty-box">
            <div class="cart-empty-icon"><i class="fa-solid fa-receipt"></i></div>
            <h3>Bạn chưa đăng nhập</h3>
            <p>Vui lòng đăng nhập để xem lịch sử đơn hàng và theo dõi tiến trình giao hàng.</p>
            <a href="dang-nhap.html?redirect=lich-su-don-hang.html" class="btn btn-primary cart-empty-btn">Đăng nhập ngay</a>
          </div>
        </div>
      `;
      return;
    }

    try {
      const res = await window.LunihomeAPI.orders.getMyOrders();
      if (!res || !res.success || !Array.isArray(res.data)) {
        throw new Error(res && res.message ? res.message : 'Không thể tải lịch sử đơn hàng.');
      }
      const allOrders = res.data;
      if (!allOrders.length) {
        if (tabsWrap) tabsWrap.style.display = 'none';
        list.innerHTML = `
          <div class="cart-card">
            <div class="cart-empty-box">
              <div class="cart-empty-icon"><i class="fa-solid fa-box-open"></i></div>
              <h3>Bạn chưa có đơn hàng nào</h3>
              <p>Hãy khám phá các mẫu đèn trang trí tinh tế từ LuniHome và đặt đơn hàng đầu tiên nhé.</p>
              <a href="san-pham.html" class="btn btn-primary cart-empty-btn">Khám phá sản phẩm</a>
            </div>
          </div>
        `;
        return;
      }

      const statusMap = {
        pending: 'Chờ xác nhận',
        processing: 'Đang xử lý',
        shipping: 'Đang giao hàng',
        completed: 'Hoàn thành',
        cancelled: 'Đã hủy'
      };
      const statusClassMap = {
        pending: 'oh-status-pending',
        processing: 'oh-status-processing',
        shipping: 'oh-status-shipping',
        completed: 'oh-status-completed',
        cancelled: 'oh-status-cancelled'
      };

      const renderFilteredOrders = function (statusKey) {
        const filtered = statusKey === 'all'
          ? allOrders
          : allOrders.filter(function (o) { return o.order_status === statusKey; });

        if (!filtered.length) {
          list.innerHTML = `
            <div class="cart-card">
              <div class="cart-empty-box" style="padding:40px 20px;">
                <p style="margin:0;">Không có đơn hàng nào ở trạng thái này.</p>
              </div>
            </div>
          `;
          return;
        }

        list.innerHTML = filtered.map(function (order) {
          const items = Array.isArray(order.items) ? order.items : [];
          const stKey = order.order_status || 'pending';
          const stLabel = statusMap[stKey] || stKey;
          const stClass = statusClassMap[stKey] || 'oh-status-pending';
          const createdAt = order.created_at
            ? new Date(order.created_at).toLocaleString('vi-VN', {
                day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
              })
            : 'N/A';
          const paymentMethod = order.payment_method || 'COD';

          const itemsHtml = items.length
            ? items.map(function (item) {
                const thumb = item.product_image || 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=300&q=80';
                const variantText = [item.variant_size, item.variant_color].filter(Boolean).join(' / ');
                const qty = Number(item.quantity) || 1;
                const unitPrice = Number(item.price) || 0;
                const lineTotal = Number(item.total) || unitPrice * qty;
                return `
                  <div class="oh-item-row">
                    <img class="oh-item-thumb" src="${escapeHtml(thumb)}" alt="${escapeHtml(item.product_name || 'Sản phẩm')}">
                    <div class="oh-item-info">
                      <div class="oh-item-name">${escapeHtml(item.product_name || 'Sản phẩm')}</div>
                      ${variantText ? `<div class="oh-item-variant">Phân loại: ${escapeHtml(variantText)}</div>` : ''}
                      <div class="oh-item-unit">${formatCurrency(unitPrice)} × ${qty}</div>
                    </div>
                    <div class="oh-item-total">${formatCurrency(lineTotal)}</div>
                  </div>
                `;
              }).join('')
            : '<div class="oh-item-empty">Không có chi tiết sản phẩm</div>';

          const cancellationReason = stKey === 'cancelled' && order.ly_do_huy
            ? `<div class="oh-cancel-note"><i class="fa-solid fa-circle-info"></i> <strong>Lý do hủy:</strong> ${escapeHtml(order.ly_do_huy)}</div>`
            : '';

          return `
            <article class="oh-card">
              <div class="oh-card-head">
                <div class="oh-head-left">
                  <strong class="oh-order-code">#${escapeHtml(order.order_code || order.id)}</strong>
                  <span class="oh-dot">•</span>
                  <span class="oh-date">${escapeHtml(createdAt)}</span>
                  <span class="oh-dot">•</span>
                  <span class="oh-pay-tag">${escapeHtml(paymentMethod)}</span>
                </div>
                <span class="oh-status-badge ${stClass}">${escapeHtml(stLabel)}</span>
              </div>

              <div class="oh-items-body">
                ${itemsHtml}
              </div>

              ${cancellationReason}

              <div class="oh-card-foot">
                <div class="oh-recipient">
                  <span><i class="fa-regular fa-user"></i> ${escapeHtml(order.customer_name || 'Khách hàng')}</span>
                  ${order.customer_phone ? `<span>• ${escapeHtml(order.customer_phone)}</span>` : ''}
                </div>
                <div class="oh-foot-right">
                  <div class="oh-total-wrap">
                    <span>Tổng thanh toán:</span>
                    <strong>${formatCurrency(Number(order.total_amount) || 0)}</strong>
                  </div>
                  ${stKey === 'pending' ? `<button class="oh-cancel-btn" type="button" data-cancel-order="${escapeHtml(String(order.id))}">Hủy đơn</button>` : ''}
                </div>
              </div>
            </article>
          `;
        }).join('');
      };

      if (tabsWrap) {
        tabsWrap.style.display = 'flex';
        const counts = {
          all: allOrders.length,
          pending: allOrders.filter(function (o) { return o.order_status === 'pending'; }).length,
          processing: allOrders.filter(function (o) { return o.order_status === 'processing'; }).length,
          shipping: allOrders.filter(function (o) { return o.order_status === 'shipping'; }).length,
          completed: allOrders.filter(function (o) { return o.order_status === 'completed'; }).length,
          cancelled: allOrders.filter(function (o) { return o.order_status === 'cancelled'; }).length
        };
        tabsWrap.querySelectorAll('.order-tab').forEach(function (tab) {
          const st = tab.getAttribute('data-status') || 'all';
          const countEl = tab.querySelector('.order-tab-count');
          if (countEl) countEl.textContent = String(counts[st] || 0);
          tab.onclick = function () {
            tabsWrap.querySelectorAll('.order-tab').forEach(function (t) {
              t.classList.remove('is-active');
            });
            tab.classList.add('is-active');
            renderFilteredOrders(st);
          };
        });
      }

      const activeTab = tabsWrap ? tabsWrap.querySelector('.order-tab.is-active') : null;
      renderFilteredOrders(activeTab ? (activeTab.getAttribute('data-status') || 'all') : 'all');
    } catch (error) {
      console.error('Lỗi tải lịch sử đơn hàng:', error);
      list.innerHTML = `<div class="empty-state">Không thể tải lịch sử đơn hàng: ${escapeHtml(error.message || 'Vui lòng thử lại sau.')}</div>`;
    }
  };

  const bindOrderCancellation = function (list) {
    if (list.dataset.cancelHandlerBound) return;

    const dialog = document.getElementById('cancelOrderDialog');
    const form = document.getElementById('cancelOrderForm');
    const reasonSelect = document.getElementById('cancelOrderReason');
    const customReasonWrap = document.getElementById('customCancelReasonWrap');
    const customReasonInput = document.getElementById('customCancelReason');
    const errorMessage = document.getElementById('cancelOrderError');
    const submitButton = document.getElementById('confirmCancelOrder');
    const closeButton = document.getElementById('closeCancelOrder');
    if (!dialog || !form || !reasonSelect || !customReasonWrap || !customReasonInput || !errorMessage || !submitButton || !closeButton) {
      return;
    }

    list.dataset.cancelHandlerBound = 'true';
    let activeOrderId = '';

    const clearError = function () {
      errorMessage.textContent = '';
      errorMessage.hidden = true;
    };

    reasonSelect.addEventListener('change', function () {
      const needsCustomReason = reasonSelect.value === 'other';
      customReasonWrap.hidden = !needsCustomReason;
      customReasonInput.required = needsCustomReason;
      if (!needsCustomReason) customReasonInput.value = '';
    });

    list.addEventListener('click', function (event) {
      const button = event.target.closest('[data-cancel-order]');
      if (!button || !list.contains(button)) return;

      activeOrderId = button.dataset.cancelOrder;
      form.reset();
      customReasonWrap.hidden = true;
      customReasonInput.required = false;
      clearError();
      dialog.showModal();
    });

    closeButton.addEventListener('click', function () {
      dialog.close();
    });

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      const reason = reasonSelect.value === 'other'
        ? customReasonInput.value.trim()
        : reasonSelect.value;
      if (!reason) {
        errorMessage.textContent = 'Vui lòng chọn hoặc nhập lý do hủy đơn.';
        errorMessage.hidden = false;
        return;
      }

      clearError();
      submitButton.disabled = true;
      closeButton.disabled = true;
      try {
        const response = await window.LunihomeAPI.orders.cancel(activeOrderId, reason);
        if (!response || !response.success) {
          throw new Error(response && response.message ? response.message : 'Không thể hủy đơn hàng.');
        }
        dialog.close();
        await renderOrderHistoryPage();
      } catch (error) {
        errorMessage.textContent = error.message || 'Không thể hủy đơn hàng. Vui lòng thử lại.';
        errorMessage.hidden = false;
      } finally {
        submitButton.disabled = false;
        closeButton.disabled = false;
      }
    });
  };

  const initTopbarMarquee = function () {
    const topbar = document.querySelector('.topbar');
    if (!topbar || topbar.dataset.marqueeInit) return;
    topbar.dataset.marqueeInit = 'true';

    const itemsHtml = [
      '<span><i class="fa-solid fa-truck-fast"></i> Giao hàng toàn quốc — Miễn phí đơn từ 500.000đ</span>',
      '<span><i class="fa-solid fa-shield-heart"></i> Sản phẩm chính hãng 100% — Bảo hành 24 tháng</span>',
      '<span><i class="fa-solid fa-phone"></i> Hotline: 0901 234 567</span>',
      '<span><i class="fa-regular fa-clock"></i> Hỗ trợ tư vấn 08:00 - 21:00 mỗi ngày</span>'
    ].join('<span class="topbar-sep">•</span>');

    topbar.innerHTML = `
      <div class="topbar-marquee" aria-label="Thông báo Lunihome">
        <div class="topbar-track">
          <div class="topbar-group">${itemsHtml}<span class="topbar-sep">•</span></div>
          <div class="topbar-group" aria-hidden="true">${itemsHtml}<span class="topbar-sep">•</span></div>
        </div>
      </div>
    `;
  };

  document.addEventListener('DOMContentLoaded', function () {
    initTopbarMarquee();
    renderMainNavigation();
    renderFooterNavigation();
    bindHeaderDropdown();
    bindSearchForm();
    bindFavorites();
    bindThumbnailGallery();
    bindVariantButtons();
    bindQtyInputs();
    updateHeaderUser();

    if (pageName === 'gio-hang.html') {
      renderCartPage();
      window.addEventListener('lunihome:cart-updated', function () {
        renderCartPage();
      });
    }

    if (pageName === 'thanh-toan.html') {
      renderCheckoutPage();
    }

    if (pageName === 'cam-on.html') {
      renderThankYouPage();
    }

    if (pageName === 'lich-su-don-hang.html') {
      renderOrderHistoryPage();
    }

    if (pageName === 'yeu-thich.html') {
      renderWishlistPage();
    }

    if (window.LunihomeAPI && window.LunihomeAPI.cart && window.LunihomeAPI.auth.isLoggedIn()) {
      window.LunihomeAPI.cart.load().then(updateHeaderUser).catch(function (error) {
        console.error('Lỗi đồng bộ số lượng giỏ hàng:', error);
      });
    }

    if (pageName === 'dang-ky.html' || pageName === 'dang-nhap.html' || pageName === 'quen-mat-khau.html' || pageName === 'doi-pass.html' || pageName === 'xac-thuc-email.html' || pageName === 'cap-nhat-tai-khoan.html') {
      initAuthForms();
    }

    if (pageName === 'tim-kiem.html') {
      initProductListPage();
    }

    if (pageName === 'chi-tiet-san-pham.html') {
      initProductDetailPage();
    }

    if (document.querySelector('.coupon-chip')) {
      document.querySelectorAll('.coupon-chip').forEach(function (button) {
        button.addEventListener('click', function () {
          const couponInput = document.getElementById('couponCode');
          if (couponInput) couponInput.value = button.dataset.code || '';
        });
      });
    }
  });

  window.formatCurrency = formatCurrency;
  window.increaseQty = function (button) {
    const input = button.parentElement.querySelector('.qty-input');
    if (!input) return;
    const max = Number(input.dataset.max || input.dataset.stock || input.max || 99);
    const current = Number(input.value) || 1;
    if (current >= max) {
      alert('Số lượng đã đạt giới hạn tồn kho!');
      return;
    }
    input.value = Math.min(max, current + 1);
  };
  window.decreaseQty = function (button) {
    const input = button.parentElement.querySelector('.qty-input');
    if (!input) return;
    const min = Number(input.dataset.min || input.min || 1);
    const current = Number(input.value) || 1;
    input.value = Math.max(min, current - 1);
  };
  window.addToCart = async function (productName) {
    if (!localStorage.getItem('lunihome_token')) {
      alert('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng!');
      const currentUrl = encodeURIComponent(window.location.href);
      window.location.href = 'dang-nhap.html?redirect=' + currentUrl;
      return;
    }
    if (window.LunihomeAPI && window.LunihomeAPI.cart) {
      try {
        await window.LunihomeAPI.cart.add({ name: productName });
        updateHeaderUser();
      } catch (error) {
        console.error('Lỗi thêm sản phẩm vào giỏ hàng:', error);
        alert(error.message || 'Không thể thêm sản phẩm vào giỏ hàng.');
      }
      return;
    }
    alert('Kết nối giỏ hàng chưa sẵn sàng.');
  };
})();
