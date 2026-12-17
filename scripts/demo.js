// Carga datos de ejemplo para probar el sitio. Uso: DATA_DIR=./demo-data node scripts/demo.js
// No usar sobre la base real. Contraseña de los estudiantes de ejemplo: demo1234
const bcrypt = require('bcryptjs');
const { db, iniciar } = require('../src/db');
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

// Respuestas de ejemplo para "Conocé la comisión".
const P = {
  ciudad: ['Resistencia', 'Resistencia', 'resistencia', 'Corrientes', 'Corrientes', 'Barranqueras', 'Fontana', 'Sáenz Peña', 'Villa Ángela', 'Formosa', 'Goya'],
  convivencia: ['Con mi familia', 'Con mi familia', 'Con mi familia', 'Solo/a', 'Con amigos o compañeros', 'Con mi pareja'],
  trabaja: ['No', 'No', 'A veces', 'Sí'], primera_vez: ['Sí', 'Sí', 'Sí', 'No, ya la cursé'], deportes: ['Sí, mucho', 'Más o menos', 'No mucho'],
  deporte: ['Fútbol', 'fútbol', 'Vóley', 'Básquet', 'Gimnasio', 'Running', 'Handball', 'eSports'],
  equipo: ['Boca', 'Boca Juniors', 'River', 'river plate', 'Racing', 'Sarmiento', 'Chaco For Ever', 'Independiente', 'San Lorenzo', 'Ninguno', 'no sigo fútbol'],
  lenguaje: ['Python', 'python', 'Java', 'JavaScript', 'C', 'C++', 'Rust', 'SQL', 'Kotlin'],
  generos: ['Acción', 'Aventura', 'Comedia', 'Drama', 'Terror', 'Suspenso', 'Ciencia ficción', 'Fantasía', 'Animación', 'Anime', 'Superhéroes'],
  serie: ['The Last of Us', 'the last of us', 'Stranger Things', 'Breaking Bad', 'Dune: parte dos', 'Intensamente 2', 'El Eternauta', 'El eternauta', 'One Piece', 'Mr. Robot', 'Arcane'],
  musica: ['Duki', 'Soda Stereo', 'Taylor Swift', 'Bizarrap', 'Tini', 'Arctic Monkeys', 'Los Piojos', 'duki', 'Charly García', 'Nicki Nicole'],
  libro: ['El principito', 'Harry Potter y la piedra filosofal', 'Cien años de soledad', 'El Eternauta', 'Rayuela', 'Hábitos atómicos', 'El código Da Vinci', 'Ficciones', 'El principito', '1984'],
  recomienda: ['El canal de Dot CSV', 'Hollow Knight', 'Minecraft', 'Podcast Lex Fridman', 'Stardew Valley', 'Ajedrez en Lichess', 'CS50 de Harvard'],
  por_que: ['Me gusta programar desde chico y quiero hacer videojuegos.', 'Porque la tecnología está en todo y quiero entender cómo funciona.', 'Mi hermano estudió Sistemas y me contagió.', 'Quiero tener trabajo remoto y viajar.', 'Me encanta resolver problemas con lógica.', 'Arreglaba las computadoras de toda mi familia.', 'Quiero trabajar en inteligencia artificial.'],
  ilusion: ['Hacer mi propia app.', 'Recibirme y ser la primera ingeniera de la familia.', 'Trabajar en una empresa grande.', 'Aprender a pensar como ingeniero.', 'Armar un emprendimiento con amigos.'],
  espera: ['Entender la lógica de verdad, no de memoria.', 'Que los grafos me sirvan para programar.', 'Aprobar el primer parcial.', 'Más ejercicios prácticos en clase.', 'Que no sea tan difícil como dicen.', 'Aprender a demostrar por inducción.'],
  tiempo_libre: ['Jugar a la play con amigos y salir a correr.', 'Leer, mirar series y dormir.', 'Programar proyectos personales y escuchar música.', 'Ir al gimnasio y jugar al fútbol.', 'Dibujar y mirar anime.', 'Salir con amigos y jugar al vóley.'],
};
function perfilAlAzar() {
  const d = {};
  const si = q => Math.random() < q;
  if (si(0.85)) d.edad = pick([18, 18, 19, 19, 19, 20, 20, 21, 22, 23, 25, 31]);
  for (const k of ['ciudad', 'convivencia', 'trabaja', 'primera_vez', 'deportes', 'deporte', 'equipo', 'lenguaje', 'serie', 'musica', 'libro', 'por_que', 'ilusion', 'espera', 'tiempo_libre']) if (si(0.8)) d[k] = pick(P[k]);
  if (si(0.4)) d.recomienda = pick(P.recomienda);
  if (si(0.85)) d.generos = [...new Set([pick(P.generos), pick(P.generos), pick(P.generos)])];
  return d;
}

const hash = bcrypt.hashSync('demo1234', 8);
let leg = 27800;
(async () => {
  await iniciar();
  for (const [ci, nombre] of ['1K1', '1K2', '1K3'].entries()) {
    (await db.run('INSERT OR IGNORE INTO comisiones (nombre, descripcion) VALUES (?, ?)', nombre, 'Comisión de ejemplo'));
    const cid = (await db.get('SELECT id FROM comisiones WHERE nombre = ?', nombre)).id;
    // Recorrido: cada comisión va por una unidad distinta.
    for (let u = 1; u <= 2 + ci; u++) (await db.run('INSERT OR IGNORE INTO unidad_comision (comision_id, unidad_id, terminada_at) VALUES (?,?,?)', cid, u, dia(40 - u * 9)));
    for (let i = 0; i < 12; i++) {
      leg++;
      const info = (await db.run('INSERT OR IGNORE INTO users (legajo, nombre, role, password_hash, must_change, comision_id, alias, avatar) VALUES (?,?,?,?,?,?,?,?)', String(leg), `${pick(APELLIDOS)}, ${pick(NOMBRES)}`, 'alumno', hash, i % 5 === 4 ? 1 : 0, cid, i === 2 ? 'El Tautólogo' : null, i % 5 === 4 ? null : avatarAlAzar()));
      if (!info.changes) continue;
      const uid = info.lastInsertRowid;
      for (let k = 0; k < rnd(1, 6); k++) (await db.run('INSERT INTO points (user_id, amount, category, reason, created_at) VALUES (?,?,?,?,?)', uid, pick([5, 10, 10, 20, 50]), pick(['participacion', 'participacion', 'bonus', 'desafio']), pick(['Resolvió en el pizarrón', 'Participó en clase', 'Ayudó a un compañero', 'Desafío 1 superado']), new Date(Date.now() - rnd(1, 30) * 86400e3).toISOString()));
      for (let k = 0; k < rnd(0, 25); k++) (await db.run("INSERT INTO points (user_id, amount, category, reason, created_at) VALUES (?,1,'juego',?,?)", uid, pick(['Tautología o no', 'Camino mínimo', 'Pintá el Venn']), new Date(Date.now() - rnd(0, 12) * 86400e3).toISOString()));
      if (i % 5 !== 4 && Math.random() < 0.85) (await db.run('INSERT OR IGNORE INTO perfiles (user_id, datos, mostrar_nombre) VALUES (?,?,?)', uid, JSON.stringify(perfilAlAzar()), Math.random() < 0.8 ? 1 : 0));
      if (i % 4 === 1) (await db.run('INSERT INTO reclamos (user_id, puntos, motivo, fecha_clase, docente_id) VALUES (?,?,?,?,(SELECT id FROM users WHERE legajo = ?))', uid, pick([2, 5, 5, 10]), pick(['Pasé al pizarrón con el ejercicio de Venn', 'Respondí la pregunta del circuito de llaves', 'Expliqué el recorrido en preorden', 'Encontré el error en la tabla de verdad']), dia(rnd(0, 6)), pick(['carolina', 'ana', 'majo', 'yanina'])));
      // Ánimo y asistencia de las últimas semanas.
      for (let d = 0; d < 28; d++) {
        if (Math.random() < 0.45) continue;
        (await db.run('INSERT OR IGNORE INTO animo (user_id, fecha, humor, clase) VALUES (?,?,?,?)', uid, dia(d), rnd(2, 5), new Date(dia(d)).getUTCDay() % 2 ? 1 : 0));
      }
    }
  }
  console.log('Datos de ejemplo cargados. Contraseña de los estudiantes de ejemplo: demo1234');
})().catch(e => { console.error(e); process.exit(1); });
