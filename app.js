/* ==========================================================================
   CLIMAT & MOBILITÉ — Interactive Data Visualizations & Simulator
   Sources: ADEME, ICCT (2025), AIE/IEA, Citepa/SDES, Ember/AEE, RTE
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initNavigationAndScroll();
  initRevealObserver();
  renderSectorDonutChart();
  initLCAChart();
  renderICCTBars();
  initCountryMixChart();
  renderAdemeModesChart();
  initPersonalSimulator();
});

/* --------------------------------------------------------------------------
   1. Navigation, Progress Bar & Active Link Highlight
   -------------------------------------------------------------------------- */
function initNavigationAndScroll() {
  const progressBar = document.getElementById('readingProgress');
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');
  const anchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    anchors.forEach((a) => {
      a.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  const sections = anchors
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);

  function onScroll() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    if (progressBar) progressBar.style.width = `${pct}%`;

    let currentId = '';
    for (const sec of sections) {
      if (sec.offsetTop - 130 <= scrollTop) {
        currentId = sec.id;
      }
    }
    anchors.forEach((a) => {
      const target = a.getAttribute('href').slice(1);
      a.classList.toggle('active', target === currentId);
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function initRevealObserver() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('in-view'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  els.forEach((el) => io.observe(el));
}

/* --------------------------------------------------------------------------
   2. Graphique 1 — Donut Interactif : Émissions GES en France (Citepa/SDES)
   -------------------------------------------------------------------------- */
function renderSectorDonutChart() {
  const svg = document.getElementById('sectorDonutChart');
  const listEl = document.getElementById('sectorDonutList');
  if (!svg || !listEl) return;

  const sectors = [
    { name: 'Transports', short: 'Transports', pct: 34, color: '#C85A32', note: '1er poste national' },
    { name: 'Agriculture', short: 'Agriculture', pct: 19, color: '#16795A', note: 'Élevage & sols' },
    { name: 'Industrie manufacturière', short: 'Industrie', pct: 17, color: '#2A628F', note: 'Acier, ciment, chimie' },
    { name: 'Bâtiments (résidentiel / tertiaire)', short: 'Bâtiments', pct: 15, color: '#C58A2B', note: 'Chauffage gaz/fioul' },
    { name: 'Transformation d’énergie', short: 'Énergie', pct: 11, color: '#5E746C', note: 'Électricité & raffinage' },
    { name: 'Déchets & autres', short: 'Déchets', pct: 4, color: '#A3B0AA', note: 'Traitement déchets' }
  ];

  const cx = 120;
  const cy = 120;
  const r = 86;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  let pathsHtml = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#E5E0D5" stroke-width="26"></circle>`;

  sectors.forEach((s, idx) => {
    const dash = (s.pct / 100) * circumference;
    const gap = circumference - dash;
    pathsHtml += `
      <circle
        class="donut-seg"
        data-idx="${idx}"
        cx="${cx}" cy="${cy}" r="${r}"
        fill="none"
        stroke="${s.color}"
        stroke-width="26"
        stroke-dasharray="${dash - 2} ${gap + 2}"
        stroke-dashoffset="${-offset}"
        transform="rotate(-90 ${cx} ${cy})"
        style="cursor: pointer; transition: stroke-width 0.2s ease, opacity 0.2s ease;"
      ></circle>`;
    offset += dash;
  });

  pathsHtml += `
    <text id="donutCenterVal" x="${cx}" y="${cy - 4}" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-size="34" font-weight="500" fill="#13211C">34 %</text>
    <text id="donutCenterName" x="${cx}" y="${cy + 18}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="600" fill="#465951">Transports</text>
    <text id="donutCenterSub" x="${cx}" y="${cy + 34}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#6E7E77">1er secteur en France</text>
  `;

  svg.innerHTML = pathsHtml;

  listEl.innerHTML = sectors
    .map(
      (s, i) => `
      <div class="donut-row ${i === 0 ? 'active' : ''}" data-idx="${i}" tabindex="0" role="button">
        <div class="donut-row-left">
          <span class="legend-swatch" style="background: ${s.color}; border-radius: 50%;"></span>
          <span>${s.name}</span>
        </div>
        <span class="donut-row-val" style="color: ${s.color};">${s.pct} %</span>
      </div>`
    )
    .join('');

  const centerVal = svg.querySelector('#donutCenterVal');
  const centerName = svg.querySelector('#donutCenterName');
  const centerSub = svg.querySelector('#donutCenterSub');
  const segs = svg.querySelectorAll('.donut-seg');
  const rows = listEl.querySelectorAll('.donut-row');

  function highlight(idx) {
    const s = sectors[idx];
    centerVal.textContent = `${s.pct} %`;
    centerVal.setAttribute('fill', s.color);
    centerName.textContent = s.short;
    centerSub.textContent = s.note;

    segs.forEach((seg, i) => {
      seg.setAttribute('stroke-width', i === idx ? '32' : '24');
      seg.style.opacity = i === idx ? '1' : '0.72';
    });
    rows.forEach((row, i) => row.classList.toggle('active', i === idx));
  }

  segs.forEach((seg) => {
    const idx = Number(seg.dataset.idx);
    seg.addEventListener('mouseenter', () => highlight(idx));
    seg.addEventListener('click', () => highlight(idx));
  });

  rows.forEach((row) => {
    const idx = Number(row.dataset.idx);
    row.addEventListener('mouseenter', () => highlight(idx));
    row.addEventListener('click', () => highlight(idx));
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        highlight(idx);
      }
    });
  });

  highlight(0);
}

/* --------------------------------------------------------------------------
   3. Graphique 2 — Courbes Cumulées ACV & Amortissement Dette Carbone
   -------------------------------------------------------------------------- */
const MIX_PROFILES = {
  france: { label: 'France', gPerKwh: 41 },
  sweden: { label: 'Suède', gPerKwh: 30 },
  eu: { label: 'Moyenne UE-27', gPerKwh: 210 },
  germany: { label: 'Allemagne', gPerKwh: 330 },
  poland: { label: 'Pologne', gPerKwh: 560 }
};

function initLCAChart() {
  const svg = document.getElementById('lcaLineChart');
  const tooltip = document.getElementById('lcaTooltip');
  const tabs = document.querySelectorAll('#countryMixTabs .pill-btn');
  if (!svg || !tabs.length) return;

  let activeCountry = 'france';

  // Parameters calibrated on ADEME / ICCT lifecycle orders of magnitude
  // Manufacturing emissions in tonnes CO2e (vehicle + battery):
  const ICE_MFG = 6.5;       // Essence compact/berline ~6.5 t
  const ICE_USE_G_KM = 205;  // Essence amont (raffinage) + aval (combustion)

  const EV_COMPACT_MFG = 10.5; // Citadine ~45 kWh
  const EV_COMPACT_KWH_100 = 15.5;

  const EV_SUV_MFG = 16.5;     // Grand SUV ~85 kWh
  const EV_SUV_KWH_100 = 22.0;

  const MAX_KM = 200000;
  const MAX_TONNES = 52;

  const pad = { top: 24, right: 32, bottom: 52, left: 64 };
  const W = 880;
  const H = 390;
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const xScale = (km) => pad.left + (km / MAX_KM) * plotW;
  const yScale = (t) => pad.top + plotH - (t / MAX_TONNES) * plotH;

  function calcTonnes(km, mfg, gPerKm) {
    return mfg + (km * gPerKm) / 1_000_000;
  }

  function calcBreakeven(evMfg, evGkm) {
    if (evGkm >= ICE_USE_G_KM) return null;
    const km = ((evMfg - ICE_MFG) * 1_000_000) / (ICE_USE_G_KM - evGkm);
    return Math.round(km);
  }

  function formatKm(km) {
    if (km === null || km > 260000) return '> 200 000 km';
    return `${km.toLocaleString('fr-FR')} km`;
  }

  function render() {
    const mix = MIX_PROFILES[activeCountry];
    const compactGkm = (EV_COMPACT_KWH_100 / 100) * mix.gPerKwh;
    const suvGkm = (EV_SUV_KWH_100 / 100) * mix.gPerKwh;

    const iceEnd = calcTonnes(MAX_KM, ICE_MFG, ICE_USE_G_KM);
    const compactEnd = calcTonnes(MAX_KM, EV_COMPACT_MFG, compactGkm);
    const suvEnd = calcTonnes(MAX_KM, EV_SUV_MFG, suvGkm);

    const compactPayback = calcBreakeven(EV_COMPACT_MFG, compactGkm);
    const suvPayback = calcBreakeven(EV_SUV_MFG, suvGkm);

    // Update KPI cards below chart
    const elCompact = document.getElementById('metricCompactPayback');
    const elSuv = document.getElementById('metricSuvPayback');
    const elSaved = document.getElementById('metricSavedCo2');

    if (elCompact) elCompact.textContent = formatKm(compactPayback);
    if (elSuv) {
      elSuv.textContent = formatKm(suvPayback);
      elSuv.className = suvPayback && suvPayback < 80000 ? '' : 'warn';
    }
    if (elSaved) {
      const savedT = iceEnd - compactEnd;
      const savedPct = Math.round((savedT / iceEnd) * 100);
      elSaved.textContent = `−${savedT.toFixed(1)} t CO₂ (−${savedPct} %)`;
    }

    // Build SVG
    let html = '';

    // Horizontal gridlines
    for (let t = 0; t <= 50; t += 10) {
      const y = yScale(t);
      html += `
        <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="#E5E0D4" stroke-width="1" stroke-dasharray="${t === 0 ? '0' : '4 4'}" />
        <text x="${pad.left - 12}" y="${y + 4}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="11" fill="#6E7E77">${t} t</text>
      `;
    }

    // Vertical gridlines (km)
    for (let km = 0; km <= MAX_KM; km += 40000) {
      const x = xScale(km);
      const kmLabel = km === 0 ? '0 km' : `${(km / 1000).toLocaleString('fr-FR')} 000 km`;
      html += `
        <line x1="${x}" y1="${pad.top}" x2="${x}" y2="${H - pad.bottom}" stroke="#EFECE3" stroke-width="1" />
        <text x="${x}" y="${H - pad.bottom + 22}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#6E7E77">${kmLabel}</text>
      `;
    }

    // Axis titles
    html += `
      <text x="${pad.left + plotW / 2}" y="${H - 6}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="600" fill="#465951">Distance cumulée parcourue</text>
      <text x="16" y="${pad.top + plotH / 2}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="600" fill="#465951" transform="rotate(-90 16 ${pad.top + plotH / 2})">Émissions cumulées (tonnes CO₂e)</text>
    `;

    // Shaded climate gain area between ICE and Compact EV after payback
    if (compactPayback !== null && compactPayback < MAX_KM) {
      const px = xScale(compactPayback);
      const py = yScale(calcTonnes(compactPayback, ICE_MFG, ICE_USE_G_KM));
      const xEnd = xScale(MAX_KM);
      html += `
        <polygon
          points="${px},${py} ${xEnd},${yScale(iceEnd)} ${xEnd},${yScale(compactEnd)}"
          fill="rgba(22, 121, 90, 0.09)"
        />
      `;
    }

    // Curves
    html += `
      <line x1="${xScale(0)}" y1="${yScale(ICE_MFG)}" x2="${xScale(MAX_KM)}" y2="${yScale(iceEnd)}" stroke="#C85A32" stroke-width="3.2" stroke-linecap="round" />
      <line x1="${xScale(0)}" y1="${yScale(EV_SUV_MFG)}" x2="${xScale(MAX_KM)}" y2="${yScale(suvEnd)}" stroke="#2A628F" stroke-width="3" stroke-dasharray="8 5" stroke-linecap="round" />
      <line x1="${xScale(0)}" y1="${yScale(EV_COMPACT_MFG)}" x2="${xScale(MAX_KM)}" y2="${yScale(compactEnd)}" stroke="#16795A" stroke-width="3.6" stroke-linecap="round" />
    `;

    // End value dots & labels
    const endPoints = [
      { y: yScale(iceEnd), val: `${iceEnd.toFixed(1)} t`, color: '#C85A32' },
      { y: yScale(suvEnd), val: `${suvEnd.toFixed(1)} t`, color: '#2A628F' },
      { y: yScale(compactEnd), val: `${compactEnd.toFixed(1)} t`, color: '#16795A' }
    ];
    endPoints.forEach((pt) => {
      html += `
        <circle cx="${xScale(MAX_KM)}" cy="${pt.y}" r="4.5" fill="${pt.color}" stroke="#FFFFFF" stroke-width="2" />
        <text x="${xScale(MAX_KM) - 8}" y="${pt.y - 9}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="${pt.color}">${pt.val}</text>
      `;
    });

    // Breakeven callout marker for Compact EV
    if (compactPayback !== null && compactPayback <= MAX_KM) {
      const bx = xScale(compactPayback);
      const by = yScale(calcTonnes(compactPayback, ICE_MFG, ICE_USE_G_KM));
      html += `
        <line x1="${bx}" y1="${by}" x2="${bx}" y2="${H - pad.bottom}" stroke="#16795A" stroke-width="1.4" stroke-dasharray="3 3" />
        <circle cx="${bx}" cy="${by}" r="6.5" fill="#FFFFFF" stroke="#16795A" stroke-width="3" />
        <rect x="${Math.min(bx + 10, W - 210)}" y="${Math.max(pad.top + 4, by - 36)}" width="176" height="26" rx="6" fill="#0E221B" />
        <text x="${Math.min(bx + 18, W - 202)}" y="${Math.max(pad.top + 21, by - 19)}" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600" fill="#77ECC3">Seuil : ${formatKm(compactPayback)}</text>
      `;
    }

    // Hover crosshair & interactive overlay
    html += `
      <line id="lcaCrosshair" x1="0" y1="${pad.top}" x2="0" y2="${H - pad.bottom}" stroke="#13211C" stroke-width="1.2" stroke-dasharray="3 3" opacity="0" />
      <circle id="lcaDotIce" r="5" fill="#C85A32" stroke="#FFFFFF" stroke-width="2" opacity="0" />
      <circle id="lcaDotSuv" r="5" fill="#2A628F" stroke="#FFFFFF" stroke-width="2" opacity="0" />
      <circle id="lcaDotCompact" r="5.5" fill="#16795A" stroke="#FFFFFF" stroke-width="2" opacity="0" />
      <rect id="lcaOverlay" x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor: crosshair;" />
    `;

    svg.innerHTML = html;

    const overlay = svg.querySelector('#lcaOverlay');
    const crosshair = svg.querySelector('#lcaCrosshair');
    const dotIce = svg.querySelector('#lcaDotIce');
    const dotSuv = svg.querySelector('#lcaDotSuv');
    const dotCompact = svg.querySelector('#lcaDotCompact');

    overlay.addEventListener('mousemove', (e) => {
      const rect = svg.getBoundingClientRect();
      const scaleX = W / rect.width;
      const mouseX = (e.clientX - rect.left) * scaleX;
      const ratio = Math.max(0, Math.min(1, (mouseX - pad.left) / plotW));
      const km = Math.round((ratio * MAX_KM) / 2500) * 2500;
      const x = xScale(km);

      const vIce = calcTonnes(km, ICE_MFG, ICE_USE_G_KM);
      const vSuv = calcTonnes(km, EV_SUV_MFG, suvGkm);
      const vComp = calcTonnes(km, EV_COMPACT_MFG, compactGkm);

      crosshair.setAttribute('x1', x);
      crosshair.setAttribute('x2', x);
      crosshair.setAttribute('opacity', '0.6');

      dotIce.setAttribute('cx', x);
      dotIce.setAttribute('cy', yScale(vIce));
      dotIce.setAttribute('opacity', '1');

      dotSuv.setAttribute('cx', x);
      dotSuv.setAttribute('cy', yScale(vSuv));
      dotSuv.setAttribute('opacity', '1');

      dotCompact.setAttribute('cx', x);
      dotCompact.setAttribute('cy', yScale(vComp));
      dotCompact.setAttribute('opacity', '1');

      if (tooltip) {
        const containerRect = document.getElementById('lcaChartContainer').getBoundingClientRect();
        tooltip.innerHTML = `
          <div class="chart-tooltip-title">${km.toLocaleString('fr-FR')} km · ${mix.label}</div>
          <div><span style="color:#F59D7B;">●</span> Essence : <strong>${vIce.toFixed(1)} t CO₂e</strong></div>
          <div><span style="color:#85BCE5;">●</span> SUV électr. : <strong>${vSuv.toFixed(1)} t CO₂e</strong></div>
          <div><span style="color:#77ECC3;">●</span> Citadine électr. : <strong>${vComp.toFixed(1)} t CO₂e</strong></div>
        `;
        const leftPx = Math.max(105, Math.min(containerRect.width - 105, e.clientX - containerRect.left));
        const topPx = Math.max(85, e.clientY - containerRect.top - 16);
        tooltip.style.left = `${leftPx}px`;
        tooltip.style.top = `${topPx}px`;
        tooltip.classList.add('visible');
      }
    });

    overlay.addEventListener('mouseleave', () => {
      crosshair.setAttribute('opacity', '0');
      dotIce.setAttribute('opacity', '0');
      dotSuv.setAttribute('opacity', '0');
      dotCompact.setAttribute('opacity', '0');
      if (tooltip) tooltip.classList.remove('visible');
    });
  }

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabs.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      activeCountry = btn.dataset.country;
      render();
    });
  });

  render();
}

/* --------------------------------------------------------------------------
   4. ICCT 2025 Europe Bars
   -------------------------------------------------------------------------- */
function renderICCTBars() {
  const container = document.getElementById('icctBars');
  if (!container) return;

  const data = [
    { label: 'Voiture essence (UE)', sub: 'Référence thermique', val: 235, max: 250, color: '#C85A32', suffix: 'g/km' },
    { label: 'Électrique (mix UE)', sub: '−73 % sur le cycle de vie', val: 63, max: 250, color: '#16795A', suffix: 'g/km' },
    { label: 'Électrique (renouvelable)', sub: '−78 % sur le cycle de vie', val: 52, max: 250, color: '#25A97E', suffix: 'g/km' }
  ];

  container.innerHTML = data
    .map(
      (d) => `
      <div class="bar-item">
        <div class="bar-label">${d.label}<small>${d.sub}</small></div>
        <div class="bar-track">
          <div class="bar-fill" style="width: ${(d.val / d.max) * 100}%; background: ${d.color};"></div>
        </div>
        <div class="bar-val">${d.val} ${d.suffix}</div>
      </div>`
    )
    .join('');
}

/* --------------------------------------------------------------------------
   5. Graphique 3 — Intensité Carbone du Mix Électrique par Pays (Ember/AEE)
   -------------------------------------------------------------------------- */
function initCountryMixChart() {
  const container = document.getElementById('countryMixBars');
  const toggleBtns = document.querySelectorAll('#mixMetricToggle .pill-btn');
  if (!container) return;

  const countries = [
    { name: 'Suède', sub: 'Hydro + nucléaire + éolien', gKwh: 30 },
    { name: 'France', sub: 'Nucléaire + hydraulique/EnR', gKwh: 41 },
    { name: 'Moyenne UE-27', sub: 'En décarbonation rapide', gKwh: 210 },
    { name: 'Allemagne', sub: 'EnR + gaz / charbon résiduel', gKwh: 330 },
    { name: 'États-Unis', sub: 'Gaz + charbon + nucléaire/EnR', gKwh: 375 },
    { name: 'Moyenne mondiale', sub: 'Forte part fossile globale', gKwh: 458 },
    { name: 'Chine', sub: 'Essor solaire mais charbon dominant', gKwh: 530 },
    { name: 'Pologne', sub: 'Dépendance historique au charbon', gKwh: 560 }
  ];

  let mode = 'kwh'; // 'kwh' or 'km'

  function getColor(val) {
    if (val <= 80) return '#16795A';
    if (val <= 250) return '#2A628F';
    if (val <= 400) return '#C58A2B';
    return '#C85A32';
  }

  function render() {
    const maxKwh = 600;
    const kwhPerKm = 0.16; // 16 kWh / 100 km with charging losses

    container.innerHTML = countries
      .map((c) => {
        const val = mode === 'kwh' ? c.gKwh : Math.round(c.gKwh * kwhPerKm);
        const max = mode === 'kwh' ? maxKwh : Math.round(maxKwh * kwhPerKm);
        const unit = mode === 'kwh' ? 'g/kWh' : 'g/km';
        const widthPct = Math.max(4, (val / max) * 100);
        return `
          <div class="bar-item">
            <div class="bar-label">${c.name}<small>${c.sub}</small></div>
            <div class="bar-track">
              <div class="bar-fill" style="width: ${widthPct}%; background: ${getColor(c.gKwh)};"></div>
            </div>
            <div class="bar-val">${val} ${unit}</div>
          </div>`;
      })
      .join('');
  }

  toggleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleBtns.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      mode = btn.dataset.mode;
      render();
    });
  });

  render();
}

/* --------------------------------------------------------------------------
   6. Graphique 4 — Comparatif des Modes de Transport (ADEME Impact CO2)
   -------------------------------------------------------------------------- */
function renderAdemeModesChart() {
  const container = document.getElementById('ademeModesBars');
  if (!container) return;

  const modes = [
    { name: 'Marche / Vélo mécanique', sub: 'Mobilité active · −100 %', val: 0, color: '#16795A' },
    { name: 'TGV (France)', sub: 'Train longue distance · −98 %', val: 2.5, color: '#16795A' },
    { name: 'Métro / Tramway', sub: 'Transport collectif urbain · −97 %', val: 4, color: '#16795A' },
    { name: 'Vélo électrique (VAE)', sub: 'Batterie légère · −93 %', val: 10, color: '#25A97E' },
    { name: 'Bus électrique', sub: 'Collectif urbain · −82 %', val: 25, color: '#2A628F' },
    { name: 'Covoiturage thermique (×4)', sub: 'Partage d’usage · −75 %', val: 35, color: '#2A628F' },
    { name: 'Voiture électrique (solo)', sub: 'Mix France · −53 % vs thermique', val: 67, color: '#16795A' },
    { name: 'Bus thermique', sub: 'Selon taux de remplissage · −30 %', val: 100, color: '#C58A2B' },
    { name: 'Voiture thermique (solo)', sub: 'Référence essence/diesel', val: 142, color: '#C85A32' }
  ];

  const maxVal = 150;

  container.innerHTML = modes
    .map((m) => {
      const pct = m.val === 0 ? 1.5 : (m.val / maxVal) * 100;
      const valText = m.val === 0 ? '~0 g/km' : `${String(m.val).replace('.', ',')} g/km`;
      return `
        <div class="bar-item">
          <div class="bar-label">${m.name}<small>${m.sub}</small></div>
          <div class="bar-track">
            <div class="bar-fill" style="width: ${pct}%; background: ${m.color};"></div>
          </div>
          <div class="bar-val">${valText}</div>
        </div>`;
    })
    .join('');
}

/* --------------------------------------------------------------------------
   7. Simulateur Personnel Interactif
   -------------------------------------------------------------------------- */
function initPersonalSimulator() {
  const kmInput = document.getElementById('simKm');
  const kmOut = document.getElementById('simKmOut');
  const countrySelect = document.getElementById('simCountry');
  const mixOut = document.getElementById('simMixOut');
  const passInput = document.getElementById('simPassengers');
  const passOut = document.getElementById('simPassOut');
  const sizeBtns = document.querySelectorAll('#simSizeTabs .pill-btn');

  const savingPctEl = document.getElementById('simSavingPct');
  const savingTextEl = document.getElementById('simSavingText');
  const barsEl = document.getElementById('simResultBars');

  if (!kmInput || !countrySelect || !passInput || !barsEl) return;

  let vehicleSize = 'compact'; // 'compact' or 'suv'

  function update() {
    const km = Number(kmInput.value);
    const countryKey = countrySelect.value;
    const mix = MIX_PROFILES[countryKey];
    const pass = Number(passInput.value);

    kmOut.textContent = `${km.toLocaleString('fr-FR')} km / an`;
    mixOut.textContent = `${mix.gPerKwh} gCO₂e/kWh`;
    passOut.textContent = pass === 1 ? '1 personne (solo)' : `${pass} personnes (covoiturage)`;

    // Amortized lifecycle gCO2e / vehicle-km (over 200,000 km)
    const iceMfgPerKm = 6500000 / 200000; // 32.5 g/km
    const iceTotalPerKm = iceMfgPerKm + 205; // 237.5 g/km (matches ICCT ~235)

    const evMfg = vehicleSize === 'compact' ? 10500000 : 16500000;
    const evKwh100 = vehicleSize === 'compact' ? 15.5 : 22.0;
    const evMfgPerKm = evMfg / 200000;
    const evUsePerKm = (evKwh100 / 100) * mix.gPerKwh;
    const evTotalPerKm = evMfgPerKm + evUsePerKm;

    // Annual kg CO2e per passenger
    const kgIce = Math.round(((iceTotalPerKm * km) / 1000) / pass);
    const kgEv = Math.round(((evTotalPerKm * km) / 1000) / pass);
    const kgVae = Math.round((10 * km) / 1000);
    const kgTrain = Math.round((3.5 * km) / 1000);

    const savedKg = kgIce - kgEv;
    const savedPct = Math.round((savedKg / kgIce) * 100);

    // Carbon debt payback in years (at vehicle level)
    const deltaMfgG = evMfg - 6500000;
    const deltaUseGkm = 205 - evUsePerKm;
    const paybackYears = deltaUseGkm > 0 ? deltaMfgG / (deltaUseGkm * km) : null;

    savingPctEl.textContent = savedPct >= 0 ? `−${savedPct} %` : `+${Math.abs(savedPct)} %`;
    savingPctEl.style.color = savedPct >= 40 ? '#16795A' : '#C85A32';

    const paybackPhrase =
      paybackYears !== null && paybackYears <= 20
        ? `La dette carbone de fabrication est amortie en <strong>${paybackYears.toFixed(1).replace('.', ',')} an${paybackYears >= 2 ? 's' : ''}</strong>.`
        : `Avec ce mix électrique très carboné et ce gabarit, l'amortissement dépasse 20 ans.`;

    savingTextEl.innerHTML = `Soit <strong>${Math.abs(savedKg).toLocaleString('fr-FR')} kg de CO₂e ${savedKg >= 0 ? 'évités' : 'en plus'} chaque année</strong> par voyageur. ${paybackPhrase}`;

    const rows = [
      {
        name: 'Voiture essence',
        sub: pass > 1 ? `Partagée à ${pass}` : 'Usage individuel',
        kg: kgIce,
        color: '#C85A32'
      },
      {
        name: vehicleSize === 'compact' ? 'Citadine électrique' : 'Grand SUV électrique',
        sub: `${mix.label} · ${pass > 1 ? `à ${pass}` : 'solo'}`,
        kg: kgEv,
        color: vehicleSize === 'compact' ? '#16795A' : '#2A628F'
      },
      {
        name: 'Vélo électrique (VAE)',
        sub: 'Trajets courts/moyens',
        kg: kgVae,
        color: '#25A97E'
      },
      {
        name: 'Train / Métro (France)',
        sub: 'Report modal collectif',
        kg: kgTrain,
        color: '#0E221B'
      }
    ];

    const maxKg = Math.max(kgIce, kgEv, 100);

    barsEl.innerHTML = rows
      .map(
        (r) => `
        <div class="bar-item">
          <div class="bar-label">${r.name}<small>${r.sub}</small></div>
          <div class="bar-track">
            <div class="bar-fill" style="width: ${Math.max(2, (r.kg / maxKg) * 100)}%; background: ${r.color};"></div>
          </div>
          <div class="bar-val">${r.kg.toLocaleString('fr-FR')} kg</div>
        </div>`
      )
      .join('');
  }

  kmInput.addEventListener('input', update);
  countrySelect.addEventListener('change', update);
  passInput.addEventListener('input', update);

  sizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      sizeBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      vehicleSize = btn.dataset.size;
      update();
    });
  });

  update();
}
