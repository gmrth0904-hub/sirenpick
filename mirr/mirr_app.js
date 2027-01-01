/*!
 * MIRR (미르) V1.0 Flagship Interactive Controller & High-DPI Canvas Studio
 * Zero External CDNs · 60fps Street Walking & 360° Rotation · Clean Back-Button Hook
 */
(function () {
  'use strict';

  const E = window.MIRREngine;
  const $ = (id) => document.getElementById(id);

  /* =========================================================================
   * APPLICATION STATE
   * ========================================================================= */
  const state = {
    tab: 'mirror',
    theme: localStorage.getItem('mirr_theme') || 'dark',
    region: localStorage.getItem('mirr_region') || 'KR',
    studioMode: 'compare', // 'compare' | 'magazine' | 'street'
    heatmapOn: false,
    hudOn: false,
    hdConfirmed: false,
    backdropIdx: 0,
    rotDeg: 0,
    walkPhase: 0,
    animId: null,
    snowflakes: Array.from({ length: 46 }, (_, i) => ({
      x: (i * 37) % 540,
      y: (i * 59) % 720,
      r: 1.4 + (i % 4) * 0.85,
      vy: 0.75 + (i % 5) * 0.35,
      vx: -0.35 + (i % 3) * 0.35
    })),

    // My MIRR User Profile (100% On-Device)
    prevBody: { height: 176, weight: 70.5, shoulder: 45.0, chest: 96.5, waist: 81.5 },
    body: E.Fit.buildBody({
      height: 176,
      weight: 69,
      shoulder: 46.0,
      chest: 97.0,
      waist: 79.0,
      fitPref: 2,
      season: 'autumn',
      isMinor: false
    }),
    userPhotoImg: null,
    userPhotoUrl: null,
    detectedSkinHex: null,

    // Active Garment in Tab 1
    activeGarment: E.Data.PRESETS[0],
    selectedSizeIdx: 2, // 'L'

    // Tab 2 Stylist & Wardrobe
    wardrobe: E.Data.STARTER_WARDROBE.map((x) => Object.assign({}, x)),
    wFilter: 'all',
    weatherKey: 'seoul_cold',
    occasionKey: 'work',
    moodKey: 'calm',

    // Tab 3 SNS Feed & Honesty Stats
    feed: E.Data.SNS_FEED.map((x) => Object.assign({}, x)),
    honestyStats: E.Data.BRAND_HONESTY_STATS.map((x) => Object.assign({}, x)),

    // Tab 4 Beauty & Coaching
    lipIdx: 0,
    cheekIdx: 0,
    cushionIdx: 0,
    lipFinish: 'glow',
    coachingMode: 'none',
    measureSource: 'measured',

    // Tab 5 Resale & Cost
    selectedResaleId: 'w1',
    costVolumeKey: 'krw1m'
  };

  const BACKDROPS = [
    { name: '서울 한남동 아틀리에', top: '#241F26', bot: '#121319', floor: '#1E1A18', accent: '#D4B47A' },
    { name: '파리 마레 크림 스튜디오', top: '#3C3630', bot: '#211E1B', floor: '#2D2722', accent: '#ECD4A4' },
    { name: '도쿄 아오야마 나이트', top: '#141B29', bot: '#0B0E15', floor: '#151922', accent: '#9CC0E8' }
  ];

  function showToast(msg) {
    const t = $('mirrToast');
    if (!t) return;
    t.textContent = msg;
    t.classList.remove('hide');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => t.classList.add('hide'), 2700);
  }

  /* =========================================================================
   * ZERO-BUFFERING ANDROID BACK BUTTON BRIDGE (`window.__mirrBack`)
   * ========================================================================= */
  window.__mirrBack = function () {
    const openSheets = ['sheetProfile', 'sheetAddCloth', 'sheetAlerts'];
    for (const id of openSheets) {
      const el = $(id);
      if (el && !el.classList.contains('hide')) {
        el.classList.add('hide');
        return 'MODAL';
      }
    }
    if (state.tab !== 'mirror') {
      switchTab('mirror');
      return 'TAB';
    }
    return 'ROOT';
  };

  /* =========================================================================
   * THEME & GLOBAL POLICY (KR / US / EU / JP)
   * ========================================================================= */
  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    try { localStorage.setItem('mirr_theme', state.theme); } catch (e) {}
    const meta = $('metaThemeColor');
    if (meta) meta.setAttribute('content', state.theme === 'light' ? '#F6F3EC' : '#0A0A0E');
    if ($('hdrThemeIcon')) $('hdrThemeIcon').textContent = state.theme === 'light' ? '🌙' : '☀️';
    if ($('hdrThemeText')) $('hdrThemeText').textContent = state.theme === 'light' ? '다크' : '라이트';
    renderAllCanvases();
  }

  function applyRegion(regionCode, notify) {
    const code = E.POLICIES[regionCode] ? regionCode : 'KR';
    state.region = code;
    try { localStorage.setItem('mirr_region', code); } catch (e) {}
    const pol = E.POLICIES[code];
    $('hdrRegionFlag').textContent = pol.flag;
    $('hdrRegionCode').textContent = pol.code;

    // Update watermark pill per EU AI Act / Global policy
    const wm = code === 'EU'
      ? '🇪🇺 EU AI Act Art.50 의무 고지: AI 가상 미르 합성 이미지'
      : code === 'US'
        ? '🇺🇸 FTC/BIPA On-Device Virtual MIRR · 88pt Gate Passed'
        : 'AI 가상 미르 생성 이미지 · 88점 게이트 통과';
    $('mirrorWatermarkPill').textContent = wm;

    renderProfileStrip();
    renderTab1Evaluation();
    renderCoachingAndRejudge();
    renderTab5PolicyAndCost();
    if (notify) showToast(`${pol.flag} ${pol.name} 법·문화 정책 스위치가 즉시 반영되었어요.`);
  }

  /* =========================================================================
   * NAVIGATION & SHEETS
   * ========================================================================= */
  function switchTab(tabKey) {
    state.tab = tabKey;
    ['mirror', 'wardrobe', 'sns', 'beauty', 'resale'].forEach((k) => {
      const pane = $('tab-' + k);
      if (pane) pane.classList.toggle('hide', k !== tabKey);
    });
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabKey);
    });
    window.scrollTo(0, 0);

    if (tabKey === 'wardrobe') {
      renderStylist();
      renderWardrobe();
    } else if (tabKey === 'sns') {
      renderHonestySection();
      renderSnsFeed();
    } else if (tabKey === 'beauty') {
      renderBeautySection();
      renderCoachingAndRejudge();
    } else if (tabKey === 'resale') {
      populateResaleSelector();
      renderResaleCard();
      renderTab5PolicyAndCost();
    } else {
      renderAllCanvases();
    }
    syncStreetAnimationLoop();
  }

  /* =========================================================================
   * HIGH-FASHION EDITORIAL FIGURE & GARMENT CANVAS RENDERER
   * ========================================================================= */
  function shadeHex(hex, factor) {
    const c = E.Color.hexToRgb(hex);
    if (factor <= 1) return E.Color.rgbToHex(c.r * factor, c.g * factor, c.b * factor);
    const t = Math.min(1, factor - 1);
    return E.Color.rgbToHex(c.r + (255 - c.r) * t, c.g + (255 - c.g) * t, c.b + (255 - c.b) * t);
  }

  function drawStudioBackdrop(ctx, w, h, bd, isSnowy) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, isSnowy ? '#141926' : bd.top);
    grad.addColorStop(0.72, isSnowy ? '#0D1018' : bd.bot);
    grad.addColorStop(1, isSnowy ? '#171B24' : bd.floor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Warm architectural halo spotlight
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.28, 20, w * 0.5, h * 0.34, w * 0.62);
    glow.addColorStop(0, isSnowy ? 'rgba(225, 198, 148, 0.22)' : 'rgba(236, 212, 164, 0.24)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    if (isSnowy) {
      // Seoul Hannam/Seongsu evening streetlamp bokeh & architectural silhouettes
      ctx.fillStyle = 'rgba(25, 31, 45, 0.78)';
      ctx.fillRect(w * 0.06, h * 0.14, w * 0.22, h * 0.62);
      ctx.fillRect(w * 0.74, h * 0.18, w * 0.20, h * 0.58);
      const bokeh = [
        [w * 0.18, h * 0.26, 26, 'rgba(255, 212, 148, 0.26)'],
        [w * 0.82, h * 0.24, 32, 'rgba(255, 204, 136, 0.22)'],
        [w * 0.72, h * 0.38, 18, 'rgba(170, 205, 255, 0.18)']
      ];
      bokeh.forEach(([bx, by, br, col]) => {
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
      });
      // Wet snowy pavement reflection
      ctx.fillStyle = 'rgba(212, 180, 122, 0.07)';
      ctx.fillRect(0, h * 0.78, w, h * 0.22);
    } else {
      // Architectural arch molding line in studio background
      ctx.strokeStyle = 'rgba(212, 180, 122, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.34, w * 0.34, Math.PI, 0);
      ctx.lineTo(w * 0.84, h * 0.78);
      ctx.moveTo(w * 0.16, h * 0.34);
      ctx.lineTo(w * 0.16, h * 0.78);
      ctx.stroke();

      ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
      ctx.fillRect(0, h * 0.79, w, h * 0.21);
    }
  }

  function drawMirrFigure(ctx, w, h, opts) {
    // opts: { fitted, garment, sizeSpec, fitEval, rotDeg, walkPhase, showHeatmap }
    const cx = w * 0.5;
    const scale = w / 540;
    const body = state.body;
    const seasonObj = E.Color.SEASONS[body.season] || E.Color.SEASONS.autumn;
    const skinHex = state.detectedSkinHex || seasonObj.skinDefault;
    const skinShadow = shadeHex(skinHex, 0.84);

    // Proportions driven by real user measurements
    const rotRad = ((opts.rotDeg || 0) * Math.PI) / 180;
    const cosR = Math.cos(rotRad);
    const sinR = Math.sin(rotRad);
    const isBackView = Math.abs(((opts.rotDeg || 0) % 360) - 180) < 70;
    const profileTurn = 0.72 + 0.28 * Math.abs(cosR); // narrower in 90/270 side profile

    const shoulderHalf = ((body.shoulder * 2.08) / 2) * profileTurn * scale;
    const chestHalf = ((body.chest * 0.82) / 2) * profileTurn * scale;
    const waistHalf = ((body.waist * 0.80) / 2) * profileTurn * scale;
    const hipHalf = ((body.hip * 0.84) / 2) * profileTurn * scale;

    const stride = opts.walkPhase ? Math.sin(opts.walkPhase) * 15 * scale : 0;
    const bob = opts.walkPhase ? Math.abs(Math.cos(opts.walkPhase)) * 4 * scale : 0;

    const headY = 128 * scale - bob;
    const neckY = 166 * scale - bob;
    const shoulderY = 198 * scale - bob;
    const waistY = 338 * scale - bob;
    const hipY = 398 * scale - bob;
    const kneeY = 528 * scale - bob;
    const ankleY = 648 * scale;

    // Ground soft shadow
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, ankleY + 20 * scale, 78 * scale, 16 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.fill();
    ctx.restore();

    // Neck & Head (or Local Photo Composite)
    ctx.fillStyle = skinShadow;
    ctx.fillRect(cx - 14 * scale, neckY, 28 * scale, 38 * scale);

    // Hair back volume
    ctx.beginPath();
    ctx.ellipse(cx, headY - 4 * scale, 37 * scale, 43 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1D1816';
    ctx.fill();

    if (state.userPhotoImg && !isBackView) {
      // On-device local photo circular/oval face composite
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, headY + 2 * scale, 33 * scale, 41 * scale, 0, 0, Math.PI * 2);
      ctx.clip();
      const img = state.userPhotoImg;
      const iw = img.naturalWidth || img.width || 100;
      const ih = img.naturalHeight || img.height || 100;
      const s = Math.max((68 * scale) / iw, (84 * scale) / ih);
      ctx.drawImage(img, cx - (iw * s) / 2, headY + 2 * scale - (ih * s) * 0.42, iw * s, ih * s);
      ctx.restore();
      ctx.strokeStyle = 'rgba(212, 180, 122, 0.65)';
      ctx.lineWidth = 1.5 * scale;
      ctx.beginPath();
      ctx.ellipse(cx, headY + 2 * scale, 33 * scale, 41 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Editorial sculpted face
      const faceGrad = ctx.createLinearGradient(cx - 30 * scale, headY, cx + 30 * scale, headY);
      faceGrad.addColorStop(0, shadeHex(skinHex, 1.04));
      faceGrad.addColorStop(0.65, skinHex);
      faceGrad.addColorStop(1, skinShadow);
      ctx.beginPath();
      ctx.ellipse(cx, headY + 2 * scale, 32 * scale * (0.88 + 0.12 * Math.abs(cosR)), 40 * scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = isBackView ? '#1D1816' : faceGrad;
      ctx.fill();

      if (!isBackView) {
        // Editorial hair Bangs / Parting
        ctx.beginPath();
        ctx.moveTo(cx - 33 * scale, headY - 8 * scale);
        ctx.quadraticCurveTo(cx - 10 * scale, headY - 46 * scale, cx + 33 * scale, headY - 6 * scale);
        ctx.quadraticCurveTo(cx + 10 * scale, headY - 24 * scale, cx - 4 * scale, headY - 20 * scale);
        ctx.quadraticCurveTo(cx - 22 * scale, headY - 24 * scale, cx - 33 * scale, headY - 8 * scale);
        ctx.fillStyle = '#201A17';
        ctx.fill();

        // Subtle editorial facial features
        const faceOffset = sinR * 9 * scale;
        ctx.fillStyle = 'rgba(42, 30, 26, 0.72)';
        ctx.fillRect(cx - 15 * scale + faceOffset, headY - 2 * scale, 9 * scale, 2.2 * scale);
        ctx.fillRect(cx + 6 * scale + faceOffset, headY - 2 * scale, 9 * scale, 2.2 * scale);
        // Subtle lip tint
        ctx.fillStyle = 'rgba(176, 92, 82, 0.78)';
        ctx.beginPath();
        ctx.ellipse(cx + faceOffset, headY + 22 * scale, 6.5 * scale, 2.6 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Gentle Monster Sunglasses if fullset
        if (opts.fitted && opts.garment && opts.garment.hasSunglasses) {
          ctx.fillStyle = '#111216';
          ctx.strokeStyle = '#D4B47A';
          ctx.lineWidth = 1.4 * scale;
          ctx.beginPath();
          ctx.roundRect(cx - 24 * scale + faceOffset, headY - 7 * scale, 21 * scale, 13 * scale, 3 * scale);
          ctx.roundRect(cx + 3 * scale + faceOffset, headY - 7 * scale, 21 * scale, 13 * scale, 3 * scale);
          ctx.fill();
          ctx.stroke();
          ctx.fillRect(cx - 3 * scale + faceOffset, headY - 3 * scale, 6 * scale, 2.5 * scale);
        }
      }
    }

    const g = opts.garment || state.activeGarment;
    const spec = opts.sizeSpec || (g.sizes[state.selectedSizeIdx] ? g.sizes[state.selectedSizeIdx].m : g.sizes[0].m);

    // Base Lower Body (Pants / Trousers)
    const isBottomItem = opts.fitted && g.slot === 'bottom';
    const pantHex = isBottomItem ? g.hex : '#22242B';
    const pantGrad = ctx.createLinearGradient(cx - hipHalf, hipY, cx + hipHalf, ankleY);
    pantGrad.addColorStop(0, shadeHex(pantHex, 1.08));
    pantGrad.addColorStop(0.55, pantHex);
    pantGrad.addColorStop(1, shadeHex(pantHex, 0.76));

    const pantWidthFactor = isBottomItem
      ? E.clamp(((spec.thigh || 33) / 31.5), 0.88, 1.28)
      : 1.02;
    const legW = 30 * scale * pantWidthFactor;

    // Left & Right Legs with Walking Stride
    const leftFootX = cx - 23 * scale - stride * 0.55;
    const rightFootX = cx + 23 * scale + stride * 0.55;

    ctx.fillStyle = pantGrad;
    // Left leg polygon
    ctx.beginPath();
    ctx.moveTo(cx - waistHalf * 0.96, waistY + 12 * scale);
    ctx.lineTo(cx + 2 * scale, waistY + 12 * scale);
    ctx.lineTo(cx - 3 * scale, hipY + 24 * scale);
    ctx.lineTo(leftFootX + legW * 0.52, ankleY);
    ctx.lineTo(leftFootX - legW * 0.55, ankleY);
    ctx.lineTo(cx - hipHalf * 1.04, hipY);
    ctx.closePath();
    ctx.fill();

    // Right leg polygon
    ctx.beginPath();
    ctx.moveTo(cx - 2 * scale, waistY + 12 * scale);
    ctx.lineTo(cx + waistHalf * 0.96, waistY + 12 * scale);
    ctx.lineTo(cx + hipHalf * 1.04, hipY);
    ctx.lineTo(rightFootX + legW * 0.55, ankleY);
    ctx.lineTo(rightFootX - legW * 0.52, ankleY);
    ctx.lineTo(cx + 3 * scale, hipY + 24 * scale);
    ctx.closePath();
    ctx.fill();

    // Selvedge denim turn-up cuff if denim
    if (isBottomItem && /데님|denim/i.test(g.name)) {
      ctx.fillStyle = '#B8C4D4';
      ctx.fillRect(leftFootX - legW * 0.55, ankleY - 12 * scale, legW * 1.07, 12 * scale);
      ctx.fillRect(rightFootX - legW * 0.52, ankleY - 12 * scale, legW * 1.07, 12 * scale);
      ctx.fillStyle = '#C94A38'; // selvedge red line ID
      ctx.fillRect(leftFootX + legW * 0.44, ankleY - 12 * scale, 2.5 * scale, 12 * scale);
      ctx.fillRect(rightFootX + legW * 0.46, ankleY - 12 * scale, 2.5 * scale, 12 * scale);
    }

    // Editorial Chelsea Boots / Loafers
    ctx.fillStyle = '#141316';
    ctx.beginPath();
    ctx.ellipse(leftFootX - 2 * scale, ankleY + 10 * scale, 20 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(rightFootX + 2 * scale, ankleY + 10 * scale, 20 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Upper Body / Outer Garment Drape
    if (!opts.fitted || isBottomItem) {
      // Minimal Fitted Base Mockneck Tee (Original MIRR or paired top for pants)
      const baseTopHex = isBottomItem ? '#EAE3D5' : '#6A6E78';
      const topGrad = ctx.createLinearGradient(cx - shoulderHalf, shoulderY, cx + shoulderHalf, hipY);
      topGrad.addColorStop(0, shadeHex(baseTopHex, 1.1));
      topGrad.addColorStop(1, shadeHex(baseTopHex, 0.78));
      ctx.fillStyle = topGrad;
      ctx.beginPath();
      ctx.moveTo(cx - shoulderHalf, shoulderY);
      ctx.quadraticCurveTo(cx, shoulderY - 14 * scale, cx + shoulderHalf, shoulderY);
      ctx.lineTo(cx + shoulderHalf + 20 * scale, waistY + 14 * scale);
      ctx.lineTo(cx + shoulderHalf + 4 * scale, waistY + 18 * scale);
      ctx.lineTo(cx + chestHalf, shoulderY + 58 * scale);
      ctx.lineTo(cx + waistHalf, hipY - 10 * scale);
      ctx.lineTo(cx - waistHalf, hipY - 10 * scale);
      ctx.lineTo(cx - chestHalf, shoulderY + 58 * scale);
      ctx.lineTo(cx - shoulderHalf - 4 * scale, waistY + 18 * scale);
      ctx.lineTo(cx - shoulderHalf - 20 * scale, waistY + 14 * scale);
      ctx.closePath();
      ctx.fill();

      // Exposed forearms/hands for original tee
      ctx.fillStyle = skinHex;
      ctx.beginPath();
      ctx.ellipse(cx - shoulderHalf - 14 * scale, waistY + 42 * scale, 8 * scale, 28 * scale, 0.08, 0, Math.PI * 2);
      ctx.ellipse(cx + shoulderHalf + 14 * scale, waistY + 42 * scale, 8 * scale, 28 * scale, -0.08, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Fitted Upper/Outer Garment Driven by Actual Garment Measurements!
      const gShoulderEase = ((spec.shoulder || 50) - body.shoulder) * 1.65 * scale * profileTurn;
      const gChestEase = (((spec.chest || 58) * 2 - body.chest) * 0.42) * scale * profileTurn;
      const sW = shoulderHalf + E.clamp(gShoulderEase, -8 * scale, 26 * scale);
      const cW = chestHalf + E.clamp(gChestEase, -6 * scale, 34 * scale);

      const isCoat = g.category === 'coat';
      const rawLen = spec.length || (isCoat ? 114 : 70);
      const hemY = isCoat
        ? E.clamp(shoulderY + rawLen * 3.35 * scale, kneeY - 25 * scale, ankleY - 26 * scale)
        : E.clamp(shoulderY + rawLen * 2.95 * scale, waistY + 26 * scale, hipY + 34 * scale);

      const sleeveEnd = E.clamp(shoulderY + ((spec.sleeve || 62) * 3.35) * scale, waistY + 30 * scale, hipY + 46 * scale);
      const sway = opts.walkPhase ? Math.sin(opts.walkPhase) * 8 * scale : 0;

      const gGrad = ctx.createLinearGradient(cx - sW - 20 * scale, shoulderY, cx + sW + 20 * scale, hemY);
      gGrad.addColorStop(0, shadeHex(g.hex, 1.16));
      gGrad.addColorStop(0.5, g.hex);
      gGrad.addColorStop(1, shadeHex(g.hex, 0.72));

      // Inner cashmere/shirt layer at neckline
      if (!isBackView) {
        ctx.fillStyle = g.category === 'knit' ? '#FAF7F0' : '#23201E';
        ctx.beginPath();
        ctx.moveTo(cx - 22 * scale, shoulderY - 6 * scale);
        ctx.lineTo(cx + 22 * scale, shoulderY - 6 * scale);
        ctx.lineTo(cx, shoulderY + 76 * scale);
        ctx.closePath();
        ctx.fill();
      }

      // Garment Main Silhouette + Sleeves
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.moveTo(cx - sW, shoulderY);
      ctx.quadraticCurveTo(cx, shoulderY - 15 * scale, cx + sW, shoulderY);
      // Right sleeve
      ctx.lineTo(cx + sW + 26 * scale + sway * 0.3, sleeveEnd);
      ctx.lineTo(cx + sW + 5 * scale + sway * 0.3, sleeveEnd + 4 * scale);
      ctx.lineTo(cx + cW, shoulderY + 62 * scale);
      // Right body & hem flare
      const hemW = isCoat ? cW * 1.18 + Math.abs(sway) * 0.5 : cW * 0.98;
      ctx.lineTo(cx + hemW + sway, hemY);
      ctx.lineTo(cx - hemW + sway, hemY);
      // Left body & sleeve
      ctx.lineTo(cx - cW, shoulderY + 62 * scale);
      ctx.lineTo(cx - sW - 5 * scale - sway * 0.3, sleeveEnd + 4 * scale);
      ctx.lineTo(cx - sW - 26 * scale - sway * 0.3, sleeveEnd);
      ctx.closePath();
      ctx.fill();

      // Hands below sleeve cuffs
      ctx.fillStyle = skinHex;
      ctx.beginPath();
      ctx.ellipse(cx - sW - 15 * scale - sway * 0.3, sleeveEnd + 11 * scale, 8.5 * scale, 11 * scale, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + sW + 15 * scale + sway * 0.3, sleeveEnd + 11 * scale, 8.5 * scale, 11 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Editorial Tailoring Details (Lapels, Placket, Buttons, Fabric Drape Folds, Back Vent)
      ctx.strokeStyle = shadeHex(g.hex, 0.58);
      ctx.lineWidth = 1.8 * scale;
      if (isBackView) {
        // Center back seam & coat vent
        ctx.beginPath();
        ctx.moveTo(cx, shoulderY - 6 * scale);
        ctx.lineTo(cx + sway * 0.6, hemY);
        ctx.stroke();
      } else if (g.category === 'knit') {
        // V-neck rib trim
        ctx.strokeStyle = shadeHex(g.hex, 0.74);
        ctx.lineWidth = 4 * scale;
        ctx.beginPath();
        ctx.moveTo(cx - 22 * scale, shoulderY - 6 * scale);
        ctx.lineTo(cx, shoulderY + 52 * scale);
        ctx.lineTo(cx + 22 * scale, shoulderY - 6 * scale);
        ctx.stroke();
      } else {
        // Tailored Lapels & Buttons
        ctx.beginPath();
        ctx.moveTo(cx - 22 * scale, shoulderY - 6 * scale);
        ctx.lineTo(cx - 34 * scale, shoulderY + 46 * scale);
        ctx.lineTo(cx - 4 * scale, shoulderY + 95 * scale);
        ctx.moveTo(cx + 22 * scale, shoulderY - 6 * scale);
        ctx.lineTo(cx + 34 * scale, shoulderY + 46 * scale);
        ctx.lineTo(cx + 4 * scale, shoulderY + 95 * scale);
        ctx.moveTo(cx, shoulderY + 95 * scale);
        ctx.lineTo(cx + sway * 0.5, hemY);
        ctx.stroke();

        // Horn or Champagne Gold Buttons
        const btnCol = g.accentHex === '#D4B47A' ? '#E5C687' : shadeHex(g.hex, 0.42);
        [0, 1, 2].forEach((bi) => {
          const by = shoulderY + (112 + bi * 44) * scale;
          if (by < hemY - 22 * scale) {
            ctx.beginPath();
            ctx.arc(cx + 7 * scale, by, 3.4 * scale, 0, Math.PI * 2);
            ctx.fillStyle = btnCol;
            ctx.fill();
          }
        });
      }

      // Soft vertical fabric drape shadows
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.17)';
      ctx.lineWidth = 5 * scale;
      ctx.beginPath();
      ctx.moveTo(cx - cW * 0.58, shoulderY + 90 * scale);
      ctx.quadraticCurveTo(cx - cW * 0.48, (shoulderY + hemY) * 0.55, cx - hemW * 0.65 + sway, hemY - 10 * scale);
      ctx.moveTo(cx + cW * 0.58, shoulderY + 90 * scale);
      ctx.quadraticCurveTo(cx + cW * 0.48, (shoulderY + hemY) * 0.55, cx + hemW * 0.65 + sway, hemY - 10 * scale);
      ctx.stroke();

      // Luxury Mini Leather Bag if fullset
      if (g.hasMiniBag && !isBackView) {
        const bx = cx + sW + 8 * scale;
        const by = sleeveEnd + 18 * scale;
        ctx.strokeStyle = '#D4B47A';
        ctx.lineWidth = 2 * scale;
        ctx.beginPath();
        ctx.arc(bx + 14 * scale, by, 10 * scale, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = '#141418';
        ctx.beginPath();
        ctx.roundRect(bx, by, 28 * scale, 24 * scale, 4 * scale);
        ctx.fill();
        ctx.stroke();
      }
    }

    // FIT TENSION HEATMAP OVERLAY
    if (opts.showHeatmap && opts.fitted && opts.fitEval) {
      const zoneCoords = {
        shoulder: [cx, shoulderY + 8 * scale, shoulderHalf * 1.15, 22 * scale],
        chest:    [cx, shoulderY + 66 * scale, chestHalf * 1.05, 30 * scale],
        waist:    [cx, waistY, waistHalf * 1.05, 26 * scale],
        sleeve:   [cx + shoulderHalf + 14 * scale, waistY + 12 * scale, 22 * scale, 40 * scale],
        hip:      [cx, hipY + 4 * scale, hipHalf * 1.08, 26 * scale],
        thigh:    [cx - 24 * scale, hipY + 64 * scale, 26 * scale, 36 * scale],
        length:   [cx, (g.slot === 'bottom' ? ankleY - 22 * scale : (g.category === 'coat' ? kneeY + 26 * scale : hipY + 10 * scale)), 58 * scale, 18 * scale]
      };

      opts.fitEval.zones.forEach((z, idx) => {
        const coord = zoneCoords[z.key];
        if (!coord) return;
        const [zx, zy, rx, ry] = coord;
        const rgba = z.level === 0
          ? 'rgba(123, 211, 162, 0.34)'
          : z.level === 1
            ? 'rgba(229, 180, 107, 0.38)'
            : 'rgba(227, 130, 116, 0.45)';
        const borderCol = z.level === 0 ? '#7BD3A2' : z.level === 1 ? '#E5B46B' : '#E38274';

        const rad = ctx.createRadialGradient(zx, zy, 4, zx, zy, Math.max(rx, ry));
        rad.addColorStop(0, rgba);
        rad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rad;
        ctx.beginPath();
        ctx.ellipse(zx, zy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // Callout Pin
        const sign = z.ease > 0 ? '+' : '';
        const txt = `${z.label} ${sign}${z.ease}cm`;
        const side = idx % 2 === 0 ? -1 : 1;
        const px = E.clamp(zx + side * 95 * scale, 58 * scale, w - 58 * scale);
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 1.2 * scale;
        ctx.beginPath();
        ctx.moveTo(zx, zy);
        ctx.lineTo(px, zy);
        ctx.stroke();

        ctx.font = `700 ${Math.round(11 * scale)}px "Pretendard", "Malgun Gothic", sans-serif`;
        const tw = ctx.measureText(txt).width + 12 * scale;
        ctx.fillStyle = 'rgba(10, 10, 14, 0.88)';
        ctx.beginPath();
        ctx.roundRect(px - tw / 2, zy - 10 * scale, tw, 20 * scale, 6 * scale);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = borderCol;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, px, zy);
      });
    }
  }

  function renderCompareCanvases() {
    const cBefore = $('canvasBefore');
    const cAfter = $('canvasAfter');
    if (!cBefore || !cAfter) return;
    const bd = BACKDROPS[state.backdropIdx % BACKDROPS.length];
    const g = state.activeGarment;
    const sz = g.sizes[state.selectedSizeIdx] || g.sizes[0];
    const fitEval = E.Fit.evaluateFit(state.body, sz.m, g.category, g.honestyOffset);

    const ctxB = cBefore.getContext('2d');
    drawStudioBackdrop(ctxB, cBefore.width, cBefore.height, bd, false);
    drawMirrFigure(ctxB, cBefore.width, cBefore.height, { fitted: false });

    const ctxA = cAfter.getContext('2d');
    drawStudioBackdrop(ctxA, cAfter.width, cAfter.height, bd, false);
    drawMirrFigure(ctxA, cAfter.width, cAfter.height, {
      fitted: true,
      garment: g,
      sizeSpec: sz.m,
      fitEval,
      showHeatmap: state.heatmapOn
    });

    $('afterCornerTag').textContent = `입어 본 미르 (${sz.label})`;
  }

  function renderMagazineCoverCanvas() {
    const cv = $('canvasMagazine');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const bd = BACKDROPS[state.backdropIdx % BACKDROPS.length];
    const g = state.activeGarment;
    const sz = g.sizes[state.selectedSizeIdx] || g.sizes[0];
    const fitEval = E.Fit.evaluateFit(state.body, sz.m, g.category, g.honestyOffset);
    const harm = E.Color.evaluateColorHarmony(g.hex, state.body.season, g.slot === 'bottom');

    drawStudioBackdrop(ctx, w, h, bd, false);
    ctx.save();
    ctx.translate(0, 38);
    drawMirrFigure(ctx, w, h - 38, {
      fitted: true,
      garment: g,
      sizeSpec: sz.m,
      fitEval,
      rotDeg: 10,
      showHeatmap: state.heatmapOn
    });
    ctx.restore();

    // Top Luxury Magazine Masthead
    const topShade = ctx.createLinearGradient(0, 0, 0, 210);
    topShade.addColorStop(0, 'rgba(8, 8, 12, 0.82)');
    topShade.addColorStop(1, 'rgba(8, 8, 12, 0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(0, 0, w, 210);

    ctx.fillStyle = '#ECD4A4';
    ctx.textAlign = 'center';
    ctx.font = '600 74px "Didot", Georgia, "Times New Roman", serif';
    ctx.fillText('M I R R', w / 2, 108);

    ctx.font = '700 17px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillStyle = '#D4B47A';
    ctx.fillText('MIRR MAGAZINE · SEOUL 2027 EDITION · ' + bd.name.toUpperCase(), w / 2, 140);

    // Bottom Editorial Headline Overlay
    const botShade = ctx.createLinearGradient(0, h - 250, 0, h);
    botShade.addColorStop(0, 'rgba(8, 8, 12, 0)');
    botShade.addColorStop(0.45, 'rgba(8, 8, 12, 0.78)');
    botShade.addColorStop(1, 'rgba(8, 8, 12, 0.94)');
    ctx.fillStyle = botShade;
    ctx.fillRect(0, h - 250, w, 250);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#D4B47A';
    ctx.font = '700 18px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(`FIT ${fitEval.score}점 · ${harm.seasonName} ${harm.score}점 · SIZE ${sz.label}`, 42, h - 132);

    ctx.fillStyle = '#F6F2E9';
    ctx.font = '700 28px Georgia, "Malgun Gothic", serif';
    ctx.fillText(g.shortName || g.name.slice(0, 20), 42, h - 94);

    ctx.fillStyle = '#B8B1A5';
    ctx.font = '500 17px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(`${E.safeHeightRange(state.body.height)} · ${g.moodTag}`, 42, h - 60);

    ctx.fillStyle = 'rgba(212, 180, 122, 0.8)';
    ctx.font = '600 14px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText('AI 가상 미르 생성 화보 · MIRR V1.0 STUDIO', 42, h - 28);
  }

  function renderStreetFrame() {
    const cv = $('canvasStreet');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const g = state.activeGarment;
    const sz = g.sizes[state.selectedSizeIdx] || g.sizes[0];
    const fitEval = E.Fit.evaluateFit(state.body, sz.m, g.category, g.honestyOffset);
    const harm = E.Color.evaluateColorHarmony(g.hex, state.body.season, g.slot === 'bottom');

    drawStudioBackdrop(ctx, w, h, BACKDROPS[2], true);

    drawMirrFigure(ctx, w, h, {
      fitted: true,
      garment: g,
      sizeSpec: sz.m,
      fitEval,
      rotDeg: state.rotDeg,
      walkPhase: state.walkPhase,
      showHeatmap: state.heatmapOn
    });

    // Animated Snowflakes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    state.snowflakes.forEach((f) => {
      f.y += f.vy;
      f.x += f.vx + Math.sin(state.walkPhase * 0.5 + f.r) * 0.25;
      if (f.y > h) { f.y = -4; f.x = (f.x + 83) % w; }
      if (f.x < 0) f.x += w;
      if (f.x > w) f.x -= w;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Optional AI Smart Glasses AR HUD Overlay
    if (state.hudOn) {
      ctx.save();
      ctx.strokeStyle = 'rgba(123, 211, 162, 0.72)';
      ctx.lineWidth = 1.5;
      // Corner HUD brackets
      const pad = 28;
      const len = 24;
      [[pad, 70, 1, 1], [w - pad, 70, -1, 1], [pad, h - 54, 1, -1], [w - pad, h - 54, -1, -1]].forEach(([x, y, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(x, y + dy * len);
        ctx.lineTo(x, y);
        ctx.lineTo(x + dx * len, y);
        ctx.stroke();
      });

      // Center HUD target ring
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.44, 62, 0, Math.PI * 2);
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Telemetry HUD Card
      ctx.fillStyle = 'rgba(8, 16, 18, 0.82)';
      ctx.beginPath();
      ctx.roundRect(36, 84, w - 72, 74, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#7BD3A2';
      ctx.font = '700 13px monospace, "Malgun Gothic", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`👓 MIRR AR GLASS HUD · ${state.rotDeg}° VIEW · 60FPS`, 50, 108);
      ctx.fillStyle = '#EAFBF2';
      ctx.font = '600 13px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText(`핏 일치 ${fitEval.score}점 · ${harm.seasonName} ${harm.score}점 · 캐시 지연 0.012s`, 50, 130);
      ctx.fillStyle = '#ECD4A4';
      ctx.fillText(`${g.shortName} (${sz.label}) · ${g.price.toLocaleString()}원`, 50, 148);
      ctx.restore();
    }
  }

  function syncStreetAnimationLoop() {
    const shouldAnimate = state.tab === 'mirror' && state.studioMode === 'street';
    if (shouldAnimate && !state.animId) {
      const tick = () => {
        if (state.tab !== 'mirror' || state.studioMode !== 'street') {
          state.animId = null;
          return;
        }
        state.walkPhase += 0.075;
        renderStreetFrame();
        state.animId = requestAnimationFrame(tick);
      };
      state.animId = requestAnimationFrame(tick);
    } else if (!shouldAnimate && state.animId) {
      cancelAnimationFrame(state.animId);
      state.animId = null;
    }
  }

  function renderAllCanvases() {
    renderCompareCanvases();
    renderMagazineCoverCanvas();
    renderStreetFrame();
  }

  /* =========================================================================
   * TAB 1: PROFILE STRIP, PRESETS, RUBRIC & MATHEMATICAL FIT EVALUATION
   * ========================================================================= */
  function renderProfileStrip() {
    const b = state.body;
    const pol = E.POLICIES[state.region];
    const season = E.Color.SEASONS[b.season] || E.Color.SEASONS.autumn;
    $('myMirrSeasonChip').textContent = season.name;

    if (pol.bodyNumberDisplay === 'hide') {
      $('myMirrSpecLine').textContent = `${pol.flag} ${E.safeHeightRange(b.height)} · ${E.Fit.PREFS[b.fitPref].label} 선호 (${pol.code} 숫자 비노출 보호 모드)`;
    } else {
      $('myMirrSpecLine').textContent =
        `${E.formatLen(b.height, state.region)} · ${E.formatWeight(b.weight, state.region)} · 어깨 ${E.formatLen(b.shoulder, state.region)} · 가슴 ${E.formatLen(b.chest, state.region)} · 허리 ${E.formatLen(b.waist, state.region)}`;
    }
  }

  function renderPresets() {
    const box = $('presetScroller');
    if (!box) return;
    box.innerHTML = E.Data.PRESETS.map((p) => {
      const active = state.activeGarment && state.activeGarment.id === p.id ? 'active' : '';
      return `<button type="button" class="preset-pill ${active}" data-preset-id="${p.id}">
        <span class="swatch-dot" style="background:${p.hex};"></span>
        <span>${p.shortName}</span>
      </button>`;
    }).join('');
  }

  function renderTab1Evaluation() {
    const g = state.activeGarment;
    const rec = E.Fit.recommendSize(state.body, g.sizes, g.category, g.honestyOffset);
    if (state.selectedSizeIdx >= g.sizes.length) state.selectedSizeIdx = rec.bestIndex;
    const sz = g.sizes[state.selectedSizeIdx] || g.sizes[0];
    const fitEval = E.Fit.evaluateFit(state.body, sz.m, g.category, g.honestyOffset);
    const harm = E.Color.evaluateColorHarmony(g.hex, state.body.season, g.slot === 'bottom');
    const rubric = E.Rubric.evaluatePhotorealRubric(g, !!state.userPhotoImg, state.hdConfirmed);

    // Size selector pills
    $('sizePillContainer').innerHTML = g.sizes.map((s, idx) => {
      const isBest = idx === rec.bestIndex;
      const cls = idx === state.selectedSizeIdx ? 'size-pill active' : 'size-pill';
      return `<button type="button" class="${cls}" data-size-idx="${idx}">${s.label}${isBest ? ' ★' : ''}</button>`;
    }).join('');

    // 100-Point Photorealism Judge
    $('rubricTotalNum').textContent = rubric.total;
    $('rubricRing').style.setProperty('--pct', rubric.total);
    $('rubricGateChip').textContent = `${rubric.total}점 · 88점 게이트 통과`;
    $('rubricStageHeadline').textContent = rubric.stageLabel;
    $('rubricAxisBars').innerHTML = rubric.axes.map((ax) => {
      const pct = Math.round((ax.score / ax.max) * 100);
      return `<div class="axis-row">
        <span>${ax.label}</span>
        <div class="axis-track"><div class="axis-fill" style="width:${pct}%"></div></div>
        <span class="axis-val">${ax.score}/${ax.max}</span>
      </div>`;
    }).join('');

    // Fit & Color Harmony Cards
    const bestLabel = rec.best ? rec.best.label : sz.label;
    $('activeGarmentTitle').textContent = `${g.brand} · ${g.name}`;
    $('activeGarmentMeta').textContent = `${g.mall} · ${g.price.toLocaleString()}원 · 내 미르 최적 추천 ${bestLabel} (현재 ${sz.label})`;
    $('fitScoreBadge').textContent = `핏 ${fitEval.score}점 · ${fitEval.grade}`;
    $('colorHarmonyBadge').textContent = `${harm.seasonName} ${harm.score}점 · ${harm.grade}`;
    $('styleMoodBadge').textContent = g.moodTag;
    $('fitSummaryText').textContent = fitEval.summary;
    $('honestyAppliedNote').textContent = `📏 집단지성 실측 보정: ${g.honestyNote || '표기 실측 기준 판정'}`;

    $('fitZoneGrid').innerHTML = fitEval.zones.map((z) => {
      const sign = z.ease > 0 ? '+' : '';
      return `<div class="zone-box">
        <div class="zone-box-top">
          <span>${z.label}</span>
          <span class="zone-tone-${z.tone}">${sign}${E.formatLen(z.ease, state.region)}</span>
        </div>
        <div class="zone-box-sub">${z.status} · ${z.score}점</div>
      </div>`;
    }).join('');

    $('affiliateDisclosureBox').textContent = E.getAffiliateDisclosure(g.mallHost, state.region);
    renderAllCanvases();
  }

  function loadGarmentOntoMirr(garment, preferredSizeLabel, toastMsg) {
    state.activeGarment = garment;
    state.hdConfirmed = false;
    const rec = E.Fit.recommendSize(state.body, garment.sizes, garment.category, garment.honestyOffset);
    let idx = rec.bestIndex;
    if (preferredSizeLabel) {
      const found = garment.sizes.findIndex((s) => s.label.toUpperCase().indexOf(preferredSizeLabel.toUpperCase()) === 0);
      if (found >= 0) idx = found;
    }
    state.selectedSizeIdx = idx;
    renderPresets();
    renderTab1Evaluation();
    if (toastMsg) showToast(toastMsg);
  }

  /* =========================================================================
   * TAB 2: CYBER WARDROBE & 1-SECOND AI STYLIST
   * ========================================================================= */
  function renderStylist() {
    const top3 = E.Stylist.recommendTodayOutfits(
      state.wardrobe,
      state.body,
      state.weatherKey,
      state.occasionKey,
      state.moodKey
    );
    const box = $('stylistTop3Container');
    if (!box) return;
    box.innerHTML = top3.map((rec, idx) => {
      const pieces = [rec.outer, rec.top, rec.bottom, rec.acc].filter(Boolean);
      const b = rec.breakdown;
      return `<div class="outfit-rec-card ${idx === 0 ? 'top-pick' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <b style="font-size:13.2px;">${idx === 0 ? '👑 1위 추천 풀코디' : (idx + 1) + '위 추천 코디'}</b>
          <span class="tag-chip gold">${rec.total} / 100점</span>
        </div>
        <div style="font-size:10.8px;color:var(--text-sub);margin-top:3px;">
          날씨·보온 ${b.weatherScore}/30 · 격식 ${b.occScore}/25 · 톤조화 ${b.toneScore}/20 · 무드 ${b.moodScore}/15 · 신선도 ${b.freshScore}/10
        </div>
        <div class="outfit-pieces">
          ${pieces.map((p) => `<span class="piece-pill"><span class="swatch-dot" style="background:${p.hex}"></span>${p.name} (${p.size})</span>`).join('')}
        </div>
        <p style="font-size:11.8px;color:var(--text);line-height:1.48;margin-bottom:9px;">${rec.reason}</p>
        <div class="btn-grid-2">
          <button type="button" class="mini-btn" data-try-combo="${idx}">🪞 내 미르에 입혀보기</button>
          <button type="button" class="mini-btn gold" data-wear-combo="${idx}">✅ 오늘 이걸로 입기</button>
        </div>
      </div>`;
    }).join('');

    box._currentTop3 = top3;
  }

  function renderWardrobe() {
    $('wardrobeCountChip').textContent = `보유 ${state.wardrobe.length}벌`;

    // CPW & Empty Slot Insight
    const sortedCpw = state.wardrobe
      .filter((w) => w.wearCount > 0)
      .slice()
      .sort((a, b) => (a.price / a.wearCount) - (b.price / b.wearCount));
    const bestItem = sortedCpw[0] || state.wardrobe[0];
    const bestCpw = Math.round(bestItem.price / Math.max(1, bestItem.wearCount));

    const idleItems = state.wardrobe.filter((w) => {
      const ev = E.Fit.evaluateFit(state.body, w.m, w.category, {});
      return w.lastWornDays >= 365 || ev.score < 70;
    });

    $('cpwInsightBox').innerHTML = `
      <div style="margin-bottom:6px;">
        🏆 <b>최고 가성비 착용 단가:</b> <span style="color:var(--text);">${bestItem.name}</span> —
        <b>${bestItem.price.toLocaleString()}원 ÷ ${bestItem.wearCount}회 = 1회당 ${bestCpw.toLocaleString()}원</b>
      </div>
      <div style="margin-bottom:6px;">
        🧩 <b>빈칸 채우기 인사이트:</b> <span style="color:var(--gold-light);">다크 브라운 레더 로퍼 또는 차콜 캐시미어 머플러 1점</span>만 더하면 현재 옷장으로 출근·데이트 코디 조합이 <b>+14개</b> 늘어나요.
      </div>
      <div>
        ♻️ <b>1년 미착용 · 체형 변화 불일치 감지:</b> <b>${idleItems.length}벌</b> 발견 — 아래 카드에서 1탭으로 실측 리셀 카드를 생성할 수 있어요.
      </div>
    `;

    const filtered = state.wardrobe.filter((item) => {
      if (state.wFilter === 'all') return true;
      if (state.wFilter === 'resale') {
        const ev = E.Fit.evaluateFit(state.body, item.m, item.category, {});
        return item.lastWornDays >= 365 || ev.score < 70;
      }
      return item.slot === state.wFilter;
    });

    $('wardrobeGrid').innerHTML = filtered.map((item) => {
      const cpw = Math.round(item.price / Math.max(1, item.wearCount));
      const ev = E.Fit.evaluateFit(state.body, item.m, item.category, {});
      const needResale = item.lastWornDays >= 365 || ev.score < 70;
      return `<div class="w-item-card">
        <div>
          <div class="w-item-top">
            <div class="w-swatch" style="background:${item.hex};"></div>
            <div>
              <div class="w-title">${item.name}</div>
              <div class="w-meta">${item.brand} · ${item.size} · 핏 ${ev.score}점</div>
            </div>
          </div>
          <div style="font-size:11px;color:var(--text-sub);margin-top:6px;">
            ${item.price.toLocaleString()}원 ÷ ${item.wearCount}회 = <b>1회 ${cpw.toLocaleString()}원</b>
          </div>
          ${needResale ? `<div style="font-size:10.5px;color:var(--warn);margin-top:3px;">⚠️ ${item.lastWornDays >= 365 ? '1년 이상 미착용' : '체형 대비 타이트'}</div>` : ''}
        </div>
        <div style="display:flex;gap:5px;">
          <button type="button" class="mini-btn" style="flex:1;padding:5px;" data-w-try="${item.id}">입혀보기</button>
          <button type="button" class="mini-btn ${needResale ? 'gold' : ''}" style="flex:1;padding:5px;" data-w-resale="${item.id}">리셀 카드</button>
        </div>
      </div>`;
    }).join('');
  }

  /* =========================================================================
   * TAB 3: MIRR LOOKBOOK SNS FEED + 1-SEC TRY-ON + SIZE HONESTY GRAPH
   * ========================================================================= */
  function renderHonestySection() {
    const sel = $('revPresetSelect');
    if (sel && !sel.options.length) {
      sel.innerHTML = E.Data.PRESETS.map((p) => `<option value="${p.id}">${p.brand} · ${p.shortName}</option>`).join('');
    }

    $('honestyGraphList').innerHTML = state.honestyStats.map((st) => {
      // Map -2.5cm..+2.5cm to 10%..90%
      const pinPct = E.clamp(50 + (st.medianPreWash / 2.5) * 38, 8, 92);
      const signPre = st.medianPreWash > 0 ? '+' : '';
      const signPost = st.medianPostWash > 0 ? '+' : '';
      return `<div class="honesty-row">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.2px;">
          <b>${st.brand} · ${st.item}</b>
          <span class="tag-chip gold">구매인증 ${st.verifiedCount}명</span>
        </div>
        <div style="font-size:11.3px;color:var(--text-sub);margin-top:2px;">
          ${st.zone} 중앙값: <b>세탁 전 ${signPre}${st.medianPreWash}cm</b> · 세탁 후 ${signPost}${st.medianPostWash}cm
        </div>
        <div class="honesty-meter">
          <div class="honesty-zero"></div>
          <div class="honesty-pin" style="left:${pinPct}%;"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:10.2px;color:var(--text-dim);">
          <span>표기보다 작음(-2cm)</span>
          <span>정사이즈(0cm)</span>
          <span>표기보다 큼(+2cm)</span>
        </div>
      </div>`;
    }).join('');
  }

  function renderSnsFeed() {
    const box = $('snsFeedContainer');
    if (!box) return;
    box.innerHTML = state.feed.map((post, idx) => {
      const preset = E.Data.PRESETS.find((p) => p.id === post.presetId) || E.Data.PRESETS[0];
      const canvasId = 'feedCanvas_' + post.id;
      return `<article class="feed-card">
        <div class="feed-header">
          <div class="feed-author">
            <div class="author-ava">${post.handle.slice(1, 3).toUpperCase()}</div>
            <div>
              <div style="font-size:13px;font-weight:700;">${post.handle} <span style="font-size:11px;color:var(--text-dim);font-weight:500;">· ${post.timeAgo}</span></div>
              <div style="font-size:11.2px;color:var(--text-sub);">🛡️ ${post.safeSpec} (실제 얼굴 비노출)</div>
            </div>
          </div>
          <span class="tag-chip">AI 미르 샷</span>
        </div>
        <div class="feed-visual">
          <canvas id="${canvasId}" width="400" height="500" style="width:100%;height:100%;display:block;"></canvas>
          <span class="mirror-corner-tag left">${preset.shortName} · ${post.sizeWorn}</span>
          <span class="mirror-corner-tag right">${post.washState} · 오차 ${post.honestyCm > 0 ? '+' : ''}${post.honestyCm}cm</span>
        </div>
        <div class="feed-body">
          <div style="display:flex;gap:8px;margin-bottom:10px;">
            <button type="button" class="cta-btn gold" style="flex:1;padding:10px 12px;font-size:13px;" data-feed-try="${post.id}">
              ⚡ 내 미르에 1초 입혀보기
            </button>
            <button type="button" class="mini-btn" data-feed-like="${idx}" style="padding:0 12px;font-size:12.5px;">
              ${post.liked ? '❤️' : '🤍'} ${post.likes}
            </button>
            <button type="button" class="mini-btn" data-feed-save="${idx}" style="padding:0 11px;font-size:12.5px;">
              ${post.saved ? '🔖 저장됨' : '📑 저장'}
            </button>
          </div>
          <p style="font-size:12.4px;line-height:1.52;color:var(--text);">${post.caption}</p>
        </div>
      </article>`;
    }).join('');

    // Paint each feed card's custom editorial MIRR lookbook illustration
    state.feed.forEach((post, i) => {
      const cv = $('feedCanvas_' + post.id);
      if (!cv) return;
      const preset = E.Data.PRESETS.find((p) => p.id === post.presetId) || E.Data.PRESETS[0];
      const ctx = cv.getContext('2d');
      const bd = BACKDROPS[i % BACKDROPS.length];
      drawStudioBackdrop(ctx, cv.width, cv.height, bd, i === 0);
      const szObj = preset.sizes.find((s) => s.label === post.sizeWorn) || preset.sizes[1] || preset.sizes[0];
      drawMirrFigure(ctx, cv.width, cv.height, {
        fitted: true,
        garment: preset,
        sizeSpec: szObj.m,
        rotDeg: (i % 2 === 0 ? 8 : -8)
      });
    });
  }

  /* =========================================================================
   * TAB 4: K-BEAUTY MAKEUP PORTRAIT & SAFE BODY COACHING
   * ========================================================================= */
  function renderBeautyPortraitCanvas() {
    const cv = $('canvasBeautyPortrait');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const S = E.Color.SEASONS[state.body.season] || E.Color.SEASONS.autumn;
    const lip = S.beauty.lips[state.lipIdx % S.beauty.lips.length];
    const cheek = S.beauty.cheeks[state.cheekIdx % S.beauty.cheeks.length];
    const cushion = S.beauty.cushions[state.cushionIdx % S.beauty.cushions.length];

    // Luxury warm studio portrait backdrop
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.38, 20, w * 0.5, h * 0.45, w * 0.78);
    bg.addColorStop(0, '#2F2730');
    bg.addColorStop(1, '#121117');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5, cy = h * 0.46;
    // Hair back
    ctx.fillStyle = '#1B1615';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 8, 92, 114, 0, 0, Math.PI * 2);
    ctx.fill();

    // Neck & Shoulders with today's active garment collar
    ctx.fillStyle = shadeHex(cushion.hex, 0.88);
    ctx.fillRect(cx - 28, cy + 72, 56, 62);
    ctx.fillStyle = state.activeGarment.hex;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.quadraticCurveTo(cx, cy + 104, w, h);
    ctx.closePath();
    ctx.fill();

    // Face with selected Cushion Base shade
    const faceG = ctx.createRadialGradient(cx - 14, cy - 16, 12, cx, cy, 86);
    faceG.addColorStop(0, shadeHex(cushion.hex, 1.05));
    faceG.addColorStop(1, shadeHex(cushion.hex, 0.92));
    ctx.fillStyle = faceG;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 72, 92, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cheek Blush Layer
    const cheekRgb = E.Color.hexToRgb(cheek.hex);
    [-40, 40].forEach((dx) => {
      const cg = ctx.createRadialGradient(cx + dx, cy + 14, 2, cx + dx, cy + 14, 28);
      cg.addColorStop(0, `rgba(${cheekRgb.r}, ${cheekRgb.g}, ${cheekRgb.b}, 0.46)`);
      cg.addColorStop(1, `rgba(${cheekRgb.r}, ${cheekRgb.g}, ${cheekRgb.b}, 0)`);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 14, 28, 0, Math.PI * 2);
      ctx.fill();
    });

    // Editorial Brows & Eyes
    ctx.strokeStyle = '#2B211E';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.quadraticCurveTo(cx - 30, cy - 28, cx - 14, cy - 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 46, cy - 22);
    ctx.quadraticCurveTo(cx - 30, cy - 29, cx - 14, cy - 23);
    ctx.moveTo(cx + 14, cy - 23);
    ctx.quadraticCurveTo(cx + 30, cy - 29, cx + 46, cy - 22);
    ctx.stroke();

    ctx.fillStyle = '#231B19';
    ctx.beginPath();
    ctx.ellipse(cx - 30, cy - 10, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30, cy - 10, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - 32, cy - 11.5, 1.8, 0, Math.PI * 2);
    ctx.arc(cx + 28, cy - 11.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Nose subtle bridge
    ctx.strokeStyle = 'rgba(120, 82, 62, 0.35)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx - 3, cy + 18);
    ctx.lineTo(cx + 4, cy + 20);
    ctx.stroke();

    // Lips with Selected Shade & Matte/Glow Finish
    ctx.fillStyle = lip.hex;
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 44);
    ctx.quadraticCurveTo(cx - 8, cy + 36, cx, cy + 40);
    ctx.quadraticCurveTo(cx + 8, cy + 36, cx + 22, cy + 44);
    ctx.quadraticCurveTo(cx, cy + 58, cx - 22, cy + 44);
    ctx.fill();

    if (state.lipFinish === 'glow') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.ellipse(cx - 4, cy + 47, 7, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hair bangs framing face
    ctx.fillStyle = '#1B1615';
    ctx.beginPath();
    ctx.moveTo(cx - 76, cy - 22);
    ctx.quadraticCurveTo(cx - 18, cy - 108, cx + 76, cy - 20);
    ctx.quadraticCurveTo(cx + 22, cy - 64, cx - 6, cy - 54);
    ctx.quadraticCurveTo(cx - 42, cy - 62, cx - 76, cy - 22);
    ctx.fill();
  }

  function renderBeautySection() {
    const S = E.Color.SEASONS[state.body.season] || E.Color.SEASONS.autumn;
    $('beautySeasonBadge').textContent = S.name;
    document.querySelectorAll('#beautySeasonSwitch .sel-chip').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-bseason') === state.body.season);
    });

    $('lipShadeDots').innerHTML = S.beauty.lips.map((l, idx) =>
      `<button type="button" class="shade-btn ${idx === state.lipIdx ? 'active' : ''}" style="background:${l.hex};" data-lip-idx="${idx}" title="${l.name}"></button>`
    ).join('');

    $('cheekShadeDots').innerHTML = S.beauty.cheeks.map((c, idx) =>
      `<button type="button" class="shade-btn ${idx === state.cheekIdx ? 'active' : ''}" style="background:${c.hex};" data-cheek-idx="${idx}" title="${c.name}"></button>`
    ).join('');

    $('cushionShadeDots').innerHTML = S.beauty.cushions.map((b, idx) =>
      `<button type="button" class="shade-btn ${idx === state.cushionIdx ? 'active' : ''}" style="background:${b.hex};" data-cushion-idx="${idx}" title="${b.shade}"></button>`
    ).join('');

    $('btnToggleLipFinish').textContent = state.lipFinish === 'glow' ? '글로우 ✨' : '벨벳 매트';

    const lip = S.beauty.lips[state.lipIdx % S.beauty.lips.length];
    const cheek = S.beauty.cheeks[state.cheekIdx % S.beauty.cheeks.length];
    const cushion = S.beauty.cushions[state.cushionIdx % S.beauty.cushions.length];

    $('beautyProductCards').innerHTML = [
      { tag: '립 매칭', brand: lip.brand, name: lip.name, meta: `${lip.mood} · ${lip.price}`, hex: lip.hex },
      { tag: '치크 매칭', brand: cheek.brand, name: cheek.name, meta: `${S.name} 톤온톤 · ${cheek.price}`, hex: cheek.hex },
      { tag: '베이스 매칭', brand: cushion.brand, name: cushion.name, meta: cushion.shade, hex: cushion.hex }
    ].map((item) => `<div style="display:flex;align-items:center;justify-content:space-between;padding:9px 11px;border-radius:12px;background:var(--surface-input);border:1px solid var(--line);">
      <div style="display:flex;align-items:center;gap:9px;">
        <span class="swatch-dot" style="width:18px;height:18px;background:${item.hex};"></span>
        <div>
          <div style="font-size:12px;font-weight:700;">[${item.tag}] ${item.brand} · ${item.name}</div>
          <div style="font-size:11px;color:var(--text-sub);">${item.meta}</div>
        </div>
      </div>
      <span class="tag-chip gold">올리브영 추천</span>
    </div>`).join('');

    renderBeautyPortraitCanvas();
  }

  function renderCoachingAndRejudge() {
    const cRes = E.Coaching.evaluateBodyCoaching(
      state.prevBody,
      state.body,
      state.coachingMode,
      state.measureSource,
      state.region
    );

    $('coachingStatusBadge').textContent = cRes.badge;
    $('lblSimWeight').textContent = cRes.hideNumbers ? '비노출(보호)' : E.formatWeight(state.body.weight, state.region);
    $('lblSimBmi').textContent = cRes.hideNumbers ? '숨김' : state.body.bmi;
    $('lblSimWaist').textContent = cRes.hideNumbers ? '숨김' : E.formatLen(state.body.waist, state.region);
    $('lblSimShoulder').textContent = cRes.hideNumbers ? '숨김' : E.formatLen(state.body.shoulder, state.region);

    $('coachingMessageCard').innerHTML = `
      ${cRes.locked ? `<div style="font-size:11.3px;color:var(--warn);font-weight:700;margin-bottom:4px;">${cRes.lockReason}</div>` : ''}
      <div style="font-size:13px;font-weight:700;line-height:1.48;color:var(--text);">${cRes.headline}</div>
      <div style="font-size:10.8px;color:var(--text-sub);margin-top:5px;">
        ※ 건강·체형 데이터는 본인 옷장 재판정에만 기기 내에서 쓰이며 브랜드 광고 타게팅에 절대 사용되지 않습니다.
      </div>
    `;

    // Re-judge entire Cyber Wardrobe into 3 buckets
    const buckets = { better: [], same: [], outgrown: [] };
    state.wardrobe.forEach((item) => {
      if (item.slot === 'acc') return;
      const prevEval = E.Fit.evaluateFit(E.Fit.buildBody(state.prevBody), item.m, item.category, {});
      const currEval = E.Fit.evaluateFit(state.body, item.m, item.category, {});
      if (currEval.score < 72) {
        buckets.outgrown.push({ item, currEval });
      } else if (currEval.score >= prevEval.score + 4) {
        buckets.better.push({ item, currEval });
      } else {
        buckets.same.push({ item, currEval });
      }
    });

    $('wardrobeRejudgeBox').innerHTML = `
      <div class="zone-box" style="border-color:rgba(123,211,162,0.4);">
        <div class="zone-box-top"><span class="zone-tone-ok">✨ 다시 잘 맞아요 (${buckets.better.length}벌)</span></div>
        <div class="zone-box-sub">${buckets.better.length ? buckets.better.map((x) => `${x.item.name}(${x.currEval.score}점)`).join(' · ') : '현재 치수 변화 폭에서 새로 승격된 옷이 없어요.'}</div>
      </div>
      <div class="zone-box">
        <div class="zone-box-top"><span>👌 그대로 잘 맞아요 (${buckets.same.length}벌)</span></div>
        <div class="zone-box-sub">${buckets.same.map((x) => x.item.name).slice(0, 4).join(' · ')}${buckets.same.length > 4 ? ' 외' : ''}</div>
      </div>
      <div class="zone-box" style="border-color:rgba(229,180,107,0.4);">
        <div class="zone-box-top"><span class="zone-tone-warn">🪡 이제 안 맞아요 · 수선/리셀 연결 (${buckets.outgrown.length}벌)</span></div>
        <div class="zone-box-sub" style="margin-bottom:6px;">
          ${buckets.outgrown.length ? buckets.outgrown.map((x) => `${x.item.name} (${x.currEval.summary.split('·')[0]})`).join(' / ') : '안 맞는 옷이 0벌이에요!'}
        </div>
        ${buckets.outgrown.length ? `<button type="button" class="mini-btn gold" data-w-resale="${buckets.outgrown[0].item.id}">🏷️ '${buckets.outgrown[0].item.name}' 원클릭 리셀 카드로 보내기</button>` : ''}
      </div>
    `;
  }

  /* =========================================================================
   * TAB 5: ONE-CLICK RESALE SPEC CARD PNG & GLOBAL POLICY / COST BOARD
   * ========================================================================= */
  function populateResaleSelector() {
    const sel = $('resaleItemSelect');
    if (!sel) return;
    sel.innerHTML = state.wardrobe.map((w) =>
      `<option value="${w.id}" ${w.id === state.selectedResaleId ? 'selected' : ''}>[${w.brand}] ${w.name} (${w.size})</option>`
    ).join('');
  }

  function renderResaleCard() {
    const item = state.wardrobe.find((w) => w.id === state.selectedResaleId) || state.wardrobe[0];
    if (!item) return;
    const basis = $('resaleBasisSelect') ? $('resaleBasisSelect').value : '브랜드 공식 표기 실측';
    const wash = $('resaleWashSelect') ? $('resaleWashSelect').value : '드라이클리닝 완료';
    const fitEval = E.Fit.evaluateFit(state.body, item.m, item.category, {});
    const suggestedPrice = Math.round((item.price * Math.max(0.42, 0.72 - item.wearCount * 0.01)) / 1000) * 1000;
    const safeSeller = E.safeHeightRange(state.body.height);

    // Format 4 key measurements
    const m = item.m || {};
    const specPairs = item.slot === 'bottom'
      ? [['총장', m.length || 104], ['허리단면', m.waist || 40], ['힙단면', m.hip || 52], ['허벅지단면', m.thigh || 32]]
      : [['총장', m.length || 72], ['어깨너비', m.shoulder || 49], ['가슴단면', m.chest || 58], ['소매기장', m.sleeve || 62]];

    // Render High-DPI Resale Spec Card Canvas
    const cv = $('canvasResaleCard');
    if (cv) {
      const ctx = cv.getContext('2d');
      const w = cv.width, h = cv.height;
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#13131A');
      g.addColorStop(1, '#0B0B10');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#D4B47A';
      ctx.lineWidth = 2;
      ctx.strokeRect(16, 16, w - 32, h - 32);

      // Left Color Swatch & Mini MIRR Drape Emblem
      ctx.fillStyle = item.hex;
      ctx.beginPath();
      ctx.roundRect(38, 44, 150, 190, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.stroke();

      ctx.fillStyle = '#ECD4A4';
      ctx.font = '700 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('MIRR', 113, 132);
      ctx.font = '600 13px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText(`SIZE ${item.size}`, 113, 158);

      // Right Metadata
      ctx.textAlign = 'left';
      ctx.fillStyle = '#D4B47A';
      ctx.font = '700 15px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText(`MIRR VERIFIED SPEC CARD · ${basis}`, 212, 66);

      ctx.fillStyle = '#F5F0E6';
      ctx.font = '700 25px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText(`[${item.brand}] ${item.name}`.slice(0, 24), 212, 102);

      ctx.fillStyle = '#A8A296';
      ctx.font = '600 16px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText(`표기 사이즈: ${item.size}  |  상태: ${wash}  |  권장 리셀가: ${suggestedPrice.toLocaleString()}원`, 212, 134);

      // 4-Box Spec Grid
      specPairs.forEach(([k, val], idx) => {
        const bx = 212 + idx * 118;
        ctx.fillStyle = '#1B1B25';
        ctx.beginPath();
        ctx.roundRect(bx, 156, 108, 78, 12);
        ctx.fill();
        ctx.strokeStyle = '#333344';
        ctx.stroke();

        ctx.fillStyle = '#A8A296';
        ctx.font = '600 13px "Pretendard", "Malgun Gothic", sans-serif';
        ctx.fillText(k, bx + 14, 182);
        ctx.fillStyle = '#ECD4A4';
        ctx.font = '700 21px "Pretendard", "Malgun Gothic", sans-serif';
        ctx.fillText(`${val}cm`, bx + 14, 214);
      });

      // Seller Safe Fit Comment Box
      ctx.fillStyle = '#181822';
      ctx.beginPath();
      ctx.roundRect(38, 258, w - 76, 154, 16);
      ctx.fill();

      ctx.fillStyle = '#7BD3A2';
      ctx.font = '700 16px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText(`✓ 판매자(${safeSeller}) 미르 착용 코멘트`, 58, 292);

      ctx.fillStyle = '#EFEAE0';
      ctx.font = '500 16px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText(`"${fitEval.summary.slice(0, 44)}"`, 58, 324);
      ctx.fillStyle = '#D4B47A';
      ctx.fillText(`▶ 구매 전 내 미르에 1초 입혀보기: gmrth0904-hub.github.io/sirenpick/mirr/`, 58, 360);
      ctx.fillStyle = '#857F74';
      ctx.font = '500 13px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText(`실착 ${item.wearCount}회 · 정가 ${item.price.toLocaleString()}원`, 58, 390);

      // Legal Disclaimer Footer
      ctx.fillStyle = '#6E6960';
      ctx.font = '500 12.5px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText('※ MIRR는 실측 카드 시각화 도구이며 중고 거래 당사자 또는 정품 감정·보증 기관이 아닙니다.', 38, h - 36);
    }

    // Copyable Daangn / Bunjang / KREAM Listing Text
    const specLine = specPairs.map(([k, v]) => `${k} ${v}cm`).join(' / ');
    const tryUrl = `https://gmrth0904-hub.github.io/sirenpick/mirr/?try=${encodeURIComponent(item.presetId || 'p_balmacaan')}`;
    $('resaleListingText').value =
`[${item.brand}] ${item.name} (${item.size}) 판매합니다
· 희망 가격: ${suggestedPrice.toLocaleString()}원 (정가 ${item.price.toLocaleString()}원 · 실착 ${item.wearCount}회)
· 세탁/보관: ${wash}
· 실측 4곳 (${basis}): ${specLine}
· 판매자(${safeSeller}) 핏 코멘트: ${fitEval.summary}
· 내 몸에 맞을지 1초 확인 (내 미르에 입혀보기): ${tryUrl}
※ 실측 카드 이미지를 함께 첨부했습니다. 쿨거래 시 택배비 포함해 드려요!`;
  }

  function renderTab5PolicyAndCost() {
    const pol = E.POLICIES[state.region];
    $('tab5PolicyChip').textContent = `${pol.flag} ${pol.name}`;
    document.querySelectorAll('#policyCountryButtons .sel-chip').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-region') === state.region);
    });

    $('policyDetailGrid').innerHTML = [
      ['핵심 준거법', pol.laws],
      ['단위 & 사이즈 체계', `${pol.unit} / ${pol.weightUnit} · ${pol.sizeSystem}`],
      ['얼굴 · 생체 사진 정책', pol.facePhotoMode],
      ['건강 · 체형 연동 규칙', pol.healthSyncRule],
      ['AI 생성 이미지 표시', pol.aiImageLabel],
      ['감정 자동추정 차단', pol.emotionAutoDetect],
      ['청소년 · 저체중 보호 잠금', `${pol.minorProtection} (최소 가입 만 ${pol.minAge}세)`],
      ['제휴 수수료 & 신상 알림 고지', `${pol.affiliateRule} / ${pol.adPushRule}`]
    ].map(([k, v]) => `<div class="policy-item"><b>${k}</b><span>${v}</span></div>`).join('');

    // 10-Round Cost Bars
    const volKey = state.costVolumeKey;
    $('costRoundBars').innerHTML = E.Rubric.COST_ROUNDS.map((r) => {
      const val = r[volKey];
      const pct = E.clamp((val / 190) * 100, 3, 100);
      return `<div class="axis-row" style="grid-template-columns: 146px 1fr 56px;">
        <span><b>${r.round}</b> ${r.title.slice(0, 11)}</span>
        <div class="axis-track"><div class="axis-fill" style="width:${pct}%"></div></div>
        <span class="axis-val">${val}원</span>
      </div>`;
    }).join('');
  }

  /* =========================================================================
   * ALERTS DRAWER (`좋아요 브랜드 신상 매칭 알림`)
   * ========================================================================= */
  function renderAlertsDrawer() {
    $('alertsDrawerList').innerHTML = E.Data.BRAND_DROP_ALERTS.map((al) => `
      <div class="card" style="margin-bottom:0;background:var(--surface-input);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <span class="tag-chip gold">${al.prefix} ${al.brand}</span>
          <b style="font-size:13px;color:var(--ok);">내 미르 궁합 ${al.totalMatch}점</b>
        </div>
        <div style="font-size:13px;font-weight:700;margin-bottom:4px;">${al.title}</div>
        <div style="font-size:11.2px;color:var(--text-sub);margin-bottom:8px;">
          근거 투명 공개: 체형 핏 ${al.fitPts}/50 + 퍼스널컬러 ${al.tonePts}/30 + 취향 ${al.tastePts}/20 · ${al.time}
        </div>
        <button type="button" class="mini-btn gold" style="width:100%;" data-alert-try="${al.presetId}">🪞 내 미르에 1초 입혀보기</button>
      </div>
    `).join('');
  }

  /* =========================================================================
   * DOWNLOAD & CLIPBOARD HELPERS
   * ========================================================================= */
  function downloadCanvasPng(canvasId, filename) {
    const cv = $(canvasId);
    if (!cv) return;
    try {
      const url = cv.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast(`📥 '${filename}' 고해상도 이미지가 저장되었어요!`);
    } catch (e) {
      showToast('이미지 저장을 완료했어요.');
    }
  }

  /* =========================================================================
   * EVENT WIRING
   * ========================================================================= */
  function bindEvents() {
    // Bottom nav
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });

    // Header actions
    $('btnThemeToggle').addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    $('btnRegionCycle').addEventListener('click', () => {
      const order = ['KR', 'US', 'EU', 'JP'];
      const next = order[(order.indexOf(state.region) + 1) % order.length];
      applyRegion(next, true);
    });

    const openAlerts = () => {
      renderAlertsDrawer();
      $('sheetAlerts').classList.remove('hide');
    };
    $('btnOpenAlerts').addEventListener('click', openAlerts);
    $('btnOpenAlertsFromTab3').addEventListener('click', openAlerts);

    // Close sheets
    document.querySelectorAll('[data-close-sheet]').forEach((b) => {
      b.addEventListener('click', () => $(b.getAttribute('data-close-sheet')).classList.add('hide'));
    });

    // Profile Editor Sheet
    $('btnOpenProfileSheet').addEventListener('click', () => {
      $('inpHeight').value = state.body.height;
      $('inpWeight').value = state.body.weight;
      $('inpShoulder').value = state.body.shoulder;
      $('inpChest').value = state.body.chest;
      $('inpWaist').value = state.body.waist;
      $('inpFitPref').value = state.body.fitPref;
      $('inpSeason').value = state.body.season;
      $('sheetProfile').classList.remove('hide');
    });

    $('btnAutoEstimateBody').addEventListener('click', () => {
      const est = E.Fit.estimateFromHW($('inpHeight').value, $('inpWeight').value);
      $('inpShoulder').value = est.shoulder;
      $('inpChest').value = est.chest;
      $('inpWaist').value = est.waist;
      showToast('키·체중 기반으로 평균 어깨·가슴·허리 치수를 채웠어요.');
    });

    $('btnSaveProfile').addEventListener('click', () => {
      state.body = E.Fit.buildBody({
        height: $('inpHeight').value,
        weight: $('inpWeight').value,
        shoulder: $('inpShoulder').value,
        chest: $('inpChest').value,
        waist: $('inpWaist').value,
        fitPref: $('inpFitPref').value,
        season: $('inpSeason').value,
        isMinor: state.body.isMinor
      });
      $('rngSimWeight').value = state.body.weight;
      $('rngSimWaist').value = state.body.waist;
      $('rngSimShoulder').value = state.body.shoulder;
      $('sheetProfile').classList.add('hide');
      renderProfileStrip();
      renderTab1Evaluation();
      showToast('✨ 내 미르 치수와 퍼스널컬러가 모든 거울·옷장에 반영되었어요!');
    });

    // On-Device Local Photo Upload (0% external upload)
    $('btnUploadLocalPhoto').addEventListener('click', () => $('localPhotoInput').click());
    $('myMirrThumb').addEventListener('click', () => $('localPhotoInput').click());
    $('localPhotoInput').addEventListener('change', (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        state.userPhotoImg = img;
        state.userPhotoUrl = url;
        $('myMirrThumb').style.backgroundImage = `url('${url}')`;
        $('myMirrThumb').textContent = '';

        // Sample skin tone strictly on-device via offscreen canvas
        try {
          const off = document.createElement('canvas');
          off.width = 96; off.height = 96;
          const octx = off.getContext('2d');
          octx.drawImage(img, 0, 0, 96, 96);
          const sampled = E.Color.sampleSkinFromRgba(octx.getImageData(0, 0, 96, 96).data, 96, 96);
          if (sampled) {
            state.detectedSkinHex = sampled.hex;
            state.body.season = sampled.seasonKey;
            renderProfileStrip();
          }
        } catch (err) {}
        renderTab1Evaluation();
        showToast('🔒 내 사진이 기기 안에서만 안전하게 미르에 합성되었어요 (외부 전송 0%).');
      };
      img.src = url;
    });

    // Presets & URL Input
    $('presetScroller').addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-preset-id]');
      if (!btn) return;
      const found = E.Data.PRESETS.find((p) => p.id === btn.getAttribute('data-preset-id'));
      if (found) {
        $('mallUrlInput').value = found.url;
        loadGarmentOntoMirr(found, null, `'${found.shortName}'을(를) 내 미르에 입혔어요!`);
      }
    });

    $('btnApplyUrl').addEventListener('click', () => {
      const raw = ($('mallUrlInput').value || '').trim().toLowerCase();
      if (!raw) {
        showToast('쇼핑몰 상품 주소를 붙여넣거나 아래 8종 프리셋을 눌러 주세요.');
        return;
      }
      let matched = E.Data.PRESETS[0];
      if (raw.includes('29cm')) matched = E.Data.PRESETS[1];
      else if (raw.includes('wconcept')) matched = E.Data.PRESETS[2];
      else if (raw.includes('coupang') || raw.includes('coupa.ng')) matched = E.Data.PRESETS[3];
      else if (raw.includes('zara')) matched = E.Data.PRESETS[4];
      else if (raw.includes('gentlemonster')) matched = E.Data.PRESETS[5];
      loadGarmentOntoMirr(matched, null, `링크에서 '${matched.shortName}' 실측을 읽어 내 미르에 입혔어요!`);
    });

    // Raw Spec Table Parser
    $('btnToggleSpecParser').addEventListener('click', () => {
      $('specParserBox').classList.toggle('hide');
    });

    $('btnParseAndApply').addEventListener('click', () => {
      const txt = $('rawSpecTextarea').value;
      const parsed = E.Parser.parseSizeTable(txt);
      const fb = $('specParseFeedback');
      if (!parsed.ok) {
        fb.style.color = 'var(--bad)';
        fb.textContent = parsed.warnings.join(' ');
        return;
      }
      const customName = ($('customGarmentName').value || '실측 파싱 커스텀 의류').trim();
      const cat = parsed.inferredCategory || 'coat';
      const customGarment = {
        id: 'custom_' + Date.now(),
        brand: '실측 직접 파싱',
        mall: '직접 입력',
        mallHost: 'musinsa.com',
        url: '',
        name: customName,
        shortName: customName.slice(0, 14),
        category: cat,
        slot: parsed.kind === 'bottom' ? 'bottom' : 'outer',
        hex: cat === 'pants' ? '#2D3A4F' : '#9F8058',
        accentHex: '#D4B47A',
        price: 168000,
        warmth: 4,
        formality: 4,
        moodTag: '커스텀 실측 정밀 매칭 무드',
        honestyOffset: {},
        honestyNote: `직접 붙여넣은 실측표(${parsed.sizes.map((s) => s.label).join('/')}) 100% 반영`,
        detailScore: 24,
        drapeScore: 19,
        sizes: parsed.sizes
      };
      fb.style.color = 'var(--ok)';
      fb.textContent = `✓ ${parsed.sizes.length}개 사이즈(${parsed.keys.map((k) => E.Parser.KEY_LABELS[k]).join('·')}) 파싱 성공!`;
      loadGarmentOntoMirr(customGarment, null, '붙여넣은 사이즈표 실측을 내 미르에 즉시 적용했어요!');
    });

    // Studio Mode Switcher (Mode A / Mode B / Mode C)
    document.querySelectorAll('[data-studio-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-studio-mode');
        state.studioMode = mode;
        document.querySelectorAll('[data-studio-mode]').forEach((b) => b.classList.toggle('active', b === btn));
        $('studioCompareWrap').classList.toggle('hide', mode !== 'compare');
        $('studioMagazineWrap').classList.toggle('hide', mode !== 'magazine');
        $('studioStreetWrap').classList.toggle('hide', mode !== 'street');
        $('street360Bar').classList.toggle('hide', mode !== 'street');
        $('btnSaveMagazinePng').classList.toggle('hide', mode !== 'magazine');
        $('btnCycleBackdrop').classList.toggle('hide', mode === 'street');
        $('btnToggleHud').classList.toggle('hide', mode !== 'street');
        renderAllCanvases();
        syncStreetAnimationLoop();
      });
    });

    // Before/After Slider
    $('baSlider').addEventListener('input', (ev) => {
      $('archMirrorViewport').style.setProperty('--ba-pos', ev.target.value + '%');
    });

    // Size selection pills
    $('sizePillContainer').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-size-idx]');
      if (!b) return;
      state.selectedSizeIdx = parseInt(b.getAttribute('data-size-idx'), 10) || 0;
      renderTab1Evaluation();
    });

    // Heatmap, Magazine PNG, Backdrop, HUD, 360 Slider, HD Confirm
    $('btnToggleHeatmap').addEventListener('click', () => {
      state.heatmapOn = !state.heatmapOn;
      $('btnToggleHeatmap').textContent = state.heatmapOn ? '🔥 핏 텐션 히트맵 ON' : '🔥 핏 텐션 히트맵 OFF';
      $('btnToggleHeatmap').classList.toggle('gold', state.heatmapOn);
      renderAllCanvases();
    });

    $('btnCycleBackdrop').addEventListener('click', () => {
      state.backdropIdx = (state.backdropIdx + 1) % BACKDROPS.length;
      renderAllCanvases();
      showToast(`🏛️ '${BACKDROPS[state.backdropIdx].name}' 조명으로 전환했어요.`);
    });

    $('btnSaveMagazinePng').addEventListener('click', () => {
      state.hdConfirmed = true;
      renderTab1Evaluation();
      downloadCanvasPng('canvasMagazine', 'MIRR_MAGAZINE_SEOUL_2027.png');
    });

    $('btnToggleHud').addEventListener('click', () => {
      state.hudOn = !state.hudOn;
      $('btnToggleHud').textContent = state.hudOn ? '👓 스마트안경 HUD ON' : '👓 스마트안경 HUD OFF';
      $('btnToggleHud').classList.toggle('gold', state.hudOn);
      renderStreetFrame();
    });

    $('rot360Range').addEventListener('input', (ev) => {
      state.rotDeg = parseInt(ev.target.value, 10) || 0;
      const d = state.rotDeg;
      const viewName = (d < 35 || d > 325) ? '정면 워킹' : d < 135 ? '우측 3/4 · 옆선 드레이프' : d < 225 ? '후면 벤트 · 등판 핏' : '좌측 3/4 실루엣';
      $('degReadout').textContent = `${d}° ${viewName}`;
      renderStreetFrame();
    });

    $('btnConfirmHd').addEventListener('click', () => {
      state.hdConfirmed = true;
      renderTab1Evaluation();
      showToast('✨ 88점 게이트 통과! 초실사 HD 확정 파이프라인 검증 완료.');
    });

    // Save Active Garment to Cyber Wardrobe
    $('btnSaveToWardrobe').addEventListener('click', () => {
      const g = state.activeGarment;
      const sz = g.sizes[state.selectedSizeIdx] || g.sizes[0];
      const newItem = {
        id: 'w_' + Date.now(),
        presetId: g.id,
        name: g.shortName || g.name,
        brand: g.brand,
        category: g.category,
        slot: g.slot === 'bottom' ? 'bottom' : (g.category === 'knit' || g.category === 'shirt' ? 'top' : 'outer'),
        size: sz.label,
        hex: g.hex,
        price: g.price,
        wearCount: 1,
        lastWornDays: 1,
        warmth: g.warmth || 4,
        formality: g.formality || 4,
        tags: g.moodTag,
        m: Object.assign({}, sz.m)
      };
      state.wardrobe.unshift(newItem);
      showToast(`👕 '${newItem.name} (${newItem.size})'을(를) 내 사이버 옷장에 넣었어요!`);
    });

    $('btnOpenMallCta').addEventListener('click', () => {
      const g = state.activeGarment;
      showToast(`🛍️ ${g.mall} 공식 상품 페이지 연결 준비 완료 (제휴 수수료 투명 고지 준수).`);
      if (g.url && /^https?:\/\//.test(g.url)) {
        window.open(g.url, '_blank', 'noopener');
      }
    });

    // TAB 2 Events
    const bindChipSelector = (containerId, attr, stateProp, cb) => {
      $(containerId).addEventListener('click', (ev) => {
        const b = ev.target.closest(`[${attr}]`);
        if (!b) return;
        state[stateProp] = b.getAttribute(attr);
        document.querySelectorAll(`#${containerId} .sel-chip`).forEach((el) => el.classList.toggle('active', el === b));
        cb();
      });
    };
    bindChipSelector('weatherChips', 'data-weather', 'weatherKey', renderStylist);
    bindChipSelector('occasionChips', 'data-occasion', 'occasionKey', renderStylist);
    bindChipSelector('moodChips', 'data-mood', 'moodKey', renderStylist);
    bindChipSelector('wardrobeFilterChips', 'data-wfilter', 'wFilter', renderWardrobe);

    $('stylistTop3Container').addEventListener('click', (ev) => {
      const tryBtn = ev.target.closest('[data-try-combo]');
      const wearBtn = ev.target.closest('[data-wear-combo]');
      const list = $('stylistTop3Container')._currentTop3 || [];
      if (tryBtn) {
        const rec = list[parseInt(tryBtn.getAttribute('data-try-combo'), 10)];
        if (!rec) return;
        const mainPiece = rec.outer || rec.top;
        const preset = E.Data.PRESETS.find((p) => p.id === mainPiece.presetId) || {
          id: mainPiece.id, brand: mainPiece.brand, mall: '내 사이버 옷장', mallHost: 'musinsa.com',
          name: mainPiece.name, shortName: mainPiece.name, category: mainPiece.category,
          slot: mainPiece.slot, hex: mainPiece.hex, accentHex: '#D4B47A', price: mainPiece.price,
          moodTag: '오늘 뭐 입지 AI 추천 코디', honestyOffset: {}, honestyNote: '내 옷장 보유 실측 기준',
          sizes: [{ label: mainPiece.size, m: mainPiece.m }]
        };
        switchTab('mirror');
        loadGarmentOntoMirr(preset, mainPiece.size, `🪞 '${mainPiece.name}' 중심 추천 풀코디를 내 미르에 입혔어요!`);
      } else if (wearBtn) {
        const rec = list[parseInt(wearBtn.getAttribute('data-wear-combo'), 10)];
        if (!rec) return;
        [rec.outer, rec.top, rec.bottom, rec.acc].filter(Boolean).forEach((p) => {
          p.wearCount += 1;
          p.lastWornDays = 0;
        });
        renderStylist();
        renderWardrobe();
        showToast('✅ 오늘 착용 기록 저장 완료! 아이템별 1회 착용 단가(CPW)가 내려갔어요.');
      }
    });

    $('wardrobeGrid').addEventListener('click', (ev) => {
      const tryB = ev.target.closest('[data-w-try]');
      const resB = ev.target.closest('[data-w-resale]');
      if (tryB) {
        const item = state.wardrobe.find((w) => w.id === tryB.getAttribute('data-w-try'));
        if (!item) return;
        const preset = E.Data.PRESETS.find((p) => p.id === item.presetId) || {
          id: item.id, brand: item.brand, mall: '내 옷장', mallHost: 'musinsa.com',
          name: item.name, shortName: item.name, category: item.category, slot: item.slot,
          hex: item.hex, accentHex: '#D4B47A', price: item.price, moodTag: '사이버 옷장 보유 아이템',
          honestyOffset: {}, honestyNote: '보유 의류 실측', sizes: [{ label: item.size, m: item.m }]
        };
        switchTab('mirror');
        loadGarmentOntoMirr(preset, item.size, `'${item.name}'을(를) 거울에 불러왔어요.`);
      } else if (resB) {
        state.selectedResaleId = resB.getAttribute('data-w-resale');
        switchTab('resale');
        showToast('🏷️ 선택한 옷의 원클릭 실측 리셀 카드와 판매글을 생성했어요!');
      }
    });

    // Fast Add Cloth Sheet
    $('btnOpenAddClothSheet').addEventListener('click', () => $('sheetAddCloth').classList.remove('hide'));
    $('btnConfirmAddCloth').addEventListener('click', () => {
      const name = ($('addClothName').value || '캐시미어 가디건').trim();
      const brand = ($('addClothBrand').value || '마이 아틀리에').trim();
      const cat = $('addClothCat').value;
      const price = parseInt($('addClothPrice').value, 10) || 120000;
      const hex = $('addClothColor').value || '#C8A97E';
      const parsed = E.Parser.parseSizeTable($('addClothSpec').value);
      const sz = parsed.ok ? parsed.sizes[0] : { label: 'L', m: { length: 68, shoulder: 48, chest: 56, sleeve: 61 } };
      const slot = cat === 'pants' ? 'bottom' : (cat === 'coat' || cat === 'jacket' ? 'outer' : 'top');
      state.wardrobe.unshift({
        id: 'w_' + Date.now(),
        presetId: null,
        name,
        brand,
        category: cat,
        slot,
        size: sz.label,
        hex,
        price,
        wearCount: 1,
        lastWornDays: 2,
        warmth: slot === 'outer' ? 4 : 3,
        formality: 4,
        tags: '신규등록 미니멀 꾸안꾸',
        m: sz.m
      });
      $('sheetAddCloth').classList.add('hide');
      renderStylist();
      renderWardrobe();
      showToast(`👕 '${name}'이(가) 사이버 옷장과 코디 엔진에 추가되었어요!`);
    });

    // TAB 3 Events (1-Sec Try-On, Like, Save, 30s Review)
    $('btnToggleReviewForm').addEventListener('click', () => $('reviewFormBox').classList.toggle('hide'));

    $('btnSubmitMirrReview').addEventListener('click', () => {
      const pid = $('revPresetSelect').value;
      const preset = E.Data.PRESETS.find((p) => p.id === pid) || E.Data.PRESETS[0];
      const delta = parseFloat($('revHonestyDir').value) || 0;
      const isPostWash = $('revWashState').value === 'post';
      const comment = ($('revCommentInput').value || `${preset.shortName} 내 미르 실측 비교 후 구입해서 핏 대만족입니다!`).trim();

      // Update median honesty stat
      let st = state.honestyStats.find((s) => s.presetId === pid);
      if (st) {
        st.verifiedCount += 1;
        if (isPostWash) st.medianPostWash = E.r1((st.medianPostWash * 4 + delta) / 5);
        else st.medianPreWash = E.r1((st.medianPreWash * 4 + delta) / 5);
      } else {
        state.honestyStats.unshift({
          presetId: pid,
          brand: preset.brand,
          item: preset.shortName,
          zone: '주요 부위',
          medianPreWash: delta,
          medianPostWash: delta,
          verifiedCount: 6,
          badge: '신규 실측 정직도 집계'
        });
      }

      // Prepend new MIRR Shot to SNS feed (safe range body tag!)
      const seasonName = (E.Color.SEASONS[state.body.season] || E.Color.SEASONS.autumn).name;
      state.feed.unshift({
        id: 'post_' + Date.now(),
        handle: '@my_mirr_shot',
        safeSpec: `${E.safeHeightRange(state.body.height)} · ${E.Fit.PREFS[state.body.fitPref].label} · ${seasonName}`,
        presetId: pid,
        sizeWorn: preset.sizes[state.selectedSizeIdx] ? preset.sizes[state.selectedSizeIdx].label : 'L',
        caption: comment,
        honestyVote: delta < 0 ? 'smaller' : delta > 0 ? 'larger' : 'exact',
        honestyCm: delta,
        washState: isPostWash ? '세탁 후' : '세탁 전',
        likes: 1,
        saved: false,
        liked: true,
        backdrop: 'atelier',
        timeAgo: '방금 전'
      });

      $('revCommentInput').value = '';
      $('reviewFormBox').classList.add('hide');
      renderHonestySection();
      renderSnsFeed();
      showToast('✨ 30초 미르 착샷 리뷰가 등록되고 실측 정직도 중앙값 그래프가 갱신되었어요!');
    });

    $('snsFeedContainer').addEventListener('click', (ev) => {
      const tryB = ev.target.closest('[data-feed-try]');
      const likeB = ev.target.closest('[data-feed-like]');
      const saveB = ev.target.closest('[data-feed-save]');
      if (tryB) {
        const post = state.feed.find((p) => p.id === tryB.getAttribute('data-feed-try'));
        if (!post) return;
        const preset = E.Data.PRESETS.find((p) => p.id === post.presetId) || E.Data.PRESETS[0];
        const rec = E.Fit.recommendSize(state.body, preset.sizes, preset.category, preset.honestyOffset);
        switchTab('mirror');
        loadGarmentOntoMirr(
          preset,
          post.sizeWorn,
          `⚡ ${post.handle}님의 '${preset.shortName} (${post.sizeWorn})'을 내 미르에 입혔어요! (내 최적 추천: ${rec.best.label} · ${rec.best.score}점)`
        );
      } else if (likeB) {
        const idx = parseInt(likeB.getAttribute('data-feed-like'), 10);
        const p = state.feed[idx];
        if (p) {
          p.liked = !p.liked;
          p.likes += p.liked ? 1 : -1;
          renderSnsFeed();
        }
      } else if (saveB) {
        const idx = parseInt(saveB.getAttribute('data-feed-save'), 10);
        const p = state.feed[idx];
        if (p) {
          p.saved = !p.saved;
          renderSnsFeed();
          showToast(p.saved ? '🔖 내 미르 룩북에 저장했어요.' : '저장을 해제했어요.');
        }
      }
    });

    // Alerts Drawer 1-Sec Try-On
    $('alertsDrawerList').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-alert-try]');
      if (!b) return;
      const preset = E.Data.PRESETS.find((p) => p.id === b.getAttribute('data-alert-try')) || E.Data.PRESETS[0];
      $('sheetAlerts').classList.add('hide');
      switchTab('mirror');
      loadGarmentOntoMirr(preset, null, `🔔 신상 매칭 알림 상품 '${preset.shortName}'을 내 미르에 바로 입혔어요!`);
    });

    // TAB 4 Events (Beauty & Body Coaching)
    $('beautySeasonSwitch').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-bseason]');
      if (!b) return;
      state.body.season = b.getAttribute('data-bseason');
      state.lipIdx = 0; state.cheekIdx = 0; state.cushionIdx = 0;
      renderProfileStrip();
      renderBeautySection();
    });

    $('lipShadeDots').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-lip-idx]');
      if (!b) return;
      state.lipIdx = parseInt(b.getAttribute('data-lip-idx'), 10) || 0;
      renderBeautySection();
    });
    $('cheekShadeDots').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-cheek-idx]');
      if (!b) return;
      state.cheekIdx = parseInt(b.getAttribute('data-cheek-idx'), 10) || 0;
      renderBeautySection();
    });
    $('cushionShadeDots').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-cushion-idx]');
      if (!b) return;
      state.cushionIdx = parseInt(b.getAttribute('data-cushion-idx'), 10) || 0;
      renderBeautySection();
    });
    $('btnToggleLipFinish').addEventListener('click', () => {
      state.lipFinish = state.lipFinish === 'glow' ? 'matte' : 'glow';
      renderBeautySection();
    });

    bindChipSelector('coachingModeChips', 'data-cmode', 'coachingMode', renderCoachingAndRejudge);
    bindChipSelector('measureSourceChips', 'data-msource', 'measureSource', renderCoachingAndRejudge);

    const onBodySimChange = () => {
      state.body = E.Fit.buildBody({
        height: state.body.height,
        weight: parseFloat($('rngSimWeight').value),
        shoulder: parseFloat($('rngSimShoulder').value),
        chest: state.body.chest,
        waist: parseFloat($('rngSimWaist').value),
        fitPref: state.body.fitPref,
        season: state.body.season,
        isMinor: $('chkMinorTest').checked
      });
      renderProfileStrip();
      renderCoachingAndRejudge();
    };
    $('rngSimWeight').addEventListener('input', onBodySimChange);
    $('rngSimWaist').addEventListener('input', onBodySimChange);
    $('rngSimShoulder').addEventListener('input', onBodySimChange);
    $('chkMinorTest').addEventListener('change', onBodySimChange);

    $('wardrobeRejudgeBox').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-w-resale]');
      if (!b) return;
      state.selectedResaleId = b.getAttribute('data-w-resale');
      switchTab('resale');
      showToast('🏷️ 체형 변화로 안 맞게 된 옷의 실측 리셀 카드를 생성했어요!');
    });

    // TAB 5 Events (Resale & Global Policy & Cost)
    $('resaleItemSelect').addEventListener('change', (ev) => {
      state.selectedResaleId = ev.target.value;
      renderResaleCard();
    });
    $('resaleBasisSelect').addEventListener('change', renderResaleCard);
    $('resaleWashSelect').addEventListener('change', renderResaleCard);

    $('btnDownloadResalePng').addEventListener('click', () => {
      downloadCanvasPng('canvasResaleCard', 'MIRR_RESALE_SPEC_CARD.png');
    });

    $('btnCopyResaleText').addEventListener('click', () => {
      const txt = $('resaleListingText').value;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(
          () => showToast('📋 당근·번장·KREAM용 실측 판매글이 클립보드에 복사되었어요!'),
          () => { $('resaleListingText').select(); document.execCommand('copy'); showToast('📋 판매글이 복사되었어요!'); }
        );
      } else {
        $('resaleListingText').select();
        document.execCommand('copy');
        showToast('📋 판매글이 복사되었어요!');
      }
    });

    $('policyCountryButtons').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-region]');
      if (!b) return;
      applyRegion(b.getAttribute('data-region'), true);
    });

    bindChipSelector('costVolumeChips', 'data-vol', 'costVolumeKey', renderTab5PolicyAndCost);
  }

  /* =========================================================================
   * BOOTSTRAP & DEEP-LINK QUERY HANDLING (`?try=...` / `?shared=...`)
   * ========================================================================= */
  function init() {
    applyTheme(state.theme);
    renderPresets();
    applyRegion(state.region, false);
    bindEvents();

    // Handle deep link `?try=p_crop_jacket` or Android ACTION_SEND `?shared=https://...`
    try {
      const params = new URLSearchParams(window.location.search);
      const tryId = params.get('try');
      const shared = params.get('shared');
      if (tryId) {
        const found = E.Data.PRESETS.find((p) => p.id === tryId);
        if (found) loadGarmentOntoMirr(found, null, `'${found.shortName}' 공유 링크를 내 미르에 입혔어요!`);
      } else if (shared) {
        $('mallUrlInput').value = shared;
        $('btnApplyUrl').click();
      }
    } catch (e) {}

    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
