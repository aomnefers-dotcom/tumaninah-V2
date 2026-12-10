/* «المساجد القريبة»: خريطة هادئة بالمساجد حول موقعك (من OpenStreetMap)، مع المسافة ووقت المشي،
   وزر لإضافة مسجد من الخريطة وتسميته، يُحفظ على جهازك. */
(function () {
  'use strict';
  const { $, esc } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const HOME = { lat: 35.80, lon: 43.29 };
  const S = () => (T.state.mosques = T.state.mosques || { mine: [], names: {} });
  const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
  const TILES = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
  // صور القمر الصناعي من Esri، مع طبقة الطرق وأسماء المناطق فوقها
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
  const SAT = ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}';
  const SAT_ROADS = ESRI + 'Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}';
  const SAT_NAMES = ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';

  function km(a, b) {
    const r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r;
    const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  }
  const distTxt = (k) => k < 1 ? AR(Math.max(10, Math.round(k * 1000 / 10) * 10)) + ' م' : AR((Math.round(k * 10) / 10).toString()) + ' كم';
  const walkTxt = (k) => { const m = Math.max(1, Math.round(k * 1000 / 80)); return m <= 90 ? AR(m) + (m <= 10 ? ' دقائق' : ' دقيقة') + ' مشياً' : 'نحو ' + AR(Math.round(m / 60)) + ' ساعات مشياً'; };
  function lastPos() {
    const t = (T.state.travel || {}).pos, w = (T.state.weather || {}).gps ? (T.state.weather || {}).loc : null;
    if (t && w) return (w.at || 0) > (t.at || 0) ? w : t;
    return t || w || null;
  }

  // ———— تحميل مكتبة الخرائط عند الحاجة ————
  let lfP = null;
  function leaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (!lfP) lfP = new Promise((res, rej) => {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'lib/leaflet/leaflet.css'; document.head.appendChild(l);
      const s = document.createElement('script'); s.src = 'lib/leaflet/leaflet.js';
      s.onload = () => res(window.L); s.onerror = () => { lfP = null; rej(new Error('leaflet')); };
      document.body.appendChild(s);
    });
    return lfP;
  }

  // ———— جلب المساجد ————
  function fetchMosques(p) {
    const q = '[out:json][timeout:25];nwr["amenity"="place_of_worship"]["religion"="muslim"](around:5000,' + p.lat.toFixed(4) + ',' + p.lon.toFixed(4) + ');out center 80;';
    const key = 'mosques_' + p.lat.toFixed(2) + '_' + p.lon.toFixed(2) + '.json';
    return T.net(OVERPASS.map(u => u + '?data=' + encodeURIComponent(q)), key, true).then(t => {
      const j = JSON.parse(t);
      return (j.elements || []).map(e => {
        const lat = e.lat != null ? e.lat : e.center && e.center.lat, lon = e.lon != null ? e.lon : e.center && e.center.lon;
        const tg = e.tags || {};
        return { id: e.type[0] + e.id, lat, lon, name: tg['name:ar'] || tg.name || '' };
      }).filter(m => m.lat != null);
    });
  }

  let osm = [], here = null, map = null, layer = null, meDot = null, adding = false;
  function all() {
    const st = S();
    const list = osm.map(m => Object.assign({}, m, { name: st.names[m.id] || m.name }))
      .concat(st.mine.map(m => Object.assign({ mine: true }, m)));
    const c = here || HOME;
    list.forEach(m => { m.d = km(c, m); });
    return list.sort((a, b) => a.d - b.d);
  }
  const dirUrl = (m) => 'https://www.google.com/maps/dir/?api=1&destination=' + m.lat.toFixed(6) + ',' + m.lon.toFixed(6) + '&travelmode=walking';

  function paint() {
    const box = $('#mqList'); if (!box) return;
    const list = all();
    if (layer) {
      layer.clearLayers();
      list.slice(0, 40).forEach((m, i) => {
        const ic = window.L.divIcon({ className: '', html: '<span class="mq-pin' + (m.mine ? ' mine' : '') + '">' + AR(i + 1) + '</span>', iconSize: [26, 26], iconAnchor: [13, 13] });
        window.L.marker([m.lat, m.lon], { icon: ic }).addTo(layer).on('click', () => {
          const row = document.querySelector('.mq-row[data-i="' + i + '"]');
          if (row) { row.scrollIntoView({ behavior: 'smooth', block: 'center' }); row.classList.add('hl'); setTimeout(() => row.classList.remove('hl'), 1400); }
        });
      });
    }
    box.innerHTML = list.length ? list.slice(0, 25).map((m, i) =>
      '<div class="li mq-row" data-i="' + i + '"><span class="grow"><b>' + esc(m.name || 'مسجد بلا اسم') + '</b>' + (m.mine ? ' <span class="mq-tag">أضفته أنت</span>' : '') +
      '<br><span class="small muted">' + distTxt(m.d) + ' • ' + walkTxt(m.d) + '</span></span>' +
      '<button class="icon-btn mq-ed" data-ed="' + esc(m.id) + '" aria-label="تسمية">' + T.ICONS.edit.replace('<svg', '<svg width="15" height="15"') + '</button>' +
      '<a class="chip' + (i === 0 ? ' on' : '') + '" href="' + dirUrl(m) + '" target="_blank" rel="noopener">اذهب</a></div>').join('')
      : '<div class="empty" style="padding:14px 0">لم نجد مساجد مسجّلة قربك على الخريطة، أضف مسجدك من الزر بالأسفل</div>';
  }

  function nameSheet(title, val, onOk, onDel) {
    T.sheet('<h3 style="margin:0 0 10px">' + esc(title) + '</h3><input class="input" id="mqN" maxlength="50" placeholder="اسم المسجد" value="' + esc(val || '') + '">' +
      '<button class="btn primary block" id="mqOk" style="margin-top:12px">حفظ</button>' + (onDel ? '<button class="btn soft block" id="mqDel" style="margin-top:8px;color:var(--red,#A8553F)">حذف المسجد</button>' : ''), (sh) => {
      const inp = $('#mqN', sh); setTimeout(() => inp.focus(), 250);
      $('#mqOk', sh).onclick = () => { const v = inp.value.trim(); if (!v) { T.toast('اكتب اسم المسجد'); return; } T.closeSheet(); onOk(v); };
      if (onDel) $('#mqDel', sh).onclick = () => { T.closeSheet(); onDel(); };
    });
  }

  function setAdding(on) {
    adding = on;
    const w = $('#mqWrap'); if (!w) return;
    w.classList.toggle('adding', on);
    if (on) w.classList.add('big');
    if (map) setTimeout(() => map.invalidateSize(), 260);
    $('#mqAdd').hidden = on; $('#mqBar').hidden = !on;
    if (on && map) { if (map.getZoom() < 18) map.setZoom(18); w.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }

  T.register('mosques', {
    title: 'المساجد القريبة',
    sub: 'حسب موقعك',
    render() {
      return '<div class="stack mq">' +
        '<div class="mq-wrap" id="mqWrap"><div id="mqMap" class="mq-map"></div><div class="mq-cross" aria-hidden="true"></div>' +
          '<div class="mq-load" id="mqLoad">جاري تحميل الخريطة…</div>' +
          '<div class="mq-seg" id="mqSeg"><button data-l="sat">قمر صناعي</button><button data-l="map">خريطة</button></div>' +
          '<div class="mq-tools"><button id="mqBig" aria-label="تكبير الخريطة">⤢</button><button id="mqMe" aria-label="موقعي">◎</button></div></div>' +
        '<div class="mq-bar" id="mqBar" hidden><span class="small">حرّك الخريطة حتى تكون العلامة على المسجد</span><div class="row" style="gap:8px"><button class="btn soft sm" id="mqCancel">إلغاء</button><button class="btn primary sm" id="mqPin">تثبيت هنا</button></div></div>' +
        '<button class="btn soft block" id="mqAdd">' + T.ICONS.plus.replace('<svg', '<svg width="16" height="16"') + ' أضف مسجداً من الخريطة</button>' +
        '<div class="card" style="padding:4px 16px" id="mqList"><div class="skel" style="height:56px;margin:10px 0"></div><div class="skel" style="height:56px;margin:10px 0"></div></div>' +
        '<div class="small muted" id="mqWhere" style="margin:-4px 4px 0"></div>' +
        '<div class="card"><div class="mq-h">«من تطهّر في بيته، ثم مشى إلى بيت من بيوت الله ليقضي فريضة من فرائض الله، كانت خطوتاه إحداهما تحطّ خطيئة، والأخرى ترفع درجة»</div><div class="lib-ref">رواه مسلم</div></div>' +
        '</div>';
    },
    mount(root) {
      let gone = false;
      const st = S();
      const start = lastPos() || HOME;
      here = lastPos() ? { lat: start.lat, lon: start.lon } : null;
      const where = (t) => { const w = $('#mqWhere', root); if (w) w.textContent = t; };
      const load = (p, label) => {
        where(label);
        fetchMosques(p).then(l => { if (gone) return; osm = l; paint(); })
          .catch(() => { if (gone) return; paint(); where(label + ' • تعذّر جلب المساجد، تأكد من الاتصال بالإنترنت'); });
      };
      leaflet().then(L => {
        if (gone) return;
        $('#mqLoad', root).remove();
        map = L.map($('#mqMap', root), { zoomControl: false, attributionControl: true }).setView([start.lat, start.lon], 15);
        const base = {
          sat: L.layerGroup([
            L.tileLayer(SAT, { maxZoom: 20, maxNativeZoom: 18, attribution: 'صور: Esri, Maxar, Earthstar Geographics' }),
            L.tileLayer(SAT_ROADS, { maxZoom: 20, maxNativeZoom: 18, opacity: .75 }),
            L.tileLayer(SAT_NAMES, { maxZoom: 20, maxNativeZoom: 18 })
          ]),
          map: L.tileLayer(TILES, { maxZoom: 20, maxNativeZoom: 19, subdomains: 'abcd', attribution: '© OpenStreetMap © CARTO' })
        };
        map.options.maxZoom = 20;
        map.attributionControl.setPrefix(false);
        const setBase = (k) => {
          st.layer = k; T.save();
          Object.keys(base).forEach(x => { if (x !== k && map.hasLayer(base[x])) map.removeLayer(base[x]); });
          if (!map.hasLayer(base[k])) base[k].addTo(map);
          $('#mqWrap', root).classList.toggle('sat', k === 'sat');
          root.querySelectorAll('#mqSeg button').forEach(b => b.classList.toggle('on', b.dataset.l === k));
        };
        setBase(st.layer || 'sat');
        $('#mqSeg', root).onclick = (e) => { const b = e.target.closest('[data-l]'); if (b) setBase(b.dataset.l); };
        $('#mqMe', root).onclick = () => { if (here) map.setView([here.lat, here.lon], Math.max(map.getZoom(), 17)); else T.toast('لم يُحدَّد موقعك بعد'); };
        $('#mqBig', root).onclick = () => { const w = $('#mqWrap', root); w.classList.toggle('big'); setTimeout(() => map.invalidateSize(), 260); if (w.classList.contains('big')) w.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
        layer = L.layerGroup().addTo(map);
        if (here) meDot = L.marker([here.lat, here.lon], { icon: L.divIcon({ className: '', html: '<span class="mq-me"></span>', iconSize: [20, 20], iconAnchor: [10, 10] }), interactive: false }).addTo(map);
        map.on('click', (e) => { if (adding) map.panTo(e.latlng); });
        paint();
      }).catch(() => { const l = $('#mqLoad', root); if (l) l.textContent = 'تعذّر تحميل الخريطة'; });

      load(start, here ? 'حول آخر موقع معروف لك' : 'حول القيارة');
      T.locate().then(p => {
        if (gone) return;
        here = { lat: p.lat, lon: p.lon };
        const tp = (T.state.travel = T.state.travel || {}); tp.pos = { lat: p.lat, lon: p.lon, acc: Math.round(p.acc || 0), at: Date.now(), name: (tp.pos || {}).name }; T.save();
        if (map) {
          map.setView([p.lat, p.lon], 15);
          if (meDot) meDot.setLatLng([p.lat, p.lon]);
          else meDot = window.L.marker([p.lat, p.lon], { icon: window.L.divIcon({ className: '', html: '<span class="mq-me"></span>', iconSize: [20, 20], iconAnchor: [10, 10] }), interactive: false }).addTo(map);
        }
        load(here, 'حول موقعك الحالي' + (p.acc ? ' • دقة ' + AR(Math.round(p.acc)) + ' م' : ''));
      }).catch(() => { if (!gone && !here) where('حول القيارة • فعّل الموقع لترى المساجد حولك'); });

      $('#mqAdd', root).onclick = () => setAdding(true);
      $('#mqCancel', root).onclick = () => setAdding(false);
      $('#mqPin', root).onclick = () => {
        if (!map) return;
        const c = map.getCenter();
        nameSheet('اسم المسجد', '', (v) => {
          st.mine.push({ id: 'u' + Date.now().toString(36), name: v, lat: c.lat, lon: c.lng }); T.save();
          setAdding(false); paint(); T.toast('أُضيف المسجد');
        });
      };
      $('#mqList', root).onclick = (e) => {
        const b = e.target.closest('[data-ed]'); if (!b) return;
        const id = b.dataset.ed, mine = st.mine.find(m => m.id === id), m = all().find(x => x.id === id);
        if (!m) return;
        nameSheet(mine ? 'تعديل المسجد' : 'تسمية المسجد', m.name, (v) => {
          if (mine) mine.name = v; else st.names[id] = v;
          T.save(); paint();
        }, mine ? () => { st.mine = st.mine.filter(x => x.id !== id); T.save(); paint(); } : null);
      };
      return () => { gone = true; adding = false; if (map) { map.remove(); map = null; layer = null; meDot = null; } };
    }
  });
})();
