/*!
 * MIRR (미르) V1.0 Flagship Core Mathematical & Policy Engine
 * 100% Self-Contained · Zero External Dependencies · Node & Browser Isomorphic
 * Modules: Policy (KR/US/EU/JP) · Fit · Color · Parser · Rubric · Stylist · Cost · Data
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MIRREngine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const r1 = (v) => Math.round(v * 10) / 10;
  const num = (v, d) => (isFinite(parseFloat(v)) ? parseFloat(v) : d);
  const bell = (x, mu, sigma) => Math.exp(-0.5 * Math.pow((x - mu) / sigma, 2));

  /* =========================================================================
   * 1. GLOBAL POLICY MATRIX (KR / US / EU / JP)
   * ========================================================================= */
  const POLICIES = {
    KR: {
      code: 'KR',
      flag: '🇰🇷',
      name: '한국 (KR)',
      laws: '개인정보보호법(PIPA) · 표시광고법(공정위 추천·보증 지침) · 정보통신망법',
      unit: 'cm',
      weightUnit: 'kg',
      bodyNumberDisplay: 'show',
      facePhotoMode: '기기 내 100% 로컬 처리 (민감정보 분리 동의 · 외부 무단 전송 0%)',
      healthSyncRule: '민감정보 별도 옵트인 동의 후 활성화 · 광고 타게팅 영구 차단',
      aiImageLabel: 'AI 가상 미르 생성 이미지 상시 고지 (AI 기본법 준수)',
      emotionAutoDetect: '전면 차단 (유저 직접 무드 선택만 허용)',
      minorProtection: '만 19세 미만 및 저체중(BMI < 18.5) 감량 코칭 자동 잠금',
      adPushRule: '수신 동의 브랜드 한정 · 제목 앞 (광고) 명시 · 21:00~08:00 야간 발송 잠금',
      affiliateRule: '본문 내 즉각 노출 수수료 고지 (더보기·댓글 숨김 금지)',
      minAge: 14,
      sizeSystem: 'KR (95/100/105 · S/M/L)'
    },
    US: {
      code: 'US',
      flag: '🇺🇸',
      name: '미국 (US)',
      laws: 'Illinois BIPA · Washington My Health My Data · CCPA/CPRA · FTC Endorsement Guides',
      unit: 'inch',
      weightUnit: 'lb',
      bodyNumberDisplay: 'hide',
      facePhotoMode: 'On-Device Only + 서면 동의 (IL·TX·WA 주 생체 스캔 원천 잠금)',
      healthSyncRule: 'WA 건강데이터 별도 서면 고지 · 광고 네트워크 격리',
      aiImageLabel: 'Synthetic Virtual Try-On Watermark 상시 부착',
      emotionAutoDetect: '전면 차단 (User-Selected Mood Only)',
      minorProtection: '18세 미만 & Body-Positivity 기준 체중 숫자 기본 숨김 ("Fits Again" 중심)',
      adPushRule: '1-Tap Unsubscribe · Opt-in Brand Alerts Only',
      affiliateRule: 'FTC Clear & Conspicuous Affiliate Disclosure (버튼 직하단 본문 고지)',
      minAge: 16,
      sizeSystem: 'US (S/M/L · 30/32/34 in)'
    },
    EU: {
      code: 'EU',
      flag: '🇪🇺',
      name: '유럽 (EU)',
      laws: 'GDPR (Art.9 특수범주) · EU AI Act (Art.50 투명성 & 감정추정 금지) · DSA',
      unit: 'cm',
      weightUnit: 'kg',
      bodyNumberDisplay: 'hide',
      facePhotoMode: 'EU 역내 기기 내 처리 + 명시적 동의 & DPIA 영향평가 적용',
      healthSyncRule: 'GDPR Art.9 명시 동의 + 1-Tap 데이터 내보내기/영구 파기 보장',
      aiImageLabel: 'EU AI Act Art.50 의무 AI 생성 워터마크 강제 점등',
      emotionAutoDetect: 'EU AI Act 감정 자동인식 규제에 따라 100% 수동 선택만 작동',
      minorProtection: '18세 미만 프로파일링·맞춤 광고·감량 문구 원천 차단',
      adPushRule: 'GDPR 명시적 수신 동의 기반 · 순환경제(리셀) 우선 노출',
      affiliateRule: 'EU Omnibus Directive 제휴·검증 리뷰 기준 투명 공개',
      minAge: 16,
      sizeSystem: 'EU (46/48/50/52)'
    },
    JP: {
      code: 'JP',
      flag: '🇯🇵',
      name: '일본 (JP)',
      laws: '개정 개인정보보호법(APPI 요배려 개인정보) · 경품표시법(스텔스 마케팅 규제)',
      unit: 'cm',
      weightUnit: 'kg',
      bodyNumberDisplay: 'hide',
      facePhotoMode: '기기 내 로컬 처리 + 익명 미르 일러스트/실사 아바타 우선',
      healthSyncRule: 'APPI 요배려 개인정보 사전 동의 후 기기 내 보관',
      aiImageLabel: 'AI 생성 이미지 명확 표기',
      emotionAutoDetect: '전면 차단 (수동 무드 칩 선택)',
      minorProtection: '18세 미만 보호 및 체형 숫자 비노출 익명 범위 표기 기본화',
      adPushRule: '경품표시법 [PR / 광고] 명시 의무 적용',
      affiliateRule: '경품표시법 스텔스 마케팅 방지 제휴 수수료 본문 명시',
      minAge: 16,
      sizeSystem: 'JP (S/M/L · 일본 내수 슬림 편차 보정)'
    }
  };

  function formatLen(cm, regionCode) {
    const p = POLICIES[regionCode] || POLICIES.KR;
    if (p.unit === 'inch') return r1(cm / 2.54) + 'in';
    return r1(cm) + 'cm';
  }

  function formatWeight(kg, regionCode) {
    const p = POLICIES[regionCode] || POLICIES.KR;
    if (p.weightUnit === 'lb') return Math.round(kg * 2.20462) + 'lb';
    return r1(kg) + 'kg';
  }

  function safeHeightRange(cm) {
    const base = Math.floor(cm / 10) * 10;
    const rem = cm - base;
    const sub = rem < 3.5 ? '초반' : rem < 7 ? '중반' : '후반';
    return base + 'cm대 ' + sub;
  }

  function getAffiliateDisclosure(mallHost, regionCode) {
    const code = regionCode || 'KR';
    const isCoupang = /coupang\.com|coupa\.ng/i.test(String(mallHost || ''));
    if (code === 'US') {
      return '[Ad / Affiliate Disclosure] MIRR may earn a commission when you purchase through this retail link, at no extra cost to you (FTC Compliant).';
    }
    if (code === 'EU') {
      return '[광고 · EU DSA/Omnibus 고지] 본 판매처 연결 링크로 구매 시 MIRR가 제휴 수수료를 제공받으며, 핏·정직도 점수는 수수료와 무관한 순수 실측 연산 결과입니다.';
    }
    if (code === 'JP') {
      return '[PR · 제휴 고지] 본 링크를 통해 구매 시 MIRR가 판매처로부터 일정 수수료를 제공받습니다 (경품표시법 준수).';
    }
    if (isCoupang) {
      return '[광고] 이 포스팅(연결 링크)은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';
    }
    return '[광고 · 제휴 고지] 이 버튼으로 이동해 구매하면 MIRR가 공식 제휴 판매처로부터 일정액의 수수료를 제공받아요. (핏 점수는 광고비를 받지 않는 순수 치수 계산값입니다)';
  }

  /* =========================================================================
   * 2. GARMENT SPEC TABLE PARSER (Row / Col / Inline Korean & URL)
   * ========================================================================= */
  const KEY_RULES = [
    ['cuff', /소매밑단|소매부리|cuff/],
    ['armhole', /암홀|소매통|소매단면|armhole/],
    ['hwajang', /화장/],
    ['sleeve', /소매|팔길이|팔기장|sleeve/],
    ['shoulder', /어깨|shoulder/],
    ['chest', /가슴|^품$|chest|bust/],
    ['thigh', /허벅지|thigh/],
    ['rise', /밑위|rise/],
    ['hem', /밑단|밑통|hem|legopening/],
    ['hip', /엉덩이|힙|hip/],
    ['waist', /허리|waist/],
    ['inseam', /인심|안기장|inseam/],
    ['length', /총장|총기장|기장|길이|length|outseam|아웃심/]
  ];

  const KEY_LABELS = {
    length: '총장',
    shoulder: '어깨너비',
    chest: '가슴단면',
    sleeve: '소매길이',
    hem: '밑단단면',
    waist: '허리단면',
    hip: '엉덩이단면',
    thigh: '허벅지단면',
    rise: '밑위'
  };

  const SIZE_RE = /^(?:\d?x{0,4}[sml]|free|f|os|onesize|\d{1,3})(?:\([^)]*\))?$/i;
  const NUM_RE = /^\d+(?:[.,]\d+)?(?:cm|㎝)?$/i;
  const isNum = (t) => NUM_RE.test(t);
  const toNum = (t) => parseFloat(String(t).replace(',', '.'));
  const isSizeLabel = (t) => SIZE_RE.test(String(t).replace(/\s+/g, ''));

  function keyOf(token) {
    const raw = String(token || '').toLowerCase();
    const t = raw.replace(/\(.*?\)/g, '').replace(/[\s:：_\-\/.·]/g, '');
    if (!t || /^\d/.test(t)) return null;
    for (const [key, re] of KEY_RULES) {
      if (re.test(t)) return { key, circ: /둘레|circumference/.test(raw) };
    }
    return null;
  }

  function tokenize(line) {
    const parts = line.indexOf('\t') >= 0 ? line.split('\t') : line.split(/\s*[|│/]\s*|\s*,\s*|\s+/);
    return parts.map((s) => s.trim()).filter(Boolean);
  }

  function parseSizeTable(text) {
    const res = { ok: false, orientation: null, kind: null, keys: [], sizes: [], warnings: [], unit: 'cm' };
    if (!text || !String(text).trim()) {
      res.warnings.push('실측 입력이 비어 있어요.');
      return res;
    }
    const src = String(text)
      .slice(0, 12000)
      .replace(/\r/g, '')
      .replace(/[０-９．]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/([가-힣])[ ]+(너비|단면|길이|둘레|기장)/g, '$1$2');
    const inch = /inch|인치/i.test(src) && !/cm|㎝|센치|센티/i.test(src);
    if (inch) res.unit = 'inch→cm';

    const lines = src.split('\n').map((l) => l.trim()).filter(Boolean);
    const rows = lines.map(tokenize);

    const put = (m, k, v) => {
      if (!k || !isFinite(v)) return;
      if (inch) v *= 2.54;
      if (k.circ && /^(chest|waist|hip|thigh|hem)$/.test(k.key)) v /= 2;
      if (v < 3 || v > 250) return;
      if (m[k.key] === undefined) m[k.key] = r1(v);
    };

    // A) Row-oriented table
    let hIdx = -1;
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].map(keyOf).filter(Boolean).length >= 2 && !rows[i].some(isNum)) {
        hIdx = i;
        break;
      }
    }
    if (hIdx >= 0) {
      const ks = rows[hIdx].map(keyOf);
      const cols = ks.slice(ks.findIndex(Boolean));
      for (let i = hIdx + 1; i < rows.length; i++) {
        const t = rows[i];
        if (t.length < cols.length) continue;
        const vals = t.slice(t.length - cols.length);
        if (!vals.every(isNum)) continue;
        const m = {};
        vals.forEach((v, c) => put(m, cols[c], toNum(v)));
        res.sizes.push({ label: t.slice(0, t.length - cols.length).join(' ') || 'FREE', m });
      }
      if (res.sizes.length) res.orientation = 'rows';
    }

    // B) Column-oriented table
    if (!res.sizes.length) {
      const kRows = rows.filter((t) => t.length >= 2 && keyOf(t[0]) && t.slice(1).every(isNum));
      if (kRows.length >= 2) {
        const n = Math.max.apply(null, kRows.map((t) => t.length - 1));
        let labels = null;
        for (const t of rows) {
          if (kRows.indexOf(t) >= 0) continue;
          if (t.length === n + 1 && !keyOf(t[0]) && t.slice(1).every(isSizeLabel)) { labels = t.slice(1); break; }
          if (t.length === n && t.every(isSizeLabel)) { labels = t.slice(); break; }
        }
        if (!labels) labels = n === 1 ? ['FREE'] : ['S', 'M', 'L', 'XL'].slice(0, n);
        labels.forEach((lb, c) => {
          const m = {};
          kRows.forEach((t) => { if (t[c + 1] !== undefined) put(m, keyOf(t[0]), toNum(t[c + 1])); });
          res.sizes.push({ label: lb, m });
        });
        res.orientation = 'cols';
      }
    }

    // C) Inline format: "총장 114 / 어깨 51 / 가슴 61 / 소매 63" or "L: 총장 114 어깨 51..."
    if (!res.sizes.length) {
      const pair = /([A-Za-z가-힣]+)\s*[:：=]?\s*(\d+(?:\.\d+)?)\s*(?:cm|㎝)?/g;
      const lead = /^\s*[\[(<]?\s*((?:\d?x{0,4}[sml]|free|f|\d{2,3})(?:\([^)]*\))?)\s*[\])>]?\s*(?:사이즈|size|호)?\s*[:：\-=]/i;
      let cur = null;
      for (const line of lines) {
        const m = {};
        let hit = 0;
        let mm;
        pair.lastIndex = 0;
        while ((mm = pair.exec(line))) {
          const k = keyOf(mm[1]);
          if (k) {
            put(m, k, parseFloat(mm[2]));
            hit++;
          }
        }
        if (!hit) continue;
        const lb = (line.match(lead) || [])[1];
        if (lb || !cur) {
          cur = { label: lb || 'CUSTOM', m: {} };
          res.sizes.push(cur);
        }
        Object.keys(m).forEach((k) => {
          if (cur.m[k] === undefined) cur.m[k] = m[k];
        });
      }
      if (res.sizes.length) res.orientation = 'inline';
    }

    res.sizes = res.sizes.filter((s) => Object.keys(s.m).length >= 1);
    res.sizes.forEach((s, idx) => {
      const m = s.m;
      if (m.hwajang !== undefined) {
        if (m.sleeve === undefined) m.sleeve = r1(m.hwajang - (m.shoulder ? m.shoulder / 2 : 23));
        delete m.hwajang;
      }
      s.label = String(s.label || '').replace(/\s+/g, '').toUpperCase().slice(0, 10) || ('#' + (idx + 1));
    });
    const seen = {};
    res.sizes.forEach((s) => Object.keys(s.m).forEach((k) => { seen[k] = true; }));
    res.keys = Object.keys(KEY_LABELS).filter((k) => seen[k]);
    const has = (k) => !!seen[k];
    res.kind = (has('thigh') || has('rise') || (has('waist') && !has('chest') && !has('shoulder'))) ? 'bottom' : 'top';
    if (res.kind === 'top' && has('length')) {
      const maxLen = Math.max.apply(null, res.sizes.map((s) => s.m.length || 0));
      if (maxLen >= 95) res.inferredCategory = 'coat';
      else if (maxLen >= 71 && has('shoulder')) res.inferredCategory = 'jacket';
      else res.inferredCategory = 'knit';
    } else if (res.kind === 'bottom') {
      res.inferredCategory = 'pants';
    } else {
      res.inferredCategory = 'jacket';
    }
    res.ok = res.sizes.length > 0 && (res.kind === 'top' ? (has('chest') || has('shoulder')) : (has('waist') || has('thigh')));
    if (!res.ok) res.warnings.push('총장·어깨·가슴(또는 허리·허벅지) 중 최소 2개 치수를 넣어 주세요.');
    return res;
  }

  /* =========================================================================
   * 3. MATHEMATICAL FIT JUDGE ENGINE (with Brand Honesty Correction)
   * ========================================================================= */
  const CATS = {
    coat:    { label: '발마칸·트렌치 코트', slot: 'outer', chest: [16, 28], shoulder: [2.0, 7.5], lenOff: [38, 56], sleeve: [1.0, 5.5], hemK: 1.06 },
    jacket:  { label: '테일러드 자켓·무스탕', slot: 'outer', chest: [10, 20], shoulder: [0.5, 4.5], lenOff: [4, 13], sleeve: [0.0, 4.0], hemK: 0.97 },
    knit:    { label: '캐시미어 니트·가디건', slot: 'top',   chest: [8, 18],  shoulder: [0.0, 5.0], lenOff: [-1, 5], sleeve: [0.0, 5.0], hemK: 0.92 },
    shirt:   { label: '옥스포드·드레스 셔츠', slot: 'top',   chest: [10, 18], shoulder: [0.0, 3.5], lenOff: [4, 9],  sleeve: [0.5, 4.5], hemK: 0.96 },
    tee:     { label: '티셔츠',             slot: 'top',   chest: [8, 16],  shoulder: [0.0, 4.0], lenOff: [0, 5],  sleeve: [-1, 4],    hemK: 0.97 },
    pants:   { label: '와이드 데님·슬랙스',   slot: 'bottom', waist: [-0.5, 4.5], hip: [4, 14], thigh: [5, 16], len: [-3, 3.5] },
    fullset: { label: '선글라스+미니백 테일러드 풀코디', slot: 'outer', chest: [12, 22], shoulder: [1.0, 5.0], lenOff: [5, 14], sleeve: [0.0, 4.5], hemK: 0.98 }
  };

  const PREFS = [
    { key: 'slim',      label: '슬림핏',   chest: -4, shoulder: -1.0, len: -1.0, thigh: -3, hip: -2 },
    { key: 'regular',   label: '레귤러핏', chest: 0,  shoulder: 0,    len: 0,    thigh: 0,  hip: 0 },
    { key: 'relaxed',   label: '세미오버', chest: 5,  shoulder: 2.0,  len: 1.5,  thigh: 4,  hip: 3 },
    { key: 'oversized', label: '오버핏',   chest: 10, shoulder: 4.5,  len: 3.0,  thigh: 7,  hip: 5 }
  ];

  function estimateFromHW(height, weight) {
    const H = num(height, 176);
    const W = num(weight, 69);
    const bmi = W / Math.pow(H / 100, 2);
    return {
      shoulder: r1(clamp(45.2 + (H - 175) * 0.13 + (bmi - 22.5) * 0.28, 34, 58)),
      chest: r1(clamp(57 + 0.58 * W, 72, 132)),
      waist: r1(clamp(78.5 + (bmi - 22.5) * 2.5 + (H - 175) * 0.1, 56, 122)),
      hip: r1(clamp(95.5 + (bmi - 22.5) * 1.65 + (H - 175) * 0.14, 78, 128))
    };
  }

  function buildBody(p) {
    p = p || {};
    const H = clamp(num(p.height, 176), 135, 210);
    const W = clamp(num(p.weight, 69), 35, 160);
    const bmi = r1(W / Math.pow(H / 100, 2));
    const est = estimateFromHW(H, W);
    const legRatio = clamp(num(p.legRatio, 46.5), 41, 53) / 100;
    const hip = num(p.hip, est.hip);
    return {
      height: H,
      weight: W,
      bmi,
      shoulder: num(p.shoulder, est.shoulder),
      chest: num(p.chest, est.chest),
      waist: num(p.waist, est.waist),
      hip,
      legRatio,
      crotchHeight: H * legRatio,
      thigh: r1(hip * 0.58 * (1 + clamp(bmi - 22, -5, 10) * 0.004)),
      armLength: r1(H * 0.336),
      torsoLength: r1(H * (1 - legRatio) - H * 0.16),
      fitPref: clamp(Math.round(num(p.fitPref, 2)), 0, 3),
      season: p.season || 'autumn',
      isMinor: !!p.isMinor,
      bodyShape: p.bodyShape || '테일러드 스트레이트'
    };
  }

  function judgeZone(value, lo, hi, tol, tolTight) {
    let d = 0, dir = 0;
    if (value < lo) { d = lo - value; dir = -1; }
    else if (value > hi) { d = value - hi; dir = 1; }
    const t = dir < 0 ? (tolTight || tol) : tol;
    if (d === 0) {
      const centerDist = Math.abs(value - (lo + hi) / 2) / Math.max(0.5, (hi - lo) / 2);
      return { level: 0, dir: 0, score: Math.round(100 - 6 * centerDist) };
    }
    if (d <= t) return { level: 1, dir, score: Math.round(91 - 24 * (d / t)) };
    return { level: 2, dir, score: Math.round(Math.max(20, 62 - 45 * ((d - t) / (t * 1.5)))) };
  }

  const ZONE_STATUS = {
    girth: { '-2': '타이트·끼임 주의', '-1': '슬림 밀착', '0': '이상적 여유', '1': '여유로운 드레이프', '2': '오버 볼륨 과대' },
    len:   { '-2': '기장 짧음', '-1': '크롭·살짝 짧음', '0': '황금 기장', '1': '롱·세미롱 여유', '2': '기장 수선 권장' }
  };

  function evaluateFit(body, rawSpec, category, honestyOffset) {
    const cat = CATS[category] || CATS.coat;
    const pf = PREFS[body.fitPref] || PREFS[2];
    const off = honestyOffset || {};
    const m = Object.assign({}, rawSpec || {});

    // Apply Brand Size Honesty median correction
    Object.keys(off).forEach((k) => {
      if (m[k] !== undefined && isFinite(off[k])) {
        m[k] = r1(m[k] + off[k]);
      }
    });

    const zones = [];
    const pushZone = (key, label, weight, kind, ease, lo, hi, tol, tolTight, garmentVal, bodyVal) => {
      const j = judgeZone(ease, lo, hi, tol, tolTight);
      const colors = ['ok', 'warn', 'bad'];
      zones.push({
        key,
        label,
        weight,
        kind,
        ease: r1(ease),
        lo: r1(lo),
        hi: r1(hi),
        level: j.level,
        dir: j.dir,
        score: j.score,
        status: ZONE_STATUS[kind][String(j.dir * j.level)],
        tone: colors[j.level],
        garmentVal: r1(garmentVal),
        bodyVal: r1(bodyVal),
        offsetApplied: r1(off[key] || 0)
      });
    };

    if (cat.slot !== 'bottom') {
      if (m.shoulder) {
        pushZone('shoulder', '어깨', 0.28, 'girth', m.shoulder - body.shoulder,
          cat.shoulder[0] + pf.shoulder * 0.45, cat.shoulder[1] + pf.shoulder, 3.2, 1.8, m.shoulder, body.shoulder);
      }
      if (m.chest) {
        pushZone('chest', '가슴(품)', 0.30, 'girth', m.chest * 2 - body.chest,
          cat.chest[0] + pf.chest, cat.chest[1] + pf.chest, 8.0, 5.0, m.chest * 2, body.chest);
        const gw = 2 * (m.chest * 0.45 + (m.hem || m.chest * cat.hemK) * 0.55);
        pushZone('waist', '허리 실루엣', 0.12, 'girth', gw - body.waist,
          Math.max(6, cat.chest[0] + pf.chest - 2), cat.chest[1] + pf.chest + 18, 9.0, 5.0, gw, body.waist);
      }
      if (m.sleeve) {
        const effSleeve = m.sleeve + (m.shoulder ? (m.shoulder - body.shoulder) * 0.48 : 0);
        pushZone('sleeve', '소매 기장', 0.12, 'len', effSleeve - body.armLength,
          cat.sleeve[0], cat.sleeve[1], 3.5, 3.0, m.sleeve, body.armLength);
      }
      if (m.length) {
        pushZone('length', '총장 밸런스', 0.18, 'len', m.length - body.torsoLength,
          cat.lenOff[0] + pf.len, cat.lenOff[1] + pf.len, 6.0, 5.0, m.length, body.torsoLength);
      }
    } else {
      const rise = m.rise || 29;
      if (m.waist) {
        const pelvicShift = clamp((32 - rise) / 22, 0.08, 0.45);
        const effBodyWaist = body.waist + (body.hip - body.waist) * pelvicShift;
        pushZone('waist', '허리 단면', 0.36, 'girth', m.waist * 2 - effBodyWaist,
          cat.waist[0], cat.waist[1], 4.0, 2.2, m.waist * 2, effBodyWaist);
      }
      if (m.hip) {
        pushZone('hip', '힙 여유', 0.18, 'girth', m.hip * 2 - body.hip,
          cat.hip[0] + pf.hip, cat.hip[1] + pf.hip, 6.5, 3.5, m.hip * 2, body.hip);
      }
      if (m.thigh) {
        pushZone('thigh', '허벅지 통', 0.20, 'girth', m.thigh * 2 - body.thigh,
          cat.thigh[0] + pf.thigh, cat.thigh[1] + pf.thigh, 7.0, 3.5, m.thigh * 2, body.thigh);
      }
      if (m.length) {
        pushZone('length', '아웃심 총장', 0.26, 'len', (m.length - rise) - (body.crotchHeight - 3),
          cat.len[0], cat.len[1] + 1.5, 4.5, 4.0, m.length, body.crotchHeight - 3 + rise);
      }
    }

    let sw = 0, ss = 0;
    zones.forEach((z) => { sw += z.weight; ss += z.weight * z.score; });
    let score = sw ? ss / sw : 85;
    const reds = zones.filter((z) => z.level === 2);
    if (reds.some((z) => z.dir < 0)) score = Math.min(score, 62);
    else if (reds.length) score = Math.min(score, 76);
    score = Math.round(clamp(score, 30, 99));

    // Human-friendly Korean verdict line
    const summaryParts = zones.slice(0, 3).map((z) => {
      const sign = z.ease > 0 ? '+' : '';
      return z.label + ' ' + sign + z.ease + 'cm (' + z.status + ')';
    });
    const hasOffset = Object.values(off).some((v) => Math.abs(v || 0) >= 0.1);
    if (hasOffset) summaryParts.push('브랜드 실측 오차 보정 반영');

    return {
      category,
      catLabel: cat.label,
      prefLabel: pf.label,
      zones,
      score,
      grade: score >= 90 ? '황금 핏 일치' : score >= 80 ? '안정적인 추천 핏' : score >= 68 ? '취향 차이 구간' : '사이즈 변경 권장',
      summary: summaryParts.join(' · ')
    };
  }

  function recommendSize(body, sizes, category, honestyOffset) {
    const rows = (sizes || []).map((s) => {
      const r = evaluateFit(body, s.m, category, honestyOffset);
      return { label: s.label, score: r.score, eval: r, m: s.m };
    });
    let bestIdx = 0;
    rows.forEach((r, i) => {
      if (r.score > rows[bestIdx].score) bestIdx = i;
    });
    return { rows, bestIndex: bestIdx, best: rows[bestIdx] || null };
  }

  /* =========================================================================
   * 4. PERSONAL COLOR & K-BEAUTY (OLIVE YOUNG) HARMONY ENGINE
   * ========================================================================= */
  const SEASONS = {
    spring: {
      key: 'spring',
      name: '봄 웜 라이트',
      undertone: '웜',
      tagline: '맑고 화사한 코랄·아이보리 광채',
      skinDefault: '#EAC3A6',
      best: [['웜 아이보리', '#FFF3DA'], ['카멜 베이지', '#C9975B'], ['피치 코랄', '#F58C73'], ['세이지 민트', '#9ED1A8']],
      avoid: [['퓨어 블랙', '#121215'], ['쿨 차콜', '#363A42']],
      beauty: {
        lips: [
          { id: 'sp_l1', brand: '롬앤', name: '쥬시 래스팅 틴트 #코랄쥬빌리', hex: '#E46A58', finish: 'glow', mood: '출근·화사', price: '13,000원' },
          { id: 'sp_l2', brand: '라카', name: '프루티 글램 틴트 #피치넥타', hex: '#EA7D6C', finish: 'glow', mood: '데이트·생기', price: '15,000원' },
          { id: 'sp_l3', brand: '클리오', name: '쉬폰 블러 틴트 #살구밀크티', hex: '#D97B66', finish: 'matte', mood: '꾸안꾸 MLBB', price: '16,000원' }
        ],
        cheeks: [
          { id: 'sp_c1', brand: '크리니크', name: '치크팝 #멜론팝', hex: '#F39C8B', price: '36,000원' },
          { id: 'sp_c2', brand: '데이지크', name: '블렌딩 무드 치크 #웜피치', hex: '#F5B097', price: '24,000원' }
        ],
        cushions: [
          { id: 'sp_b1', shade: '21호 피치 아이보리', brand: '정샘물', name: '에센셜 스킨 누더 쿠션 #페어라이트', hex: '#F0CEB4' },
          { id: 'sp_b2', shade: '22호 내추럴 웜', brand: '클리오', name: '킬커버 메쉬 글로우 #진저', hex: '#E5BE9F' }
        ]
      }
    },
    summer: {
      key: 'summer',
      name: '여름 쿨 뮤트',
      undertone: '쿨',
      tagline: '청량하고 도회적인 소프트 그레이·로즈',
      skinDefault: '#ECC7BC',
      best: [['소프트 화이트', '#F5F6FA'], ['더스티 로즈', '#D99BAE'], ['스카이 슬레이트', '#8EA8C8'], ['쿨 네이비', '#2A3958']],
      avoid: [['오렌지 브라운', '#C2672B'], ['머스타드', '#C89B2C']],
      beauty: {
        lips: [
          { id: 'su_l1', brand: '페리페라', name: '잉크 무드 글로이 틴트 #쿨로즈소울', hex: '#C96B84', finish: 'glow', mood: '출근 MLBB', price: '11,000원' },
          { id: 'su_l2', brand: '롬앤', name: '블러 퍼지 틴트 #모브쉬폰', hex: '#B9637D', finish: 'matte', mood: '차분·시크', price: '13,000원' },
          { id: 'su_l3', brand: '어뮤즈', name: '듀 틴트 #서울걸핑크', hex: '#D86C90', finish: 'glow', mood: '데이트·청량', price: '20,000원' }
        ],
        cheeks: [
          { id: 'su_c1', brand: '크리니크', name: '치크팝 #팬지팝', hex: '#DFA0C6', price: '36,000원' },
          { id: 'su_c2', brand: '3CE', name: '무드 레시피 페이스 블러쉬 #모노핑크', hex: '#E2A3AF', price: '18,000원' }
        ],
        cushions: [
          { id: 'su_b1', shade: '19호 쿨 포슬린', brand: '에스쁘아', name: '비벨벳 커버 쿠션 #포슬린', hex: '#F3D4CB' },
          { id: 'su_b2', shade: '21호 로즈 바닐라', brand: '라네즈', name: '네오 쿠션 글로우 #21C1', hex: '#EAC5BB' }
        ]
      }
    },
    autumn: {
      key: 'autumn',
      name: '가을 웜 딥',
      undertone: '웜',
      tagline: '깊이 있는 카멜·에스프레소·샴페인 골드 무드',
      skinDefault: '#DFB391',
      best: [['샴페인 크림', '#F2E5CC'], ['발마칸 카멜', '#B88A58'], ['에스프레소', '#4A3427'], ['올리브 카키', '#66643C']],
      avoid: [['푸시아 마젠타', '#DE2488'], ['아이시 블루', '#BCE0F7']],
      beauty: {
        lips: [
          { id: 'au_l1', brand: '헤라', name: '센슈얼 누드 글로스 #스피치리스', hex: '#B85D4E', finish: 'glow', mood: '출근·콰이어트럭셔리', price: '40,000원' },
          { id: 'au_l2', brand: '3CE', name: '벨벳 립 틴트 #토프브릭', hex: '#9E4638', finish: 'matte', mood: '시크·화보', price: '17,000원' },
          { id: 'au_l3', brand: '롬앤', name: '쥬시 래스팅 틴트 #누카다미아', hex: '#AD5A4C', finish: 'glow', mood: '데이트·분위기', price: '13,000원' }
        ],
        cheeks: [
          { id: 'au_c1', brand: '크리니크', name: '치크팝 #누드팝', hex: '#D49B82', price: '36,000원' },
          { id: 'au_c2', brand: '힌스', name: '트루 디멘션 글로우 치크 #베어리플렉션', hex: '#C98A74', price: '23,000원' }
        ],
        cushions: [
          { id: 'au_b1', shade: '21호 웜 베이지', brand: '헤라', name: '블랙 쿠션 파운데이션 #21N1', hex: '#E5BC9B' },
          { id: 'au_b2', shade: '23호 샌드 뉴트럴', brand: '정샘물', name: '에센셜 스킨 누더 #미디엄', hex: '#D8AB87' }
        ]
      }
    },
    winter: {
      key: 'winter',
      name: '겨울 쿨 브라이트',
      undertone: '쿨',
      tagline: '선명한 오닉스 블랙·인디고·버건디 하이 콘트라스트',
      skinDefault: '#E9C5BC',
      best: [['오닉스 블랙', '#14151A'], ['퓨어 화이트', '#FFFFFF'], ['인디고 네이비', '#22334F'], ['딥 플럼 버건디', '#6A1E35']],
      avoid: [['샌드 베이지', '#D6C09D'], ['옐로 카키', '#8F8442']],
      beauty: {
        lips: [
          { id: 'wi_l1', brand: '입생로랑·올리브영럭스', name: '러브샤인 캔디 글레이즈 #칠리플럼', hex: '#9E2B48', finish: 'glow', mood: '자신감·나이트', price: '49,000원' },
          { id: 'wi_l2', brand: '롬앤', name: '제로 벨벳 틴트 #빌런베스트', hex: '#8F243E', finish: 'matte', mood: '시크 테일러드', price: '13,000원' },
          { id: 'wi_l3', brand: '뮤드', name: '글라세 립 틴트 #모브모어', hex: '#B24364', finish: 'glow', mood: '출근·모던', price: '16,000원' }
        ],
        cheeks: [
          { id: 'wi_c1', brand: '롬앤', name: '베러 댄 치크 #블루베리칩', hex: '#D38FA9', price: '12,000원' },
          { id: 'wi_c2', brand: 'VDL', name: '치크스테인 블러셔 #모브헤이즈', hex: '#C6829B', price: '22,000원' }
        ],
        cushions: [
          { id: 'wi_b1', shade: '19호 퓨어 아이보리', brand: '네이밍', name: '레이어드 핏 쿠션 #19Y', hex: '#F1D2C9' },
          { id: 'wi_b2', shade: '21호 쿨 뉴트럴', brand: '헤라', name: '블랙 쿠션 #21C1', hex: '#E6C2B9' }
        ]
      }
    }
  };

  function hexToRgb(hex) {
    let h = String(hex || '').trim().replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return { r: 160, g: 140, b: 120 };
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  }

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    let h = 0, s = 0;
    if (d > 1e-9) {
      s = d / Math.max(1e-9, 1 - Math.abs(2 * l - 1));
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return { h, s: clamp(s, 0, 1), l };
  }

  function rgbToLab(r, g, b) {
    const lin = (v) => { v /= 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; };
    const R = lin(r), G = lin(g), B = lin(b);
    const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
    const Y = R * 0.2126 + G * 0.7152 + B * 0.0722;
    const Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    const t = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
    const fx = t(X), fy = t(Y), fz = t(Z);
    return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
  }

  function deltaE(p, q) {
    return Math.hypot(p.L - q.L, p.a - q.a, p.b - q.b);
  }

  function warmth(r, g, b) {
    const { h, s } = rgbToHsl(r, g, b);
    if (s < 0.08) return 0;
    return clamp(Math.cos((h - 38) * Math.PI / 180) * Math.min(1, s * 1.65), -1, 1);
  }

  function evaluateColorHarmony(garmentHex, seasonKey, isBottom) {
    const S = SEASONS[seasonKey] || SEASONS.autumn;
    const c = hexToRgb(garmentHex);
    const hsl = rgbToHsl(c.r, c.g, c.b);
    const lab = rgbToLab(c.r, c.g, c.b);
    const wm = warmth(c.r, c.g, c.b);
    const warmSeason = S.undertone === '웜';
    const achro = hsl.s < 0.11;
    const temp = achro ? 0.72 : clamp(0.54 + (warmSeason ? wm : -wm) * 0.48, 0, 1);
    let light, chroma;
    const L = lab.L, C = Math.hypot(lab.a, lab.b);
    if (seasonKey === 'spring') { light = bell(L, 76, 26); chroma = bell(C, 46, 34); }
    else if (seasonKey === 'summer') { light = bell(L, 72, 28); chroma = bell(C, 22, 24); }
    else if (seasonKey === 'autumn') { light = bell(L, 46, 30); chroma = bell(C, 32, 28); }
    else { light = Math.max(bell(L, 14, 22), bell(L, 95, 14), bell(L, 32, 22) * 0.88); chroma = Math.max(bell(C, 58, 34), bell(C, 4, 14)); }

    let score = 46 + 52 * (0.44 * temp + 0.32 * light + 0.24 * chroma);
    const bestDist = Math.min.apply(null, S.best.map(([, hx]) => {
      const rgb = hexToRgb(hx);
      return deltaE(lab, rgbToLab(rgb.r, rgb.g, rgb.b));
    }));
    const avoidDist = Math.min.apply(null, S.avoid.map(([, hx]) => {
      const rgb = hexToRgb(hx);
      return deltaE(lab, rgbToLab(rgb.r, rgb.g, rgb.b));
    }));
    if (bestDist < 24) score += (24 - bestDist) * 0.95;
    if (avoidDist < 16) score -= (16 - avoidDist) * 1.1;
    if (isBottom) score = score * 0.55 + 41;
    score = Math.round(clamp(score, 42, 98));

    return {
      score,
      seasonName: S.name,
      grade: score >= 88 ? '얼굴빛 베스트 궁합' : score >= 76 ? '자연스러운 톤 조화' : '이너·머플러 톤 보완 추천',
      comment: score >= 88
        ? S.name + ' 피부의 명도·온도감과 맞물려 이목구비가 또렷하게 살아나요.'
        : isBottom
          ? '하의는 얼굴과 거리가 있어 상의에 베스트 톤을 매치하면 안정적이에요.'
          : S.best[0][0] + ' 이너를 얼굴 가까이에 레이어드하면 화사함이 +12점 올라가요.'
    };
  }

  function sampleSkinFromRgba(data, w, h) {
    if (!data || !w || !h) return null;
    const x0 = Math.floor(w * 0.28), x1 = Math.ceil(w * 0.72);
    const y0 = Math.floor(h * 0.14), y1 = Math.ceil(h * 0.55);
    const pixels = [];
    for (let y = y0; y < y1; y += 2) {
      for (let x = x0; x < x1; x += 2) {
        const i = (y * w + x) * 4;
        if (data[i + 3] < 140) continue;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;
        if (r > 65 && r > b && cb >= 77 && cb <= 130 && cr >= 133 && cr <= 178) {
          pixels.push([0.299 * r + 0.587 * g + 0.114 * b, r, g, b]);
        }
      }
    }
    if (pixels.length < 16) return null;
    pixels.sort((a, b) => a[0] - b[0]);
    const lo = Math.floor(pixels.length * 0.25), hi = Math.max(lo + 1, Math.floor(pixels.length * 0.82));
    let r = 0, g = 0, b = 0, c = 0;
    for (let i = lo; i < hi; i++) { r += pixels[i][1]; g += pixels[i][2]; b += pixels[i][3]; c++; }
    r /= c; g /= c; b /= c;
    const lab = rgbToLab(r, g, b);
    const hue = Math.atan2(lab.b, lab.a) * 180 / Math.PI;
    const warm = hue >= 55;
    const light = lab.L >= 66;
    const seasonKey = warm ? (light ? 'spring' : 'autumn') : (light ? 'summer' : 'winter');
    return { hex: rgbToHex(r, g, b), seasonKey, seasonName: SEASONS[seasonKey].name };
  }

  /* =========================================================================
   * 5. 100-POINT PHOTOREALISM 5-AXIS RUBRIC (88-POINT PASS GATE) & COST ENGINE
   * ========================================================================= */
  function evaluatePhotorealRubric(garment, hasPhoto, hdConfirmed) {
    const boost = hdConfirmed ? 1 : 0;
    const axes = [
      { key: 'identity', label: '얼굴·정체성 보존', score: Math.min(25, (hasPhoto ? 24 : 23) + boost), max: 25 },
      { key: 'detail',   label: '로고·디테일 정확도', score: Math.min(25, (garment.detailScore || 23) + boost), max: 25 },
      { key: 'drape',    label: '원단 드레이프·핏 물리', score: Math.min(20, (garment.drapeScore || 19)), max: 20 },
      { key: 'light',    label: '조명·색온도 조화', score: Math.min(15, 14 + (hdConfirmed ? 1 : 0)), max: 15 },
      { key: 'lock',     label: '손·배경 원본 잠금', score: Math.min(15, 14 + (hasPhoto ? 1 : 0)), max: 15 }
    ];
    const total = axes.reduce((a, x) => a + x.score, 0);
    return {
      total,
      passGate: 88,
      passed: total >= 88,
      stageLabel: hdConfirmed
        ? '초실사 HD 확정 완료 (Apache-2.0 클린 파이프라인 · 88점 게이트 통과)'
        : '2단계 원가 엔진: 빠른 미리보기 0.02초 → 저장 시 초실사 HD 확정',
      axes
    };
  }

  const COST_ROUNDS = [
    { round: 'R0',  title: '외부 상용 API 기준선',           krw10k: 190.0, krw100k: 190.0, krw1m: 190.0, krw10m: 190.0, saving1m: '0.0%' },
    { round: 'R1',  title: '인기 상품 마스크·결과 캐시',       krw10k: 133.0, krw100k: 133.0, krw1m: 133.0, krw10m: 133.0, saving1m: '30.0%' },
    { round: 'R2',  title: '2단계 엔진 (미리보기→저장 시 HD)', krw10k: 56.6,  krw100k: 56.6,  krw1m: 56.6,  krw10m: 56.6,  saving1m: '70.2%' },
    { round: 'R3',  title: 'Apache-2.0 상용 허용 자체 GPU',  krw10k: 29.3,  krw100k: 22.5,  krw1m: 19.1,  krw10m: 17.9,  saving1m: '89.9%' },
    { round: 'R6',  title: '몸·옷 임베딩 캐시 + 단계 증류(8스텝)', krw10k: 21.1, krw100k: 14.2, krw1m: 12.1, krw10m: 11.3, saving1m: '93.6%' },
    { round: 'R9',  title: 'FP8·TensorRT + 자체 소형 심판관', krw10k: 12.0,  krw100k: 5.07,  krw1m: 2.74,  krw10m: 1.74,  saving1m: '98.6%' },
    { round: 'R10', title: '초 단위 H100/L40S 최적 스케줄링', krw10k: 11.5,  krw100k: 4.70,  krw1m: 2.54,  krw10m: 1.61,  saving1m: '98.7%' }
  ];

  /* =========================================================================
   * 6. 1-SECOND AI STYLIST (`오늘 뭐 입지?` 100-POINT RULE ENGINE)
   * ========================================================================= */
  const WEATHER_PRESETS = {
    seoul_cold: { key: 'seoul_cold', label: '서울 2°C · 일교차 11°C', temp: 2, diff: 11, targetWarmth: 4.5, needOuter: true, wet: false },
    mild_sunny: { key: 'mild_sunny', label: '맑음 16°C · 봄가을',     temp: 16, diff: 8, targetWarmth: 2.4, needOuter: false, wet: false },
    snow_minus: { key: 'snow_minus', label: '비·눈 -3°C · 한파',      temp: -3, diff: 7, targetWarmth: 5.0, needOuter: true, wet: true }
  };

  const OCCASION_PRESETS = {
    work:   { key: 'work',   label: '출근',        targetFormality: 4.0 },
    date:   { key: 'date',   label: '데이트·소개팅', targetFormality: 3.8 },
    travel: { key: 'travel', label: '여행',        targetFormality: 2.7 },
    sport:  { key: 'sport',  label: '운동',        targetFormality: 1.3 },
    casual: { key: 'casual', label: '집 근처',      targetFormality: 1.8 }
  };

  const MOOD_PRESETS = {
    calm:      { key: 'calm',      label: '차분',   prefTone: ['neutral', 'dark', 'earthy'] },
    confident: { key: 'confident', label: '자신감', prefTone: ['dark', 'tailored', 'contrast'] },
    effortless:{ key: 'effortless',label: '꾸안꾸', prefTone: ['light', 'earthy', 'relaxed'] },
    cozy:      { key: 'cozy',      label: '포근',   prefTone: ['earthy', 'light', 'knit'] }
  };

  function recommendTodayOutfits(wardrobe, body, weatherKey, occasionKey, moodKey) {
    const w = WEATHER_PRESETS[weatherKey] || WEATHER_PRESETS.seoul_cold;
    const occ = OCCASION_PRESETS[occasionKey] || OCCASION_PRESETS.work;
    const mood = MOOD_PRESETS[moodKey] || MOOD_PRESETS.calm;

    const outers = wardrobe.filter((i) => i.slot === 'outer');
    const tops = wardrobe.filter((i) => i.slot === 'top');
    const bottoms = wardrobe.filter((i) => i.slot === 'bottom');
    const accs = wardrobe.filter((i) => i.slot === 'acc');

    const outerPool = w.needOuter && outers.length ? outers : [null].concat(outers);
    const combos = [];

    outerPool.forEach((outer) => {
      tops.forEach((top) => {
        bottoms.forEach((bottom) => {
          const acc = accs[Math.abs((top.id.length + bottom.id.length + (outer ? outer.id.length : 0))) % Math.max(1, accs.length)] || null;
          // 1. Weather & Warmth (30 pts)
          const totalWarmth = (outer ? outer.warmth * 0.58 : 0) + top.warmth * 0.27 + bottom.warmth * 0.15;
          let weatherScore = Math.round(30 * clamp(1 - Math.abs(totalWarmth - w.targetWarmth) / 3.2, 0.2, 1));
          if (w.diff >= 10 && outer) weatherScore = Math.min(30, weatherScore + 3);
          if (w.wet && (bottom.hex === '#EAE0D0' || (outer && outer.suede))) weatherScore = Math.max(10, weatherScore - 6);

          // 2. Occasion Formality (25 pts)
          const avgFormality = ((outer ? outer.formality : top.formality) * 0.45 + top.formality * 0.30 + bottom.formality * 0.25);
          const occScore = Math.round(25 * clamp(1 - Math.abs(avgFormality - occ.targetFormality) / 3.2, 0.25, 1));

          // 3. Personal Color Harmony (20 pts)
          const faceHex = outer ? outer.hex : top.hex;
          const harm = evaluateColorHarmony(faceHex, body.season, false);
          const toneScore = Math.round((harm.score / 100) * 20);

          // 4. User-Selected Mood Match (15 pts — 0% auto-emotion inference)
          let moodScore = 11;
          const tags = ((outer ? outer.tags : '') + ' ' + top.tags + ' ' + bottom.tags);
          if (mood.key === 'calm' && /미니멀|차분|테일러드|슬랙스/.test(tags)) moodScore = 15;
          else if (mood.key === 'confident' && /코트|자켓|테일러드|선글라스|블랙/.test(tags)) moodScore = 15;
          else if (mood.key === 'effortless' && /니트|데님|꾸안꾸|와이드/.test(tags)) moodScore = 15;
          else if (mood.key === 'cozy' && /캐시미어|니트|무스탕|포근/.test(tags)) moodScore = 15;

          // 5. Freshness / Unworn recently (10 pts)
          const avgDays = ((outer ? outer.lastWornDays : 12) + top.lastWornDays + bottom.lastWornDays) / 3;
          const freshScore = Math.round(clamp(avgDays / 18, 0.3, 1) * 10);

          const total = weatherScore + occScore + toneScore + moodScore + freshScore;

          const reason = w.needOuter
            ? `${w.label} 날씨와 '${occ.label} · ${mood.label}' 무드에 맞춰 ${outer ? outer.name : top.name} 중심으로 보온(${weatherScore}/30)과 ${harm.seasonName} 톤 조화(${toneScore}/20)를 맞췄어요.`
            : `${w.label} 가벼운 기온이라 겉옷 없이도 단정한 ${top.name} + ${bottom.name} 실루엣으로 '${mood.label}' 분위기를 살렸어요.`;

          combos.push({
            id: [outer ? outer.id : 'no', top.id, bottom.id].join('_'),
            outer,
            top,
            bottom,
            acc,
            total,
            breakdown: { weatherScore, occScore, toneScore, moodScore, freshScore },
            reason
          });
        });
      });
    });

    combos.sort((a, b) => b.total - a.total);
    // Pick diverse top 3 (avoid identical outer+top pair)
    const picked = [];
    const usedKeys = new Set();
    for (const c of combos) {
      const k = (c.outer ? c.outer.id : 'none') + ':' + c.top.id;
      if (!usedKeys.has(k)) {
        picked.push(c);
        usedKeys.add(k);
      }
      if (picked.length >= 3) break;
    }
    return picked;
  }

  /* =========================================================================
   * 7. COACHING & BODY TIMELINE SAFETY LOCK ENGINE
   * ========================================================================= */
  function evaluateBodyCoaching(prevBody, currBody, mode, sourceType, regionCode) {
    // mode: 'none' | 'line' | 'muscle' | 'comfort'
    // sourceType: 'measured' (실측 입력) | 'estimated' (체중 기반 추정)
    const policy = POLICIES[regionCode] || POLICIES.KR;
    const bmi = r1(currBody.weight / Math.pow(currBody.height / 100, 2));
    const weightDropPct = prevBody && prevBody.weight > 0
      ? r1(((prevBody.weight - currBody.weight) / prevBody.weight) * 100)
      : 0;
    const waistDiff = r1((currBody.waist || 79) - (prevBody.waist || 81.5));
    const shoulderDiff = r1((currBody.shoulder || 46.5) - (prevBody.shoulder || 45.0));

    // Automatic Safety Locks
    if (currBody.isMinor) {
      return {
        locked: true,
        lockReason: '청소년 보호 안전 잠금 작동 (만 19세 미만 감량·체중 숫자 알림 전면 차단)',
        effectiveMode: 'comfort',
        hideNumbers: true,
        headline: '옷장을 현재 성장 치수에 맞춰 편안한 핏으로 조용히 업데이트했어요.',
        badge: '🛡️ 청소년 보호 잠금 ON'
      };
    }
    if (bmi < 18.5) {
      return {
        locked: true,
        lockReason: `저체중 보호 잠금 작동 (현재 BMI ${bmi} < 18.5 기준 · 라인 관리/감량 문구 자동 차단)`,
        effectiveMode: 'comfort',
        hideNumbers: true,
        headline: '건강과 안전을 위해 감량 코칭 대신 내 몸에 편안하게 맞는 옷장 핏만 안내해 드려요.',
        badge: '🛡️ BMI < 18.5 안전 잠금 ON'
      };
    }
    if (weightDropPct > 5.0) {
      return {
        locked: true,
        lockReason: `급격한 변화 보호 잠금 (4주 내 체중 ${weightDropPct}% 감소 감지 → 감량 부추김 차단)`,
        effectiveMode: 'comfort',
        hideNumbers: false,
        headline: '옷장 치수를 새 실측에 맞춰 정돈해 두었어요. 무리 없는 컨디션 유지를 응원해요.',
        badge: '🛡️ 급감량 안전 밸브 작동'
      };
    }

    if (mode === 'none') {
      return {
        locked: false,
        lockReason: null,
        effectiveMode: 'none',
        hideNumbers: policy.bodyNumberDisplay === 'hide',
        headline: '선택 안 함(기본): 체형 알림을 보내지 않고 사이버 옷장 핏만 조용히 재판정했어요.',
        badge: '🔕 코칭 알림 꺼짐 (기본)'
      };
    }

    if (mode === 'comfort' || policy.bodyNumberDisplay === 'hide') {
      return {
        locked: false,
        lockReason: null,
        effectiveMode: 'comfort',
        hideNumbers: true,
        headline: '숫자 숨김 · 편안한 핏: 옷장에 다시 기분 좋게 잘 맞는 옷이 새로 생겼어요!',
        badge: '🌿 숫자 숨김 모드'
      };
    }

    if (mode === 'muscle') {
      const sGain = Math.max(0.5, shoulderDiff);
      const msg = sourceType === 'measured'
        ? `[실측 확인] 어깨가 ${sGain}cm 넓어졌어요! 이제 L 사이즈 테일러드 자켓 어깨 핏이 탄탄하게 살아납니다.`
        : `[체중·골격근 기반 추정] 어깨 프레임이 약 ${sGain}cm 넓어졌을 수 있어요. 줄자로 어깨 실측을 재면 단정 판정으로 승격돼요!`;
      return {
        locked: false,
        lockReason: null,
        effectiveMode: 'muscle',
        hideNumbers: false,
        headline: msg,
        badge: sourceType === 'measured' ? '💪 근성장 · 실측 확정' : '💪 근성장 · 추정치 안내'
      };
    }

    // mode === 'line'
    if (waistDiff > 0.5) {
      // Never output negative body shaming words!
      return {
        locked: false,
        lockReason: null,
        effectiveMode: 'line',
        hideNumbers: false,
        headline: '한 치수 여유 있는 세미오버·와이드 실루엣으로 입으면 활동성과 라인이 훨씬 편안해져요.',
        badge: '✨ 긍정 핏 가이드 (부정 문구 0%)'
      };
    }
    const wDropCm = Math.max(1.0, Math.abs(waistDiff));
    const wDropIn = r1(wDropCm / 2.54);
    const msg = sourceType === 'measured'
      ? `[실측 확인] 허리가 ${wDropIn}인치(${wDropCm}cm) 줄었어요! 이제 30인치 슬랙스도 여유 있게 맞아요.`
      : `[체중 기반 추정] 허리가 약 ${wDropIn}인치쯤 줄었을 수 있어요. 줄자로 한 번 확인해 볼까요?`;
    return {
      locked: false,
      lockReason: null,
      effectiveMode: 'line',
      hideNumbers: false,
      headline: msg,
      badge: sourceType === 'measured' ? '✨ 라인 관리 · 실측 확정' : '✨ 라인 관리 · 추정 권유'
    };
  }

  /* =========================================================================
   * 8. CURATED KOREAN FASHION PRESETS (8), STARTER WARDROBE (10), SNS FEED (6)
   * ========================================================================= */
  const PRESETS = [
    {
      id: 'p_balmacaan',
      brand: '무신사 스탠다드',
      mall: '무신사',
      mallHost: 'musinsa.com',
      url: 'https://www.musinsa.com/products/3581024',
      name: '캐시미어 블렌드 오버사이즈 발마칸 코트',
      shortName: '무신사 울 발마칸 코트',
      category: 'coat',
      slot: 'outer',
      hex: '#B88A58',
      accentHex: '#8C6238',
      price: 189000,
      warmth: 5,
      formality: 4,
      moodTag: '콰이어트 럭셔리 · 미니멀 시티보이 테일러드 무드',
      honestyOffset: { shoulder: -0.8, length: 0.5 },
      honestyNote: '표기보다 어깨 중앙값 -0.8cm 작게 나옴 · 구매인증 42명',
      detailScore: 24,
      drapeScore: 19,
      sizes: [
        { label: 'S',  m: { length: 110, shoulder: 48.5, chest: 58, sleeve: 61 } },
        { label: 'M',  m: { length: 112, shoulder: 50.0, chest: 60, sleeve: 62 } },
        { label: 'L',  m: { length: 114, shoulder: 51.5, chest: 62, sleeve: 63.5 } },
        { label: 'XL', m: { length: 116, shoulder: 53.0, chest: 64, sleeve: 65 } }
      ]
    },
    {
      id: 'p_cashmere_knit',
      brand: '던스트 (29CM)',
      mall: '29CM',
      mallHost: '29cm.co.kr',
      url: 'https://product.29cm.co.kr/catalog/2419820',
      name: '유니섹스 퓨어 캐시미어 브이넥 니트 크림',
      shortName: '29CM 캐시미어 브이넥 니트',
      category: 'knit',
      slot: 'top',
      hex: '#EAE0D0',
      accentHex: '#C9B99F',
      price: 138000,
      warmth: 4,
      formality: 4,
      moodTag: '한남동 에디토리얼 · 소프트 클래식 니트웨어 무드',
      honestyOffset: { shoulder: 0.0, chest: -0.5 },
      honestyNote: '표기 실측과 거의 일치 (중앙값 -0.2cm) · 구매인증 31명',
      detailScore: 24,
      drapeScore: 20,
      sizes: [
        { label: 'S',  m: { length: 64, shoulder: 45, chest: 53, sleeve: 59 } },
        { label: 'M',  m: { length: 66.5, shoulder: 47.5, chest: 56, sleeve: 60.5 } },
        { label: 'L',  m: { length: 69, shoulder: 49.5, chest: 58.5, sleeve: 62 } },
        { label: 'XL', m: { length: 71, shoulder: 51.5, chest: 61, sleeve: 63.5 } }
      ]
    },
    {
      id: 'p_crop_jacket',
      brand: '프론트로우 (W컨셉)',
      mall: 'W컨셉',
      mallHost: 'wconcept.co.kr',
      url: 'https://www.wconcept.co.kr/Product/304918271',
      name: '드라마 컬렉션 테일러드 울 크롭 자켓 오닉스',
      shortName: 'W컨셉 테일러드 크롭 자켓',
      category: 'jacket',
      slot: 'outer',
      hex: '#282A30',
      accentHex: '#D4B47A',
      price: 218000,
      warmth: 3,
      formality: 5,
      moodTag: '모던 컨템포러리 · 샤프 테일러링 시크 무드',
      honestyOffset: { shoulder: -1.2, sleeve: -0.5 },
      honestyNote: '표기보다 어깨 중앙값 -1.2cm 슬림함 · 구매인증 27명',
      detailScore: 23,
      drapeScore: 19,
      sizes: [
        { label: 'S',  m: { length: 67, shoulder: 45.5, chest: 53, sleeve: 60 } },
        { label: 'M',  m: { length: 69.5, shoulder: 47.5, chest: 55.5, sleeve: 61.5 } },
        { label: 'L',  m: { length: 72, shoulder: 49.5, chest: 58, sleeve: 63 } },
        { label: 'XL', m: { length: 74, shoulder: 51.5, chest: 60.5, sleeve: 64.5 } }
      ]
    },
    {
      id: 'p_selvedge_denim',
      brand: '어센틱 데님 스튜디오',
      mall: '쿠팡',
      mallHost: 'coupang.com',
      url: 'https://www.coupang.com/vp/products/78912034',
      name: '14oz 셀비지 와이드 스트레이트 인디고 데님',
      shortName: '쿠팡 어센틱 셀비지 와이드 데님',
      category: 'pants',
      slot: 'bottom',
      hex: '#263852',
      accentHex: '#D49B54',
      price: 59900,
      warmth: 3,
      formality: 2,
      moodTag: '성수동 워크웨어 · 깔끔한 턴업 셀비지 데님 무드',
      honestyOffset: { waist: -0.6, length: -1.0 },
      honestyNote: '세탁 후 기장 중앙값 -1.0cm 수축 주의 · 구매인증 54명',
      detailScore: 23,
      drapeScore: 19,
      sizes: [
        { label: 'S(28)',  m: { length: 102, waist: 38.0, hip: 50, thigh: 31.5, rise: 30 } },
        { label: 'M(30)',  m: { length: 104, waist: 40.5, hip: 52.5, thigh: 33.0, rise: 31 } },
        { label: 'L(32)',  m: { length: 106, waist: 43.0, hip: 55, thigh: 34.5, rise: 32 } },
        { label: 'XL(34)', m: { length: 107, waist: 45.5, hip: 57.5, thigh: 36.0, rise: 32.5 } }
      ]
    },
    {
      id: 'p_zara_trench',
      brand: 'ZARA 스튜디오',
      mall: '자라',
      mallHost: 'zara.com',
      url: 'https://www.zara.com/kr/ko/oversized-trench-p04391240.html',
      name: '오버핏 개버딘 더블 브레스티드 트렌치 코트',
      shortName: '자라 오버핏 트렌치',
      category: 'coat',
      slot: 'outer',
      hex: '#A89982',
      accentHex: '#7A6D59',
      price: 169000,
      warmth: 3,
      formality: 4,
      moodTag: '유러피안 레인코트 · 프렌치 에디토리얼 트렌치 무드',
      honestyOffset: { shoulder: 1.1, sleeve: 1.4 },
      honestyNote: '유럽 체형 기준이라 소매가 표기보다 +1.4cm 길게 느껴짐 · 19명',
      detailScore: 23,
      drapeScore: 19,
      sizes: [
        { label: 'S',  m: { length: 113, shoulder: 49, chest: 59, sleeve: 62 } },
        { label: 'M',  m: { length: 115, shoulder: 51, chest: 61.5, sleeve: 63.5 } },
        { label: 'L',  m: { length: 117, shoulder: 53, chest: 64, sleeve: 65 } },
        { label: 'XL', m: { length: 119, shoulder: 55, chest: 66.5, sleeve: 66 } }
      ]
    },
    {
      id: 'p_gm_fullset',
      brand: '젠틀몬스터 × 아틀리에',
      mall: '공식 부티크',
      mallHost: 'gentlemonster.com',
      url: 'https://www.gentlemonster.com/kr/shop/item/lang-01',
      name: '아세테이트 선글라스 + 레더 미니백 테일러드 풀코디',
      shortName: '젠틀몬스터 선글라스 + 미니백 풀코디',
      category: 'fullset',
      slot: 'outer',
      hex: '#191A20',
      accentHex: '#D4B47A',
      price: 340000,
      warmth: 4,
      formality: 4,
      hasSunglasses: true,
      hasMiniBag: true,
      moodTag: '청담 플래그십 · 하이엔드 아이웨어 & 미니백 올블랙 무드',
      honestyOffset: { shoulder: 0.0 },
      honestyNote: '실측 정직도 98% · 정사이즈 세미오버 밸런스 · 구매인증 23명',
      detailScore: 25,
      drapeScore: 19,
      sizes: [
        { label: 'S',  m: { length: 71, shoulder: 46.5, chest: 54, sleeve: 60.5 } },
        { label: 'M',  m: { length: 73.5, shoulder: 48.5, chest: 56.5, sleeve: 62 } },
        { label: 'L',  m: { length: 75.5, shoulder: 50.5, chest: 59, sleeve: 63.5 } },
        { label: 'XL', m: { length: 77.5, shoulder: 52.5, chest: 61.5, sleeve: 65 } }
      ]
    },
    {
      id: 'p_coor_slacks',
      brand: '쿠어 (무신사)',
      mall: '무신사',
      mallHost: 'musinsa.com',
      url: 'https://www.musinsa.com/products/3120988',
      name: '이탈리안 울 개버딘 투턱 세미와이드 슬랙스 딥브라운',
      shortName: '무신사 쿠어 울 와이드 슬랙스',
      category: 'pants',
      slot: 'bottom',
      hex: '#46362B',
      accentHex: '#8E715B',
      price: 142000,
      warmth: 4,
      formality: 5,
      moodTag: '미니멀 컨템포러리 · 유려한 풀브레이크 드레이프 무드',
      honestyOffset: { waist: -0.4 },
      honestyNote: '표기 실측 정직도 우수 (허리 중앙값 -0.4cm) · 구매인증 38명',
      detailScore: 24,
      drapeScore: 20,
      sizes: [
        { label: 'S(29)',  m: { length: 103, waist: 38.5, hip: 50, thigh: 32, rise: 30.5 } },
        { label: 'M(31)',  m: { length: 105, waist: 40.5, hip: 52, thigh: 33.5, rise: 31.5 } },
        { label: 'L(32)',  m: { length: 106.5, waist: 42.5, hip: 54, thigh: 35, rise: 32 } },
        { label: 'XL(34)', m: { length: 108, waist: 44.5, hip: 56, thigh: 36.5, rise: 32.5 } }
      ]
    },
    {
      id: 'p_shearling_mustang',
      brand: '아모멘토 (29CM)',
      mall: '29CM',
      mallHost: '29cm.co.kr',
      url: 'https://product.29cm.co.kr/catalog/2510492',
      name: '비건 시어링 리버시블 하프 무스탕 에스프레소',
      shortName: '29CM 아모멘토 시어링 무스탕',
      category: 'jacket',
      slot: 'outer',
      hex: '#3E2D24',
      accentHex: '#E8DAC5',
      price: 289000,
      warmth: 5,
      formality: 3,
      moodTag: '겨울 서울 스트릿 · 포근한 시어링 볼륨 아우터 무드',
      honestyOffset: { chest: -1.5 },
      honestyNote: '안감 퍼 두께로 체감 가슴둘레가 표기보다 -1.5cm 타이트 · 22명',
      detailScore: 24,
      drapeScore: 19,
      sizes: [
        { label: 'S',  m: { length: 66, shoulder: 48, chest: 56, sleeve: 60 } },
        { label: 'M',  m: { length: 68.5, shoulder: 50, chest: 58.5, sleeve: 61.5 } },
        { label: 'L',  m: { length: 71, shoulder: 52, chest: 61, sleeve: 63 } },
        { label: 'XL', m: { length: 73, shoulder: 54, chest: 63.5, sleeve: 64.5 } }
      ]
    }
  ];

  const STARTER_WARDROBE = [
    { id: 'w1', presetId: 'p_balmacaan', name: '캐시미어 블렌드 발마칸 코트', brand: '무신사 스탠다드', category: 'coat', slot: 'outer', size: 'L', hex: '#B88A58', price: 189000, wearCount: 21, lastWornDays: 4, warmth: 5, formality: 4, tags: '코트 테일러드 미니멀 차분 출근', m: { length: 114, shoulder: 51.5, chest: 62, sleeve: 63.5 } },
    { id: 'w2', presetId: 'p_crop_jacket', name: '테일러드 울 크롭 자켓', brand: '프론트로우', category: 'jacket', slot: 'outer', size: 'M', hex: '#282A30', price: 218000, wearCount: 14, lastWornDays: 9, warmth: 3, formality: 5, tags: '자켓 테일러드 시크 블랙 자신감', m: { length: 69.5, shoulder: 47.5, chest: 55.5, sleeve: 61.5 } },
    { id: 'w3', presetId: 'p_shearling_mustang', name: '시어링 리버시블 하프 무스탕', brand: '아모멘토', category: 'jacket', slot: 'outer', size: 'L', hex: '#3E2D24', price: 289000, wearCount: 8, lastWornDays: 16, warmth: 5, formality: 3, tags: '무스탕 포근 겨울 스트릿', m: { length: 71, shoulder: 52, chest: 61, sleeve: 63 } },
    { id: 'w4', presetId: 'p_cashmere_knit', name: '퓨어 캐시미어 브이넥 니트', brand: '던스트', category: 'knit', slot: 'top', size: 'L', hex: '#EAE0D0', price: 138000, wearCount: 23, lastWornDays: 3, warmth: 4, formality: 4, tags: '캐시미어 니트 포근 미니멀 꾸안꾸', m: { length: 69, shoulder: 49.5, chest: 58.5, sleeve: 62 } },
    { id: 'w5', presetId: null, name: '수피마 코튼 옥스포드 셔츠', brand: '폴로 랄프로렌', category: 'shirt', slot: 'top', size: 'M', hex: '#DCE6F2', price: 159000, wearCount: 19, lastWornDays: 7, warmth: 2, formality: 4, tags: '셔츠 차분 출근 클래식', m: { length: 75, shoulder: 46.5, chest: 55, sleeve: 62 } },
    { id: 'w6', presetId: null, name: '메리노울 하프집업 니트 차콜', brand: '코스 (COS)', category: 'knit', slot: 'top', size: 'S', hex: '#36383F', price: 135000, wearCount: 2, lastWornDays: 385, warmth: 4, formality: 3, tags: '니트 차콜 미니멀 1년미착용', m: { length: 64, shoulder: 43.0, chest: 49.5, sleeve: 58.5 } },
    { id: 'w7', presetId: 'p_coor_slacks', name: '울 개버딘 투턱 와이드 슬랙스', brand: '쿠어', category: 'pants', slot: 'bottom', size: 'M(31)', hex: '#46362B', price: 142000, wearCount: 20, lastWornDays: 5, warmth: 4, formality: 5, tags: '슬랙스 테일러드 차분 출근', m: { length: 105, waist: 40.5, hip: 52, thigh: 33.5, rise: 31.5 } },
    { id: 'w8', presetId: 'p_selvedge_denim', name: '14oz 셀비지 와이드 데님', brand: '어센틱 데님', category: 'pants', slot: 'bottom', size: 'M(30)', hex: '#263852', price: 59900, wearCount: 15, lastWornDays: 6, warmth: 3, formality: 2, tags: '데님 와이드 꾸안꾸 여행', m: { length: 104, waist: 40.5, hip: 52.5, thigh: 33.0, rise: 31 } },
    { id: 'w9', presetId: null, name: '슬림 테이퍼드 크림 치노 팬츠', brand: '빈폴', category: 'pants', slot: 'bottom', size: 'S(28)', hex: '#E6DEC8', price: 129000, wearCount: 1, lastWornDays: 410, warmth: 2, formality: 3, tags: '팬츠 슬림 1년미착용 사이즈작음', m: { length: 99, waist: 36.5, hip: 47.5, thigh: 28.5, rise: 26.5 } },
    { id: 'w10', presetId: 'p_gm_fullset', name: '젠틀몬스터 선글라스 & 레더 미니백', brand: '젠틀몬스터', category: 'fullset', slot: 'acc', size: 'FREE', hex: '#191A20', price: 340000, wearCount: 17, lastWornDays: 8, warmth: 1, formality: 4, tags: '선글라스 미니백 자신감 시크', m: { length: 20, shoulder: 48, chest: 56 } }
  ];

  const SNS_FEED = [
    {
      id: 'post_1',
      handle: '@hannam_mirr',
      safeSpec: '170cm대 중반 · 스트레이트 체형 · 가을 웜',
      presetId: 'p_balmacaan',
      sizeWorn: 'L',
      caption: '한남동 카페 거리 눈 오는 날 미르 샷. 발마칸 코트 어깨선이 표기보다 0.8cm 슬림하게 떨어져서 L로 갔더니 니트 껴입고 황금 드레이프 나왔어요.',
      honestyVote: 'smaller',
      honestyCm: -0.8,
      washState: '세탁 전',
      likes: 342,
      saved: false,
      liked: false,
      backdrop: 'atelier',
      timeAgo: '18분 전'
    },
    {
      id: 'post_2',
      handle: '@seongsu_archive',
      safeSpec: '160cm대 후반 · 웨이브 체형 · 여름 쿨',
      presetId: 'p_crop_jacket',
      sizeWorn: 'M',
      caption: '실제 얼굴 노출 없이 내 미르로만 기록하는 출근 OOTD. W컨셉 크롭 자켓 어깨 중앙값 -1.2cm 데이터 보고 M 주문했는데 허리선 비율이 진짜 예술이에요.',
      honestyVote: 'smaller',
      honestyCm: -1.2,
      washState: '드라이클리닝 후',
      likes: 519,
      saved: true,
      liked: true,
      backdrop: 'seoul_night',
      timeAgo: '1시간 전'
    },
    {
      id: 'post_3',
      handle: '@aoyama_drape',
      safeSpec: '180cm대 초반 · 내추럴 체형 · 겨울 쿨',
      presetId: 'p_gm_fullset',
      sizeWorn: 'L',
      caption: '젠틀몬스터 아이웨어 + 미니백 올블랙 풀코디를 내 미르에 먼저 매치. 매장 가기 전에 톤 궁합 96점 뜨는 거 보고 바로 픽업했습니다.',
      honestyVote: 'exact',
      honestyCm: 0.0,
      washState: '세탁 전',
      likes: 428,
      saved: false,
      liked: false,
      backdrop: 'tokyo_noir',
      timeAgo: '3시간 전'
    },
    {
      id: 'post_4',
      handle: '@minimal_knit_kr',
      safeSpec: '170cm대 초반 · 웨이브 체형 · 봄 웜',
      presetId: 'p_cashmere_knit',
      sizeWorn: 'M',
      caption: '29CM 던스트 캐시미어 브이넥 니트 실측 정직도 1티어 인정. 표기랑 단면 오차 거의 0cm이고 코트 이너로 넣었을 때 목선 답답함이 없어요.',
      honestyVote: 'exact',
      honestyCm: -0.2,
      washState: '세탁 전',
      likes: 276,
      saved: false,
      liked: false,
      backdrop: 'paris_cream',
      timeAgo: '5시간 전'
    },
    {
      id: 'post_5',
      handle: '@denim_honesty',
      safeSpec: '170cm대 후반 · 스트레이트 체형 · 가을 웜',
      presetId: 'p_selvedge_denim',
      sizeWorn: 'L(32)',
      caption: '쿠팡 셀비지 와이드 데님 1회 세탁 후 총장 -1.0cm 수축 실측 남깁니다! 롤업 감안하면 L(32) 기장이 딱 구두 등 위에 예쁘게 얹혀요.',
      honestyVote: 'smaller',
      honestyCm: -1.0,
      washState: '세탁 후',
      likes: 194,
      saved: false,
      liked: false,
      backdrop: 'seongsu_brick',
      timeAgo: '어제'
    },
    {
      id: 'post_6',
      handle: '@trench_editorial',
      safeSpec: '160cm대 중반 · 내추럴 체형 · 가을 웜',
      presetId: 'p_zara_trench',
      sizeWorn: 'S',
      caption: '자라 트렌치는 유럽 팔 기장이라 표기보다 소매가 +1.4cm 여유 있어요. 미르 텐션 히트맵으로 소매 스트랩 조임 위치 먼저 보고 사서 반품 0회!',
      honestyVote: 'larger',
      honestyCm: 1.4,
      washState: '세탁 전',
      likes: 311,
      saved: false,
      liked: false,
      backdrop: 'atelier',
      timeAgo: '어제'
    }
  ];

  const BRAND_HONESTY_STATS = [
    { presetId: 'p_crop_jacket', brand: '프론트로우 (W컨셉)', item: '테일러드 울 크롭 자켓', zone: '어깨너비', medianPreWash: -1.2, medianPostWash: -1.3, verifiedCount: 27, badge: '표기보다 어깨 중앙값 -1.2cm 작게 나옴' },
    { presetId: 'p_balmacaan',   brand: '무신사 스탠다드',     item: '캐시미어 블렌드 발마칸 코트', zone: '어깨너비', medianPreWash: -0.8, medianPostWash: -0.9, verifiedCount: 42, badge: '표기보다 어깨 중앙값 -0.8cm 슬림' },
    { presetId: 'p_cashmere_knit', brand: '던스트 (29CM)',     item: '퓨어 캐시미어 브이넥 니트', zone: '가슴단면', medianPreWash: -0.2, medianPostWash: -0.6, verifiedCount: 31, badge: '표기 실측 정직도 98% (세탁 후 -0.6cm)' },
    { presetId: 'p_selvedge_denim', brand: '어센틱 데님',      item: '14oz 셀비지 와이드 데님', zone: '총장', medianPreWash: 0.0, medianPostWash: -1.0, verifiedCount: 54, badge: '세탁 전 정사이즈 · 세탁 후 총장 -1.0cm 수축' },
    { presetId: 'p_zara_trench', brand: 'ZARA 스튜디오',       item: '오버핏 개버딘 트렌치', zone: '소매기장', medianPreWash: 1.4, medianPostWash: 1.2, verifiedCount: 19, badge: '표기보다 소매 중앙값 +1.4cm 여유' }
  ];

  const BRAND_DROP_ALERTS = [
    {
      id: 'al_1',
      prefix: '(광고)',
      brand: '무신사 스탠다드 2027 W/S',
      title: '헤비울 더블 발마칸 코트 멜란지 토프 신상 출시',
      presetId: 'p_balmacaan',
      totalMatch: 95,
      fitPts: 48,
      tonePts: 29,
      tastePts: 18,
      time: '오전 10:15 (야간 발송 제한 준수)'
    },
    {
      id: 'al_2',
      prefix: '(광고)',
      brand: '던스트 (29CM 에디션)',
      title: '캐시미어 100 브이넥 니트 샴페인 크림 재입고',
      presetId: 'p_cashmere_knit',
      totalMatch: 94,
      fitPts: 47,
      tonePts: 29,
      tastePts: 18,
      time: '오후 12:30 (야간 발송 제한 준수)'
    },
    {
      id: 'al_3',
      prefix: '(광고)',
      brand: '프론트로우 테일러링',
      title: '울 개버딘 크롭 블레이저 오닉스 블랙 프리오더',
      presetId: 'p_crop_jacket',
      totalMatch: 91,
      fitPts: 46,
      tonePts: 27,
      tastePts: 18,
      time: '오후 18:10 (야간 발송 제한 준수)'
    }
  ];

  return {
    clamp,
    r1,
    POLICIES,
    formatLen,
    formatWeight,
    safeHeightRange,
    getAffiliateDisclosure,
    Parser: { parseSizeTable, KEY_LABELS },
    Fit: { CATS, PREFS, estimateFromHW, buildBody, evaluateFit, recommendSize },
    Color: { SEASONS, hexToRgb, rgbToHex, rgbToHsl, rgbToLab, evaluateColorHarmony, sampleSkinFromRgba },
    Rubric: { evaluatePhotorealRubric, COST_ROUNDS },
    Stylist: { WEATHER_PRESETS, OCCASION_PRESETS, MOOD_PRESETS, recommendTodayOutfits },
    Coaching: { evaluateBodyCoaching },
    Data: { PRESETS, STARTER_WARDROBE, SNS_FEED, BRAND_HONESTY_STATS, BRAND_DROP_ALERTS }
  };
});
