// Carga datos de ejemplo para probar el sitio. Uso: DATA_DIR=./demo-data node scripts/demo.js
// No usar sobre la base real. Contraseña de los estudiantes de ejemplo: demo1234
const bcrypt = require('bcryptjs');
const { db } = require('../src/db');
const AEDAvatar = require('../public/vendor/aed-avatar.global.js');

const NOMBRES = ['Lucía', 'Tomás', 'Valentina', 'Joaquín', 'Martina', 'Benjamín', 'Camila', 'Santiago', 'Sofía', 'Mateo', 'Julieta', 'Lautaro', 'Agustina', 'Facundo', 'Milagros', 'Thiago', 'Abril', 'Nicolás'];
const APELLIDOS = ['Gómez', 'Fernández', 'Acosta', 'Benítez', 'Ruiz', 'Sosa', 'Romero', 'Ledesma', 'Ojeda', 'Maidana', 'Cáceres', 'Galeano', 'Vera', 'Duarte', 'Ayala', 'Quintana', 'Aquino', 'Ramírez'];
const pick = a => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const dia = d => new Date(Date.now() - 3 * 3600e3 - d * 86400e3).toISOString().slice(0, 10);

function avatarAlAzar() {
  const cfg = { tipo: pick(AEDAvatar.tiposPara('estudiante')).i };
  for (const k of Object.keys(AEDAvatar.AV_DEF)) if (k !== 'tipo') cfg[k] = Math.floor(Math.random() * AEDAvatar.AV[k].length);
  return AEDAvatar.avatarACodigo(AEDAvatar.normalizarAvatar(cfg, 'estudiante'));
}

const hash = bcrypt.hashSync('demo1234', 8);
let leg = 27800;
db.transaction(() => {
  ['1K1', '1K2', '1K3'].forEach((nombre, ci) => {
    db.prepare('INSERT OR IGNORE INTO comisiones (nombre, descripcion) VALUES (?, ?)').run(nombre, 'Comisión de ejemplo');
    const cid = db.prepare('SELECT id FROM comisiones WHERE nombre = ?').get(nombre).id;
    // Recorrido: cada comisión va por una unidad distinta.
    for (let u = 1; u <= 2 + ci; u++) db.prepare('INSERT OR IGNORE INTO unidad_comision (comision_id, unidad_id, terminada_at) VALUES (?,?,?)').run(cid, u, dia(40 - u * 9));
    for (let i = 0; i < 12; i++) {
      leg++;
      const info = db.prepare('INSERT OR IGNORE INTO users (legajo, nombre, role, password_hash, must_change, comision_id, alias, avatar) VALUES (?,?,?,?,?,?,?,?)')
        .run(String(leg), `${pick(APELLIDOS)}, ${pick(NOMBRES)}`, 'alumno', hash, i % 5 === 4 ? 1 : 0, cid, i === 2 ? 'El Tautólogo' : null, i % 5 === 4 ? null : avatarAlAzar());
      if (!info.changes) continue;
      const uid = info.lastInsertRowid;
      for (let k = 0; k < rnd(1, 6); k++) db.prepare('INSERT INTO points (user_id, amount, category, reason, created_at) VALUES (?,?,?,?,?)')
        .run(uid, pick([5, 10, 10, 20, 50]), pick(['participacion', 'participacion', 'bonus', 'desafio']), pick(['Resolvió en el pizarrón', 'Participó en clase', 'Ayudó a un compañero', 'Desafío 1 superado']), new Date(Date.now() - rnd(1, 30) * 86400e3).toISOString());
      for (let k = 0; k < rnd(0, 25); k++) db.prepare("INSERT INTO points (user_id, amount, category, reason, created_at) VALUES (?,1,'juego',?,?)").run(uid, pick(['Tautología o no', 'Camino mínimo', 'Pintá el Venn']), new Date(Date.now() - rnd(0, 12) * 86400e3).toISOString());
      // Ánimo y asistencia de las últimas semanas.
      for (let d = 0; d < 28; d++) {
        if (Math.random() < 0.45) continue;
        db.prepare('INSERT OR IGNORE INTO animo (user_id, fecha, humor, clase) VALUES (?,?,?,?)').run(uid, dia(d), rnd(2, 5), new Date(dia(d)).getUTCDay() % 2 ? 1 : 0);
      }
    }
  });
})();
console.log('Datos de ejemplo cargados. Contraseña de los estudiantes de ejemplo: demo1234');
