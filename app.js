/* ============================================================
   LUMEN & CO. — Application Logic, Routing & Booking Engine
   Instant open-and-use SPA with localStorage persistence
   ============================================================ */

(function () {
  'use strict';

  const STORAGE_KEY = 'lumen_co_bookings_v1';
  const THEME_KEY = 'lumen_theme_v1';
  const DATA = window.SOLIS_DATA;
  const ICONS = window.SOLIS_ICONS;

  // Helpers
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function formatCurrency(amount) {
    return '₹' + Math.round(amount).toLocaleString('en-IN');
  }

  function todayISO(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function formatDateNice(iso) {
    if (!iso) return 'Not selected';
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatTime12(hhmm) {
    if (!hhmm) return '';
    const [h, m] = hhmm.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hr = h % 12 || 12;
    return `${hr}:${String(m).padStart(2, '0')} ${ampm}`;
  }

  function addHours(hhmm, hours) {
    const [h, m] = hhmm.split(':').map(Number);
    const endH = h + Number(hours);
    return `${String(endH).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function generateRefCode() {
    const num = Math.floor(1000 + Math.random() * 9000);
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const letter = chars[Math.floor(Math.random() * chars.length)];
    return `LMC-2026-${letter}${num}`;
  }

  // Application State
  const state = {
    route: 'home',
    homeFilter: 'all',
    studioFilter: 'all',
    studioSearch: '',
    studioSort: 'featured',
    equipmentFilter: 'all',
    equipmentSearch: '',
    bookingsFilter: 'all',
    bookings: loadBookings(),
    bookingDraft: {
      step: 1,
      studioId: DATA.studios[0].id,
      duration: 4,
      date: todayISO(1),
      startTime: '10:00',
      addons: {}, // { equipmentId: qty }
      promoCode: '',
      promoApplied: false,
      client: {
        name: '',
        email: '',
        phone: '',
        shootType: 'Editorial / Fashion',
        guests: 4,
        notes: ''
      },
      confirmedBooking: null
    }
  };

  function loadBookings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveBookings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.bookings));
    } catch {
      // Storage unavailable
    }
    updateBookingBadges();
  }

  function updateBookingBadges() {
    const activeCount = state.bookings.filter(b => b.status === 'confirmed').length;
    ['navBookingCount', 'mobileBookingCount'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = String(activeCount);
      el.hidden = activeCount === 0;
    });
  }

  // Pricing Calculator
  function getStudioById(id) {
    return DATA.studios.find(s => s.id === id) || DATA.studios[0];
  }

  function calculateStudioSubtotal(studio, hours) {
    const h = Number(hours);
    if (h === 4) return studio.halfDay;
    if (h === 8) return studio.fullDay;
    if (h > 8) return studio.fullDay + (h - 8) * studio.rate;
    if (h > 4) return studio.halfDay + (h - 4) * Math.round(studio.rate * 0.92);
    return h * studio.rate;
  }

  function calculateAddonsTotal(addonsMap) {
    return Object.entries(addonsMap).reduce((sum, [id, qty]) => {
      const item = DATA.equipment.find(e => e.id === id);
      return item && qty > 0 ? sum + item.price * qty : sum;
    }, 0);
  }

  function calculateDraftTotals() {
    const studio = getStudioById(state.bookingDraft.studioId);
    const roomSubtotal = calculateStudioSubtotal(studio, state.bookingDraft.duration);
    const addonsTotal = calculateAddonsTotal(state.bookingDraft.addons);
    const baseTotal = roomSubtotal + addonsTotal;
    const discount = state.bookingDraft.promoApplied ? Math.round(baseTotal * 0.1) : 0;
    const total = baseTotal - discount;
    const savingsVsHourly = (studio.rate * state.bookingDraft.duration) - roomSubtotal;
    return { studio, roomSubtotal, addonsTotal, discount, total, savingsVsHourly };
  }

  // Check busy slots for a studio + date (combines baseBusy + user's confirmed bookings)
  function getBusySlots(studioId, dateIso) {
    const studio = getStudioById(studioId);
    const busy = new Set(studio.bookedSlots.baseBusy || []);
    // Deterministic slight variation per date so calendar feels live
    if (dateIso) {
      const dayNum = parseInt(dateIso.slice(-2), 10) || 1;
      if (dayNum % 3 === 0) busy.add('13:00');
      if (dayNum % 4 === 0) busy.add('16:00');
      if (dayNum % 5 === 0) busy.add('08:00');
    }
    // Add user's own confirmed bookings on that studio & date
    state.bookings
      .filter(b => b.status === 'confirmed' && b.studioId === studioId && b.date === dateIso)
      .forEach(b => {
        const startH = parseInt(b.startTime.split(':')[0], 10);
        for (let i = 0; i < b.duration; i++) {
          busy.add(`${String(startH + i).padStart(2, '0')}:00`);
        }
      });
    return busy;
  }

  function isRangeAvailable(studioId, dateIso, startTime, duration) {
    const busy = getBusySlots(studioId, dateIso);
    const startH = parseInt(startTime.split(':')[0], 10);
    if (startH + Number(duration) > 22) return false;
    for (let i = 0; i < Number(duration); i++) {
      if (busy.has(`${String(startH + i).padStart(2, '0')}:00`)) return false;
    }
    return true;
  }

  // Toast Notification
  function showToast(message, type = 'success') {
    const container = $('#toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `${type === 'success' ? ICONS.checkCircle : ICONS.x}<span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(12px)';
      toast.style.transition = 'all 0.28s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3400);
  }

  // Modal System
  function openModal(html) {
    $('#modalContent').innerHTML = html;
    const backdrop = $('#modalBackdrop');
    backdrop.classList.add('open');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    const backdrop = $('#modalBackdrop');
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // Scroll Reveal Observer
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14 });

  function initReveals(root = document) {
    $$('.reveal', root).forEach(el => revealObserver.observe(el));
  }

  // Router
  function navigate(route, options = {}) {
    const valid = ['home', 'studios', 'book', 'equipment', 'bookings', 'about'];
    const target = valid.includes(route) ? route : 'home';
    state.route = target;

    if (options.studioId) {
      state.bookingDraft.studioId = options.studioId;
      state.bookingDraft.confirmedBooking = null;
      state.bookingDraft.step = options.step || 1;
    }
    if (options.duration) state.bookingDraft.duration = Number(options.duration);
    if (options.date) state.bookingDraft.date = options.date;
    if (options.resetBooking) {
      state.bookingDraft.confirmedBooking = null;
      state.bookingDraft.step = 1;
    }

    // Toggle views
    $$('.page-view').forEach(v => v.classList.remove('active'));
    const viewEl = document.getElementById(`view-${target}`);
    if (viewEl) viewEl.classList.add('active');

    // Update nav links
    $$('[data-route]').forEach(el => {
      if (el.classList.contains('nav-link') || el.classList.contains('mobile-nav-link')) {
        el.classList.toggle('active', el.dataset.route === target);
      }
    });

    // Close mobile menu
    $('#mobileDrawer').classList.remove('open');

    // Render view
    if (target === 'home') renderHome();
    if (target === 'studios') renderStudiosPage();
    if (target === 'book') renderBookingPage();
    if (target === 'equipment') renderEquipmentPage();
    if (target === 'bookings') renderBookingsPage();
    if (target === 'about') renderAboutPage();

    window.location.hash = target;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Shared Studio Card Renderer
  function studioCardHTML(studio, delayClass = '') {
    return `
      <article class="studio-card reveal ${delayClass}">
        <div class="studio-card-media">
          <img src="${studio.image}" alt="${studio.name}" loading="lazy" />
          <div class="studio-card-badges">
            <span class="badge badge-glass">${studio.categoryLabel}</span>
            <span class="badge ${studio.availableToday ? 'badge-sage' : 'badge-amber'}">
              ${studio.availableToday ? 'Available Today' : 'Next: Tomorrow'}
            </span>
          </div>
        </div>
        <div class="studio-card-body">
          <div class="studio-card-top">
            <div>
              <h3 class="studio-card-title">${studio.name}</h3>
              <div style="font-size:0.8rem;color:var(--ink-muted);margin-top:3px;display:flex;align-items:center;gap:4px;">
                <span style="color:var(--accent);width:13px;height:13px;display:inline-flex;">${ICONS.star}</span>
                <strong>${studio.rating.toFixed(1)}</strong> (${studio.reviews} shoots) · Next: ${studio.nextSlot}
              </div>
            </div>
            <div class="studio-price">
              <strong>${formatCurrency(studio.rate)}</strong>
              <span>per hour</span>
            </div>
          </div>

          <p class="studio-card-desc">${studio.tagline}</p>

          <div class="studio-specs">
            <span class="studio-spec">${ICONS.maximize}${studio.size}</span>
            <span class="studio-spec">${ICONS.users}Up to ${studio.capacity}</span>
            <span class="studio-spec">${ICONS.sun}${studio.light}</span>
          </div>

          <div class="studio-card-footer">
            <button class="btn btn-secondary btn-sm" data-action="inspect-studio" data-id="${studio.id}">View Details</button>
            <button class="btn btn-primary btn-sm" data-action="book-studio" data-id="${studio.id}">
              Book Now ${ICONS.arrowRight}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  /* ============================================================
     1. HOME VIEW
     ============================================================ */
  function renderHome() {
    const view = $('#view-home');
    const filtered = state.homeFilter === 'all'
      ? DATA.studios
      : DATA.studios.filter(s => s.category === state.homeFilter);

    view.innerHTML = `
      <!-- Hero -->
      <section class="hero">
        <div class="hero-bg">
          <img src="images/studio-hero.jpg" alt="Lumen & Co. sunlit photography loft" />
          <div class="hero-overlay"></div>
        </div>
        <div class="container">
          <div class="hero-content">
            <div class="hero-pill">
              <span class="status-dot"></span>
              Instant Booking · Open Daily 7 AM – 10 PM
            </div>
            <h1 class="hero-title">Spaces shaped for <em>extraordinary</em> light.</h1>
            <p class="hero-desc">
              Book architectural daylight lofts, seamless cyclorama stages, and turnkey podcast suites in seconds. Just open, pick your hours, add gear, and shoot.
            </p>
            <div class="hero-ctas">
              <button class="btn btn-light btn-lg" data-route="book">
                Book a Studio ${ICONS.arrowRight}
              </button>
              <button class="btn btn-outline-light btn-lg" data-route="studios">
                Explore 5 Spaces
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Floating Quick-Book Bar -->
      <div class="container hero-quick-bar">
        <form class="quick-bar-card" id="quickBookForm">
          <div class="quick-field">
            <label for="qbStudio">Studio Space</label>
            <select id="qbStudio">
              ${DATA.studios.map(s => `<option value="${s.id}">${s.name} — ${formatCurrency(s.rate)}/hr</option>`).join('')}
            </select>
          </div>
          <div class="quick-field">
            <label for="qbDate">Shoot Date</label>
            <input type="date" id="qbDate" min="${todayISO(0)}" value="${todayISO(1)}" required />
          </div>
          <div class="quick-field">
            <label for="qbDuration">Duration</label>
            <select id="qbDuration">
              <option value="2">2 Hours (Express)</option>
              <option value="4" selected>4 Hours (Half-Day)</option>
              <option value="8">8 Hours (Full-Day)</option>
            </select>
          </div>
          <button type="submit" class="btn btn-accent btn-lg">
            Check & Book ${ICONS.arrowRight}
          </button>
        </form>
      </div>

      <!-- Trust / Stats Strip -->
      <section class="stats-strip">
        <div class="container">
          <div class="stats-grid">
            <div class="stat-item reveal">
              <span class="stat-num">9,430</span>
              <span class="stat-label">Sq ft across 5 curated stages</span>
            </div>
            <div class="stat-item reveal reveal-delay-1">
              <span class="stat-num">4.9★</span>
              <span class="stat-label">Average across 440+ productions</span>
            </div>
            <div class="stat-item reveal reveal-delay-2">
              <span class="stat-num">60 sec</span>
              <span class="stat-label">Instant booking, no account needed</span>
            </div>
            <div class="stat-item reveal reveal-delay-3">
              <span class="stat-num">48 hrs</span>
              <span class="stat-label">Free reschedule or cancellation</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Studios Showcase -->
      <section class="section">
        <div class="container">
          <div class="section-header section-header-row">
            <div>
              <span class="eyebrow">Our Spaces</span>
              <h2 class="section-title" style="margin-top:10px;">Five distinct rooms, <em>one</em> address.</h2>
            </div>
            <div class="filter-bar" role="tablist" aria-label="Filter studios">
              ${[
                ['all', 'All'],
                ['daylight', 'Daylight'],
                ['cyclorama', 'Cyclorama'],
                ['editorial', 'Editorial'],
                ['video', 'Film & Podcast']
              ].map(([val, label]) => `
                <button class="filter-chip ${state.homeFilter === val ? 'active' : ''}" data-home-filter="${val}">${label}</button>
              `).join('')}
            </div>
          </div>

          <div class="studios-grid">
            ${filtered.map((s, i) => studioCardHTML(s, `reveal-delay-${(i % 2) + 1}`)).join('')}
          </div>
        </div>
      </section>

      <!-- How Booking Works -->
      <section class="section section-alt">
        <div class="container">
          <div class="section-header">
            <span class="eyebrow">How It Works</span>
            <h2 class="section-title">From idea to <em>roll sound</em> in three steps.</h2>
          </div>
          <div class="steps-grid">
            <div class="step-card reveal">
              <div class="step-index">01</div>
              <h3>Pick your stage & date</h3>
              <p>Browse live room dimensions, lighting direction, and hourly availability. Choose express 2-hour slots, half-day, or full-day production rates.</p>
            </div>
            <div class="step-card reveal reveal-delay-1">
              <div class="step-index">02</div>
              <h3>Customize gear & crew</h3>
              <p>Add Profoto strobes, Hasselblad or Sony FX6 kits, fresh seamless paper rolls, tether carts, or an on-set lighting assistant in one click.</p>
            </div>
            <div class="step-card reveal reveal-delay-2">
              <div class="step-index">03</div>
              <h3>Instant confirmation</h3>
              <p>Receive an immediate reference code and printable shoot pass saved in My Bookings. Walk in 15 minutes early for load-in and fresh espresso.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Lookbook Bento Grid -->
      <section class="section">
        <div class="container">
          <div class="section-header section-header-row">
            <div>
              <span class="eyebrow">Inside Lumen &amp; Co.</span>
              <h2 class="section-title">Designed to look good from <em>every</em> angle.</h2>
            </div>
            <button class="btn btn-secondary" data-route="studios">Browse All Studios</button>
          </div>
          <div class="lookbook-grid">
            <div class="lookbook-item tall wide reveal">
              <img src="images/studio-hero.jpg" alt="The Daylight Loft interior" loading="lazy" />
              <div class="lookbook-caption"><strong>The Daylight Loft</strong> · South-West Golden Hour</div>
            </div>
            <div class="lookbook-item reveal reveal-delay-1">
              <img src="images/studio-cyc.jpg" alt="Atelier Cyclorama" loading="lazy" />
              <div class="lookbook-caption"><strong>Atelier Cyclorama</strong> · 28×24 ft Cove</div>
            </div>
            <div class="lookbook-item reveal reveal-delay-2">
              <img src="images/studio-editorial.jpg" alt="Maison Salon" loading="lazy" />
              <div class="lookbook-caption"><strong>Maison Salon</strong> · Parisian Editorial</div>
            </div>
            <div class="lookbook-item wide reveal reveal-delay-1">
              <img src="images/studio-noir.jpg" alt="Stage Noir" loading="lazy" />
              <div class="lookbook-caption"><strong>Stage Noir</strong> · Controlled Cinema Lighting</div>
            </div>
          </div>
        </div>
      </section>

      <!-- Packages Dark Section -->
      <section class="section section-dark">
        <div class="container">
          <div class="section-header">
            <span class="eyebrow" style="color:#E8B496;">Production Packages</span>
            <h2 class="section-title">Simple, transparent <em>studio</em> rates.</h2>
            <p class="section-subtitle">Every package includes core grip, Wi-Fi, sound, changing suite, and espresso bar. Save up to 17% automatically on full-day shoots.</p>
          </div>
          <div class="packages-grid">
            ${DATA.packages.map((p, i) => `
              <div class="package-card ${p.featured ? 'featured' : ''} reveal reveal-delay-${i}">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span class="package-name">${p.name}</span>
                  ${p.featured ? '<span class="badge badge-accent" style="background:rgba(184,107,67,0.22);color:#F3C6AE;">Most Popular</span>' : ''}
                </div>
                <div class="package-price">${p.price} <small>${p.period}</small></div>
                <p style="font-size:0.88rem;color:var(--ink-on-dark-muted);">${p.description}</p>
                <ul class="package-list">
                  ${p.features.map(f => `<li>${ICONS.check}<span>${f}</span></li>`).join('')}
                </ul>
                <button class="btn ${p.featured ? 'btn-accent' : 'btn-outline-light'} btn-full" data-action="book-package" data-studio="${p.studioId}" data-hours="${p.hours}">
                  Select Package ${ICONS.arrowRight}
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      </section>

      <!-- Testimonials -->
      <section class="section">
        <div class="container">
          <div class="section-header">
            <span class="eyebrow">Client Notes</span>
            <h2 class="section-title">Trusted by working <em>creatives</em>.</h2>
          </div>
          <div class="testimonials-grid">
            ${DATA.testimonials.map((t, i) => `
              <div class="testimonial-card reveal reveal-delay-${i}">
                <div class="stars" aria-label="5 out of 5 stars">★★★★★</div>
                <p class="testimonial-quote">“${t.quote}”</p>
                <div class="testimonial-author">
                  <strong>${t.author}</strong>
                  <span>${t.role}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>

      <!-- Final CTA -->
      <section class="section section-alt" style="text-align:center;padding:88px 0;">
        <div class="container reveal">
          <span class="eyebrow" style="justify-content:center;">Ready When You Are</span>
          <h2 class="section-title" style="margin:12px auto 18px;max-width:16ch;">Lock in your next <em>shoot date</em> today.</h2>
          <p class="section-subtitle" style="margin:0 auto 30px;">Use promo code <strong class="font-mono" style="color:var(--accent);">LUMEN10</strong> at checkout for 10% off your first booking.</p>
          <button class="btn btn-primary btn-lg" data-route="book">
            Start Booking Now ${ICONS.arrowRight}
          </button>
        </div>
      </section>
    `;

    // Bind Home filter chips
    $$('[data-home-filter]', view).forEach(btn => {
      btn.addEventListener('click', () => {
        state.homeFilter = btn.dataset.homeFilter;
        renderHome();
      });
    });

    // Bind Quick Book form
    const qForm = $('#quickBookForm', view);
    if (qForm) {
      qForm.addEventListener('submit', (e) => {
        e.preventDefault();
        navigate('book', {
          studioId: $('#qbStudio').value,
          date: $('#qbDate').value,
          duration: $('#qbDuration').value,
          step: 2
        });
      });
    }

    initReveals(view);
  }

  /* ============================================================
     2. STUDIOS CATALOG VIEW
     ============================================================ */
  function renderStudiosPage() {
    const view = $('#view-studios');
    let list = DATA.studios.filter(s => {
      const matchesCat = state.studioFilter === 'all' || s.category === state.studioFilter;
      const q = state.studioSearch.trim().toLowerCase();
      const matchesSearch = !q || s.name.toLowerCase().includes(q) || s.tagline.toLowerCase().includes(q) || s.light.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });

    if (state.studioSort === 'price-asc') list = [...list].sort((a, b) => a.rate - b.rate);
    if (state.studioSort === 'price-desc') list = [...list].sort((a, b) => b.rate - a.rate);
    if (state.studioSort === 'capacity') list = [...list].sort((a, b) => b.capacity - a.capacity);

    view.innerHTML = `
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow">Studio Catalog</span>
          <h1 class="section-title" style="margin-top:8px;">Find your ideal <em>shooting</em> space.</h1>
          <p class="section-subtitle" style="margin-top:10px;">Compare dimensions, natural light direction, included gear, and real-time next availability across all five rooms.</p>
        </div>
      </section>

      <section class="section" style="padding-top:36px;">
        <div class="container">
          <div class="toolbar">
            <div class="filter-bar">
              ${[
                ['all', 'All Studios'],
                ['daylight', 'Daylight'],
                ['cyclorama', 'Cyclorama'],
                ['editorial', 'Editorial'],
                ['video', 'Film & Podcast']
              ].map(([val, label]) => `
                <button class="filter-chip ${state.studioFilter === val ? 'active' : ''}" data-studio-filter="${val}">${label}</button>
              `).join('')}
            </div>

            <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
              <div class="search-box">
                ${ICONS.search}
                <input type="text" id="studioSearchInput" placeholder="Search rooms, light..." value="${state.studioSearch}" />
              </div>
              <select class="form-select" id="studioSortSelect" style="width:auto;border-radius:999px;padding:10px 16px;font-size:0.86rem;">
                <option value="featured" ${state.studioSort === 'featured' ? 'selected' : ''}>Sort: Featured</option>
                <option value="price-asc" ${state.studioSort === 'price-asc' ? 'selected' : ''}>Price: Low to High</option>
                <option value="price-desc" ${state.studioSort === 'price-desc' ? 'selected' : ''}>Price: High to Low</option>
                <option value="capacity" ${state.studioSort === 'capacity' ? 'selected' : ''}>Largest Capacity</option>
              </select>
            </div>
          </div>

          ${list.length ? `
            <div class="studios-grid">
              ${list.map(s => studioCardHTML(s)).join('')}
            </div>
          ` : `
            <div class="empty-state">
              <h3>No studios match your search</h3>
              <p>Try clearing your filter or searching for a different lighting style.</p>
              <button class="btn btn-secondary" id="resetStudioFilters">Reset Filters</button>
            </div>
          `}
        </div>
      </section>
    `;

    $$('[data-studio-filter]', view).forEach(btn => {
      btn.addEventListener('click', () => {
        state.studioFilter = btn.dataset.studioFilter;
        renderStudiosPage();
      });
    });

    const searchInput = $('#studioSearchInput', view);
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.studioSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderStudiosPage();
        const next = $('#studioSearchInput');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }

    const sortSel = $('#studioSortSelect', view);
    if (sortSel) {
      sortSel.addEventListener('change', (e) => {
        state.studioSort = e.target.value;
        renderStudiosPage();
      });
    }

    const resetBtn = $('#resetStudioFilters', view);
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        state.studioFilter = 'all';
        state.studioSearch = '';
        state.studioSort = 'featured';
        renderStudiosPage();
      });
    }

    initReveals(view);
  }

  /* ============================================================
     3. BOOKING WIZARD VIEW
     ============================================================ */
  function renderBookingPage() {
    const view = $('#view-book');
    const draft = state.bookingDraft;

    // Confirmation View
    if (draft.confirmedBooking) {
      const b = draft.confirmedBooking;
      const studio = getStudioById(b.studioId);
      view.innerHTML = `
        <section class="section" style="padding:56px 0 96px;">
          <div class="container">
            <div class="confirmation-card">
              <div class="check-circle">${ICONS.checkCircle.replace('<svg', '<svg width="34" height="34"')}</div>
              <span class="eyebrow" style="justify-content:center;">Reservation Confirmed</span>
              <h1 class="section-title" style="margin-top:8px;">You’re all set, <em>${b.client.name.split(' ')[0]}</em>.</h1>
              <p style="color:var(--ink-secondary);margin-top:8px;">Your session is confirmed and saved to your My Bookings tab. Show this code at check-in.</p>
              <div class="ref-code">${b.refCode}</div>

              <div style="text-align:left;background:var(--bg);border:1px solid var(--border);border-radius:var(--radius-lg);padding:20px 24px;margin-bottom:28px;">
                <div class="summary-rows" style="margin-bottom:0;padding-bottom:0;border:none;">
                  <div class="summary-row"><span>Studio</span><strong>${studio.name}</strong></div>
                  <div class="summary-row"><span>Date</span><strong>${formatDateNice(b.date)}</strong></div>
                  <div class="summary-row"><span>Time</span><strong>${formatTime12(b.startTime)} – ${formatTime12(addHours(b.startTime, b.duration))} (${b.duration}h)</strong></div>
                  <div class="summary-row"><span>Guests</span><strong>${b.client.guests} people</strong></div>
                  <div class="summary-row"><span>Shoot Type</span><strong>${b.client.shootType}</strong></div>
                  <div class="summary-row" style="padding-top:10px;border-top:1px solid var(--border);">
                    <span>Total Due at Studio</span><strong style="color:var(--accent);font-size:1.05rem;">${formatCurrency(b.total)}</strong>
                  </div>
                </div>
              </div>

              <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;" class="no-print">
                <button class="btn btn-primary" data-route="bookings">View My Bookings</button>
                <button class="btn btn-secondary" onclick="window.print()">${ICONS.printer} Print Pass</button>
                <button class="btn btn-ghost" id="newBookingBtn">Book Another Session</button>
              </div>
            </div>
          </div>
        </section>
      `;
      $('#newBookingBtn', view).addEventListener('click', () => {
        draft.confirmedBooking = null;
        draft.step = 1;
        draft.addons = {};
        draft.promoApplied = false;
        draft.promoCode = '';
        renderBookingPage();
      });
      return;
    }

    const totals = calculateDraftTotals();
    const busySlots = getBusySlots(draft.studioId, draft.date);

    // Ensure selected start time is valid
    if (!isRangeAvailable(draft.studioId, draft.date, draft.startTime, draft.duration)) {
      const firstOpen = DATA.timeSlots.find(t => isRangeAvailable(draft.studioId, draft.date, t, draft.duration));
      if (firstOpen) draft.startTime = firstOpen;
    }

    const stepContent = (() => {
      if (draft.step === 1) {
        return `
          <h2>Choose your studio & duration</h2>
          <p>Select a room below. Half-day (4h) and full-day (8h) rates apply automatic discounts.</p>
          <div class="select-studio-grid">
            ${DATA.studios.map(s => `
              <button type="button" class="studio-option ${draft.studioId === s.id ? 'selected' : ''}" data-select-studio="${s.id}">
                <img src="${s.image}" alt="${s.name}" />
                <div class="studio-option-body">
                  <div class="studio-option-head">
                    <strong>${s.name}</strong>
                    <span>${formatCurrency(s.rate)}/hr</span>
                  </div>
                  <div class="studio-option-meta">${s.size} · Up to ${s.capacity} · ${s.categoryLabel}</div>
                </div>
              </button>
            `).join('')}
          </div>

          <label style="display:block;font-size:0.86rem;font-weight:600;margin-bottom:10px;">Select Duration</label>
          <div class="duration-pills">
            ${[
              [2, '2 Hours', 'Express'],
              [4, '4 Hours', 'Half-Day (−10%)'],
              [6, '6 Hours', 'Extended'],
              [8, '8 Hours', 'Full-Day (−17%)']
            ].map(([hrs, label, sub]) => `
              <button type="button" class="duration-pill ${draft.duration === hrs ? 'selected' : ''}" data-select-duration="${hrs}">
                <strong>${label}</strong>
                <span>${sub}</span>
              </button>
            `).join('')}
          </div>
        `;
      }

      if (draft.step === 2) {
        return `
          <h2>Select date & start time</h2>
          <p>Live availability for <strong>${totals.studio.name}</strong> (${draft.duration}-hour block). Crossed-out slots are already reserved.</p>
          <div class="form-group" style="max-width:280px;margin-bottom:24px;">
            <label for="bookingDateInput">Shoot Date</label>
            <input type="date" id="bookingDateInput" class="form-input" min="${todayISO(0)}" value="${draft.date}" />
          </div>

          <label style="display:block;font-size:0.86rem;font-weight:600;">Available Start Times</label>
          <div class="time-slots-grid">
            ${DATA.timeSlots.map(slot => {
              const available = isRangeAvailable(draft.studioId, draft.date, slot, draft.duration);
              const isBusySingle = busySlots.has(slot);
              return `
                <button
                  type="button"
                  class="time-slot ${draft.startTime === slot && available ? 'selected' : ''}"
                  data-select-time="${slot}"
                  ${available ? '' : 'disabled'}
                  title="${isBusySingle ? 'Already booked' : (available ? 'Available' : 'Overlaps closing or another booking')}"
                >
                  ${formatTime12(slot)}
                </button>
              `;
            }).join('')}
          </div>
          <p style="font-size:0.8rem;color:var(--ink-muted);margin-top:14px;">
            Selected window: <strong>${formatTime12(draft.startTime)} – ${formatTime12(addHours(draft.startTime, draft.duration))}</strong> · Studio closes at 10:00 PM.
          </p>
        `;
      }

      if (draft.step === 3) {
        return `
          <h2>Add equipment & crew</h2>
          <p>Optional production gear pre-staged in your studio before arrival. Skip if you’re bringing your own kit.</p>
          <div class="addon-list">
            ${DATA.equipment.map(eq => {
              const qty = draft.addons[eq.id] || 0;
              return `
                <div class="addon-row ${qty > 0 ? 'active' : ''}">
                  <div class="addon-info">
                    <strong>${eq.name}</strong>
                    <span>${eq.category} · ${eq.description}</span>
                  </div>
                  <div class="addon-right">
                    <span class="addon-price">${formatCurrency(eq.price)}</span>
                    <div class="qty-control">
                      <button type="button" class="qty-btn" data-addon-dec="${eq.id}" aria-label="Decrease ${eq.name}">−</button>
                      <span class="qty-val">${qty}</span>
                      <button type="button" class="qty-btn" data-addon-inc="${eq.id}" aria-label="Increase ${eq.name}">+</button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }

      return `
        <h2>Your details</h2>
        <p>No account or upfront card charge required today. Enter your production details to confirm immediately.</p>
        <div class="form-grid cols-2">
          <div class="form-group">
            <label for="clientName">Full Name *</label>
            <input type="text" id="clientName" class="form-input" placeholder="Alex Rivera" value="${draft.client.name}" />
            <span class="form-error" id="errName"></span>
          </div>
          <div class="form-group">
            <label for="clientEmail">Email Address *</label>
            <input type="email" id="clientEmail" class="form-input" placeholder="alex@studio.com" value="${draft.client.email}" />
            <span class="form-error" id="errEmail"></span>
          </div>
          <div class="form-group">
            <label for="clientPhone">Phone Number *</label>
            <input type="tel" id="clientPhone" class="form-input" placeholder="+1 (555) 234-5678" value="${draft.client.phone}" />
            <span class="form-error" id="errPhone"></span>
          </div>
          <div class="form-group">
            <label for="clientGuests">Estimated Crew / Guests</label>
            <input type="number" id="clientGuests" class="form-input" min="1" max="${totals.studio.capacity}" value="${draft.client.guests}" />
          </div>
          <div class="form-group" style="grid-column:1 / -1;">
            <label for="clientShootType">Shoot Type</label>
            <select id="clientShootType" class="form-select">
              ${['Editorial / Fashion', 'Commercial Campaign', 'E-Commerce / Product', 'Portrait / Headshots', 'Podcast / Video Interview', 'Content Creation / Reels'].map(t => `
                <option value="${t}" ${draft.client.shootType === t ? 'selected' : ''}>${t}</option>
              `).join('')}
            </select>
          </div>
          <div class="form-group" style="grid-column:1 / -1;">
            <label for="clientNotes">Production Notes (Optional)</label>
            <textarea id="clientNotes" class="form-textarea" placeholder="Backdrop colors, freight elevator time, special rigging requests...">${draft.client.notes}</textarea>
          </div>
        </div>
      `;
    })();

    view.innerHTML = `
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow">Instant Booking</span>
          <h1 class="section-title" style="margin-top:8px;">Reserve your <em>session</em>.</h1>
        </div>
      </section>

      <div class="container">
        <div class="booking-layout">
          <div>
            <div class="booking-stepper">
              ${[
                [1, 'Space'],
                [2, 'Date & Time'],
                [3, 'Gear'],
                [4, 'Confirm']
              ].map(([num, label]) => `
                <button type="button" class="stepper-item ${draft.step === num ? 'active' : (draft.step > num ? 'done' : '')}" data-goto-step="${num}">
                  <span class="stepper-num">0${num}</span>
                  <span class="stepper-label">${label}</span>
                </button>
              `).join('')}
            </div>

            <div class="booking-panel">
              ${stepContent}
              <div class="booking-nav">
                ${draft.step > 1
                  ? `<button type="button" class="btn btn-secondary" id="prevStepBtn">${ICONS.arrowLeft} Back</button>`
                  : `<span></span>`}
                ${draft.step < 4
                  ? `<button type="button" class="btn btn-primary btn-lg" id="nextStepBtn">Continue ${ICONS.arrowRight}</button>`
                  : `<button type="button" class="btn btn-accent btn-lg" id="confirmBookingBtn">Confirm Reservation ${ICONS.check}</button>`}
              </div>
            </div>
          </div>

          <!-- Sticky Summary -->
          <aside class="summary-card" aria-label="Booking Summary">
            <div class="summary-studio-preview">
              <img src="${totals.studio.image}" alt="${totals.studio.name}" />
              <div>
                <strong>${totals.studio.name}</strong>
                <span>${totals.studio.size} · ${totals.studio.categoryLabel}</span>
              </div>
            </div>

            <div class="summary-rows">
              <div class="summary-row">
                <span>Date</span>
                <strong>${formatDateNice(draft.date)}</strong>
              </div>
              <div class="summary-row">
                <span>Time</span>
                <strong>${formatTime12(draft.startTime)} (${draft.duration}h)</strong>
              </div>
              <div class="summary-row">
                <span>Studio rental (${draft.duration}h)</span>
                <strong>${formatCurrency(totals.roomSubtotal)}</strong>
              </div>
              ${totals.savingsVsHourly > 0 ? `
                <div class="summary-row" style="color:var(--sage);">
                  <span>Package rate savings</span>
                  <strong style="color:var(--sage);">−${formatCurrency(totals.savingsVsHourly)}</strong>
                </div>
              ` : ''}
              ${totals.addonsTotal > 0 ? `
                <div class="summary-row">
                  <span>Equipment & crew</span>
                  <strong>${formatCurrency(totals.addonsTotal)}</strong>
                </div>
              ` : ''}
              ${draft.promoApplied ? `
                <div class="summary-row" style="color:var(--sage);">
                  <span>Promo (LUMEN10 · 10%)</span>
                  <strong style="color:var(--sage);">−${formatCurrency(totals.discount)}</strong>
                </div>
              ` : ''}
            </div>

            <form class="promo-box" id="promoForm">
              <input type="text" id="promoInput" placeholder="Promo code (LUMEN10)" value="${draft.promoCode}" />
              <button type="submit" class="btn btn-secondary btn-sm">${draft.promoApplied ? 'Applied' : 'Apply'}</button>
            </form>

            <div class="summary-total">
              <span>Estimated Total</span>
              <strong>${formatCurrency(totals.total)}</strong>
            </div>
            <p class="summary-note">Pay in person at check-in. Free reschedule or cancellation up to 48 hours prior.</p>
          </aside>
        </div>
      </div>
    `;

    // Bind Step 1
    $$('[data-select-studio]', view).forEach(btn => {
      btn.addEventListener('click', () => {
        draft.studioId = btn.dataset.selectStudio;
        renderBookingPage();
      });
    });
    $$('[data-select-duration]', view).forEach(btn => {
      btn.addEventListener('click', () => {
        draft.duration = Number(btn.dataset.selectDuration);
        renderBookingPage();
      });
    });

    // Bind Step 2
    const dateInput = $('#bookingDateInput', view);
    if (dateInput) {
      dateInput.addEventListener('change', (e) => {
        draft.date = e.target.value;
        renderBookingPage();
      });
    }
    $$('[data-select-time]', view).forEach(btn => {
      btn.addEventListener('click', () => {
        draft.startTime = btn.dataset.selectTime;
        renderBookingPage();
      });
    });

    // Bind Step 3
    $$('[data-addon-inc]', view).forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.addonInc;
        const eq = DATA.equipment.find(e => e.id === id);
        const cur = draft.addons[id] || 0;
        if (eq && cur < eq.maxQty) {
          draft.addons[id] = cur + 1;
          renderBookingPage();
        }
      });
    });
    $$('[data-addon-dec]', view).forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.addonDec;
        const cur = draft.addons[id] || 0;
        if (cur > 0) {
          draft.addons[id] = cur - 1;
          if (draft.addons[id] === 0) delete draft.addons[id];
          renderBookingPage();
        }
      });
    });

    // Bind Stepper navigation
    $$('[data-goto-step]', view).forEach(btn => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.gotoStep);
        if (target <= draft.step || target < 4) {
          captureClientInputs();
          draft.step = target;
          renderBookingPage();
        }
      });
    });

    const prevBtn = $('#prevStepBtn', view);
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        captureClientInputs();
        draft.step -= 1;
        renderBookingPage();
      });
    }

    const nextBtn = $('#nextStepBtn', view);
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (draft.step === 2 && !isRangeAvailable(draft.studioId, draft.date, draft.startTime, draft.duration)) {
          showToast('Please select an available time slot.', 'error');
          return;
        }
        draft.step += 1;
        renderBookingPage();
      });
    }

    // Promo code
    const promoForm = $('#promoForm', view);
    if (promoForm) {
      promoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = ($('#promoInput').value || '').trim().toUpperCase();
        draft.promoCode = code;
        if (code === 'LUMEN10') {
          draft.promoApplied = true;
          showToast('Promo code LUMEN10 applied — 10% off!');
        } else {
          draft.promoApplied = false;
          showToast('Invalid promo code. Try LUMEN10.', 'error');
        }
        renderBookingPage();
      });
    }

    // Confirm Booking
    const confirmBtn = $('#confirmBookingBtn', view);
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        captureClientInputs();
        const { name, email, phone } = draft.client;
        let valid = true;

        if (!name.trim() || name.trim().length < 2) {
          $('#errName').textContent = 'Please enter your full name.';
          $('#clientName').classList.add('invalid');
          valid = false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
          $('#errEmail').textContent = 'Enter a valid email address.';
          $('#clientEmail').classList.add('invalid');
          valid = false;
        }
        if (!phone.trim() || phone.replace(/\D/g, '').length < 7) {
          $('#errPhone').textContent = 'Enter a valid phone number.';
          $('#clientPhone').classList.add('invalid');
          valid = false;
        }
        if (!valid) {
          showToast('Please check the highlighted fields.', 'error');
          return;
        }

        const t = calculateDraftTotals();
        const booking = {
          id: 'bk_' + Date.now(),
          refCode: generateRefCode(),
          status: 'confirmed',
          createdAt: new Date().toISOString(),
          studioId: draft.studioId,
          date: draft.date,
          startTime: draft.startTime,
          duration: draft.duration,
          addons: { ...draft.addons },
          promoApplied: draft.promoApplied,
          total: t.total,
          client: { ...draft.client }
        };

        state.bookings.unshift(booking);
        saveBookings();
        draft.confirmedBooking = booking;
        showToast(`Booking confirmed! Reference ${booking.refCode}`);
        renderBookingPage();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  function captureClientInputs() {
    const nameEl = $('#clientName');
    if (!nameEl) return;
    state.bookingDraft.client = {
      name: nameEl.value,
      email: $('#clientEmail').value,
      phone: $('#clientPhone').value,
      guests: Number($('#clientGuests').value) || 1,
      shootType: $('#clientShootType').value,
      notes: $('#clientNotes').value
    };
  }

  /* ============================================================
     4. EQUIPMENT CATALOG VIEW
     ============================================================ */
  function renderEquipmentPage() {
    const view = $('#view-equipment');
    const categories = ['all', ...new Set(DATA.equipment.map(e => e.category))];
    const list = DATA.equipment.filter(eq => {
      const catOk = state.equipmentFilter === 'all' || eq.category === state.equipmentFilter;
      const q = state.equipmentSearch.trim().toLowerCase();
      const qOk = !q || eq.name.toLowerCase().includes(q) || eq.description.toLowerCase().includes(q);
      return catOk && qOk;
    });

    view.innerHTML = `
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow">Gear & Production Crew</span>
          <h1 class="section-title" style="margin-top:8px;">Pro-grade <em>rentals</em>, pre-staged.</h1>
          <p class="section-subtitle" style="margin-top:10px;">Add lighting, cameras, backdrops, or crew directly to your active booking draft. Everything waits inside your room on arrival.</p>
        </div>
      </section>

      <section class="section" style="padding-top:36px;">
        <div class="container">
          <div class="toolbar">
            <div class="filter-bar">
              ${categories.map(c => `
                <button class="filter-chip ${state.equipmentFilter === c ? 'active' : ''}" data-eq-filter="${c}">
                  ${c === 'all' ? 'All Gear' : c}
                </button>
              `).join('')}
            </div>
            <div class="search-box">
              ${ICONS.search}
              <input type="text" id="eqSearchInput" placeholder="Search lighting, cameras..." value="${state.equipmentSearch}" />
            </div>
          </div>

          <div class="equipment-grid">
            ${list.map(eq => {
              const inDraft = state.bookingDraft.addons[eq.id] || 0;
              return `
                <article class="equip-card reveal">
                  <span class="equip-cat">${eq.category}</span>
                  <h3>${eq.name}</h3>
                  <p>${eq.description}</p>
                  <div class="equip-footer">
                    <div>
                      <strong>${formatCurrency(eq.price)}</strong>
                      <span style="display:block;font-size:0.74rem;color:var(--ink-muted);">${eq.unit}</span>
                    </div>
                    <button class="btn ${inDraft > 0 ? 'btn-accent' : 'btn-secondary'} btn-sm" data-add-gear="${eq.id}">
                      ${inDraft > 0 ? `Added (${inDraft}) +` : `${ICONS.plus} Add to Booking`}
                    </button>
                  </div>
                </article>
              `;
            }).join('')}
          </div>

          <div style="margin-top:42px;text-align:center;">
            <button class="btn btn-primary btn-lg" data-route="book">
              Review Booking & Checkout ${ICONS.arrowRight}
            </button>
          </div>
        </div>
      </section>
    `;

    $$('[data-eq-filter]', view).forEach(btn => {
      btn.addEventListener('click', () => {
        state.equipmentFilter = btn.dataset.eqFilter;
        renderEquipmentPage();
      });
    });

    const eqSearch = $('#eqSearchInput', view);
    if (eqSearch) {
      eqSearch.addEventListener('input', (e) => {
        state.equipmentSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderEquipmentPage();
        const next = $('#eqSearchInput');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }

    $$('[data-add-gear]', view).forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.addGear;
        const eq = DATA.equipment.find(e => e.id === id);
        const cur = state.bookingDraft.addons[id] || 0;
        if (cur >= eq.maxQty) {
          showToast(`Maximum quantity (${eq.maxQty}) reached for ${eq.name}.`, 'error');
          return;
        }
        state.bookingDraft.addons[id] = cur + 1;
        state.bookingDraft.confirmedBooking = null;
        showToast(`${eq.name} added to your booking draft.`);
        renderEquipmentPage();
      });
    });

    initReveals(view);
  }

  /* ============================================================
     5. MY BOOKINGS VIEW
     ============================================================ */
  function renderBookingsPage() {
    const view = $('#view-bookings');
    const filtered = state.bookings.filter(b => {
      if (state.bookingsFilter === 'all') return true;
      return b.status === state.bookingsFilter;
    });

    view.innerHTML = `
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow">Reservations</span>
          <h1 class="section-title" style="margin-top:8px;">My <em>bookings</em>.</h1>
          <p class="section-subtitle" style="margin-top:10px;">Manage your studio sessions directly in the browser. View your shoot pass, reschedule, or cancel anytime.</p>
        </div>
      </section>

      <section class="section" style="padding-top:36px;">
        <div class="container">
          <div class="toolbar">
            <div class="filter-bar">
              ${[
                ['all', `All (${state.bookings.length})`],
                ['confirmed', `Confirmed (${state.bookings.filter(b => b.status === 'confirmed').length})`],
                ['cancelled', `Cancelled (${state.bookings.filter(b => b.status === 'cancelled').length})`]
              ].map(([val, label]) => `
                <button class="filter-chip ${state.bookingsFilter === val ? 'active' : ''}" data-bk-filter="${val}">${label}</button>
              `).join('')}
            </div>
            <button class="btn btn-primary btn-sm" data-route="book">${ICONS.plus} New Booking</button>
          </div>

          ${filtered.length ? `
            <div style="display:flex;flex-direction:column;gap:16px;">
              ${filtered.map(b => {
                const studio = getStudioById(b.studioId);
                return `
                  <article class="booking-card">
                    <img src="${studio.image}" alt="${studio.name}" />
                    <div>
                      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:4px;">
                        <h3 class="font-display" style="font-size:1.5rem;font-weight:500;">${studio.name}</h3>
                        <span class="badge ${b.status === 'confirmed' ? 'badge-sage' : 'badge-danger'}">${b.status}</span>
                        <span class="font-mono" style="font-size:0.78rem;color:var(--ink-muted);">${b.refCode}</span>
                      </div>
                      <div class="booking-card-meta">
                        <span>${formatDateNice(b.date)}</span>
                        <span>${formatTime12(b.startTime)} – ${formatTime12(addHours(b.startTime, b.duration))} (${b.duration}h)</span>
                        <span><strong>${formatCurrency(b.total)}</strong></span>
                      </div>
                      <div style="font-size:0.82rem;color:var(--ink-muted);margin-top:6px;">
                        ${b.client.name} · ${b.client.shootType} · ${b.client.guests} guests
                      </div>
                    </div>
                    <div class="booking-card-actions">
                      <button class="btn btn-secondary btn-sm" data-view-receipt="${b.id}">View Pass</button>
                      ${b.status === 'confirmed' ? `
                        <button class="btn btn-danger-outline btn-sm" data-cancel-booking="${b.id}">Cancel</button>
                      ` : ''}
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          ` : `
            <div class="empty-state">
              <h3>No bookings yet</h3>
              <p>Once you reserve a studio, your shoot pass, confirmation code, and schedule details will appear right here.</p>
              <button class="btn btn-primary" data-route="book">Book Your First Studio</button>
            </div>
          `}
        </div>
      </section>
    `;

    $$('[data-bk-filter]', view).forEach(btn => {
      btn.addEventListener('click', () => {
        state.bookingsFilter = btn.dataset.bkFilter;
        renderBookingsPage();
      });
    });

    $$('[data-view-receipt]', view).forEach(btn => {
      btn.addEventListener('click', () => {
        const b = state.bookings.find(x => x.id === btn.dataset.viewReceipt);
        if (!b) return;
        const studio = getStudioById(b.studioId);
        const addonList = Object.entries(b.addons || {})
          .filter(([, q]) => q > 0)
          .map(([id, q]) => {
            const eq = DATA.equipment.find(e => e.id === id);
            return eq ? `${eq.name} × ${q}` : '';
          }).filter(Boolean);

        openModal(`
          <img class="modal-media" src="${studio.image}" alt="${studio.name}" />
          <div class="modal-body">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <span class="badge ${b.status === 'confirmed' ? 'badge-sage' : 'badge-danger'}">${b.status}</span>
              <span class="font-mono" style="font-weight:600;">${b.refCode}</span>
            </div>
            <h2 class="font-display" style="font-size:2.2rem;margin:10px 0 16px;">${studio.name}</h2>
            <div class="summary-rows">
              <div class="summary-row"><span>Date</span><strong>${formatDateNice(b.date)}</strong></div>
              <div class="summary-row"><span>Time</span><strong>${formatTime12(b.startTime)} – ${formatTime12(addHours(b.startTime, b.duration))}</strong></div>
              <div class="summary-row"><span>Client</span><strong>${b.client.name}</strong></div>
              <div class="summary-row"><span>Email</span><strong>${b.client.email}</strong></div>
              <div class="summary-row"><span>Shoot Type</span><strong>${b.client.shootType}</strong></div>
              ${addonList.length ? `<div class="summary-row"><span>Equipment</span><strong>${addonList.join(', ')}</strong></div>` : ''}
              ${b.client.notes ? `<div class="summary-row"><span>Notes</span><strong>${b.client.notes}</strong></div>` : ''}
              <div class="summary-row" style="padding-top:10px;border-top:1px solid var(--border);">
                <span>Total Due at Studio</span><strong style="color:var(--accent);font-size:1.1rem;">${formatCurrency(b.total)}</strong>
              </div>
            </div>
            <div style="display:flex;gap:10px;justify-content:flex-end;">
              <button class="btn btn-secondary" onclick="window.print()">${ICONS.printer} Print</button>
              <button class="btn btn-primary" id="modalDoneBtn">Done</button>
            </div>
          </div>
        `);
        $('#modalDoneBtn').addEventListener('click', closeModal);
      });
    });

    $$('[data-cancel-booking]', view).forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.cancelBooking;
        openModal(`
          <div class="modal-body" style="text-align:center;padding:40px 32px;">
            <h2 class="font-display" style="font-size:2rem;margin-bottom:8px;">Cancel this reservation?</h2>
            <p style="color:var(--ink-secondary);max-width:40ch;margin:0 auto 26px;">This will release your reserved time slot immediately. You can always book a new date later.</p>
            <div style="display:flex;gap:12px;justify-content:center;">
              <button class="btn btn-secondary" id="keepBookingBtn">Keep Booking</button>
              <button class="btn btn-danger-outline" id="confirmCancelBtn">Yes, Cancel Booking</button>
            </div>
          </div>
        `);
        $('#keepBookingBtn').addEventListener('click', closeModal);
        $('#confirmCancelBtn').addEventListener('click', () => {
          const target = state.bookings.find(x => x.id === id);
          if (target) target.status = 'cancelled';
          saveBookings();
          closeModal();
          showToast('Booking cancelled.', 'success');
          renderBookingsPage();
        });
      });
    });
  }

  /* ============================================================
     6. ABOUT & CONTACT VIEW
     ============================================================ */
  function renderAboutPage() {
    const view = $('#view-about');
    view.innerHTML = `
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow">About Lumen &amp; Co.</span>
          <h1 class="section-title" style="margin-top:8px;">Built by photographers, for <em>seamless</em> shoots.</h1>
          <p class="section-subtitle" style="margin-top:10px;">Located in the heart of Indiranagar, Bengaluru, Lumen &amp; Co. removes the slow emails and guesswork from booking commercial space.</p>
        </div>
      </section>

      <section class="section" style="padding-top:48px;">
        <div class="container" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:48px;align-items:start;">
          <div>
            <h2 class="font-display" style="font-size:2.1rem;font-weight:500;margin-bottom:18px;">Frequently asked questions</h2>
            <div class="faq-list">
              ${DATA.faqs.map((f, i) => `
                <div class="faq-item ${i === 0 ? 'open' : ''}">
                  <button type="button" class="faq-question">
                    <span>${f.q}</span>
                    <span class="faq-chevron">${ICONS.chevronDown}</span>
                  </button>
                  <div class="faq-answer">${f.a}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="booking-panel">
            <h2>Send us a note</h2>
            <p>Need custom rigging, multi-day holds, or a private tour? Reach our studio manager directly.</p>
            <form id="contactForm" class="form-grid">
              <div class="form-group">
                <label for="ctName">Your Name *</label>
                <input type="text" id="ctName" class="form-input" placeholder="Jordan Lee" required />
              </div>
              <div class="form-group">
                <label for="ctEmail">Email *</label>
                <input type="email" id="ctEmail" class="form-input" placeholder="jordan@brand.com" required />
              </div>
              <div class="form-group">
                <label for="ctMessage">Message *</label>
                <textarea id="ctMessage" class="form-textarea" placeholder="Tell us about your production dates and requirements..." required></textarea>
              </div>
              <button type="submit" class="btn btn-primary btn-lg btn-full">Send Inquiry ${ICONS.arrowRight}</button>
            </form>
            <div style="margin-top:24px;padding-top:18px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:8px;font-size:0.88rem;color:var(--ink-secondary);">
              <span style="display:flex;align-items:center;gap:8px;">${ICONS.mapPin}148 12th Main Rd, Indiranagar, Bengaluru 560038</span>
              <span style="display:flex;align-items:center;gap:8px;">${ICONS.mail}hello@lumenandco.in</span>
              <span style="display:flex;align-items:center;gap:8px;">${ICONS.phone}+91 80 4123 0194</span>
            </div>
          </div>
        </div>
      </section>
    `;

    $$('.faq-question', view).forEach(btn => {
      btn.addEventListener('click', () => {
        btn.parentElement.classList.toggle('open');
      });
    });

    const ctForm = $('#contactForm', view);
    if (ctForm) {
      ctForm.addEventListener('submit', (e) => {
        e.preventDefault();
        ctForm.reset();
        showToast('Thanks for reaching out! Our studio manager will reply shortly.');
      });
    }
  }

  // Studio Quick-View Modal
  function openStudioModal(id) {
    const s = getStudioById(id);
    openModal(`
      <img class="modal-media" src="${s.image}" alt="${s.name}" />
      <div class="modal-body">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;">
          <div>
            <span class="badge badge-accent" style="margin-bottom:8px;">${s.categoryLabel}</span>
            <h2 class="font-display" style="font-size:2.3rem;line-height:1.05;">${s.name}</h2>
          </div>
          <div style="text-align:right;">
            <strong class="font-mono" style="font-size:1.45rem;">${formatCurrency(s.rate)}</strong>
            <span style="display:block;font-size:0.8rem;color:var(--ink-muted);">Half-Day ${formatCurrency(s.halfDay)} · Full-Day ${formatCurrency(s.fullDay)}</span>
          </div>
        </div>
        <p style="color:var(--ink-secondary);margin-top:14px;">${s.description}</p>
        <div class="studio-specs" style="margin-top:18px;">
          <span class="studio-spec">${ICONS.maximize}${s.size}</span>
          <span class="studio-spec">Ceiling: ${s.ceiling}</span>
          <span class="studio-spec">${ICONS.users}Up to ${s.capacity}</span>
          <span class="studio-spec">${ICONS.sun}${s.light}</span>
        </div>
        <h4 style="margin-top:18px;font-size:0.82rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--ink-muted);" class="font-mono">Included With Rental</h4>
        <div class="amenity-pills">
          ${s.amenities.map(a => `<span class="amenity-pill">${a}</span>`).join('')}
        </div>
        <div style="display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;">
          <button class="btn btn-secondary" id="modalCloseInner">Close</button>
          <button class="btn btn-primary btn-lg" id="modalBookNow">Reserve ${s.name} ${ICONS.arrowRight}</button>
        </div>
      </div>
    `);
    $('#modalCloseInner').addEventListener('click', closeModal);
    $('#modalBookNow').addEventListener('click', () => {
      closeModal();
      navigate('book', { studioId: s.id, step: 2 });
    });
  }

  // Global Event Delegation
  function bindGlobalEvents() {
    document.addEventListener('click', (e) => {
      const routeEl = e.target.closest('[data-route]');
      if (routeEl) {
        e.preventDefault();
        navigate(routeEl.dataset.route, routeEl.dataset.route === 'book' ? { resetBooking: true } : {});
        return;
      }

      const inspectEl = e.target.closest('[data-action="inspect-studio"]');
      if (inspectEl) {
        openStudioModal(inspectEl.dataset.id);
        return;
      }

      const bookStudioEl = e.target.closest('[data-action="book-studio"]');
      if (bookStudioEl) {
        navigate('book', { studioId: bookStudioEl.dataset.id, step: 2 });
        return;
      }

      const bookPkgEl = e.target.closest('[data-action="book-package"]');
      if (bookPkgEl) {
        navigate('book', {
          studioId: bookPkgEl.dataset.studio,
          duration: Number(bookPkgEl.dataset.hours),
          step: 2
        });
      }
    });

    // Navbar scroll state
    window.addEventListener('scroll', () => {
      $('#navbar').classList.toggle('scrolled', window.scrollY > 24);
    }, { passive: true });

    // Mobile drawer
    $('#mobileMenuBtn').addEventListener('click', () => $('#mobileDrawer').classList.add('open'));
    $('#mobileMenuClose').addEventListener('click', () => $('#mobileDrawer').classList.remove('open'));
    $('#mobileDrawer').addEventListener('click', (e) => {
      if (e.target.id === 'mobileDrawer') $('#mobileDrawer').classList.remove('open');
    });

    // Modal close
    $('#modalCloseBtn').addEventListener('click', closeModal);
    $('#modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });

    // Newsletter
    $('#newsletterForm').addEventListener('submit', (e) => {
      e.preventDefault();
      $('#newsletterEmail').value = '';
      showToast('Subscribed! Watch your inbox for studio dispatches.');
    });
  }

  // Theme Controller (Dark / Light Mode)
  function applyTheme(theme) {
    const resolved = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', resolved);
    try {
      localStorage.setItem(THEME_KEY, resolved);
    } catch {}
    const moon = $('#themeIconMoon');
    const sun = $('#themeIconSun');
    if (moon && sun) {
      moon.style.display = resolved === 'dark' ? 'none' : 'block';
      sun.style.display = resolved === 'dark' ? 'block' : 'none';
    }
    const mobileBtn = $('#mobileThemeToggleBtn');
    if (mobileBtn) {
      mobileBtn.textContent = resolved === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    showToast(`Switched to ${next} mode.`);
  }

  function initTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(current);
    const deskBtn = $('#themeToggleBtn');
    const mobBtn = $('#mobileThemeToggleBtn');
    if (deskBtn) deskBtn.addEventListener('click', toggleTheme);
    if (mobBtn) mobBtn.addEventListener('click', toggleTheme);
  }

  // Initialize App
  function init() {
    initTheme();
    updateBookingBadges();
    bindGlobalEvents();
    const initialHash = (window.location.hash || '#home').replace('#', '');
    navigate(initialHash);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
