/* «المجتمع»: حسابات ومنشورات وقصص ومراسلة (رجل مع رجل وامرأة مع امرأة) على Supabase.
   اختياري: لا يعمل شيء منه قبل أن ينضم المستخدم، ولا يمسّ باقي التطبيق. */
(function () {
  'use strict';
  const { esc } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const CFG = window.SB_CFG || {};
  // الرابط الأساسي فقط (نقصّ أي مسار مثل /rest/v1/ لو انلصق مع الرابط)
  const baseUrl = () => { const m = String(CFG.url || '').trim().match(/^https?:\/\/[^\/\s]+/i); return m ? m[0] : ''; };
  const configured = () => !!baseUrl() && !!CFG.key && CFG.url !== '__SB_URL__' && CFG.key !== '__SB_KEY__';
  const SKEY = 'tum_sb_session', HKEY = 'tum_sb_hidden', VKEY = 'tum_sb_viewed';
  const MAIL = '@users.tumaninah.app';
  const BG = [['#1F5A4A', '#F6F1E6'], ['#8C6A4C', '#FBF3E4'], ['#3E6E8E', '#EAF2F7'], ['#6B5B8C', '#F1ECF8'], ['#9A5B4B', '#FBEDE8'], ['#4F7A5A', '#EEF6EF'], ['#2B3A36', '#E8E4DA'], ['#B98B3E', '#2A2110']];
  const AVC = ['#1F5A4A', '#8C6A4C', '#3E6E8E', '#6B5B8C', '#9A5B4B', '#4F7A5A'];

  // ---------- تخزين الجلسة ----------
  let sess = null; try { sess = JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (_) {}
  const saveSess = (s) => { sess = s; try { s ? localStorage.setItem(SKEY, JSON.stringify(s)) : localStorage.removeItem(SKEY); } catch (_) {} };
  const jget = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (_) { return []; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const me = () => sess && sess.user && sess.user.id;
  // ---------- الرسائل غير المقروءة (تتبّع محلي بلا تغيير في السيرفر) ----------
  const LKEY = 'tum_sb_lastseen';
  const seenMap = () => { try { return JSON.parse(localStorage.getItem(LKEY) || '{}') || {}; } catch (_) { return {}; } };
  const markSeen = (other, ts) => { const m = seenMap(); if (!m[other] || new Date(ts) > new Date(m[other])) { m[other] = ts; try { localStorage.setItem(LKEY, JSON.stringify(m)); } catch (_) {} } unreadBy[other] = 0; paintBadges(); };
  let unreadBy = {};
  const unreadTotal = () => Object.keys(unreadBy).reduce((a, k) => a + (unreadBy[k] || 0), 0);
  function paintBadges() {
    const n = unreadTotal(), txt = n > 99 ? '99+' : AR(n);
    const set = (el, host) => { if (!el) return; let b = el.querySelector('.cm-bdg'); if (!n) { if (b) b.remove(); return; } if (!b) { b = document.createElement('i'); b.className = 'cm-bdg'; el.appendChild(b); } b.textContent = txt; };
    set(document.querySelector('#tabbar [data-tab="community"]'));
    set(document.querySelector('#cmTabs [data-v="inbox"]'));
  }
  let badgeBusy = false;
  async function checkUnread() {
    if (badgeBusy || !sess || !configured() || !joined() || document.hidden) return;
    badgeBusy = true;
    try {
      const m = await rest('messages?select=sender,created_at&recipient=eq.' + me() + '&order=created_at.desc&limit=200') || [];
      const seen = seenMap(), by = {};
      m.forEach(x => { if (!seen[x.sender] || new Date(x.created_at) > new Date(seen[x.sender])) by[x.sender] = (by[x.sender] || 0) + 1; });
      unreadBy = by; paintBadges();
    } catch (_) {} finally { badgeBusy = false; }
  }
  let myProfile = null;

  // ---------- الاتصال ----------
  async function raw(path, o) {
    o = o || {};
    const h = { apikey: String(CFG.key).trim(), 'Content-Type': 'application/json' };
    const tok = o.anon ? String(CFG.key).trim() : (sess && sess.access_token) || String(CFG.key).trim();
    h.Authorization = 'Bearer ' + tok;
    if (o.prefer) h.Prefer = o.prefer;
    let r;
    try { r = await fetch(baseUrl() + path, { method: o.method || 'GET', headers: h, body: o.body ? JSON.stringify(o.body) : undefined }); }
    catch (_) { throw new Error('لا يوجد اتصال بالإنترنت'); }
    return r;
  }
  async function refresh() {
    if (!sess || !sess.refresh_token) return false;
    const r = await raw('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: sess.refresh_token }, anon: true });
    if (!r.ok) { saveSess(null); return false; }
    saveSess(await r.json()); return true;
  }
  const errText = (j) => {
    const m = (j && (j.msg || j.message || j.error_description || j.error)) || '';
    if (/already registered|already been registered/i.test(m)) return 'اسم المستخدم مأخوذ';
    if (/Invalid login/i.test(m)) return 'اسم المستخدم أو كلمة السر غير صحيحة';
    if (/at least|weak|short/i.test(m)) return 'كلمة السر قصيرة (٦ أحرف على الأقل)';
    if (/rate limit|too many/i.test(m)) return 'محاولات كثيرة، جرّب بعد قليل';
    if (/row-level security|violates/i.test(m)) return 'غير مسموح بهذا الإجراء';
    return m || 'تعذّر تنفيذ الطلب';
  };
  async function api(path, o) {
    let r = await raw(path, o);
    if (r.status === 401 && !(o && o.anon) && await refresh()) r = await raw(path, o);
    if (r.status === 204) return null;
    let j = null; try { j = await r.json(); } catch (_) {}
    if (!r.ok) throw new Error(errText(j));
    return j;
  }
  const rest = (p, o) => api('/rest/v1/' + p, o);

  // ---------- الحساب ----------
  async function signUp(username, display, gender, pass) {
    const free = await api('/rest/v1/rpc/username_free', { method: 'POST', body: { n: username }, anon: true });
    if (free === false) throw new Error('اسم المستخدم مأخوذ');
    const r = await raw('/auth/v1/signup', { method: 'POST', anon: true, body: { email: username + MAIL, password: pass, data: { username, display_name: display, gender } } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(errText(j));
    if (!j.access_token) return signIn(username, pass);
    saveSess(j);
  }
  async function signIn(username, pass) {
    const r = await raw('/auth/v1/token?grant_type=password', { method: 'POST', anon: true, body: { email: username.toLowerCase() + MAIL, password: pass } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(errText(j));
    saveSess(j);
  }
  async function loadMe() {
    const a = await rest('profiles?id=eq.' + me() + '&select=*');
    myProfile = a && a[0] || null; if (myProfile) setv(myProfile.id, myProfile.avatar_v);
    return myProfile;
  }
  const settings = () => (T.state.settings.community = T.state.settings.community || {});
  const joined = () => !!settings().joined;

  // ---------- أدوات واجهة ----------
  const AVV = {};   // نسخة صورة كل شخص (0 = بلا صورة)
  const setv = (id, v) => { if (id && v != null) AVV[id] = v; };
  const avUrl = (id) => baseUrl() + '/storage/v1/object/public/avatars/' + id + '.jpg?v=' + AVV[id];
  const avatar = (name, id, s) => {
    const c = AVC[(String(id || name).charCodeAt(0) + String(id || '').length) % 6];
    return '<span class="cm-av" style="background:' + c + ';width:' + (s || 40) + 'px;height:' + (s || 40) + 'px;font-size:' + Math.round((s || 40) * .42) + 'px">' + esc((name || '؟').trim().charAt(0)) +
      (id && AVV[id] > 0 ? '<img alt="" loading="lazy" src="' + avUrl(id) + '" onerror="this.remove()">' : '') + '</span>';
  };
  // ---------- الصورة الشخصية ----------
  const rawFetchStorage = async (method, body) => {
    const go = () => fetch(baseUrl() + '/storage/v1/object/avatars/' + me() + '.jpg', { method, headers: Object.assign({ apikey: String(CFG.key).trim(), Authorization: 'Bearer ' + sess.access_token }, body ? { 'Content-Type': 'image/jpeg', 'x-upsert': 'true' } : {}), body });
    let r; try { r = await go(); } catch (_) { throw new Error('لا يوجد اتصال بالإنترنت'); }
    if (r.status === 401 && await refresh()) r = await go();
    return r;
  };
  async function squareJpeg(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('تعذّر قراءة الصورة')); i.src = url; });
      const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
      const m = Math.min(img.naturalWidth, img.naturalHeight);
      x.fillStyle = '#fff'; x.fillRect(0, 0, S, S);
      x.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, S, S);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
      if (!b) throw new Error('تعذّر تجهيز الصورة');
      return b;
    } finally { URL.revokeObjectURL(url); }
  }
  async function setMyAvatar(file) {
    const blob = await squareJpeg(file);
    const r = await rawFetchStorage('POST', blob);
    if (!r.ok) throw new Error(r.status === 413 ? 'الصورة كبيرة' : 'تعذّر رفع الصورة');
    const v = ((myProfile && myProfile.avatar_v) || 0) + 1;
    await rest('profiles?id=eq.' + me(), { method: 'PATCH', body: { avatar_v: v } });
    await loadMe();
  }
  async function removeMyAvatar() {
    await rawFetchStorage('DELETE');
    await rest('profiles?id=eq.' + me(), { method: 'PATCH', body: { avatar_v: 0 } });
    await loadMe();
  }
  function ago(t) {
    const s = (Date.now() - new Date(t).getTime()) / 1000;
    if (s < 60) return 'الآن';
    if (s < 3600) return 'قبل ' + AR(Math.floor(s / 60)) + ' د';
    if (s < 86400) return 'قبل ' + AR(Math.floor(s / 3600)) + ' س';
    return 'قبل ' + AR(Math.floor(s / 86400)) + ' يوم';
  }
  const clean = (s) => String(s || '').replace(/[,()*%\\]/g, ' ').trim();
  const looksHadith = (t) => /(قال|قَالَ)\s+(رسول|النبي|رَسُولُ)|ﷺ|صلى الله عليه وسلم|صلّى الله عليه وسلّم|عن النبي|عن أبي هريرة|عن عائشة|عن ابن عمر/.test(t);
  const busy = async (btn, fn) => {
    if (btn.disabled) return; btn.disabled = true;
    try { await fn(); } catch (e) { T.toast(e.message || 'تعذّر'); } finally { btn.disabled = false; }
  };
  const hidden = () => jget(HKEY);
  const hideLocal = (k) => { const h = hidden(); h.push(k); jset(HKEY, h.slice(-500)); };

  // ---------- الشاشة الرئيسية للتبويب ----------
  let view = 'feed', feedMode = 'all';
  T.register('community', {
    title: 'المجتمع',
    render() {
      if (!joined()) return welcomeHtml();
      if (!configured()) return '<div class="card cm-empty">المجتمع قيد الإعداد، وسيعمل في التحديث القادم.</div>';
      if (!me()) return authHtml();
      return '<div class="stack cm"><div class="seg cm-tabs" id="cmTabs">' +
        [['feed', 'المنشورات'], ['search', 'بحث'], ['inbox', 'الرسائل'], ['me', 'حسابي']].map(t => '<button data-v="' + t[0] + '" class="' + (view === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') +
        '</div><div id="cmBody"></div></div><button class="cm-fab" id="cmFab" aria-label="نشر">' + T.ICONS.plus + '</button>';
    },
    mount(root) {
      if (!joined()) return mountWelcome(root);
      if (!configured()) return;
      if (!me()) return mountAuth(root);
      const body = root.querySelector('#cmBody');
      root.querySelector('#cmTabs').onclick = (e) => {
        const b = e.target.closest('[data-v]'); if (!b) return;
        view = b.dataset.v;
        root.querySelectorAll('#cmTabs button').forEach(x => x.classList.toggle('on', x === b));
        show(body);
      };
      root.querySelector('#cmFab').onclick = () => composeSheet(() => { view = 'feed'; T.refresh(); });
      show(body); paintBadges(); checkUnread();
      return () => { if (pollT) clearInterval(pollT); };
    }
  });
  let pollT = null;
  function show(body) {
    ({ feed: feedView, search: searchView, inbox: inboxView, me: meView })[view](body);
  }

  // ---------- الترحيب والانضمام ----------
  function welcomeHtml() {
    return '<div class="stack cm"><div class="card cm-hero"><div class="cm-heroic">' + T.ICONS.users + '</div><h2>مجتمع طمأنينة</h2>' +
      '<p>مكان هادئ للمسلمين: ينشرون فيه الفوائد والأحاديث الصحيحة والقصص القصيرة، ويتراسلون بأدب.</p></div>' +
      '<div class="card"><ul class="cm-list"><li>نصوص فقط بلا صور ولا روابط</li><li>المراسلة بين الرجال والرجال، والنساء والنساء فقط</li><li>كل حديث يُنشر يُكتب معه مصدره</li><li>بلاغ وحظر لكل منشور وشخص</li><li>اختياري تماماً، والتطبيق يعمل بدونه كما هو</li></ul></div>' +
      '<button class="btn primary block" id="cmJoin">انضم إلى المجتمع</button><button class="btn block" id="cmLater">ليس الآن</button></div>';
  }
  function mountWelcome(root) {
    root.querySelector('#cmJoin').onclick = () => { settings().joined = true; T.save(); T.refresh(); };
    root.querySelector('#cmLater').onclick = () => T.go('home');
  }

  // ---------- التسجيل والدخول ----------
  let authMode = 'up';
  function authHtml() {
    const up = authMode === 'up';
    return '<div class="stack cm"><div class="seg" id="cmAM"><button data-m="up" class="' + (up ? 'on' : '') + '">حساب جديد</button><button data-m="in" class="' + (up ? '' : 'on') + '">دخول</button></div>' +
      '<div class="card stack">' +
      (up ? '<div class="field"><label>الاسم الظاهر</label><input class="input" id="aDn" maxlength="40" autocomplete="off"></div>' : '') +
      '<div class="field"><label>اسم المستخدم (إنجليزي: أحرف وأرقام و _)</label><input class="input" id="aUn" dir="ltr" maxlength="20" autocapitalize="none" autocomplete="off"></div>' +
      '<div class="field"><label>كلمة السر (٦ أحرف على الأقل)</label><input class="input" id="aPw" type="password" dir="ltr"></div>' +
      (up ? '<div class="field"><label>أنا</label><div class="seg" id="aGd"><button data-g="m" class="on">رجل</button><button data-g="f">امرأة</button></div><div class="s muted">يُستعمل لتنظيم المراسلة فقط ولا يظهر لأحد، ولا يمكن تغييره لاحقاً.</div></div>' +
        '<label class="cm-chk"><input type="checkbox" id="aOk"> قرأت آداب المجتمع وأوافق</label>' +
        '<div class="cm-rules">لا غيبة ولا سباب • لا أحاديث ضعيفة • كل حديث بمصدره • لا صور ولا روابط • المخالف يُحذف منشوره والمتكرر يُحظر</div>' : '') +
      '<button class="btn primary block" id="aGo">' + (up ? 'إنشاء الحساب' : 'دخول') + '</button></div>' +
      '<p class="s muted" style="text-align:center">بدون بريد ولا رقم هاتف. احفظ كلمة السر، فلا يمكن استرجاعها.</p></div>';
  }
  function mountAuth(root) {
    let gender = 'm';
    root.querySelector('#cmAM').onclick = (e) => { const b = e.target.closest('[data-m]'); if (b) { authMode = b.dataset.m; T.refresh(); } };
    const gd = root.querySelector('#aGd');
    if (gd) gd.onclick = (e) => { const b = e.target.closest('[data-g]'); if (!b) return; gender = b.dataset.g; gd.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); };
    const go = root.querySelector('#aGo');
    go.onclick = () => busy(go, async () => {
      const un = root.querySelector('#aUn').value.trim().toLowerCase(), pw = root.querySelector('#aPw').value;
      if (!/^[a-z0-9_]{3,20}$/.test(un)) throw new Error('اسم المستخدم: ٣–٢٠ حرفاً إنجليزياً أو رقماً أو _');
      if (pw.length < 6) throw new Error('كلمة السر قصيرة');
      if (authMode === 'up') {
        const dn = root.querySelector('#aDn').value.trim();
        if (!dn) throw new Error('اكتب الاسم الظاهر');
        if (!root.querySelector('#aOk').checked) throw new Error('وافق على آداب المجتمع أولاً');
        await signUp(un, dn, gender, pw);
      } else await signIn(un, pw);
      await loadMe(); view = 'feed'; T.refresh();
    });
  }

  // ---------- المنشورات ----------
  const POSTSEL = 'id,body,hadith_source,created_at,author,profiles!posts_author_fkey(username,display_name,avatar_v),likes(count),comments(count)';
  function postCard(p, liked, opts) {
    opts = opts || {};
    const pr = p.profiles || {}; setv(p.author, pr.avatar_v); const lc = p.likes && p.likes[0] ? p.likes[0].count : 0, cc = p.comments && p.comments[0] ? p.comments[0].count : 0;
    return '<div class="cm-post" data-id="' + p.id + '"><div class="cm-ph"><a class="cm-who" data-u="' + p.author + '">' + avatar(pr.display_name, p.author) +
      '<span><b>' + esc(pr.display_name || '') + '</b><i dir="ltr">@' + esc(pr.username || '') + '</i></span></a><span class="cm-t">' + ago(p.created_at) + '<button class="cm-dots" data-more="' + p.id + '" aria-label="خيارات">⋯</button></span></div>' +
      '<div class="cm-body">' + esc(p.body).replace(/\n/g, '<br>') + '</div>' +
      (p.hadith_source ? '<div class="cm-src">📖 ' + esc(p.hadith_source) + '</div>' : '') +
      '<div class="cm-acts"><button data-like="' + p.id + '" class="' + (liked ? 'on' : '') + '">' + (liked ? '♥' : '♡') + ' <b>' + AR(lc) + '</b></button>' +
      (opts.noOpen ? '<span>💬 <b>' + AR(cc) + '</b></span>' : '<button data-open="' + p.id + '">💬 <b>' + AR(cc) + '</b></button>') + '</div></div>';
  }
  async function likedSet(ids) {
    if (!ids.length) return new Set();
    const a = await rest('likes?select=post_id&user_id=eq.' + me() + '&post_id=in.(' + ids.join(',') + ')');
    return new Set((a || []).map(x => x.post_id));
  }
  function wirePosts(root, reload) {
    root.onclick = async (e) => {
      const u = e.target.closest('[data-u]'); if (u) return T.go('cprofile', { id: u.dataset.u });
      const op = e.target.closest('[data-open]'); if (op) return T.go('cpost', { id: +op.dataset.open });
      const lk = e.target.closest('[data-like]');
      if (lk) {
        const id = +lk.dataset.like, on = lk.classList.contains('on'), n = lk.querySelector('b');
        const cnt = parseInt(String(n.textContent).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))) || 0;
        lk.classList.toggle('on', !on); lk.firstChild.nodeValue = on ? '♡ ' : '♥ '; n.textContent = AR(Math.max(0, cnt + (on ? -1 : 1)));
        try { on ? await rest('likes?post_id=eq.' + id + '&user_id=eq.' + me(), { method: 'DELETE' }) : await rest('likes', { method: 'POST', body: { post_id: id } }); }
        catch (er) { T.toast(er.message); reload && reload(); }
        return;
      }
      const mo = e.target.closest('[data-more]');
      if (mo) {
        const id = +mo.dataset.more, card = mo.closest('.cm-post'), uid = card.querySelector('[data-u]').dataset.u;
        postMenu(id, uid, () => { card.remove(); });
      }
    };
  }
  async function feedView(body) {
    body.innerHTML = '<div class="chips"><button class="chip ' + (feedMode === 'all' ? 'on' : '') + '" data-m="all">الكل</button><button class="chip ' + (feedMode === 'fol' ? 'on' : '') + '" data-m="fol">من أتابعهم</button></div><div id="cmSt"></div><div id="cmFeed" class="stack"><div class="cm-load">جاري التحميل…</div></div>';
    body.querySelector('.chips').onclick = (e) => { const b = e.target.closest('[data-m]'); if (b) { feedMode = b.dataset.m; feedView(body); } };
    const box = body.querySelector('#cmFeed');
    storiesBar(body.querySelector('#cmSt'));
    try {
      let q = 'posts?select=' + POSTSEL + '&order=created_at.desc&limit=40';
      if (feedMode === 'fol') {
        const f = await rest('follows?select=followee&follower=eq.' + me());
        const ids = (f || []).map(x => x.followee).concat([me()]);
        q += '&author=in.(' + ids.join(',') + ')';
      }
      const posts = (await rest(q) || []).filter(p => hidden().indexOf('p' + p.id) < 0);
      const ls = await likedSet(posts.map(p => p.id));
      box.innerHTML = posts.length ? posts.map(p => postCard(p, ls.has(p.id))).join('') : '<div class="card cm-empty">' + (feedMode === 'fol' ? 'تابِع أشخاصاً من «بحث» لتظهر منشوراتهم هنا.' : 'لا منشورات بعد. كن أول من ينشر.') + '</div>';
      wirePosts(box, () => feedView(body));
    } catch (e) { box.innerHTML = '<div class="card cm-empty">' + esc(e.message) + '</div>'; }
  }
  function postMenu(id, uid, done) {
    const mine = uid === me(), mod = myProfile && myProfile.is_mod;
    T.sheet('<div class="stack"><h3>خيارات المنشور</h3>' +
      (mine || mod ? '<button class="btn block danger" id="pmDel">حذف المنشور</button>' : '') +
      (mine ? '' : '<button class="btn block" id="pmRep">إبلاغ عن المنشور</button><button class="btn block" id="pmBlk">حظر صاحبه</button>') +
      '<button class="btn block" id="pmHide">إخفاء عني</button></div>', (s) => {
      const q = (i) => s.querySelector(i);
      if (q('#pmDel')) q('#pmDel').onclick = () => busy(q('#pmDel'), async () => { await rest('posts?id=eq.' + id, { method: 'DELETE' }); T.closeSheet(); done(); T.toast('تم الحذف'); });
      if (q('#pmRep')) q('#pmRep').onclick = () => reportSheet('post', String(id), () => { hideLocal('p' + id); done(); });
      if (q('#pmBlk')) q('#pmBlk').onclick = () => busy(q('#pmBlk'), async () => { await rest('blocks', { method: 'POST', body: { blocked: uid } }); T.closeSheet(); T.toast('تم الحظر'); T.refresh(); });
      q('#pmHide').onclick = () => { hideLocal('p' + id); T.closeSheet(); done(); };
    });
  }
  const REASONS = ['حديث ضعيف أو بلا مصدر', 'إساءة أو سباب', 'محتوى غير لائق', 'إزعاج أو إعلانات', 'شيء آخر'];
  function reportSheet(type, tid, done) {
    T.sheet('<div class="stack"><h3>الإبلاغ</h3><p class="s muted">يراجعه المشرفون. شكراً لحرصك.</p>' +
      REASONS.map((r, i) => '<button class="btn block" data-r="' + i + '">' + r + '</button>').join('') + '</div>', (s) => {
      s.onclick = (e) => {
        const b = e.target.closest('[data-r]'); if (!b) return;
        busy(b, async () => { await rest('reports', { method: 'POST', body: { target_type: type, target_id: tid, reason: REASONS[+b.dataset.r] } }); T.closeSheet(); T.toast('وصل البلاغ'); done && done(); });
      };
    });
  }
  function composeSheet(done, pre) {
    T.sheet('<div class="stack"><h3>' + (pre ? 'نشر في المجتمع' : 'منشور جديد') + '</h3><textarea class="input" id="cpT" maxlength="500" placeholder="اكتب فائدة أو تذكيراً…"></textarea>' +
      '<div id="cpH" hidden class="cm-hd"><div class="s"><b>يبدو أنك تنشر حديثاً</b>، اكتب من رواه:</div><input class="input" id="cpS" maxlength="80" placeholder="مثل: متفق عليه، رواه مسلم"><label class="cm-chk"><input type="checkbox" id="cpN"> ليس حديثاً</label></div>' +
      '<div class="s muted">لا أحاديث ضعيفة، ولا روابط أو صور. المخالف يُحذف.</div><button class="btn primary block" id="cpGo">نشر</button></div>', (s) => {
      const t = s.querySelector('#cpT'), h = s.querySelector('#cpH');
      if (pre) {   // نصٌّ من التطبيق: المصدر جاهز ولا يحتاج سؤالاً
        t.value = pre.text;
        if (pre.source) { s.querySelector('#cpS').value = pre.source; s.querySelector('#cpN').parentNode.hidden = true; h.hidden = false; h.querySelector('.s').innerHTML = '<b>المصدر</b> (يظهر تحت المنشور):'; }
      }
      t.oninput = () => { if (!(pre && pre.source)) h.hidden = !looksHadith(t.value); };
      const go = s.querySelector('#cpGo');
      go.onclick = () => busy(go, async () => {
        const body = t.value.trim(); if (!body) throw new Error('اكتب شيئاً');
        let src = null;
        if (pre && pre.source) { src = s.querySelector('#cpS').value.trim() || pre.source; if (src.length > 80) src = src.slice(0, 80); }
        else if (looksHadith(body) && !s.querySelector('#cpN').checked) {
          src = s.querySelector('#cpS').value.trim();
          if (!src) throw new Error('اكتب مصدر الحديث، أو علّم «ليس حديثاً»');
        }
        await rest('posts', { method: 'POST', body: { body, hadith_source: src } });
        T.closeSheet(); T.toast('تم النشر'); done();
      });
    });
  }

  // ---------- القصص ----------
  async function storiesBar(box) {
    try {
      const a = await rest('stories?select=id,body,bg,created_at,author,profiles!stories_author_fkey(display_name,avatar_v)&order=created_at.desc&limit=60') || [];
      const by = {};
      a.forEach(s => { setv(s.author, s.profiles && s.profiles.avatar_v); (by[s.author] = by[s.author] || []).push(s); });
      const viewed = jget(VKEY);
      const ids = Object.keys(by).sort((x, y) => (x === me() ? -1 : y === me() ? 1 : 0));
      box.innerHTML = '<div class="cm-stories"><button class="cm-sa" id="cmAddSt"><span class="cm-sadd">+</span><i>قصتي</i></button>' +
        ids.map(id => { const arr = by[id], nm = arr[0].profiles && arr[0].profiles.display_name, seen = arr.every(x => viewed.indexOf(x.id) >= 0);
          return '<button class="cm-sa" data-au="' + id + '"><span class="cm-ring ' + (seen ? 'seen' : '') + '">' + avatar(nm, id, 52) + '</span><i>' + esc(id === me() ? 'قصتي' : nm) + '</i></button>'; }).join('') + '</div>';
      box.querySelector('#cmAddSt').onclick = () => storyCompose(() => feedView(box.parentNode));
      box.onclick = (e) => { const b = e.target.closest('[data-au]'); if (b) storyViewer(by[b.dataset.au], 0, () => storiesBar(box)); };
    } catch (_) { box.innerHTML = ''; }
  }
  function storyCompose(done) {
    let bg = 0;
    T.sheet('<div class="stack"><h3>قصة جديدة (٢٤ ساعة)</h3><div class="cm-stp" id="stP" style="background:' + BG[0][0] + ';color:' + BG[0][1] + '"><textarea id="stT" maxlength="160" placeholder="اكتب قصتك…"></textarea></div>' +
      '<div class="cm-bgs" id="stB">' + BG.map((c, i) => '<button data-b="' + i + '" class="' + (i === 0 ? 'on' : '') + '" style="background:' + c[0] + '"></button>').join('') + '</div>' +
      '<button class="btn primary block" id="stGo">نشر القصة</button></div>', (s) => {
      const p = s.querySelector('#stP');
      s.querySelector('#stB').onclick = (e) => { const b = e.target.closest('[data-b]'); if (!b) return; bg = +b.dataset.b; p.style.background = BG[bg][0]; p.style.color = BG[bg][1]; s.querySelectorAll('#stB button').forEach(x => x.classList.toggle('on', x === b)); };
      const go = s.querySelector('#stGo');
      go.onclick = () => busy(go, async () => {
        const body = s.querySelector('#stT').value.trim(); if (!body) throw new Error('اكتب شيئاً');
        if (looksHadith(body) && !/(متفق عليه|رواه|البخاري|مسلم|الترمذي|أبو داود|النسائي|ابن ماجه|أحمد)/.test(body)) throw new Error('اكتب مصدر الحديث داخل القصة');
        await rest('stories', { method: 'POST', body: { body, bg } }); T.closeSheet(); T.toast('نُشرت القصة'); done();
      });
    });
  }
  function storyViewer(arr, i, done) {
    arr = arr.slice().reverse();
    const s = arr[i], c = BG[s.bg] || BG[0], v = jget(VKEY); if (v.indexOf(s.id) < 0) { v.push(s.id); jset(VKEY, v.slice(-300)); }
    const nm = s.profiles && s.profiles.display_name || '';
    const ov = document.createElement('div'); ov.className = 'cm-sv'; ov.style.cssText = 'background:' + c[0] + ';color:' + c[1];
    ov.innerHTML = '<div class="cm-svb">' + arr.map((_, k) => '<i class="' + (k <= i ? 'on' : '') + '"></i>').join('') + '</div><div class="cm-svh">' + avatar(nm, s.author, 34) + '<b>' + esc(nm) + '</b><span>' + ago(s.created_at) + '</span>' +
      '<button class="cm-svx" aria-label="إغلاق">✕</button></div><div class="cm-svt">' + esc(s.body).replace(/\n/g, '<br>') + '</div>' +
      '<div class="cm-svf">' + (s.author === me() ? '<button id="svDel">حذف</button>' : '<button id="svRep">إبلاغ</button>') + '</div>';
    document.body.appendChild(ov);
    const close = () => { ov.remove(); done && done(); };
    ov.querySelector('.cm-svx').onclick = (e) => { e.stopPropagation(); close(); };
    const d = ov.querySelector('#svDel'); if (d) d.onclick = async (e) => { e.stopPropagation(); try { await rest('stories?id=eq.' + s.id, { method: 'DELETE' }); T.toast('تم الحذف'); close(); } catch (er) { T.toast(er.message); } };
    const r = ov.querySelector('#svRep'); if (r) r.onclick = (e) => { e.stopPropagation(); reportSheet('story', String(s.id)); };
    ov.onclick = (e) => { if (e.target.closest('button')) return; ov.remove(); if (i + 1 < arr.length) storyViewer(arr.slice().reverse(), i + 1, done); else done && done(); };
  }

  // ---------- البحث ----------
  function searchView(body) {
    body.innerHTML = '<input class="input" id="qS" placeholder="ابحث باسم أو اسم مستخدم" autocomplete="off"><div id="qR" class="stack" style="margin-top:12px"></div>';
    const inp = body.querySelector('#qS'), out = body.querySelector('#qR');
    let t = null;
    const run = async () => {
      const q = clean(inp.value);
      if (q.length < 2) { out.innerHTML = '<div class="card cm-empty">اكتب حرفين على الأقل</div>'; return; }
      try {
        const a = await rest('profiles?select=id,username,display_name,bio,avatar_v&or=(username.ilike.*' + encodeURIComponent(q.toLowerCase()) + '*,display_name.ilike.*' + encodeURIComponent(q) + '*)&limit=20') || [];
        a.forEach(x => setv(x.id, x.avatar_v));
        const fl = await rest('follows?select=followee&follower=eq.' + me()); const fs = new Set((fl || []).map(x => x.followee));
        out.innerHTML = a.length ? '<div class="card cm-ppl">' + a.map(p => '<div class="cm-pr" data-u="' + p.id + '">' + avatar(p.display_name, p.id, 44) + '<span><b>' + esc(p.display_name) + '</b><i dir="ltr">@' + esc(p.username) + '</i></span>' +
          (p.id === me() ? '' : '<button class="chip ' + (fs.has(p.id) ? '' : 'on') + '" data-f="' + p.id + '" data-on="' + (fs.has(p.id) ? 1 : 0) + '">' + (fs.has(p.id) ? 'تتابعه' : 'متابعة') + '</button>') + '</div>').join('') + '</div>' : '<div class="card cm-empty">لا نتائج</div>';
      } catch (e) { out.innerHTML = '<div class="card cm-empty">' + esc(e.message) + '</div>'; }
    };
    inp.oninput = () => { clearTimeout(t); t = setTimeout(run, 350); };
    out.onclick = async (e) => {
      const f = e.target.closest('[data-f]');
      if (f) { e.stopPropagation(); const id = f.dataset.f, on = f.dataset.on === '1';
        try { on ? await rest('follows?follower=eq.' + me() + '&followee=eq.' + id, { method: 'DELETE' }) : await rest('follows', { method: 'POST', body: { followee: id } });
          f.dataset.on = on ? 0 : 1; f.textContent = on ? 'متابعة' : 'تتابعه'; f.classList.toggle('on', on); } catch (er) { T.toast(er.message); } return; }
      const u = e.target.closest('[data-u]'); if (u) T.go('cprofile', { id: u.dataset.u });
    };
    run();
  }

  // ---------- الرسائل ----------
  async function inboxView(body) {
    body.innerHTML = '<div class="cm-load">جاري التحميل…</div>';
    try {
      await checkUnread();
      const m = await rest('messages?select=id,sender,recipient,body,created_at&or=(sender.eq.' + me() + ',recipient.eq.' + me() + ')&order=created_at.desc&limit=200') || [];
      const seen = {}, rows = [];
      m.forEach(x => { const o = x.sender === me() ? x.recipient : x.sender; if (!seen[o]) { seen[o] = 1; rows.push([o, x]); } });
      const names = {};
      if (rows.length) (await rest('profiles?select=id,display_name,avatar_v&id=in.(' + rows.map(r => r[0]).join(',') + ')') || []).forEach(p => { names[p.id] = p.display_name; setv(p.id, p.avatar_v); });
      body.innerHTML = rows.length ? '<div class="card cm-ppl">' + rows.map(r => '<div class="cm-pr ' + (unreadBy[r[0]] ? 'unread' : '') + '" data-c="' + r[0] + '">' + avatar(names[r[0]], r[0], 44) + '<span><b>' + esc(names[r[0]] || 'مستخدم') + '</b><i>' + (r[1].sender === me() ? 'أنت: ' : '') + esc(r[1].body.slice(0, 40)) + '</i></span>' + (unreadBy[r[0]] ? '<u class="cm-n">' + AR(unreadBy[r[0]]) + '</u>' : '<em>' + ago(r[1].created_at) + '</em>') + '</div>').join('') + '</div>' +
        '<p class="s muted" style="text-align:center;margin-top:10px">المراسلة بين نفس الجنس فقط.</p>' : '<div class="card cm-empty">لا محادثات بعد. افتح ملف أي شخص من «بحث» واضغط «مراسلة».</div>';
      body.onclick = (e) => { const c = e.target.closest('[data-c]'); if (c) T.go('cchat', { id: c.dataset.c }); };
    } catch (e) { body.innerHTML = '<div class="card cm-empty">' + esc(e.message) + '</div>'; }
  }
  T.register('cchat', {
    title: 'محادثة', hideTabs: true,
    render() { return '<div class="cm-chat"><div id="chL" class="cm-msgs"></div><div class="cm-send"><input class="input" id="chI" maxlength="1000" placeholder="اكتب رسالة…"><button class="btn primary" id="chB">إرسال</button></div></div>'; },
    mount(root, p) {
      const L = root.querySelector('#chL'); let last = '';
      (async () => { try { const a = await rest('profiles?select=display_name&id=eq.' + p.id); const h = document.querySelector('#top h1'); if (h && a && a[0]) h.firstChild.nodeValue = a[0].display_name; } catch (_) {} })();
      const load = async (force) => {
        try {
          const m = await rest('messages?select=id,sender,body,created_at&or=(and(sender.eq.' + me() + ',recipient.eq.' + p.id + '),and(sender.eq.' + p.id + ',recipient.eq.' + me() + '))&order=created_at.asc&limit=300') || [];
          const fromThem = m.filter(x => x.sender !== me()); if (fromThem.length) markSeen(p.id, fromThem[fromThem.length - 1].created_at);
          const sig = m.length ? m[m.length - 1].id + ':' + m.length : '0'; if (sig === last && !force) return; last = sig;
          const atEnd = window.innerHeight + window.scrollY >= document.body.scrollHeight - 80;
          L.innerHTML = m.length ? m.map(x => '<div class="cm-bub ' + (x.sender === me() ? 'me' : 'th') + '">' + esc(x.body).replace(/\n/g, '<br>') + '<em>' + ago(x.created_at) + '</em></div>').join('') : '<div class="cm-empty">ابدأ بالسلام 🌿</div>';
          if (atEnd || force) window.scrollTo(0, document.body.scrollHeight);
        } catch (_) {}
      };
      const b = root.querySelector('#chB'), i = root.querySelector('#chI');
      const send = () => busy(b, async () => { const t = i.value.trim(); if (!t) return; await rest('messages', { method: 'POST', body: { recipient: p.id, body: t } }); i.value = ''; await load(true); });
      b.onclick = send; i.onkeydown = (e) => { if (e.key === 'Enter') send(); };
      load(true); const iv = setInterval(() => load(false), 5000);
      return () => clearInterval(iv);
    }
  });

  // ---------- الملف الشخصي ----------
  T.register('cprofile', {
    title: 'الملف الشخصي',
    render() { return '<div class="stack cm" id="prB"><div class="cm-load">جاري التحميل…</div></div>'; },
    mount(root, p) {
      const B = root.querySelector('#prB');
      (async () => {
        try {
          const [pr, fo, fg, ps, can, bl] = await Promise.all([
            rest('profiles?select=*&id=eq.' + p.id),
            rest('follows?select=follower&followee=eq.' + p.id + '&limit=1000'),
            rest('follows?select=followee&follower=eq.' + p.id + '&limit=1000'),
            rest('posts?select=' + POSTSEL + '&author=eq.' + p.id + '&order=created_at.desc&limit=30'),
            p.id === me() ? false : api('/rest/v1/rpc/can_message', { method: 'POST', body: { other: p.id } }),
            rest('blocks?select=blocked&blocker=eq.' + me() + '&blocked=eq.' + p.id)
          ]);
          const u = pr && pr[0]; if (u) setv(u.id, u.avatar_v); if (!u) { B.innerHTML = '<div class="card cm-empty">غير متاح</div>'; return; }
          const following = (fo || []).some(x => x.follower === me()), blocked = !!(bl && bl.length), mine = p.id === me();
          const ls = await likedSet((ps || []).map(x => x.id));
          B.innerHTML = '<div class="card cm-prof">' + avatar(u.display_name, u.id, 76) + '<h2>' + esc(u.display_name) + '</h2><i dir="ltr">@' + esc(u.username) + '</i>' + (u.bio ? '<p>' + esc(u.bio) + '</p>' : '') +
            '<div class="cm-cnt"><span><b>' + AR((ps || []).length) + '</b>منشور</span><span><b>' + AR((fo || []).length) + '</b>متابِع</span><span><b>' + AR((fg || []).length) + '</b>يتابع</span></div>' +
            (mine ? '' : '<div class="row"><button class="btn ' + (following ? '' : 'primary') + '" id="pF" style="flex:1">' + (following ? 'تتابعه' : 'متابعة') + '</button>' +
              (can ? '<button class="btn" id="pM" style="flex:1">مراسلة</button>' : '') + '<button class="btn" id="pX" aria-label="المزيد">⋯</button></div>') + '</div>' +
            (!mine && myProfile && myProfile.is_mod && u.avatar_v > 0 ? '<button class="btn block" id="pRm">🛡 إزالة صورة هذا الشخص</button>' : '') +
            '<div class="stack" id="prP">' + ((ps || []).filter(x => hidden().indexOf('p' + x.id) < 0).map(x => postCard(x, ls.has(x.id))).join('') || '<div class="card cm-empty">لا منشورات</div>') + '</div>';
          wirePosts(B.querySelector('#prP'));
          const q = (i) => B.querySelector(i);
          if (q('#pRm')) q('#pRm').onclick = () => busy(q('#pRm'), async () => {
            const r = await fetch(baseUrl() + '/storage/v1/object/avatars/' + p.id + '.jpg', { method: 'DELETE', headers: { apikey: String(CFG.key).trim(), Authorization: 'Bearer ' + sess.access_token } });
            if (!r.ok) throw new Error('تعذّرت الإزالة'); T.toast('أُزيلت الصورة'); q('#pRm').remove();
          });
          if (q('#pF')) q('#pF').onclick = () => busy(q('#pF'), async () => { following ? await rest('follows?follower=eq.' + me() + '&followee=eq.' + p.id, { method: 'DELETE' }) : await rest('follows', { method: 'POST', body: { followee: p.id } }); T.refresh(); });
          if (q('#pM')) q('#pM').onclick = () => T.go('cchat', { id: p.id });
          if (q('#pX')) q('#pX').onclick = () => T.sheet('<div class="stack"><button class="btn block danger" id="xb">' + (blocked ? 'إلغاء الحظر' : 'حظر') + '</button><button class="btn block" id="xr">إبلاغ عن الحساب</button></div>', (s) => {
            s.querySelector('#xb').onclick = () => busy(s.querySelector('#xb'), async () => { blocked ? await rest('blocks?blocker=eq.' + me() + '&blocked=eq.' + p.id, { method: 'DELETE' }) : await rest('blocks', { method: 'POST', body: { blocked: p.id } }); T.closeSheet(); T.toast(blocked ? 'أُلغي الحظر' : 'تم الحظر'); blocked ? T.refresh() : T.back(); });
            s.querySelector('#xr').onclick = () => reportSheet('user', p.id);
          });
        } catch (e) { B.innerHTML = '<div class="card cm-empty">' + esc(e.message) + '</div>'; }
      })();
    }
  });

  // ---------- منشور وتعليقاته ----------
  T.register('cpost', {
    title: 'المنشور',
    render() { return '<div class="stack cm" id="cpB"><div class="cm-load">جاري التحميل…</div></div>'; },
    mount(root, p) {
      const B = root.querySelector('#cpB');
      const load = async () => {
        try {
          const [a, cs] = await Promise.all([rest('posts?select=' + POSTSEL + '&id=eq.' + p.id), rest('comments?select=id,body,created_at,author,profiles!comments_author_fkey(display_name,avatar_v)&post_id=eq.' + p.id + '&order=created_at.asc&limit=200')]);
          (cs || []).forEach(c => setv(c.author, c.profiles && c.profiles.avatar_v));
          if (!a || !a[0]) { B.innerHTML = '<div class="card cm-empty">المنشور غير متاح</div>'; return; }
          const ls = await likedSet([p.id]);
          B.innerHTML = postCard(a[0], ls.has(p.id), { noOpen: true }) + '<div class="cm-cs card">' + ((cs || []).map(c => '<div class="cm-c">' + avatar(c.profiles && c.profiles.display_name, c.author, 32) + '<div><b data-u="' + c.author + '">' + esc(c.profiles && c.profiles.display_name || '') + '</b> <em>' + ago(c.created_at) + '</em><div>' + esc(c.body).replace(/\n/g, '<br>') + '</div>' +
            (c.author === me() || (myProfile && myProfile.is_mod) ? '<button class="cm-cd" data-cd="' + c.id + '">حذف</button>' : '<button class="cm-cd" data-cr="' + c.id + '">إبلاغ</button>') + '</div></div>').join('') || '<div class="cm-empty">لا تعليقات بعد</div>') + '</div>' +
            '<div class="cm-send"><input class="input" id="cmI" maxlength="300" placeholder="اكتب تعليقاً…"><button class="btn primary" id="cmB">إرسال</button></div>';
          wirePosts(B.querySelector('.cm-post').parentNode, load);
          B.querySelector('.cm-cs').onclick = async (e) => {
            const u = e.target.closest('[data-u]'); if (u) return T.go('cprofile', { id: u.dataset.u });
            const d = e.target.closest('[data-cd]'); if (d) { try { await rest('comments?id=eq.' + d.dataset.cd, { method: 'DELETE' }); load(); } catch (er) { T.toast(er.message); } }
            const r = e.target.closest('[data-cr]'); if (r) reportSheet('comment', r.dataset.cr);
          };
          const b = B.querySelector('#cmB'), i = B.querySelector('#cmI');
          const send = () => busy(b, async () => { const t = i.value.trim(); if (!t) return; await rest('comments', { method: 'POST', body: { post_id: p.id, body: t } }); load(); });
          b.onclick = send; i.onkeydown = (e) => { if (e.key === 'Enter') send(); };
        } catch (e) { B.innerHTML = '<div class="card cm-empty">' + esc(e.message) + '</div>'; }
      };
      load();
    }
  });

  // ---------- حسابي ----------
  async function meView(body) {
    if (!myProfile) { try { await loadMe(); } catch (_) {} }
    const u = myProfile || {};
    body.innerHTML = '<div class="card cm-prof">' + avatar(u.display_name, u.id, 76) + '<h2>' + esc(u.display_name || '') + '</h2><i dir="ltr">@' + esc(u.username || '') + '</i>' + (u.bio ? '<p>' + esc(u.bio) + '</p>' : '') +
      '<div class="row"><button class="btn" id="mP" style="flex:1">منشوراتي</button><button class="btn" id="mE" style="flex:1">تعديل</button></div></div>' +
      '<div class="card cm-ppl"><div class="li" id="mBl"><span>المحظورون</span><span>‹</span></div>' + (u.is_mod ? '<div class="li" id="mMod"><span>🛡 البلاغات (مشرف)</span><span>‹</span></div>' : '') +
      '<div class="li" id="mOut"><span>تسجيل الخروج</span><span>‹</span></div><div class="li" id="mLeave"><span>مغادرة المجتمع</span><span>‹</span></div><div class="li danger" id="mDel"><span>حذف الحساب نهائياً</span><span>‹</span></div></div>' +
      '<p class="s muted" style="text-align:center">آداب المجتمع: لا غيبة ولا سباب، لا أحاديث ضعيفة، كل حديث بمصدره.</p>';
    const q = (i) => body.querySelector(i);
    q('#mP').onclick = () => T.go('cprofile', { id: me() });
    q('#mE').onclick = () => T.sheet('<div class="stack"><h3>تعديل الحساب</h3><div class="cm-avrow" id="eAv">' + avatar(u.display_name, u.id, 64) + '<div><button class="btn" id="eP">' + (u.avatar_v > 0 ? 'تغيير الصورة' : 'إضافة صورة') + '</button>' + (u.avatar_v > 0 ? ' <button class="btn" id="eD">حذف</button>' : '') + '<input type="file" id="eF" accept="image/*" hidden></div></div><div class="field"><label>الاسم الظاهر</label><input class="input" id="eN" maxlength="40" value="' + esc(u.display_name) + '"></div><div class="field"><label>نبذة (اختياري)</label><input class="input" id="eB" maxlength="120" value="' + esc(u.bio || '') + '"></div><button class="btn primary block" id="eG">حفظ</button></div>', (s) => {
      const fi = s.querySelector('#eF'), pb = s.querySelector('#eP'), db = s.querySelector('#eD');
      pb.onclick = () => fi.click();
      fi.onchange = () => { const f = fi.files && fi.files[0]; if (!f) return; busy(pb, async () => { await setMyAvatar(f); T.closeSheet(); meView(body); T.toast('تم تحديث الصورة'); }); };
      if (db) db.onclick = () => busy(db, async () => { await removeMyAvatar(); T.closeSheet(); meView(body); });
      const g = s.querySelector('#eG'); g.onclick = () => busy(g, async () => { const n = s.querySelector('#eN').value.trim(); if (!n) throw new Error('الاسم مطلوب'); await rest('profiles?id=eq.' + me(), { method: 'PATCH', body: { display_name: n, bio: s.querySelector('#eB').value.trim() } }); await loadMe(); T.closeSheet(); meView(body); });
    });
    q('#mBl').onclick = async () => {
      try {
        const b = await rest('blocks?select=blocked&blocker=eq.' + me()) || [];
        const nm = {}; if (b.length) (await rest('profiles?select=id,display_name&id=in.(' + b.map(x => x.blocked).join(',') + ')') || []).forEach(p => nm[p.id] = p.display_name);
        T.sheet('<div class="stack"><h3>المحظورون</h3>' + (b.length ? b.map(x => '<div class="row" style="justify-content:space-between"><span>' + esc(nm[x.blocked] || 'مستخدم') + '</span><button class="btn sm" data-ub="' + x.blocked + '">إلغاء الحظر</button></div>').join('') : '<div class="cm-empty">لا أحد</div>') + '</div>', (s) => {
          s.onclick = (e) => { const t = e.target.closest('[data-ub]'); if (t) busy(t, async () => { await rest('blocks?blocker=eq.' + me() + '&blocked=eq.' + t.dataset.ub, { method: 'DELETE' }); t.closest('.row').remove(); }); };
        });
      } catch (e) { T.toast(e.message); }
    };
    if (q('#mMod')) q('#mMod').onclick = () => T.go('cmod');
    q('#mOut').onclick = () => { saveSess(null); myProfile = null; T.refresh(); };
    q('#mLeave').onclick = () => T.sheet('<div class="stack"><h3>مغادرة المجتمع؟</h3><p class="s muted">يُخفى المجتمع ويُسجَّل خروجك. حسابك ومنشوراتك تبقى، وتستطيع العودة متى شئت.</p><button class="btn danger block" id="lv">مغادرة</button></div>', (s) => {
      s.querySelector('#lv').onclick = () => { saveSess(null); myProfile = null; settings().joined = false; T.save(); T.closeSheet(); T.refresh(); };
    });
    q('#mDel').onclick = () => T.sheet('<div class="stack"><h3>حذف الحساب نهائياً</h3><p class="s muted">يُحذف حسابك وكل منشوراتك ورسائلك ولا يمكن التراجع.</p><button class="btn danger block" id="dl">نعم، احذف حسابي</button></div>', (s) => {
      const d = s.querySelector('#dl'); d.onclick = () => busy(d, async () => { await api('/rest/v1/rpc/delete_me', { method: 'POST', body: {} }); saveSess(null); myProfile = null; T.closeSheet(); T.toast('تم حذف الحساب'); T.refresh(); });
    });
  }

  // ---------- لوحة المشرف ----------
  T.register('cmod', {
    title: 'البلاغات',
    render() { return '<div class="stack cm" id="mdB"><div class="cm-load">جاري التحميل…</div></div>'; },
    mount(root) {
      const B = root.querySelector('#mdB');
      (async () => {
        try {
          const r = await rest('reports?select=*&order=created_at.desc&limit=40') || [];
          const posts = r.filter(x => x.target_type === 'post').map(x => x.target_id);
          const pm = {}; if (posts.length) (await rest('posts?select=id,body,author&id=in.(' + posts.join(',') + ')') || []).forEach(p => pm[p.id] = p);
          B.innerHTML = r.length ? r.map(x => '<div class="card"><b>' + esc(x.reason) + '</b> <span class="s muted">• ' + esc(x.target_type) + ' • ' + ago(x.created_at) + '</span>' +
            (x.target_type === 'post' ? '<div class="cm-body" style="margin:8px 0">' + (pm[x.target_id] ? esc(pm[x.target_id].body) : '<i>محذوف</i>') + '</div>' : '<div class="s muted" dir="ltr">' + esc(x.target_id) + '</div>') +
            '<div class="row" style="margin-top:8px">' + (x.target_type === 'post' && pm[x.target_id] ? '<button class="btn sm danger" data-dp="' + x.target_id + '" data-rid="' + x.id + '">حذف المنشور</button>' : '') + (x.target_type === 'comment' ? '<button class="btn sm danger" data-dc="' + x.target_id + '" data-rid="' + x.id + '">حذف التعليق</button>' : '') + (x.target_type === 'story' ? '<button class="btn sm danger" data-ds="' + x.target_id + '" data-rid="' + x.id + '">حذف القصة</button>' : '') + '<button class="btn sm" data-ig="' + x.id + '">تجاهل</button></div></div>').join('') : '<div class="card cm-empty">لا بلاغات 🌿</div>';
          B.onclick = async (e) => {
            const t = e.target.closest('button'); if (!t) return;
            try {
              if (t.dataset.dp) await rest('posts?id=eq.' + t.dataset.dp, { method: 'DELETE' });
              if (t.dataset.dc) await rest('comments?id=eq.' + t.dataset.dc, { method: 'DELETE' });
              if (t.dataset.ds) await rest('stories?id=eq.' + t.dataset.ds, { method: 'DELETE' });
              const rid = t.dataset.rid || t.dataset.ig; if (rid) { await rest('reports?id=eq.' + rid, { method: 'DELETE' }); t.closest('.card').remove(); }
            } catch (er) { T.toast(er.message); }
          };
        } catch (e) { B.innerHTML = '<div class="card cm-empty">' + esc(e.message) + '</div>'; }
      })();
    }
  });

  // الجلسة المحفوظة: نحمّل الملف الشخصي بصمت عند الفتح
  if (sess && configured()) loadMe().catch(() => {});
  // فحص الرسائل الجديدة كل نصف دقيقة والتطبيق مفتوح، وعند الرجوع إليه
  setTimeout(checkUnread, 2500);
  setInterval(checkUnread, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUnread(); });

  // ---------- نشر ذكر أو دعاء من التطبيق ----------
  T.cmBtn = (key) => (configured() && joined()) ? '<button class="icon-btn" data-cm="' + key + '" aria-label="نشر في المجتمع">' + T.ICONS.users + '</button>' : '';
  T.postCommunity = (text, source) => {
    text = String(text || '').trim(); source = String(source || '').trim();
    if (!configured()) return T.toast('المجتمع قيد الإعداد');
    if (!joined() || !sess) { T.toast('انضم إلى المجتمع أولاً'); T.go('community'); return; }
    // «فضل الذكر» الطويل ليس مصدراً: نأخذ ما بين القوسين (رواه فلان)، وإلا فلا مصدر
    const mm = source.match(/\(([^()]{3,80})\)/);
    if (mm) source = mm[1].trim(); else if (source.length > 80) source = '';
    if (text.length > 500) return T.toast('النص أطول من حدّ المنشور (٥٠٠ حرف)، استخدم المشاركة بدلاً منه');
    composeSheet(() => T.go('community'), { text, source });
  };
})();
