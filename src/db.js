// Base de datos: SQLite local (un archivo) o Turso (SQLite en la nube, para Vercel u otro hosting sin disco).
// Toda la app usa la misma interfaz asíncrona: db.get, db.all, db.run, db.exec y db.tx.
const path = require('path');
const fs = require('fs');
const { AsyncLocalStorage } = require('async_hooks');

const REMOTA = process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL || '';
const EN_VERCEL = !!process.env.VERCEL;
let client = null;
if (REMOTA) {
  // Cliente sin partes nativas: funciona en Vercel y en cualquier hosting.
  const { createClient } = require('@libsql/client/web');
  client = createClient({ url: REMOTA, authToken: process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN || undefined, intMode: 'number' });
} else if (!EN_VERCEL) {
  const { createClient } = require('@libsql/client');
  const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  client = createClient({ url: 'file:' + path.join(DATA_DIR, 'game-discreta.db'), intMode: 'number' });
}
// En Vercel sin Turso no hay dónde guardar: el sitio avisa en lugar de perder datos.
class SinBase extends Error { constructor() { super('Falta conectar la base de datos: cargá TURSO_DATABASE_URL y TURSO_AUTH_TOKEN en Vercel y volvé a publicar.'); this.code = 'SIN_BASE'; } }

// Dentro de db.tx(...) las consultas van por la transacción abierta.
const enTx = new AsyncLocalStorage();
const conexion = () => enTx.getStore() || client;
const valor = v => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
// Acepta parámetros sueltos (?), un arreglo, o un objeto con nombres (@nombre).
const limpiarArgs = args => {
  if (args.length === 1 && args[0] && typeof args[0] === 'object' && !Array.isArray(args[0]) && !(args[0] instanceof Uint8Array)) {
    return Object.fromEntries(Object.entries(args[0]).map(([k, v]) => [k, valor(v)]));
  }
  return args.flat().map(valor);
};
const fila = r => (r ? { ...r } : undefined);
const db = {
  remota: !!REMOTA,
  async all(sql, ...args) { return (await conexion().execute({ sql, args: limpiarArgs(args) })).rows.map(fila); },
  async get(sql, ...args) { return fila((await conexion().execute({ sql, args: limpiarArgs(args) })).rows[0]); },
  async run(sql, ...args) {
    const r = await conexion().execute({ sql, args: limpiarArgs(args) });
    return { changes: r.rowsAffected, lastInsertRowid: r.lastInsertRowid == null ? null : Number(r.lastInsertRowid) };
  },
  async exec(sql) { return conexion().executeMultiple(sql); },
  // Varias escrituras en un solo viaje a la base, todas o ninguna: [[sql, ...args], ...].
  async lote(sentencias) {
    if (!sentencias.length) return [];
    if (enTx.getStore()) { const out = []; for (const [sql, ...a] of sentencias) out.push(await db.run(sql, ...a)); return out; }
    return client.batch(sentencias.map(([sql, ...a]) => ({ sql, args: limpiarArgs(a) })), 'write');
  },
  // Consulta que se usa varias veces: db.sentencia(sql).run(...), .get(...), .all(...).
  sentencia(sql) { return { get: (...a) => db.get(sql, ...a), all: (...a) => db.all(sql, ...a), run: (...a) => db.run(sql, ...a) }; },
  // Transacción: todo o nada. Si ya hay una abierta, se reutiliza.
  async tx(fn) {
    if (enTx.getStore()) return fn();
    const t = await client.transaction('write');
    try {
      const r = await enTx.run(t, fn);
      await t.commit();
      return r;
    } catch (e) {
      try { await t.rollback(); } catch { /* ya cerrada */ }
      throw e;
    } finally { t.close(); }
  },
};

const ESQUEMA = `
CREATE TABLE IF NOT EXISTS comisiones (
  id INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE,
  descripcion TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  legajo TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  alias TEXT,
  avatar TEXT,
  role TEXT NOT NULL CHECK (role IN ('docente','alumno')),
  password_hash TEXT NOT NULL,
  must_change INTEGER NOT NULL DEFAULT 1,
  comision_id INTEGER REFERENCES comisiones(id) ON DELETE SET NULL,
  activo INTEGER NOT NULL DEFAULT 1,
  last_login TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS points (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  category TEXT NOT NULL,
  reason TEXT DEFAULT '',
  ref TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_points_user ON points(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_points_ref ON points(user_id, ref) WHERE ref IS NOT NULL;

-- Unidades del programa: forman el recorrido (grafo dirigido) de cada comisión.
CREATE TABLE IF NOT EXISTS unidades (
  id INTEGER PRIMARY KEY,
  numero INTEGER NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  nivel INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS unidad_comision (
  comision_id INTEGER NOT NULL REFERENCES comisiones(id) ON DELETE CASCADE,
  unidad_id INTEGER NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  terminada_at TEXT NOT NULL,
  PRIMARY KEY (comision_id, unidad_id)
);

-- Registro diario de ánimo y asistencia de cada estudiante (fecha local AAAA-MM-DD).
CREATE TABLE IF NOT EXISTS animo (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  fecha TEXT NOT NULL,
  humor INTEGER,
  clase INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, fecha)
);

-- Insignias que se ganan una vez y quedan (podio, primer lugar).
CREATE TABLE IF NOT EXISTS insignias_ganadas (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  insignia TEXT NOT NULL,
  ganada_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, insignia)
);

CREATE TABLE IF NOT EXISTS retros (
  id INTEGER PRIMARY KEY,
  titulo TEXT NOT NULL,
  formato TEXT NOT NULL,
  comision_id INTEGER REFERENCES comisiones(id) ON DELETE CASCADE,
  opens_at TEXT NOT NULL,
  closes_at TEXT NOT NULL,
  anonima INTEGER NOT NULL DEFAULT 1,
  puntos INTEGER NOT NULL DEFAULT 0,
  publicar INTEGER NOT NULL DEFAULT 0,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS retro_items (
  id INTEGER PRIMARY KEY,
  retro_id INTEGER NOT NULL REFERENCES retros(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  autor_hash TEXT,
  columna TEXT NOT NULL,
  texto TEXT NOT NULL,
  accionable INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS retro_participacion (
  retro_id INTEGER NOT NULL REFERENCES retros(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  humor INTEGER,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (retro_id, user_id)
);

-- Acciones que la cátedra toma a partir de lo que se dijo en las retros.
CREATE TABLE IF NOT EXISTS acciones (
  id INTEGER PRIMARY KEY,
  texto TEXT NOT NULL,
  comision_id INTEGER REFERENCES comisiones(id) ON DELETE CASCADE,
  item_id INTEGER REFERENCES retro_items(id) ON DELETE SET NULL,
  estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','en_marcha','hecha')),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Actividades de gamificación (juegos en clase, desafíos, etc.), con insignia opcional para quienes estuvieron.
CREATE TABLE IF NOT EXISTS actividades (
  id INTEGER PRIMARY KEY,
  titulo TEXT NOT NULL,
  descripcion TEXT DEFAULT '',
  tipo TEXT NOT NULL DEFAULT 'juego',
  fecha TEXT NOT NULL,
  comision_id INTEGER REFERENCES comisiones(id) ON DELETE CASCADE,
  estado TEXT NOT NULL DEFAULT 'planificada' CHECK (estado IN ('planificada','realizada')),
  insignia_nombre TEXT,
  insignia_icono TEXT,
  puntos INTEGER NOT NULL DEFAULT 0,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS actividad_asistentes (
  actividad_id INTEGER NOT NULL REFERENCES actividades(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (actividad_id, user_id)
);

CREATE TABLE IF NOT EXISTS game_rounds (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'choice',
  answer TEXT NOT NULL,
  explicacion TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  answered_at TEXT,
  correct INTEGER
);
CREATE INDEX IF NOT EXISTS idx_rounds_user ON game_rounds(user_id, answered_at);

-- Reclamos de puntos de clase: el estudiante lo pide y un docente lo aprueba o rechaza.
CREATE TABLE IF NOT EXISTS reclamos (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  puntos INTEGER NOT NULL,
  motivo TEXT NOT NULL,
  fecha_clase TEXT NOT NULL,
  docente_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','aprobado','rechazado')),
  puntos_aprobados INTEGER,
  respuesta TEXT,
  resuelto_por INTEGER REFERENCES users(id) ON DELETE SET NULL,
  resuelto_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_reclamos_estado ON reclamos(estado, created_at);

-- Perfil "Conocé la comisión": respuestas opcionales (JSON).
CREATE TABLE IF NOT EXISTS perfiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  datos TEXT NOT NULL DEFAULT '{}',
  mostrar_nombre INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

// Unidades del Programa Analítico 2027.
const UNIDADES = [
  [1, 'Fundamentos de Lógica', 1],
  [2, 'Conjuntos', 1],
  [3, 'Estructuras Algebraicas', 2],
  [4, 'Grafos, Dígrafos y Árboles', 2],
  [5, 'Análisis Combinatorio', 3],
  [6, 'Inducción Matemática', 3],
  [7, 'Relaciones de Recurrencia', 3],
];

const DEFAULT_SETTINGS = {
  puntos_por_acierto: '1',
  tope_diario_juegos: '10',
  puntos_retro: '1',
  meta_mensual_juegos: '30',
  tope_reclamo: '10',
  reclamos_pendientes_max: '3',
  clave_inicial: process.env.CLAVE_INICIAL || 'discreta2027',
};
const AJUSTES_NUMERICOS = ['puntos_por_acierto', 'tope_diario_juegos', 'puntos_retro', 'meta_mensual_juegos', 'tope_reclamo', 'reclamos_pendientes_max'];

// Crea las tablas, aplica migraciones y carga valores iniciales. Se puede llamar varias veces.
let iniciada = null;
function iniciar() {
  if (!client) return Promise.reject(new SinBase());
  if (!iniciada) iniciada = (async () => {
    if (!REMOTA) await client.execute('PRAGMA journal_mode = WAL');
    try { await client.execute('PRAGMA foreign_keys = ON'); } catch { /* algunas bases remotas no lo permiten */ }
    await client.executeMultiple(ESQUEMA);
    const columnas = async tabla => (await db.all(`PRAGMA table_info(${tabla})`)).map(c => c.name);
    const migrar = [['users', 'avatar', 'TEXT'], ['users', 'accesorio', 'TEXT'], ['game_rounds', 'datos', 'TEXT'],
      ['perfiles', 'visibles', "TEXT NOT NULL DEFAULT '[]'"], ['retro_items', 'accionable', 'INTEGER NOT NULL DEFAULT 0']];
    for (const [t, c, tipo] of migrar) if (!(await columnas(t)).includes(c)) await db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${tipo}`);
    if ((await db.get('SELECT COUNT(*) n FROM unidades')).n === 0) {
      await client.batch(UNIDADES.map(u => ({ sql: 'INSERT OR IGNORE INTO unidades (numero, nombre, nivel) VALUES (?,?,?)', args: u })), 'write');
    }
    await client.batch(Object.entries(DEFAULT_SETTINGS).map(([k, v]) => ({ sql: 'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', args: [k, v] })), 'write');
    await cargarAjustes();
  })().catch(e => { iniciada = null; throw e; });
  return iniciada;
}

// Ajustes: se leen de la base al comienzo de cada pedido y se consultan sin esperar.
let ajustes = { ...DEFAULT_SETTINGS };
let otros = {};
async function cargarAjustes() {
  const filas = await db.all('SELECT key, value FROM settings');
  const a = { ...DEFAULT_SETTINGS }, o = {};
  for (const r of filas) (r.key in DEFAULT_SETTINGS ? a : o)[r.key] = r.value;
  ajustes = a; otros = o;
}
const getSettings = () => ({ ...ajustes });
const getSetting = key => (key in ajustes ? ajustes[key] : otros[key]);
const getSettingInt = key => parseInt(getSetting(key), 10) || 0;
async function setSetting(key, value) {
  await db.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, String(value));
  if (key in DEFAULT_SETTINGS) ajustes[key] = String(value); else otros[key] = String(value);
}

module.exports = { db, client, iniciar, cargarAjustes, getSettings, getSetting, getSettingInt, setSetting, DEFAULT_SETTINGS, AJUSTES_NUMERICOS };
