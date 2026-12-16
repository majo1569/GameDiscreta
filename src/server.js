// Game Discreta — servidor web.
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cookieSession = require('cookie-session');
const bcrypt = require('bcryptjs');

const { db, getSettings, getSetting, getSettingInt, setSetting, AJUSTES_NUMERICOS } = require('./db');
const G = require('./gamification');
const { JUEGOS, normalizar, validar, INTERACTIVOS } = require('./games');
const { inscriptosDesdeCSV, inscriptosDesdeFilas } = require('./csv');
const { filasXLSX } = require('./xlsx');
const { FORMATOS } = require('./retros');
const { ACCESORIOS, accesorioValido } = require('./accesorios');
const Perfil = require('./perfil');
// Kit de avatares de AED Studio (el mismo archivo que usa el navegador).
const AEDAvatar = require('../public/vendor/aed-avatar.global.js');

const PORT = parseInt(process.env.PORT || '3000', 10);
const TZ_OFFSET = parseInt(process.env.TZ_OFFSET_HOURS || '-3', 10); // Argentina: UTC−3
// Clave para firmar la cookie de sesión. Si no se define SESSION_SECRET, se genera una sola vez
// y se guarda en la base: así no hay que configurar nada y las sesiones sobreviven a los reinicios.
const SECRET = process.env.SESSION_SECRET || (() => {
  const guardada = db.prepare("SELECT value FROM settings WHERE key = 'session_secret'").get();
  if (guardada) return guardada.value;
  const nueva = crypto.randomBytes(32).toString('hex');
  db.prepare("INSERT INTO settings (key, value) VALUES ('session_secret', ?)").run(nueva);
  return nueva;
})();

/* ---------- Avatares ---------- */
const rolAvatar = u => (u.role === 'docente' ? 'profe' : 'estudiante');
// Siempre un código válido para el rol: un estudiante nunca queda con un avatar de profe.
const avatarDe = u => AEDAvatar.avatarACodigo(u.avatar
  ? AEDAvatar.codigoAAvatar(u.avatar, rolAvatar(u))
  : AEDAvatar.normalizarAvatar(rolAvatar(u) === 'profe' ? { tipo: AEDAvatar.AV.tipo.indexOf('Búho') } : {}, rolAvatar(u)));
// El accesorio solo se muestra si el rango actual lo tiene desbloqueado.
const accesorioDe = (u, puntos) => (u.role === 'docente' || !u.accesorio ? null : accesorioValido(u.accesorio, G.rangoPara(puntos ?? G.totalDe(u.id)).nivel));

/* ---------- Docentes de la cátedra ---------- */
// Se crean la primera vez con la contraseña inicial común; cada una la cambia al entrar.
const DOCENTES = [['yanina', 'Yanina'], ['ana', 'Ana'], ['carolina', 'Carolina'], ['placido', 'Plácido'], ['mirtha', 'Mirtha'], ['majo', 'Majo']];
(function crearDocentes() {
  const clave = process.env.CLAVE_INICIAL_DOCENTES || getSetting('clave_inicial');
  const creados = [];
  for (const [legajo, nombre] of DOCENTES) {
    if (db.prepare('SELECT 1 FROM users WHERE legajo = ? COLLATE NOCASE').get(legajo)) continue;
    db.prepare("INSERT INTO users (legajo, nombre, role, password_hash, must_change) VALUES (?,?,'docente',?,1)").run(legajo, nombre, bcrypt.hashSync(clave, 10));
    creados.push(legajo);
  }
  if (creados.length) {
    console.log('\n==============================================');
    console.log(` Usuarios docentes creados: ${creados.join(', ')}`);
    console.log(` Contraseña inicial: ${clave}`);
    console.log(' Cada docente la cambia en su primer ingreso.');
    console.log('==============================================\n');
  }
})();

/* ---------- App ---------- */
const app = express();
if (process.env.TRUST_PROXY) app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));
app.use(cookieSession({ name: 'gd_sesion', keys: [SECRET], httpOnly: true, sameSite: 'lax', secure: process.env.COOKIE_SECURE === '1', maxAge: 14 * 24 * 3600 * 1000 }));
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'same-origin');
  next();
});
app.use(express.static(path.join(__dirname, '..', 'public')));

const now = () => new Date().toISOString();
const hoySQL = `date(datetime('now', '${TZ_OFFSET} hours'))`;
const fechaLocalSQL = col => `date(datetime(${col}, '${TZ_OFFSET} hours'))`;
const mesLocalSQL = col => `strftime('%Y-%m', datetime(${col}, '${TZ_OFFSET} hours'))`;
const hoyLocal = () => new Date(Date.now() + TZ_OFFSET * 3600e3).toISOString().slice(0, 10);
const diaLocal = offsetDias => new Date(Date.now() + TZ_OFFSET * 3600e3 - offsetDias * 86400e3).toISOString().slice(0, 10);
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (status, msg) => { throw new HttpError(status, msg); };
const wrap = fn => (req, res, next) => { try { const r = fn(req, res, next); if (r && r.then) r.catch(next); } catch (e) { next(e); } };
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const esFecha = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));

function usuarioActual(req) {
  if (!req.session || !req.session.uid) return null;
  const u = db.prepare('SELECT * FROM users WHERE id = ? AND activo = 1').get(req.session.uid);
  if (!u || u.password_hash.slice(-12) !== req.session.pv) return null; // cambió la contraseña: sesión vieja
  return u;
}
function auth(role) {
  return (req, res, next) => {
    const u = usuarioActual(req);
    if (!u) return res.status(401).json({ error: 'Tenés que iniciar sesión.' });
    if (u.must_change) return res.status(403).json({ error: 'Antes de seguir, cambiá tu contraseña.', mustChange: true });
    if (role && u.role !== role) return res.status(403).json({ error: 'No tenés permiso para esta sección.' });
    req.user = u;
    next();
  };
}
const nombrePublico = u => (u.alias && u.alias.trim()) || u.nombre;
const publicUser = u => ({
  id: u.id, legajo: u.legajo, nombre: u.nombre, alias: u.alias, role: u.role, avatar: avatarDe(u), accesorio: accesorioDe(u),
  mustChange: !!u.must_change, comision_id: u.comision_id,
  comision: u.comision_id ? (db.prepare('SELECT nombre FROM comisiones WHERE id=?').get(u.comision_id) || {}).nombre : null,
});
const hashClave = c => bcrypt.hashSync(c, 8);

/* ---------- Autenticación ---------- */
const intentos = new Map();
app.post('/api/login', wrap((req, res) => {
  const legajo = String(req.body.legajo || '').trim();
  const password = String(req.body.password || '');
  const key = (req.ip || '') + '|' + legajo.toLowerCase();
  const it = intentos.get(key) || { n: 0, hasta: 0 };
  if (it.hasta > Date.now()) fail(429, 'Demasiados intentos fallidos. Esperá unos minutos y probá de nuevo.');
  const u = db.prepare('SELECT * FROM users WHERE legajo = ? COLLATE NOCASE AND activo = 1').get(legajo);
  if (!u || !bcrypt.compareSync(password, u.password_hash)) {
    it.n++; if (it.n >= 6) { it.hasta = Date.now() + 10 * 60 * 1000; it.n = 0; }
    intentos.set(key, it);
    fail(401, 'Usuario o contraseña incorrectos.');
  }
  intentos.delete(key);
  db.prepare('UPDATE users SET last_login = ? WHERE id = ?').run(now(), u.id);
  req.session.uid = u.id;
  req.session.pv = u.password_hash.slice(-12);
  res.json({ user: publicUser(u) });
}));
app.post('/api/logout', (req, res) => { req.session = null; res.json({ ok: true }); });
app.get('/api/me', wrap((req, res) => {
  const u = usuarioActual(req);
  if (!u) return res.status(401).json({ error: 'Sin sesión.' });
  res.json({ user: publicUser(u), reclamosPendientes: u.role === 'docente' ? reclamosPendientes() : undefined });
}));
app.post('/api/password', wrap((req, res) => {
  const u = usuarioActual(req);
  if (!u) fail(401, 'Tenés que iniciar sesión.');
  const { actual, nueva } = req.body;
  if (!bcrypt.compareSync(String(actual || ''), u.password_hash)) fail(400, 'La contraseña actual no es correcta.');
  const n = String(nueva || '');
  if (n.length < 8) fail(400, 'La nueva contraseña debe tener al menos 8 caracteres.');
  if (n.toLowerCase() === u.legajo.toLowerCase()) fail(400, 'La nueva contraseña no puede ser tu usuario o legajo.');
  if (n === actual || n === getSetting('clave_inicial')) fail(400, 'Elegí una contraseña distinta de la inicial.');
  const hash = bcrypt.hashSync(n, 10);
  db.prepare('UPDATE users SET password_hash = ?, must_change = 0 WHERE id = ?').run(hash, u.id);
  req.session.pv = hash.slice(-12);
  res.json({ user: publicUser({ ...u, must_change: 0 }) });
}));
app.patch('/api/me', auth(), wrap((req, res) => {
  let alias = req.body.alias == null ? null : String(req.body.alias).replace(/\s+/g, ' ').trim().slice(0, 24);
  if (alias === '') alias = null;
  if (alias && !/^[\p{L}\p{N} _.\-]+$/u.test(alias)) fail(400, 'El apodo solo puede tener letras, números, espacios, punto, guion y guion bajo.');
  db.prepare('UPDATE users SET alias = ? WHERE id = ?').run(alias, req.user.id);
  res.json({ user: publicUser({ ...req.user, alias }) });
}));
app.put('/api/me/avatar', auth(), wrap((req, res) => {
  const codigo = String(req.body.codigo || '');
  if (!/^a1:[0-9a-z]{1,64}$/.test(codigo)) fail(400, 'El avatar no tiene un formato válido.');
  // El rol sale de la sesión, nunca del pedido.
  const limpio = AEDAvatar.avatarACodigo(AEDAvatar.normalizarAvatar(AEDAvatar.codigoAAvatar(codigo, rolAvatar(req.user)), rolAvatar(req.user)));
  db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(limpio, req.user.id);
  res.json({ user: publicUser({ ...req.user, avatar: limpio }) });
}));
app.get('/api/me/accesorios', auth('alumno'), wrap((req, res) => {
  const nivel = G.rangoPara(G.totalDe(req.user.id)).nivel;
  res.json({ accesorios: ACCESORIOS.map(a => ({ ...a, desbloqueado: nivel >= a.rango, rangoNombre: G.RANGOS[a.rango - 1].nombre, puntos: G.RANGOS[a.rango - 1].min })), actual: accesorioDe(req.user) });
}));
app.put('/api/me/accesorio', auth('alumno'), wrap((req, res) => {
  const id = req.body.accesorio ? String(req.body.accesorio) : null;
  if (id && !accesorioValido(id, G.rangoPara(G.totalDe(req.user.id)).nivel)) fail(403, 'Ese accesorio todavía está bloqueado: subí de rango para usarlo.');
  db.prepare('UPDATE users SET accesorio = ? WHERE id = ?').run(id, req.user.id);
  res.json({ user: publicUser({ ...req.user, accesorio: id }) });
}));

/* ---------- Ánimo diario y asistencia ---------- */
function animoDe(userId, dias = 28) {
  return db.prepare('SELECT fecha, humor, clase FROM animo WHERE user_id = ? AND fecha >= ? ORDER BY fecha').all(userId, diaLocal(dias - 1));
}
app.get('/api/animo', auth('alumno'), wrap((req, res) => {
  const hoy = hoyLocal();
  const ultimos = animoDe(req.user.id);
  const tot = db.prepare('SELECT COUNT(humor) dias, COALESCE(SUM(clase),0) clases FROM animo WHERE user_id = ?').get(req.user.id);
  res.json({ hoy, registro: ultimos.find(a => a.fecha === hoy) || null, ultimos, totales: tot });
}));
app.put('/api/animo', auth('alumno'), wrap((req, res) => {
  const hoy = hoyLocal();
  const prev = db.prepare('SELECT * FROM animo WHERE user_id = ? AND fecha = ?').get(req.user.id, hoy) || { humor: null, clase: 0 };
  const humor = req.body.humor === undefined ? prev.humor : (req.body.humor === null ? null : parseInt(req.body.humor, 10));
  if (humor !== null && !(humor >= 1 && humor <= 5)) fail(400, 'El ánimo va de 1 a 5.');
  const clase = req.body.clase === undefined ? prev.clase : (req.body.clase ? 1 : 0);
  db.prepare(`INSERT INTO animo (user_id, fecha, humor, clase, updated_at) VALUES (?,?,?,?,?)
              ON CONFLICT(user_id, fecha) DO UPDATE SET humor = excluded.humor, clase = excluded.clase, updated_at = excluded.updated_at`).run(req.user.id, hoy, humor, clase, now());
  res.json({ ok: true, registro: { fecha: hoy, humor, clase } });
}));

/* ---------- Alumno: resumen ---------- */
function puntosJuegoHoy(userId) {
  return db.prepare(`SELECT COALESCE(SUM(amount),0) t FROM points WHERE user_id = ? AND category = 'juego' AND ${fechaLocalSQL('created_at')} = ${hoySQL}`).get(userId).t;
}
function juegosDelMes(userId) {
  const mes = G.mesLocal();
  const r = db.prepare(`SELECT COUNT(*) preguntas, COALESCE(SUM(correct),0) aciertos FROM game_rounds WHERE user_id = ? AND answered_at IS NOT NULL AND ${mesLocalSQL('answered_at')} = ?`).get(userId, mes);
  const p = db.prepare(`SELECT COALESCE(SUM(amount),0) t FROM points WHERE user_id = ? AND category = 'juego' AND ${mesLocalSQL('created_at')} = ?`).get(userId, mes).t;
  return { mes: G.nombreMes(mes), preguntas: r.preguntas, aciertos: r.aciertos, puntos: p, meta: getSettingInt('meta_mensual_juegos') };
}
const filaPublica = (r, yoId) => ({ id: r.id, posicion: r.posicion, puntos: r.puntos, nombre: nombrePublico(r), avatar: avatarDe({ ...r, role: 'alumno' }), accesorio: accesorioDe({ ...r, role: 'alumno' }, r.puntos), yo: r.id === yoId });

app.get('/api/alumno/resumen', auth('alumno'), wrap((req, res) => {
  const u = req.user;
  const xp = G.totalDe(u.id);
  const rk = u.comision_id ? G.ranking(u.comision_id) : [];
  const i = rk.findIndex(r => r.id === u.id);
  const rango = G.rangoPara(xp);
  const proximoAcc = ACCESORIOS.find(a => a.rango > rango.nivel);
  res.json({
    xp, rango, rangos: G.RANGOS,
    posicion: i >= 0 ? rk[i].posicion : null, totalComision: rk.length,
    podio: { top: rk.filter(r => r.posicion <= 3 && r.puntos > 0).slice(0, 3).map(r => filaPublica(r, u.id)), cerca: i >= 0 ? rk.slice(Math.max(0, i - 1), i + 2).map(r => filaPublica(r, u.id)) : [] },
    recorrido: G.recorrido(u.comision_id),
    insignias: G.insigniasDe(u, JUEGOS.length),
    historial: db.prepare('SELECT amount, category, reason, created_at FROM points WHERE user_id = ? ORDER BY created_at DESC LIMIT 10').all(u.id),
    categorias: G.CATEGORIAS,
    juegoHoy: { puntos: puntosJuegoHoy(u.id), tope: getSettingInt('tope_diario_juegos') },
    juegosMes: juegosDelMes(u.id),
    proximoAccesorio: proximoAcc ? { ...proximoAcc, puntos: G.RANGOS[proximoAcc.rango - 1].min } : null,
    retrosAbiertas: retrosPara(u).filter(r => r.estado === 'abierta' && !r.participe).length,
    reclamos: reclamosDe(u.id, 4),
    perfil: { respondidas: Perfil.respondidas(Perfil.leerPerfil(u.id).datos), total: Perfil.PREGUNTAS.length, meta: Perfil.PARA_INSIGNIA },
    actividades: db.prepare(`SELECT titulo, descripcion, tipo, fecha FROM actividades WHERE estado = 'planificada' AND fecha >= ?
                             AND (comision_id IS NULL OR comision_id = ?) ORDER BY fecha LIMIT 3`).all(hoyLocal(), u.comision_id || -1),
  });
}));

/* ---------- Ranking ---------- */
app.get('/api/ranking', auth(), wrap((req, res) => {
  const u = req.user;
  const comisionId = u.role === 'alumno' ? u.comision_id : (req.query.comision ? parseInt(req.query.comision, 10) : null);
  if (u.role === 'alumno' && !comisionId) return res.json({ comision: null, filas: [] });
  const filas = G.ranking(comisionId).map(r => ({
    id: r.id, posicion: r.posicion, puntos: r.puntos, rango: r.rango, avatar: avatarDe({ ...r, role: 'alumno' }), accesorio: accesorioDe({ ...r, role: 'alumno' }, r.puntos),
    nombre: u.role === 'docente' ? r.nombre : nombrePublico(r),
    alias: u.role === 'docente' ? r.alias : undefined,
    legajo: u.role === 'docente' ? r.legajo : undefined,
    comision: r.comision, yo: r.id === u.id,
  }));
  const com = comisionId ? db.prepare('SELECT id, nombre FROM comisiones WHERE id=?').get(comisionId) : null;
  res.json({ comision: com, filas });
}));
app.get('/api/copa', auth(), wrap((req, res) => res.json({ copa: G.copaComisiones(), miComision: req.user.comision_id })));

/* ---------- Juegos ---------- */
app.get('/api/juegos', auth(), wrap((req, res) => {
  const hoy = db.prepare(`SELECT game, COUNT(*) n, SUM(correct) ok FROM game_rounds
                          WHERE user_id = ? AND answered_at IS NOT NULL AND ${fechaLocalSQL('answered_at')} = ${hoySQL} GROUP BY game`).all(req.user.id);
  const m = Object.fromEntries(hoy.map(h => [h.game, h]));
  res.json({
    juegos: JUEGOS.map(j => ({ id: j.id, nombre: j.nombre, unidad: j.unidad, desc: j.desc, interactivo: !!j.interactivo, hoy: m[j.id] || { n: 0, ok: 0 } })),
    unidades: db.prepare('SELECT numero, nombre, nivel FROM unidades ORDER BY numero').all(),
    puntosHoy: puntosJuegoHoy(req.user.id), tope: getSettingInt('tope_diario_juegos'), porAcierto: getSettingInt('puntos_por_acierto'), racha: G.mejorRacha(req.user.id),
    mes: juegosDelMes(req.user.id),
    topMes: req.user.comision_id ? G.topJuegosMes(req.user.comision_id).map(r => ({ nombre: nombrePublico(r), puntos: r.puntos, avatar: avatarDe({ ...r, role: 'alumno' }), yo: r.id === req.user.id })) : [],
  });
}));
app.post('/api/juegos/:id/ronda', auth(), wrap((req, res) => {
  const j = JUEGOS.find(x => x.id === req.params.id);
  if (!j) fail(404, 'Ese juego no existe.');
  db.prepare('DELETE FROM game_rounds WHERE answered_at IS NULL AND created_at < ?').run(new Date(Date.now() - 3600e3).toISOString());
  const q = j.gen();
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO game_rounds (id, user_id, game, kind, answer, explicacion, datos) VALUES (?,?,?,?,?,?,?)')
    .run(id, req.user.id, j.id, q.kind, q.answer, q.explicacion || '', q.datos ? JSON.stringify(q.datos) : null);
  res.json({ ronda: id, prompt: q.prompt, formula: q.formula || null, kind: q.kind, options: q.options || null, visual: q.visual || null, mono: !!q.mono });
}));
app.post('/api/juegos/ronda/:rid', auth(), wrap((req, res) => {
  const r = db.prepare('SELECT * FROM game_rounds WHERE id = ? AND user_id = ?').get(req.params.rid, req.user.id);
  if (!r) fail(404, 'Esa pregunta ya no está disponible. Pedí una nueva.');
  if (r.answered_at) fail(409, 'Ya respondiste esta pregunta.');
  const ok = INTERACTIVOS.includes(r.kind)
    ? validar(r.kind, JSON.parse(r.datos || '{}'), req.body.respuesta)
    : normalizar(r.kind, req.body.respuesta) === normalizar(r.kind, r.answer);
  let ganados = 0;
  db.transaction(() => {
    db.prepare('UPDATE game_rounds SET answered_at = ?, correct = ? WHERE id = ?').run(now(), ok ? 1 : 0, r.id);
    // Solo los estudiantes suman puntos; los docentes pueden probar los juegos.
    if (ok && req.user.role === 'alumno') {
      ganados = Math.max(0, Math.min(getSettingInt('puntos_por_acierto'), getSettingInt('tope_diario_juegos') - puntosJuegoHoy(req.user.id)));
      if (ganados > 0) {
        const j = JUEGOS.find(x => x.id === r.game);
        db.prepare("INSERT INTO points (user_id, amount, category, reason) VALUES (?,?,?,?)").run(req.user.id, ganados, 'juego', j ? j.nombre : r.game);
      }
    }
  })();
  if (ganados && req.user.comision_id) G.ranking(req.user.comision_id); // registra podio / primer lugar
  res.json({ correcta: ok, respuesta: r.answer, explicacion: r.explicacion, ganados, puntosHoy: puntosJuegoHoy(req.user.id), tope: getSettingInt('tope_diario_juegos'), racha: G.mejorRacha(req.user.id), mes: juegosDelMes(req.user.id) });
}));

/* ---------- Retrospectivas ---------- */
const estadoRetro = r => { const t = now(); return t < r.opens_at ? 'proxima' : t <= r.closes_at ? 'abierta' : 'cerrada'; };
const autorHash = (retroId, userId) => crypto.createHmac('sha256', SECRET).update(`${retroId}:${userId}`).digest('hex').slice(0, 24);
const formatoDe = r => FORMATOS[r.formato] || FORMATOS.rapida;

function retrosPara(u) {
  const rows = db.prepare(`SELECT r.*, c.nombre AS comision FROM retros r LEFT JOIN comisiones c ON c.id = r.comision_id
                           WHERE r.comision_id IS NULL OR r.comision_id = ? ORDER BY r.opens_at DESC LIMIT 30`).all(u.comision_id || -1);
  return rows.map(r => {
    const h = autorHash(r.id, u.id);
    const mias = db.prepare('SELECT id, columna, texto, created_at FROM retro_items WHERE retro_id = ? AND (user_id = ? OR autor_hash = ?) ORDER BY id').all(r.id, u.id, h);
    const part = db.prepare('SELECT 1 FROM retro_participacion WHERE retro_id = ? AND user_id = ?').get(r.id, u.id);
    const estado = estadoRetro(r), f = formatoDe(r);
    const out = {
      id: r.id, titulo: r.titulo, formato: r.formato, formatoNombre: f.nombre, como: f.como, para: f.para, columnas: f.columnas,
      comision: r.comision || 'Todas las comisiones', opens_at: r.opens_at, closes_at: r.closes_at, anonima: !!r.anonima, estado, participe: !!part, mias,
    };
    if (estado === 'cerrada' && r.publicar) out.resultados = resultadosRetro(r, false);
    return out;
  });
}
function resultadosRetro(r, docente) {
  const items = db.prepare(`SELECT i.id, i.columna, i.texto, i.accionable, i.created_at, u.nombre, u.legajo FROM retro_items i
                            LEFT JOIN users u ON u.id = i.user_id WHERE i.retro_id = ? ORDER BY i.id`).all(r.id);
  const participantes = db.prepare('SELECT COUNT(*) n FROM retro_participacion WHERE retro_id = ?').get(r.id).n;
  const esperados = db.prepare(`SELECT COUNT(*) n FROM users WHERE role='alumno' AND activo=1 ${r.comision_id ? 'AND comision_id = ?' : ''}`).get(...(r.comision_id ? [r.comision_id] : [])).n;
  return {
    items: items.map(i => ({ id: i.id, columna: i.columna, texto: i.texto, accionable: !!i.accionable, created_at: i.created_at, autor: docente && !r.anonima ? `${i.nombre} (${i.legajo})` : null })),
    participantes, esperados,
  };
}
function retroAbiertaPara(req) {
  const r = db.prepare('SELECT * FROM retros WHERE id = ?').get(req.params.id);
  if (!r || (r.comision_id && r.comision_id !== req.user.comision_id)) fail(404, 'No encontramos esa retrospectiva.');
  if (estadoRetro(r) !== 'abierta') fail(409, 'Esta retrospectiva no está abierta.');
  return r;
}
// Acciones tomadas a partir de las retros (los estudiantes ven las que están en marcha o hechas).
function accionesPara(comisionId, todas) {
  return db.prepare(`SELECT a.id, a.texto, a.estado, a.created_at, a.updated_at, a.comision_id, a.item_id, c.nombre AS comision, i.texto AS origen, r.titulo AS retro
                     FROM acciones a LEFT JOIN comisiones c ON c.id = a.comision_id LEFT JOIN retro_items i ON i.id = a.item_id LEFT JOIN retros r ON r.id = i.retro_id
                     WHERE ${todas ? '1=1' : "a.estado != 'pendiente' AND (a.comision_id IS NULL OR a.comision_id = ?)"} ORDER BY a.updated_at DESC`).all(...(todas ? [] : [comisionId || -1]));
}

app.get('/api/retros', auth('alumno'), wrap((req, res) => res.json({ retros: retrosPara(req.user), acciones: accionesPara(req.user.comision_id, false), puntosRetro: getSettingInt('puntos_retro') })));
app.post('/api/retros/:id/items', auth('alumno'), wrap((req, res) => {
  const r = retroAbiertaPara(req);
  const cols = formatoDe(r).columnas.map(c => c[0]);
  const columna = String(req.body.columna || '');
  const texto = String(req.body.texto || '').replace(/\s+/g, ' ').trim().slice(0, 280);
  if (!cols.includes(columna)) fail(400, 'Elegí una columna válida.');
  if (texto.length < 2) fail(400, 'Escribí un comentario antes de enviarlo.');
  const h = autorHash(r.id, req.user.id);
  if (db.prepare('SELECT COUNT(*) n FROM retro_items WHERE retro_id = ? AND (user_id = ? OR autor_hash = ?)').get(r.id, req.user.id, h).n >= 15) fail(400, 'Llegaste al máximo de 15 comentarios en esta retro.');
  let primera = false;
  db.transaction(() => {
    db.prepare('INSERT INTO retro_items (retro_id, user_id, autor_hash, columna, texto) VALUES (?,?,?,?,?)').run(r.id, r.anonima ? null : req.user.id, r.anonima ? h : null, columna, texto);
    primera = db.prepare('INSERT OR IGNORE INTO retro_participacion (retro_id, user_id) VALUES (?,?)').run(r.id, req.user.id).changes > 0;
    const pts = getSettingInt('puntos_retro');
    if (primera && pts > 0) db.prepare("INSERT OR IGNORE INTO points (user_id, amount, category, reason, ref) VALUES (?,?,?,?,?)").run(req.user.id, pts, 'retro', r.titulo, 'retro:' + r.id);
  })();
  res.json({ ok: true, primera, puntos: primera ? getSettingInt('puntos_retro') : 0 });
}));
app.delete('/api/retros/:id/items/:itemId', auth('alumno'), wrap((req, res) => {
  const r = retroAbiertaPara(req);
  const info = db.prepare('DELETE FROM retro_items WHERE id = ? AND retro_id = ? AND (user_id = ? OR autor_hash = ?)').run(req.params.itemId, r.id, req.user.id, autorHash(r.id, req.user.id));
  if (!info.changes) fail(404, 'Ese comentario no es tuyo o ya no existe.');
  res.json({ ok: true });
}));

/* ============ DOCENTE ============ */

/* ---------- Reclamos de puntos de clase (estudiantes) ---------- */
const reclamosPendientes = () => db.prepare("SELECT COUNT(*) n FROM reclamos r JOIN users u ON u.id = r.user_id WHERE r.estado = 'pendiente' AND u.activo = 1").get().n;
const reclamosDe = (userId, limite = 15) => db.prepare(`SELECT r.id, r.puntos, r.motivo, r.fecha_clase, r.estado, r.puntos_aprobados, r.respuesta, r.created_at, r.resuelto_at,
    d.nombre docente, rp.nombre resuelto_por FROM reclamos r LEFT JOIN users d ON d.id = r.docente_id LEFT JOIN users rp ON rp.id = r.resuelto_por
    WHERE r.user_id = ? ORDER BY r.created_at DESC LIMIT ?`).all(userId, limite);
const docentesActivos = () => db.prepare("SELECT id, nombre FROM users WHERE role = 'docente' AND activo = 1 ORDER BY nombre COLLATE NOCASE").all();

app.get('/api/reclamos', auth('alumno'), wrap((req, res) => res.json({
  reclamos: reclamosDe(req.user.id), docentes: docentesActivos(), hoy: hoyLocal(), desde: diaLocal(30),
  tope: getSettingInt('tope_reclamo'), maxPendientes: getSettingInt('reclamos_pendientes_max'),
})));
app.post('/api/reclamos', auth('alumno'), wrap((req, res) => {
  const tope = getSettingInt('tope_reclamo');
  const puntos = parseInt(req.body.puntos, 10);
  const motivo = String(req.body.motivo || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  const fecha = String(req.body.fecha_clase || '');
  const docenteId = req.body.docente_id ? parseInt(req.body.docente_id, 10) : null;
  if (!tope) fail(403, 'La cátedra desactivó los reclamos de puntos por ahora.');
  if (!(puntos >= 1 && puntos <= tope)) fail(400, `Podés reclamar entre 1 y ${tope} puntos por aporte.`);
  if (motivo.length < 5) fail(400, 'Contá qué hiciste, para que la cátedra lo reconozca.');
  if (!esFecha(fecha) || fecha > hoyLocal()) fail(400, 'Elegí el día de la clase (no puede ser un día futuro).');
  if (fecha < diaLocal(30)) fail(400, 'Solo se pueden reclamar puntos de clases de los últimos 30 días.');
  if (docenteId && !db.prepare("SELECT 1 FROM users WHERE id = ? AND role = 'docente' AND activo = 1").get(docenteId)) fail(400, 'Elegí un docente de la lista.');
  const pendientes = db.prepare("SELECT COUNT(*) n FROM reclamos WHERE user_id = ? AND estado = 'pendiente'").get(req.user.id).n;
  const max = getSettingInt('reclamos_pendientes_max');
  if (pendientes >= max) fail(409, `Ya tenés ${plural(pendientes, 'reclamo pendiente', 'reclamos pendientes')}. Esperá a que la cátedra los revise.`);
  if (db.prepare("SELECT 1 FROM reclamos WHERE user_id = ? AND fecha_clase = ? AND motivo = ? AND estado != 'rechazado'").get(req.user.id, fecha, motivo)) fail(409, 'Ya reclamaste ese aporte.');
  const info = db.prepare('INSERT INTO reclamos (user_id, puntos, motivo, fecha_clase, docente_id) VALUES (?,?,?,?,?)').run(req.user.id, puntos, motivo, fecha, docenteId);
  res.json({ id: info.lastInsertRowid, reclamos: reclamosDe(req.user.id) });
}));
app.delete('/api/reclamos/:id', auth('alumno'), wrap((req, res) => {
  const r = db.prepare("DELETE FROM reclamos WHERE id = ? AND user_id = ? AND estado = 'pendiente'").run(req.params.id, req.user.id);
  if (!r.changes) fail(409, 'Ese reclamo ya fue revisado y no se puede cancelar.');
  res.json({ reclamos: reclamosDe(req.user.id) });
}));

/* ---------- Perfil y "Conocé la comisión" ---------- */
const personaPublica = r => ({ nombre: nombrePublico(r), avatar: avatarDe({ ...r, role: 'alumno' }), accesorio: r.accesorio || null });
app.get('/api/me/perfil', auth('alumno'), wrap((req, res) => {
  const p = Perfil.leerPerfil(req.user.id);
  res.json({ datos: p.datos, visibles: p.visibles, updated_at: p.updated_at, preguntas: Perfil.PREGUNTAS, meta: Perfil.PARA_INSIGNIA, minGrupo: Perfil.MIN_GRUPO });
}));
app.put('/api/me/perfil', auth('alumno'), wrap((req, res) => {
  let datos;
  try { datos = Perfil.validarPerfil(req.body.datos || {}); } catch (e) { fail(400, e.message); }
  const visibles = Perfil.limpiarVisibles(req.body.visibles);
  db.prepare(`INSERT INTO perfiles (user_id, datos, visibles, updated_at) VALUES (?,?,?,?)
              ON CONFLICT(user_id) DO UPDATE SET datos = excluded.datos, visibles = excluded.visibles, updated_at = excluded.updated_at`)
    .run(req.user.id, JSON.stringify(datos), JSON.stringify(visibles), now());
  res.json({ respondidas: Perfil.respondidas(datos), meta: Perfil.PARA_INSIGNIA });
}));
// Perfil de un compañero: avatar, rango, insignias y solo las respuestas que eligió mostrar.
app.get('/api/compas/:id', auth(), wrap((req, res) => {
  const u = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'alumno' AND activo = 1").get(req.params.id);
  const esDoc = req.user.role === 'docente';
  if (!u || (!esDoc && (!u.comision_id || u.comision_id !== req.user.comision_id))) fail(404, 'Solo podés ver perfiles de tu comisión.');
  const pts = G.totalDe(u.id);
  const p = Perfil.leerPerfil(u.id);
  res.json({
    id: u.id, nombre: esDoc ? u.nombre : nombrePublico(u), alias: esDoc ? u.alias : null, avatar: avatarDe(u), accesorio: accesorioDe(u, pts),
    rango: G.rangoPara(pts), yo: u.id === req.user.id,
    insignias: G.insigniasDe(u, JUEGOS.length).filter(i => i.ganada).map(i => ({ nombre: i.nombre, desc: i.desc, icono: i.icono, grupo: i.grupo })),
    respuestas: Perfil.respuestasDe(p, esDoc),
  });
}));
app.get('/api/conoce', auth(), wrap((req, res) => {
  const esDoc = req.user.role === 'docente';
  const comisionId = esDoc ? parseInt(req.query.comision, 10) : req.user.comision_id;
  if (!comisionId) fail(404, esDoc ? 'Elegí una comisión.' : 'Todavía no tenés comisión asignada.');
  const c = db.prepare('SELECT id, nombre FROM comisiones WHERE id = ?').get(comisionId);
  if (!c) fail(404, 'No encontramos esa comisión.');
  // Para el resto de la comisión, accesorio solo si está desbloqueado.
  const persona = r => ({ ...personaPublica(r), accesorio: accesorioDe({ ...r, role: 'alumno' }) });
  const compas = db.prepare("SELECT id, nombre, alias, avatar, accesorio FROM users WHERE comision_id = ? AND role = 'alumno' AND activo = 1 ORDER BY COALESCE(alias, nombre) COLLATE NOCASE").all(comisionId)
    .map(u => ({ id: u.id, ...persona(u), yo: u.id === req.user.id }));
  res.json({ comision: c, compas, ...Perfil.conoceComision(comisionId, persona, hoyLocal()), miPerfil: esDoc ? null : Perfil.respondidas(Perfil.leerPerfil(req.user.id).datos) });
}));

const D = express.Router();
D.use(auth('docente'));

function animoComision(comisionId, dias = 14) {
  return db.prepare(`SELECT a.fecha, ROUND(AVG(a.humor), 1) promedio, COUNT(a.humor) registros, SUM(a.clase) clase
                     FROM animo a JOIN users u ON u.id = a.user_id
                     WHERE u.comision_id = ? AND u.role = 'alumno' AND a.fecha >= ? GROUP BY a.fecha ORDER BY a.fecha`).all(comisionId, diaLocal(dias - 1));
}

D.get('/resumen', wrap((req, res) => {
  const hoy = hoyLocal(), mes = G.mesLocal();
  const comisiones = db.prepare(`SELECT c.id, c.nombre, c.descripcion,
      (SELECT COUNT(*) FROM users u WHERE u.comision_id = c.id AND u.role='alumno' AND u.activo=1) alumnos,
      (SELECT COUNT(*) FROM users u WHERE u.comision_id = c.id AND u.role='alumno' AND u.activo=1 AND u.must_change=0) activados,
      (SELECT COUNT(*) FROM unidad_comision uc WHERE uc.comision_id = c.id) unidades
    FROM comisiones c ORDER BY c.nombre`).all();
  for (const c of comisiones) {
    c.podio = G.ranking(c.id).slice(0, 3).map(r => ({ nombre: r.nombre, puntos: r.puntos, posicion: r.posicion, avatar: avatarDe({ ...r, role: 'alumno' }), accesorio: accesorioDe({ ...r, role: 'alumno' }, r.puntos) }));
    c.hoy = db.prepare(`SELECT ROUND(AVG(a.humor),1) promedio, COUNT(a.humor) registros, COALESCE(SUM(a.clase),0) clase FROM animo a JOIN users u ON u.id = a.user_id
                        WHERE u.comision_id = ? AND a.fecha = ?`).get(c.id, hoy);
    c.juegosMes = db.prepare(`SELECT COUNT(*) preguntas, COUNT(DISTINCT g.user_id) jugadores FROM game_rounds g JOIN users u ON u.id = g.user_id
                              WHERE u.comision_id = ? AND g.answered_at IS NOT NULL AND ${mesLocalSQL('g.answered_at')} = ?`).get(c.id, mes);
  }
  const retros = db.prepare('SELECT * FROM retros ORDER BY opens_at DESC LIMIT 20').all().map(r => ({ id: r.id, titulo: r.titulo, estado: estadoRetro(r), closes_at: r.closes_at })).filter(r => r.estado === 'abierta');
  const actividades = db.prepare(`SELECT a.id, a.titulo, a.fecha, a.tipo, c.nombre comision FROM actividades a LEFT JOIN comisiones c ON c.id = a.comision_id
                                  WHERE a.estado = 'planificada' ORDER BY a.fecha LIMIT 5`).all();
  const accionesPendientes = db.prepare("SELECT COUNT(*) n FROM acciones WHERE estado != 'hecha'").get().n;
  for (const c of comisiones) {
    c.reclamos = db.prepare("SELECT COUNT(*) n FROM reclamos r JOIN users u ON u.id = r.user_id WHERE r.estado = 'pendiente' AND u.comision_id = ? AND u.activo = 1").get(c.id).n;
    c.perfiles = db.prepare("SELECT COUNT(*) n FROM perfiles p JOIN users u ON u.id = p.user_id WHERE u.comision_id = ? AND u.activo = 1 AND p.datos != '{}'").get(c.id).n;
  }
  res.json({ reclamosPendientes: reclamosPendientes(), comisiones, retrosAbiertas: retros, actividades, accionesPendientes, copa: G.copaComisiones(), unidadesTotal: db.prepare('SELECT COUNT(*) n FROM unidades').get().n, mes: G.nombreMes(mes) });
}));

// Comisiones y estudiantes
D.get('/comisiones', wrap((req, res) => res.json({ comisiones: db.prepare(`SELECT c.*, (SELECT COUNT(*) FROM users u WHERE u.comision_id=c.id AND u.role='alumno' AND u.activo=1) alumnos FROM comisiones c ORDER BY nombre`).all() })));
D.post('/comisiones', wrap((req, res) => {
  const nombre = String(req.body.nombre || '').trim().slice(0, 60);
  if (!nombre) fail(400, 'Poné un nombre para la comisión.');
  if (db.prepare('SELECT 1 FROM comisiones WHERE nombre = ? COLLATE NOCASE').get(nombre)) fail(409, 'Ya existe una comisión con ese nombre.');
  const info = db.prepare('INSERT INTO comisiones (nombre, descripcion) VALUES (?,?)').run(nombre, String(req.body.descripcion || '').slice(0, 200));
  res.json({ id: info.lastInsertRowid });
}));
D.patch('/comisiones/:id', wrap((req, res) => {
  const nombre = String(req.body.nombre || '').trim().slice(0, 60);
  if (!nombre) fail(400, 'Poné un nombre para la comisión.');
  db.prepare('UPDATE comisiones SET nombre = ?, descripcion = ? WHERE id = ?').run(nombre, String(req.body.descripcion || '').slice(0, 200), req.params.id);
  res.json({ ok: true });
}));
D.delete('/comisiones/:id', wrap((req, res) => {
  const n = db.prepare("SELECT COUNT(*) n FROM users WHERE comision_id = ? AND role='alumno'").get(req.params.id).n;
  if (n) fail(409, `La comisión tiene ${n} estudiantes. Movelos o eliminalos antes de borrarla.`);
  db.prepare('DELETE FROM comisiones WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
}));
D.get('/comisiones/:id/alumnos', wrap((req, res) => {
  const mes = G.mesLocal();
  const rk = Object.fromEntries(G.ranking(parseInt(req.params.id, 10)).map(r => [r.id, r]));
  const alumnos = db.prepare(`SELECT id, legajo, nombre, alias, avatar, accesorio, must_change, last_login, activo,
      (SELECT humor FROM animo a WHERE a.user_id = users.id AND a.humor IS NOT NULL ORDER BY fecha DESC LIMIT 1) ultimo_humor,
      (SELECT COUNT(*) FROM animo a WHERE a.user_id = users.id AND a.clase = 1) clases,
      (SELECT COUNT(*) FROM game_rounds g WHERE g.user_id = users.id AND g.answered_at IS NOT NULL AND ${mesLocalSQL('g.answered_at')} = ?) preguntas_mes
    FROM users WHERE comision_id = ? AND role='alumno' ORDER BY nombre COLLATE NOCASE`).all(mes, req.params.id)
    .map(a => ({ ...a, avatar: avatarDe({ ...a, role: 'alumno' }), accesorio: accesorioDe({ ...a, role: 'alumno' }, rk[a.id] ? rk[a.id].puntos : 0), puntos: rk[a.id] ? rk[a.id].puntos : 0, posicion: rk[a.id] ? rk[a.id].posicion : null }));
  res.json({ alumnos });
}));
D.get('/comisiones/:id/animo', wrap((req, res) => res.json({ dias: animoComision(parseInt(req.params.id, 10), 14), hoy: hoyLocal() })));

// Listado de inscriptos: CSV (texto) o .xlsx (en base64), como lo descarga el sistema de la facultad.
function leerListado(body) {
  if (body.xlsx) {
    const buf = Buffer.from(String(body.xlsx), 'base64');
    if (buf.length > 5 * 1024 * 1024) fail(413, 'El archivo es demasiado grande (máximo 5 MB).');
    try { return inscriptosDesdeFilas(filasXLSX(buf)); } catch (e) { fail(400, e.message || 'No se pudo leer la planilla.'); }
  }
  return inscriptosDesdeCSV(body.csv);
}
function marcarRepetidos(filas, errores) {
  const vistos = new Set();
  return filas.filter(f => {
    const k = f.legajo.toLowerCase();
    if (vistos.has(k)) { errores.push(`Fila ${f.linea}: el legajo ${f.legajo} está repetido en el archivo.`); return false; }
    vistos.add(k); return true;
  });
}
D.post('/comisiones/:id/importar/vista-previa', wrap((req, res) => {
  const com = db.prepare('SELECT * FROM comisiones WHERE id = ?').get(req.params.id);
  if (!com) fail(404, 'No encontramos esa comisión.');
  const { filas: todas, errores, info } = leerListado(req.body);
  const filas = marcarRepetidos(todas, errores);
  const existe = db.prepare('SELECT u.role, u.comision_id, c.nombre comision FROM users u LEFT JOIN comisiones c ON c.id = u.comision_id WHERE u.legajo = ? COLLATE NOCASE');
  let nuevos = 0, yaEstan = 0, deOtra = 0;
  const muestra = filas.map(f => {
    const ex = existe.get(f.legajo);
    if (!ex) nuevos++; else if (ex.comision_id === com.id) yaEstan++; else deOtra++;
    return { ...f, estado: !ex ? 'nuevo' : ex.role === 'docente' ? 'docente' : ex.comision_id === com.id ? 'ya-esta' : 'otra', otra: ex && ex.comision_id !== com.id ? ex.comision : null };
  });
  res.json({ total: filas.length, nuevos, yaEstan, deOtra, filas: muestra, errores, info });
}));
D.post('/comisiones/:id/importar', wrap((req, res) => {
  const com = db.prepare('SELECT * FROM comisiones WHERE id = ?').get(req.params.id);
  if (!com) fail(404, 'No encontramos esa comisión.');
  const clave = getSetting('clave_inicial');
  const hash = hashClave(clave);
  const { filas: todas, errores } = leerListado(req.body);
  const filas = marcarRepetidos(todas, errores);
  const creados = [], actualizados = [];
  const insert = db.prepare("INSERT INTO users (legajo, nombre, role, password_hash, must_change, comision_id) VALUES (?,?,'alumno',?,1,?)");
  const upd = db.prepare('UPDATE users SET nombre = ?, comision_id = ?, activo = 1 WHERE id = ?');
  db.transaction(() => {
    for (const f of filas) {
      const ex = db.prepare('SELECT * FROM users WHERE legajo = ? COLLATE NOCASE').get(f.legajo);
      if (ex) {
        if (ex.role === 'docente') { errores.push(`Fila ${f.linea}: ${f.legajo} es un usuario docente; no se modificó.`); continue; }
        upd.run(f.nombre, com.id, ex.id);
        actualizados.push({ legajo: f.legajo, nombre: f.nombre });
      } else {
        insert.run(f.legajo, f.nombre, hash, com.id);
        creados.push({ legajo: f.legajo, nombre: f.nombre });
      }
    }
  })();
  res.json({ comision: com.nombre, clave, creados, actualizados, errores });
}));
D.post('/alumnos', wrap((req, res) => {
  const legajo = String(req.body.legajo || '').trim();
  const nombre = String(req.body.nombre || '').trim().slice(0, 120);
  if (!/^[A-Za-z0-9\-_.]{1,20}$/.test(legajo)) fail(400, 'Revisá el legajo: solo letras, números, guion o punto.');
  if (!nombre) fail(400, 'Falta el nombre.');
  if (db.prepare('SELECT 1 FROM users WHERE legajo = ? COLLATE NOCASE').get(legajo)) fail(409, 'Ya hay un usuario con ese legajo.');
  db.prepare("INSERT INTO users (legajo, nombre, role, password_hash, must_change, comision_id) VALUES (?,?,'alumno',?,1,?)").run(legajo, nombre, hashClave(getSetting('clave_inicial')), parseInt(req.body.comision_id, 10) || null);
  res.json({ legajo, nombre, clave: getSetting('clave_inicial') });
}));
D.get('/alumnos/:id', wrap((req, res) => {
  const u = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'alumno'").get(req.params.id);
  if (!u) fail(404, 'No encontramos ese estudiante.');
  const rk = u.comision_id ? G.ranking(u.comision_id) : [];
  const yo = rk.find(r => r.id === u.id);
  const pts = G.totalDe(u.id);
  res.json({
    alumno: { id: u.id, legajo: u.legajo, nombre: u.nombre, alias: u.alias, avatar: avatarDe(u), accesorio: accesorioDe(u, pts), comision_id: u.comision_id, must_change: !!u.must_change, last_login: u.last_login, activo: !!u.activo },
    puntos: pts, rango: G.rangoPara(pts).nombre, posicion: yo ? yo.posicion : null, totalComision: rk.length,
    historial: db.prepare('SELECT p.id, p.amount, p.category, p.reason, p.ref, p.created_at, d.nombre docente FROM points p LEFT JOIN users d ON d.id = p.created_by WHERE p.user_id = ? ORDER BY p.created_at DESC LIMIT 40').all(u.id),
    insignias: G.insigniasDe(u, JUEGOS.length).filter(i => i.ganada),
    animo: animoDe(u.id, 42),
    animoTotales: db.prepare('SELECT COUNT(humor) dias, COALESCE(SUM(clase),0) clases, ROUND(AVG(humor),1) promedio FROM animo WHERE user_id = ?').get(u.id),
    retros: db.prepare('SELECT COUNT(*) n FROM retro_participacion WHERE user_id = ?').get(u.id).n,
    juegos: db.prepare('SELECT COUNT(*) n, COALESCE(SUM(correct),0) ok FROM game_rounds WHERE user_id = ? AND answered_at IS NOT NULL').get(u.id),
    juegosMes: juegosDelMes(u.id),
    categorias: G.CATEGORIAS,
  });
}));
D.patch('/usuarios/:id', wrap((req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!u) fail(404, 'No encontramos ese usuario.');
  const nombre = req.body.nombre != null ? String(req.body.nombre).trim().slice(0, 120) || u.nombre : u.nombre;
  const comision = req.body.comision_id !== undefined ? (parseInt(req.body.comision_id, 10) || null) : u.comision_id;
  const activo = req.body.activo !== undefined ? (req.body.activo ? 1 : 0) : u.activo;
  if (u.id === req.user.id && !activo) fail(400, 'No podés desactivar tu propio usuario.');
  db.prepare('UPDATE users SET nombre = ?, comision_id = ?, activo = ? WHERE id = ?').run(nombre, comision, activo, u.id);
  res.json({ ok: true });
}));
// Blanquear: vuelve a la contraseña inicial común y pide cambiarla.
D.post('/usuarios/:id/blanquear', wrap((req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!u) fail(404, 'No encontramos ese usuario.');
  if (u.id === req.user.id) fail(400, 'Para tu propia contraseña usá tu perfil.');
  db.prepare('UPDATE users SET password_hash = ?, must_change = 1 WHERE id = ?').run(hashClave(getSetting('clave_inicial')), u.id);
  res.json({ legajo: u.legajo, nombre: u.nombre, clave: getSetting('clave_inicial') });
}));
// Asignar una contraseña puntual.
D.post('/usuarios/:id/clave', wrap((req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!u) fail(404, 'No encontramos ese usuario.');
  if (u.id === req.user.id) fail(400, 'Para tu propia contraseña usá tu perfil.');
  const clave = String(req.body.clave || '');
  if (clave.length < 6 || /\s/.test(clave)) fail(400, 'La contraseña tiene que tener al menos 6 caracteres y sin espacios.');
  db.prepare('UPDATE users SET password_hash = ?, must_change = ? WHERE id = ?').run(hashClave(clave), req.body.pedirCambio === false ? 0 : 1, u.id);
  res.json({ ok: true });
}));
D.delete('/usuarios/:id', wrap((req, res) => {
  if (parseInt(req.params.id, 10) === req.user.id) fail(400, 'No podés eliminar tu propio usuario.');
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
}));

// Docentes
D.get('/docentes', wrap((req, res) => res.json({ docentes: db.prepare("SELECT id, legajo, nombre, avatar, role, last_login, must_change, activo FROM users WHERE role='docente' ORDER BY nombre").all().map(d => ({ ...d, avatar: avatarDe(d), yo: d.id === req.user.id })) })));
D.post('/docentes', wrap((req, res) => {
  const legajo = String(req.body.legajo || '').trim().toLowerCase();
  const nombre = String(req.body.nombre || '').trim().slice(0, 120);
  if (!/^[a-z0-9\-_.@]{2,40}$/.test(legajo)) fail(400, 'El usuario solo puede tener letras, números, guion, punto o @.');
  if (!nombre) fail(400, 'Falta el nombre.');
  if (db.prepare('SELECT 1 FROM users WHERE legajo = ? COLLATE NOCASE').get(legajo)) fail(409, 'Ya existe ese usuario.');
  db.prepare("INSERT INTO users (legajo, nombre, role, password_hash, must_change) VALUES (?,?,'docente',?,1)").run(legajo, nombre, hashClave(getSetting('clave_inicial')));
  res.json({ legajo, nombre, clave: getSetting('clave_inicial') });
}));

// Puntos (siempre con motivo)
D.post('/puntos', wrap((req, res) => {
  const ids = (Array.isArray(req.body.user_ids) ? req.body.user_ids : []).map(Number).filter(Boolean);
  const amount = parseInt(req.body.amount, 10);
  const category = String(req.body.category || 'participacion');
  const reason = String(req.body.reason || '').trim().slice(0, 140);
  if (!ids.length) fail(400, 'Elegí al menos un estudiante.');
  if (!amount || Math.abs(amount) > 1000) fail(400, 'Los puntos tienen que ser un número entre −1000 y 1000, distinto de 0.');
  if (reason.length < 3) fail(400, 'Escribí el motivo: lo ven los estudiantes en su historial.');
  if (!G.CATEGORIAS_MANUALES.includes(category)) fail(400, 'Categoría no válida.');
  const ins = db.prepare('INSERT INTO points (user_id, amount, category, reason, created_by) VALUES (?,?,?,?,?)');
  db.transaction(() => ids.forEach(id => ins.run(id, amount, category, reason, req.user.id)))();
  const coms = new Set(db.prepare(`SELECT DISTINCT comision_id FROM users WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids).map(r => r.comision_id).filter(Boolean));
  coms.forEach(c => G.ranking(c));
  res.json({ ok: true, cantidad: ids.length });
}));
D.get('/puntos', wrap((req, res) => {
  const c = req.query.comision ? parseInt(req.query.comision, 10) : null;
  const rows = db.prepare(`SELECT p.id, p.amount, p.category, p.reason, p.created_at, p.ref, u.nombre, u.legajo, c.nombre AS comision, d.nombre AS docente
    FROM points p JOIN users u ON u.id = p.user_id LEFT JOIN comisiones c ON c.id = u.comision_id LEFT JOIN users d ON d.id = p.created_by
    WHERE p.category NOT IN ('juego','retro') ${c ? 'AND u.comision_id = ?' : ''} ORDER BY p.created_at DESC LIMIT 80`).all(...(c ? [c] : []));
  res.json({ movimientos: rows, categorias: G.CATEGORIAS, manuales: G.CATEGORIAS_MANUALES });
}));
D.delete('/puntos/:id', wrap((req, res) => {
  const p = db.prepare('SELECT * FROM points WHERE id = ?').get(req.params.id);
  if (!p) fail(404, 'No encontramos ese movimiento.');
  if (p.ref && p.ref.startsWith('actividad:')) fail(409, 'Estos puntos vienen de una actividad: quitá al estudiante de los asistentes en Actividades.');
  db.prepare('DELETE FROM points WHERE id = ?').run(p.id);
  if (p.ref && p.ref.startsWith('reclamo:'))
    db.prepare("UPDATE reclamos SET estado = 'rechazado', puntos_aprobados = NULL, respuesta = 'La cátedra quitó estos puntos.', resuelto_por = ?, resuelto_at = ? WHERE id = ?").run(req.user.id, now(), parseInt(p.ref.slice(8), 10));
  res.json({ ok: true });
}));

// Recorrido por unidades
D.get('/recorrido', wrap((req, res) => res.json({ unidades: G.recorrido(parseInt(req.query.comision, 10)) })));
D.post('/recorrido', wrap((req, res) => {
  const c = parseInt(req.body.comision_id, 10), u = parseInt(req.body.unidad_id, 10);
  if (!db.prepare('SELECT 1 FROM comisiones WHERE id = ?').get(c) || !db.prepare('SELECT 1 FROM unidades WHERE id = ?').get(u)) fail(404, 'Comisión o unidad inexistente.');
  if (req.body.terminada) {
    const fecha = esFecha(req.body.fecha) ? req.body.fecha : hoyLocal();
    db.prepare('INSERT INTO unidad_comision (comision_id, unidad_id, terminada_at) VALUES (?,?,?) ON CONFLICT(comision_id, unidad_id) DO UPDATE SET terminada_at = excluded.terminada_at').run(c, u, fecha);
  } else db.prepare('DELETE FROM unidad_comision WHERE comision_id = ? AND unidad_id = ?').run(c, u);
  res.json({ unidades: G.recorrido(c) });
}));

// Retros (docente)
D.get('/retros', wrap((req, res) => {
  const rows = db.prepare('SELECT r.*, c.nombre AS comision FROM retros r LEFT JOIN comisiones c ON c.id = r.comision_id ORDER BY r.opens_at DESC').all();
  res.json({
    formatos: FORMATOS,
    retros: rows.map(r => ({
      ...r, comision: r.comision || 'Todas las comisiones', estado: estadoRetro(r), formatoNombre: formatoDe(r).nombre,
      participantes: db.prepare('SELECT COUNT(*) n FROM retro_participacion WHERE retro_id = ?').get(r.id).n,
      comentarios: db.prepare('SELECT COUNT(*) n FROM retro_items WHERE retro_id = ?').get(r.id).n,
    })),
  });
}));
D.post('/retros', wrap((req, res) => {
  const b = req.body;
  const titulo = String(b.titulo || '').trim().slice(0, 100);
  if (!titulo) fail(400, 'Poné un título para la retro.');
  if (!FORMATOS[b.formato]) fail(400, 'Elegí un formato.');
  const opens = b.opens_at ? new Date(b.opens_at) : new Date();
  const minutos = parseInt(b.minutos, 10);
  const closes = b.closes_at ? new Date(b.closes_at) : new Date(opens.getTime() + (minutos > 0 ? minutos : 15) * 60000);
  if (isNaN(opens) || isNaN(closes) || closes <= opens) fail(400, 'Revisá las fechas: el cierre tiene que ser posterior a la apertura.');
  const info = db.prepare(`INSERT INTO retros (titulo, formato, comision_id, opens_at, closes_at, anonima, puntos, publicar, created_by) VALUES (?,?,?,?,?,?,?,?,?)`)
    .run(titulo, b.formato, parseInt(b.comision_id, 10) || null, opens.toISOString(), closes.toISOString(), b.anonima === false ? 0 : 1, getSettingInt('puntos_retro'), b.publicar ? 1 : 0, req.user.id);
  res.json({ id: info.lastInsertRowid });
}));
D.patch('/retros/:id', wrap((req, res) => {
  const r = db.prepare('SELECT * FROM retros WHERE id = ?').get(req.params.id);
  if (!r) fail(404, 'No encontramos esa retro.');
  const b = req.body;
  if (b.accion === 'cerrar') db.prepare('UPDATE retros SET closes_at = ? WHERE id = ?').run(now(), r.id);
  else if (b.accion === 'extender') {
    const base = Math.max(Date.now(), new Date(r.closes_at).getTime());
    db.prepare('UPDATE retros SET closes_at = ? WHERE id = ?').run(new Date(base + (parseInt(b.minutos, 10) || 5) * 60000).toISOString(), r.id);
  } else if (b.accion === 'abrir') {
    db.prepare('UPDATE retros SET opens_at = ?, closes_at = ? WHERE id = ?').run(now(), new Date(Date.now() + (parseInt(b.minutos, 10) || 15) * 60000).toISOString(), r.id);
  } else if (b.publicar !== undefined) db.prepare('UPDATE retros SET publicar = ? WHERE id = ?').run(b.publicar ? 1 : 0, r.id);
  res.json({ ok: true });
}));
D.delete('/retros/:id', wrap((req, res) => {
  db.transaction(() => {
    db.prepare('DELETE FROM points WHERE ref = ?').run('retro:' + req.params.id);
    db.prepare('DELETE FROM retros WHERE id = ?').run(req.params.id);
  })();
  res.json({ ok: true });
}));
D.get('/retros/:id', wrap((req, res) => {
  const r = db.prepare('SELECT r.*, c.nombre AS comision FROM retros r LEFT JOIN comisiones c ON c.id = r.comision_id WHERE r.id = ?').get(req.params.id);
  if (!r) fail(404, 'No encontramos esa retro.');
  const f = formatoDe(r);
  res.json({ retro: { ...r, comision: r.comision || 'Todas las comisiones', estado: estadoRetro(r), columnas: f.columnas, formatoNombre: f.nombre, como: f.como, para: f.para }, resultados: resultadosRetro(r, true) });
}));

// Repositorio de lo dicho en las retros
D.get('/repositorio', wrap((req, res) => {
  const c = req.query.comision ? parseInt(req.query.comision, 10) : null;
  const solo = req.query.accionables === '1';
  const rows = db.prepare(`SELECT i.id, i.columna, i.texto, i.accionable, i.created_at, r.id retro_id, r.titulo, r.formato, r.opens_at, c.nombre comision, r.comision_id,
      (SELECT COUNT(*) FROM acciones a WHERE a.item_id = i.id) acciones
    FROM retro_items i JOIN retros r ON r.id = i.retro_id LEFT JOIN comisiones c ON c.id = r.comision_id
    WHERE 1=1 ${c ? 'AND (r.comision_id = ? OR r.comision_id IS NULL)' : ''} ${solo ? 'AND i.accionable = 1' : ''}
    ORDER BY r.opens_at DESC, i.id`).all(...(c ? [c] : []));
  res.json({ items: rows.map(i => ({ ...i, accionable: !!i.accionable, columnaNombre: (Object.fromEntries((FORMATOS[i.formato] || FORMATOS.rapida).columnas))[i.columna] || i.columna, comision: i.comision || 'Todas' })) });
}));
D.patch('/retro-items/:id', wrap((req, res) => {
  db.prepare('UPDATE retro_items SET accionable = ? WHERE id = ?').run(req.body.accionable ? 1 : 0, req.params.id);
  res.json({ ok: true });
}));

// Acciones a partir de las retros
D.get('/acciones', wrap((req, res) => res.json({ acciones: accionesPara(null, true) })));
D.post('/acciones', wrap((req, res) => {
  const texto = String(req.body.texto || '').trim().slice(0, 300);
  if (texto.length < 3) fail(400, 'Describí la acción.');
  const itemId = parseInt(req.body.item_id, 10) || null;
  let comision = parseInt(req.body.comision_id, 10) || null;
  if (itemId) {
    const it = db.prepare('SELECT r.comision_id FROM retro_items i JOIN retros r ON r.id = i.retro_id WHERE i.id = ?').get(itemId);
    if (!it) fail(404, 'No encontramos ese comentario.');
    if (!req.body.comision_id) comision = it.comision_id;
    db.prepare('UPDATE retro_items SET accionable = 1 WHERE id = ?').run(itemId);
  }
  const estado = ['pendiente', 'en_marcha', 'hecha'].includes(req.body.estado) ? req.body.estado : 'pendiente';
  const info = db.prepare('INSERT INTO acciones (texto, comision_id, item_id, estado, created_by) VALUES (?,?,?,?,?)').run(texto, comision, itemId, estado, req.user.id);
  res.json({ id: info.lastInsertRowid });
}));
D.patch('/acciones/:id', wrap((req, res) => {
  const a = db.prepare('SELECT * FROM acciones WHERE id = ?').get(req.params.id);
  if (!a) fail(404, 'No encontramos esa acción.');
  const estado = ['pendiente', 'en_marcha', 'hecha'].includes(req.body.estado) ? req.body.estado : a.estado;
  const texto = req.body.texto ? String(req.body.texto).trim().slice(0, 300) : a.texto;
  db.prepare('UPDATE acciones SET estado = ?, texto = ?, updated_at = ? WHERE id = ?').run(estado, texto, now(), a.id);
  res.json({ ok: true });
}));
D.delete('/acciones/:id', wrap((req, res) => { db.prepare('DELETE FROM acciones WHERE id = ?').run(req.params.id); res.json({ ok: true }); }));

// Actividades de gamificación
const TIPOS_ACTIVIDAD = { juego: 'Juego en clase', desafio: 'Desafío', repaso: 'Repaso', campo: 'Trabajo de campo', otro: 'Otro' };
function leerActividad(b, previa = {}) {
  const titulo = String(b.titulo ?? previa.titulo ?? '').trim().slice(0, 100);
  if (!titulo) fail(400, 'Poné un título para la actividad.');
  const fecha = b.fecha ?? previa.fecha;
  if (!esFecha(fecha)) fail(400, 'Elegí la fecha de la actividad.');
  const insignia = b.insignia_nombre !== undefined ? (String(b.insignia_nombre || '').trim().slice(0, 40) || null) : (previa.insignia_nombre ?? null);
  return {
    titulo, fecha,
    descripcion: String(b.descripcion ?? previa.descripcion ?? '').slice(0, 600),
    tipo: TIPOS_ACTIVIDAD[b.tipo] ? b.tipo : (previa.tipo || 'juego'),
    comision_id: b.comision_id !== undefined ? (parseInt(b.comision_id, 10) || null) : (previa.comision_id ?? null),
    estado: ['planificada', 'realizada'].includes(b.estado) ? b.estado : (previa.estado || 'planificada'),
    insignia_nombre: insignia,
    insignia_icono: insignia ? String(b.insignia_icono ?? previa.insignia_icono ?? 'estrella').replace(/[^a-z0-9-]/g, '').slice(0, 20) : null,
    puntos: Math.max(0, Math.min(500, parseInt(b.puntos ?? previa.puntos ?? 0, 10) || 0)),
  };
}
D.get('/actividades', wrap((req, res) => {
  const rows = db.prepare(`SELECT a.*, c.nombre comision, u.nombre autor, (SELECT COUNT(*) FROM actividad_asistentes x WHERE x.actividad_id = a.id) asistentes
                           FROM actividades a LEFT JOIN comisiones c ON c.id = a.comision_id LEFT JOIN users u ON u.id = a.created_by ORDER BY a.fecha DESC, a.id DESC`).all();
  res.json({ actividades: rows, tipos: TIPOS_ACTIVIDAD, hoy: hoyLocal() });
}));
D.post('/actividades', wrap((req, res) => {
  const a = leerActividad(req.body);
  const info = db.prepare(`INSERT INTO actividades (titulo, descripcion, tipo, fecha, comision_id, estado, insignia_nombre, insignia_icono, puntos, created_by)
                           VALUES (@titulo, @descripcion, @tipo, @fecha, @comision_id, @estado, @insignia_nombre, @insignia_icono, @puntos, @created_by)`).run({ ...a, created_by: req.user.id });
  res.json({ id: info.lastInsertRowid });
}));
D.patch('/actividades/:id', wrap((req, res) => {
  const prev = db.prepare('SELECT * FROM actividades WHERE id = ?').get(req.params.id);
  if (!prev) fail(404, 'No encontramos esa actividad.');
  const a = leerActividad(req.body, prev);
  db.prepare(`UPDATE actividades SET titulo=@titulo, descripcion=@descripcion, tipo=@tipo, fecha=@fecha, comision_id=@comision_id, estado=@estado,
              insignia_nombre=@insignia_nombre, insignia_icono=@insignia_icono, puntos=@puntos WHERE id=@id`).run({ ...a, id: prev.id });
  res.json({ ok: true });
}));
D.delete('/actividades/:id', wrap((req, res) => {
  db.transaction(() => {
    db.prepare('DELETE FROM points WHERE ref = ?').run('actividad:' + req.params.id);
    db.prepare('DELETE FROM actividades WHERE id = ?').run(req.params.id);
  })();
  res.json({ ok: true });
}));
D.get('/actividades/:id', wrap((req, res) => {
  const a = db.prepare('SELECT a.*, c.nombre comision FROM actividades a LEFT JOIN comisiones c ON c.id = a.comision_id WHERE a.id = ?').get(req.params.id);
  if (!a) fail(404, 'No encontramos esa actividad.');
  const alumnos = db.prepare(`SELECT u.id, u.legajo, u.nombre, c.nombre comision,
      EXISTS(SELECT 1 FROM actividad_asistentes x WHERE x.actividad_id = ? AND x.user_id = u.id) asistio,
      EXISTS(SELECT 1 FROM animo an WHERE an.user_id = u.id AND an.fecha = ? AND an.clase = 1) marco_clase
    FROM users u LEFT JOIN comisiones c ON c.id = u.comision_id
    WHERE u.role = 'alumno' AND u.activo = 1 ${a.comision_id ? 'AND u.comision_id = ?' : ''} ORDER BY c.nombre, u.nombre COLLATE NOCASE`)
    .all(a.id, a.fecha, ...(a.comision_id ? [a.comision_id] : []));
  res.json({ actividad: a, alumnos });
}));
D.put('/actividades/:id/asistentes', wrap((req, res) => {
  const a = db.prepare('SELECT * FROM actividades WHERE id = ?').get(req.params.id);
  if (!a) fail(404, 'No encontramos esa actividad.');
  const ids = [...new Set((Array.isArray(req.body.user_ids) ? req.body.user_ids : []).map(Number).filter(Boolean))];
  const ref = 'actividad:' + a.id;
  db.transaction(() => {
    db.prepare('DELETE FROM actividad_asistentes WHERE actividad_id = ?').run(a.id);
    db.prepare('DELETE FROM points WHERE ref = ?').run(ref);
    for (const id of ids) {
      db.prepare("INSERT OR IGNORE INTO actividad_asistentes (actividad_id, user_id) SELECT ?, id FROM users WHERE id = ? AND role = 'alumno'").run(a.id, id);
      if (a.puntos > 0) db.prepare("INSERT OR IGNORE INTO points (user_id, amount, category, reason, ref, created_by) SELECT id, ?, 'actividad', ?, ?, ? FROM users WHERE id = ? AND role = 'alumno'").run(a.puntos, a.titulo, ref, req.user.id, id);
    }
    if (ids.length) db.prepare("UPDATE actividades SET estado = 'realizada' WHERE id = ?").run(a.id);
  })();
  const coms = new Set(db.prepare('SELECT DISTINCT u.comision_id c FROM actividad_asistentes x JOIN users u ON u.id = x.user_id WHERE x.actividad_id = ?').all(a.id).map(r => r.c).filter(Boolean));
  coms.forEach(c => G.ranking(c));
  res.json({ ok: true, asistentes: ids.length });
}));

// Reclamos de puntos de clase
D.get('/reclamos', wrap((req, res) => {
  const estado = ['pendiente', 'aprobado', 'rechazado'].includes(req.query.estado) ? req.query.estado : 'pendiente';
  const c = req.query.comision ? parseInt(req.query.comision, 10) : null;
  const mios = req.query.mios === '1';
  const filtros = ['r.estado = ?', 'u.activo = 1'], args = [estado];
  if (c) { filtros.push('u.comision_id = ?'); args.push(c); }
  if (mios) { filtros.push('r.docente_id = ?'); args.push(req.user.id); }
  const rows = db.prepare(`SELECT r.*, u.nombre, u.legajo, u.avatar, u.accesorio, u.comision_id, c.nombre comision, d.nombre docente, rp.nombre resuelto_nombre,
      (SELECT COALESCE(SUM(p.amount),0) FROM points p WHERE p.user_id = r.user_id AND p.category IN ('participacion','bonus')
         AND ${fechaLocalSQL('p.created_at')} = r.fecha_clase AND (p.ref IS NULL OR p.ref != 'reclamo:' || r.id)) ya_ese_dia
    FROM reclamos r JOIN users u ON u.id = r.user_id LEFT JOIN comisiones c ON c.id = u.comision_id
    LEFT JOIN users d ON d.id = r.docente_id LEFT JOIN users rp ON rp.id = r.resuelto_por
    WHERE ${filtros.join(' AND ')} ORDER BY ${estado === 'pendiente' ? 'r.created_at' : 'r.resuelto_at DESC'} LIMIT 300`).all(...args)
    .map(r => ({ id: r.id, user_id: r.user_id, nombre: r.nombre, legajo: r.legajo, avatar: avatarDe({ ...r, role: 'alumno' }), comision: r.comision, comision_id: r.comision_id,
      puntos: r.puntos, motivo: r.motivo, fecha_clase: r.fecha_clase, docente: r.docente, docente_id: r.docente_id, para_mi: r.docente_id === req.user.id,
      created_at: r.created_at, estado: r.estado, puntos_aprobados: r.puntos_aprobados, respuesta: r.respuesta, resuelto_por: r.resuelto_nombre, resuelto_at: r.resuelto_at, ya_ese_dia: r.ya_ese_dia }));
  const porComision = db.prepare(`SELECT u.comision_id id, COUNT(*) n FROM reclamos r JOIN users u ON u.id = r.user_id
                                  WHERE r.estado = 'pendiente' AND u.activo = 1 GROUP BY u.comision_id`).all();
  const paraMi = db.prepare("SELECT COUNT(*) n FROM reclamos r JOIN users u ON u.id = r.user_id WHERE r.estado = 'pendiente' AND u.activo = 1 AND r.docente_id = ?").get(req.user.id).n;
  res.json({ reclamos: rows, pendientes: reclamosPendientes(), porComision, paraMi, tope: getSettingInt('tope_reclamo') });
}));
D.post('/reclamos/resolver', wrap((req, res) => {
  const accion = req.body.accion;
  if (!['aprobar', 'rechazar'].includes(accion)) fail(400, 'Acción no válida.');
  const items = (Array.isArray(req.body.items) ? req.body.items : []).map(i => ({ id: parseInt(i.id, 10), puntos: i.puntos == null ? null : parseInt(i.puntos, 10) })).filter(i => i.id);
  if (!items.length) fail(400, 'Elegí al menos un reclamo.');
  const respuesta = String(req.body.respuesta || '').replace(/\s+/g, ' ').trim().slice(0, 160) || null;
  for (const i of items) if (accion === 'aprobar' && i.puntos != null && !(i.puntos >= 1 && i.puntos <= 1000)) fail(400, 'Los puntos a aprobar tienen que estar entre 1 y 1000.');
  const get = db.prepare("SELECT * FROM reclamos WHERE id = ? AND estado = 'pendiente'");
  const insP = db.prepare("INSERT OR IGNORE INTO points (user_id, amount, category, reason, ref, created_by) VALUES (?,?,'participacion',?,?,?)");
  const upd = db.prepare('UPDATE reclamos SET estado = ?, puntos_aprobados = ?, respuesta = ?, resuelto_por = ?, resuelto_at = ? WHERE id = ?');
  const coms = new Set();
  let hechos = 0;
  db.transaction(() => {
    for (const i of items) {
      const r = get.get(i.id);
      if (!r) continue; // ya lo resolvió otro docente
      const t = now();
      if (accion === 'aprobar') {
        const pts = i.puntos || r.puntos;
        insP.run(r.user_id, pts, `${r.motivo} (clase del ${r.fecha_clase.split('-').reverse().slice(0, 2).join('/')})`.slice(0, 140), 'reclamo:' + r.id, req.user.id);
        upd.run('aprobado', pts, respuesta, req.user.id, t, r.id);
      } else upd.run('rechazado', null, respuesta, req.user.id, t, r.id);
      const u = db.prepare('SELECT comision_id FROM users WHERE id = ?').get(r.user_id);
      if (u && u.comision_id) coms.add(u.comision_id);
      hechos++;
    }
  })();
  coms.forEach(c => G.ranking(c));
  res.json({ ok: true, cantidad: hechos, omitidos: items.length - hechos, pendientes: reclamosPendientes() });
}));

D.get('/alumnos/:id/perfil', wrap((req, res) => {
  const u = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'alumno'").get(req.params.id);
  if (!u) fail(404, 'No encontramos ese estudiante.');
  res.json({ respuestas: Perfil.respuestasDe(Perfil.leerPerfil(u.id), true) });
}));

// Ajustes
D.get('/ajustes', wrap((req, res) => res.json({ ajustes: getSettings() })));
D.put('/ajustes', wrap((req, res) => {
  for (const k of AJUSTES_NUMERICOS) {
    if (req.body[k] === undefined) continue;
    const v = parseInt(req.body[k], 10);
    if (!(v >= 0 && v <= 10000)) fail(400, `El valor de "${k}" tiene que ser un número entre 0 y 10000.`);
    setSetting(k, v);
  }
  if (req.body.clave_inicial !== undefined) {
    const c = String(req.body.clave_inicial);
    if (c.length < 6 || /\s/.test(c)) fail(400, 'La contraseña inicial tiene que tener al menos 6 caracteres y sin espacios.');
    setSetting('clave_inicial', c);
  }
  res.json({ ajustes: getSettings() });
}));

// Respaldo completo de la base (un archivo .db que se puede guardar en Drive).
D.get('/respaldo', wrap(async (req, res) => {
  const os = require('os'), fs = require('fs');
  const archivo = path.join(os.tmpdir(), `respaldo-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.db`);
  await db.backup(archivo);
  res.download(archivo, `game-discreta-${hoyLocal()}.db`, () => fs.unlink(archivo, () => {}));
}));

// Exportar
D.get('/export/ranking.csv', wrap((req, res) => {
  const c = req.query.comision ? parseInt(req.query.comision, 10) : null;
  const esc = s => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const csv = ['posicion;legajo;nombre;apodo;comision;puntos;rango']
    .concat(G.ranking(c).map(r => [r.posicion, r.legajo, r.nombre, r.alias, r.comision, r.puntos, r.rango].map(esc).join(';'))).join('\r\n');
  res.set('Content-Type', 'text/csv; charset=utf-8').set('Content-Disposition', 'attachment; filename="ranking.csv"').send('﻿' + csv);
}));

app.use('/api/docente', D);

/* ---------- Errores y SPA ---------- */
app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));
app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'El archivo es demasiado grande (máximo 2 MB).' });
  console.error(err);
  res.status(500).json({ error: 'Ocurrió un error en el servidor. Probá de nuevo.' });
});

if (require.main === module) app.listen(PORT, () => console.log(`Game Discreta escuchando en http://localhost:${PORT}`));
module.exports = app;
