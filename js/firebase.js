/* Сервер Firebase: аккаунты по почте и паролю, общая база для игры онлайн.
   Включается, только если в js/config.js заполнены данные проекта и сайт открыт не внутри Claude. */
Ladya.fb = (function () {
  const cfg = window.LADYA_FIREBASE;
  if (!cfg || !cfg.apiKey || !cfg.projectId) return null;
  if (window.claude && window.claude.use) return null;
  const load = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); });
  let auth = null, fs = null, user = null, profile = null, unsubProfile = null, adm = false;
  const subs = [];
  const emit = () => subs.forEach(f => { try { f(); } catch (e) { } });
  const ready = (async () => {
    await load('js/vendor/firebase-app-compat.js');
    await Promise.all([load('js/vendor/firebase-auth-compat.js'), load('js/vendor/firebase-firestore-compat.js')]);
    firebase.initializeApp(cfg);
    auth = firebase.auth(); fs = firebase.firestore();
    try { auth.languageCode = 'ru'; } catch (e) { }
    let first = true;
    await new Promise(res => auth.onAuthStateChanged(u => {
      user = u;
      if (unsubProfile) { unsubProfile(); unsubProfile = null; }
      profile = null;
      if (u) unsubProfile = fs.doc('players/' + u.uid).onSnapshot(s => { profile = s.exists ? s.data() : null; emit(); }, () => emit());
      adm = false;
      if (u) {
        // служебная запись: почта и время последнего входа видны только самому игроку и администратору
        fs.doc('private/' + u.uid).set({ email: u.email || '', lastLogin: Date.now() }).catch(() => { });
        fs.doc('admins/' + u.uid).get().then(s => { adm = s.exists; emit(); }).catch(() => { adm = false; });
      }
      emit();
      if (first) { first = false; res(); }
    }));
  })().catch(e => { console.warn('Firebase не загрузился', e); return null; });

  // оболочка с тем же интерфейсом, что и общая база в Claude
  const snap = s => ({ id: s.id, exists: s.exists, data: () => s.data(), metadata: { fromCache: s.metadata.fromCache, hasPendingWrites: s.metadata.hasPendingWrites } });
  const qsnap = q => ({ docs: q.docs.map(snap), size: q.size, empty: q.empty, metadata: { fromCache: q.metadata.fromCache } });
  const ref = r => ({
    id: r.id, path: r.path,
    get: async () => snap(await r.get()),
    set: d => r.set(d), update: d => r.update(d), delete: () => r.delete(),
    acquire: async () => ({ acquired: true }),
    onSnapshot: (f, e) => r.onSnapshot(s => f(snap(s)), e),
    collection: c => col(r.collection(c))
  });
  const query = q => ({
    where: (a, o, v) => query(q.where(a, o, v)), orderBy: (a, d) => query(q.orderBy(a, d)), limit: n => query(q.limit(n)),
    get: async () => qsnap(await q.get()), onSnapshot: (f, e) => q.onSnapshot(s => f(qsnap(s)), e)
  });
  const col = c => Object.assign(query(c), { path: c.path, doc: id => ref(id ? c.doc(id) : c.doc()), add: async d => ref(await c.add(d)) });

  const session = async () => {
    await ready;
    if (!fs || !user) return null;
    const db = { doc: p => ref(fs.doc(p)), collection: p => col(fs.collection(p)) };
    const u = {
      id: async () => user && user.uid,
      can: async () => true,
      profiles: async ids => {
        const out = {};
        await Promise.all(ids.filter(Boolean).map(async id => { try { const s = await fs.doc('players/' + id).get(); out[id] = { name: (s.exists && s.data().nick) || 'Игрок' }; } catch (e) { out[id] = { name: 'Игрок' }; } }));
        return out;
      }
    };
    return { db, user: u, me: user.uid, canWrite: true };
  };

  const ERR = {
    'auth/email-already-in-use': 'На эту почту уже есть аккаунт. Войдите или восстановите пароль.',
    'auth/invalid-email': 'Почта написана с ошибкой.',
    'auth/weak-password': 'Пароль слишком простой: нужно хотя бы 6 символов.',
    'auth/invalid-credential': 'Неверная почта или пароль.',
    'auth/wrong-password': 'Неверная почта или пароль.',
    'auth/user-not-found': 'Аккаунта с такой почтой нет.',
    'auth/too-many-requests': 'Слишком много попыток. Подождите немного.',
    'auth/network-request-failed': 'Нет связи с сервером. Проверьте интернет.',
    'auth/unauthorized-domain': 'Этот адрес сайта не добавлен в Firebase (Authentication → Settings → Authorized domains).'
  };
  const nice = e => ERR[e && e.code] || ('Ошибка: ' + ((e && (e.code || e.message)) || 'неизвестная'));

  const register = async (email, pass, nick, color, settings) => {
    await ready; if (!auth) throw 'Сервер недоступен.';
    nick = String(nick || '').trim().replace(/\s+/g, ' ');
    if (nick.length < 2 || nick.length > 20) throw 'Ник должен быть от 2 до 20 символов.';
    try {
      const taken = await fs.collection('players').where('nick', '==', nick).limit(1).get();
      if (!taken.empty) throw { code: 'nick' };
    } catch (e) { if (e && e.code === 'nick') throw 'Этот ник уже занят. Выберите другой.'; }
    let cred;
    try { cred = await auth.createUserWithEmailAndPassword(email.trim(), pass); } catch (e) { throw nice(e); }
    await fs.doc('players/' + cred.user.uid).set({ nick, color, created: Date.now(), updated: Date.now(), stats: {}, settings: settings || {}, seen: [] });
  };
  const login = async (email, pass) => { await ready; if (!auth) throw 'Сервер недоступен.'; try { await auth.signInWithEmailAndPassword(email.trim(), pass); } catch (e) { throw nice(e); } };
  const reset = async email => { await ready; try { await auth.sendPasswordResetEmail(email.trim()); } catch (e) { throw nice(e); } };
  const logout = async () => { await ready; if (auth) await auth.signOut(); };
  // полное удаление аккаунта: партии, профиль, почта, затем сам вход
  const deleteAccount = async pass => {
    await ready; const u = auth && auth.currentUser; if (!u) throw 'Сначала войдите в аккаунт.';
    try { await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, pass)); } catch (e) { throw nice(e); }
    const id = u.uid, ms = fs.collection('matches');
    try {
      const [mine, joined] = await Promise.all([ms.where('a', '==', id).get(), ms.where('b', '==', id).get()]);
      await Promise.all(mine.docs.map(d => d.ref.delete()));
      // чужую партию удалить нельзя: убираем из неё свой ник и свои сообщения
      await Promise.all(joined.docs.map(d => { const m = d.data(), end = m.status === 'active' ? { status: 'cancel' } : {}; return d.ref.update(Object.assign({ bn: null, chat: (m.chat || []).filter(x => x.u !== id) }, end)); }));
      const pr = fs.doc('private/' + id);
      await pr.delete().catch(() => pr.set({ email: '', lastLogin: 0 }));     // пока на сервере старые правила, стираем почту из записи
      if (!(profile && profile.banned)) await fs.doc('players/' + id).delete();   // профиль нарушителя остаётся заблокированным
      await u.delete();
    } catch (e) { throw nice(e); }
  };
  const patch = async p => { if (!user) return; try { await fs.doc('players/' + user.uid).update(Object.assign({ updated: Date.now() }, p)); } catch (e) { throw nice(e); } };

  return {
    ready, session, register, login, reset, logout, patch, deleteAccount,
    user: () => user, profile: () => profile, isAdmin: () => adm, store: () => fs,
    on: f => subs.push(f)
  };
})();
