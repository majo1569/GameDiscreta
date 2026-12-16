// Base de datos SQLite: esquema, datos iniciales y configuración.
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'game-discreta.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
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
`);

// Migraciones simples para bases creadas con versiones anteriores.
const columnas = tabla => db.prepare(`PRAGMA table_info(${tabla})`).all().map(c => c.name);
if (!columnas('users').includes('avatar')) db.exec('ALTER TABLE users ADD COLUMN avatar TEXT');
if (!columnas('users').includes('accesorio')) db.exec('ALTER TABLE users ADD COLUMN accesorio TEXT');
if (!columnas('game_rounds').includes('datos')) db.exec('ALTER TABLE game_rounds ADD COLUMN datos TEXT');
if (!columnas('perfiles').includes('visibles')) db.exec("ALTER TABLE perfiles ADD COLUMN visibles TEXT NOT NULL DEFAULT '[]'");
if (!columnas('retro_items').includes('accionable')) db.exec('ALTER TABLE retro_items ADD COLUMN accionable INTEGER NOT NULL DEFAULT 0');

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
if (db.prepare('SELECT COUNT(*) n FROM unidades').get().n === 0) {
  const ins = db.prepare('INSERT INTO unidades (numero, nombre, nivel) VALUES (?,?,?)');
  db.transaction(() => UNIDADES.forEach(u => ins.run(...u)))();
}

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
const insSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) insSetting.run(k, v);

function getSettings() {
  const out = {};
  for (const r of db.prepare('SELECT key, value FROM settings').all()) if (r.key in DEFAULT_SETTINGS) out[r.key] = r.value;
  return out;
}
function getSetting(key) {
  const v = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return v ? v.value : DEFAULT_SETTINGS[key];
}
const getSettingInt = key => parseInt(getSetting(key), 10) || 0;
function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, String(value));
}

module.exports = { db, getSettings, getSetting, getSettingInt, setSetting, DEFAULT_SETTINGS, AJUSTES_NUMERICOS };
