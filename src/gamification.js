// Rangos, insignias, ranking y recorrido.
const { db, getSettingInt } = require('./db');
const Perfil = require('./perfil');
const TZ = parseInt(process.env.TZ_OFFSET_HOURS || '-3', 10);
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const mesLocal = () => new Date(Date.now() + TZ * 3600e3).toISOString().slice(0, 7);
const nombreMes = ym => `${MESES[parseInt(ym.slice(5, 7), 10) - 1]} ${ym.slice(0, 4)}`;

// Rangos por puntos acumulados, con nombres de la materia.
const RANGOS = [
  { min: 0, nombre: 'Proposición simple', icono: 'prop' },
  { min: 100, nombre: 'Conectivo', icono: 'conectivo' },
  { min: 250, nombre: 'Tautología', icono: 'tautologia' },
  { min: 450, nombre: 'Diagrama de Venn', icono: 'venn' },
  { min: 700, nombre: 'Anillo', icono: 'tabla' },
  { min: 1000, nombre: 'Grafo conexo', icono: 'grafo' },
  { min: 1350, nombre: 'Árbol maximal', icono: 'arbol' },
  { min: 1750, nombre: 'Camino mínimo', icono: 'dijkstra' },
  { min: 2200, nombre: 'Paso inductivo', icono: 'domino' },
];

function rangoPara(xp) {
  let idx = 0;
  for (let i = 0; i < RANGOS.length; i++) if (xp >= RANGOS[i].min) idx = i;
  const actual = RANGOS[idx];
  const siguiente = RANGOS[idx + 1] || null;
  const progreso = siguiente ? (xp - actual.min) / (siguiente.min - actual.min) : 1;
  return { ...actual, nivel: idx + 1, siguiente, progreso: Math.max(0, Math.min(1, progreso)) };
}

const CATEGORIAS = {
  participacion: 'Participación en clase',
  desafio: 'Desafío superado',
  actividad: 'Actividad en clase',
  juego: 'Juegos',
  campo: 'Trabajo de campo',
  bonus: 'Bonus',
  ajuste: 'Ajuste',
  retro: 'Retrospectiva',
};
// Las que la cátedra puede elegir al dar puntos a mano.
const CATEGORIAS_MANUALES = ['participacion', 'desafio', 'campo', 'bonus', 'ajuste'];

async function totalDe(userId) {
  return (await db.get('SELECT COALESCE(SUM(amount),0) t FROM points WHERE user_id = ?', userId)).t;
}


// Ranking de una comisión (o de todas). Registra de paso quién llegó al podio o al primer lugar.
async function ranking(comisionId) {
  const where = comisionId ? 'AND u.comision_id = ?' : '';
  const args = comisionId ? [comisionId] : [];
  const rows = (await db.all(`
    SELECT u.id, u.legajo, u.nombre, u.alias, u.avatar, u.accesorio, u.comision_id, c.nombre AS comision,
           COALESCE(SUM(p.amount),0) AS puntos
    FROM users u
    LEFT JOIN points p ON p.user_id = u.id
    LEFT JOIN comisiones c ON c.id = u.comision_id
    WHERE u.role = 'alumno' AND u.activo = 1 ${where}
    GROUP BY u.id
    ORDER BY puntos DESC, u.nombre COLLATE NOCASE ASC
  `, ...args));
  let pos = 0, prev = null;
  rows.forEach((r, i) => {
    if (prev === null || r.puntos !== prev) { pos = i + 1; prev = r.puntos; }
    r.posicion = pos;
    r.rango = rangoPara(r.puntos).nombre;
  });
  if (comisionId) {
    const valores = [];
    for (const r of rows) {
      if (r.puntos <= 0 || r.posicion > 3) break;
      valores.push([r.id, 'podio']);
      if (r.posicion === 1) valores.push([r.id, 'primer-lugar']);
    }
    if (valores.length) await db.run(`INSERT OR IGNORE INTO insignias_ganadas (user_id, insignia) VALUES ${valores.map(() => '(?, ?)').join(', ')}`, ...valores.flat());
  }
  return rows;
}

// "Copa de comisiones": promedio de puntos por estudiante.
async function copaComisiones() {
  return (await db.all(`
    SELECT c.id, c.nombre,
           COUNT(DISTINCT u.id) AS alumnos,
           COALESCE((SELECT SUM(p.amount) FROM points p JOIN users u2 ON u2.id = p.user_id
                     WHERE u2.comision_id = c.id AND u2.role='alumno' AND u2.activo=1),0) AS total
    FROM comisiones c
    LEFT JOIN users u ON u.comision_id = c.id AND u.role='alumno' AND u.activo=1
    GROUP BY c.id
  `)).map(c => ({ ...c, promedio: c.alumnos ? Math.round((c.total / c.alumnos) * 10) / 10 : 0 }))
    .sort((a, b) => b.promedio - a.promedio || b.total - a.total);
}

// Recorrido de una comisión: unidades del programa y cuáles terminó.
async function recorrido(comisionId) {
  return (await db.all(`SELECT u.id, u.numero, u.nombre, u.nivel, uc.terminada_at
                     FROM unidades u LEFT JOIN unidad_comision uc ON uc.unidad_id = u.id AND uc.comision_id = ?
                     ORDER BY u.numero`, comisionId || -1));
}

// Insignias del sistema. Cada una tiene un dibujo propio que arma el sitio.
const INSIGNIAS = [
  { id: 'nivel-1', grupo: 'Recorrido', nombre: 'Nivel I', desc: 'Tu comisión terminó Lógica y Conjuntos.', icono: 'nivel1' },
  { id: 'nivel-2', grupo: 'Recorrido', nombre: 'Nivel II', desc: 'Tu comisión terminó Estructuras Algebraicas y Grafos.', icono: 'nivel2' },
  { id: 'nivel-3', grupo: 'Recorrido', nombre: 'Nivel III', desc: 'Tu comisión terminó Combinatoria, Inducción y Recurrencia.', icono: 'nivel3' },
  { id: 'primer-punto-clase', grupo: 'En clase', nombre: 'Primera mano levantada', desc: 'Sumaste tu primer punto por participar en clase.', icono: 'masuno' },
  { id: 'presente-5', grupo: 'En clase', nombre: 'Presente', desc: 'Marcaste que fuiste a clase 5 veces.', icono: 'presente' },
  { id: 'bitacora', grupo: 'En clase', nombre: 'Bitácora', desc: 'Registraste cómo te sentías en 7 días distintos.', icono: 'bitacora' },
  { id: 'reclamo-ok', grupo: 'En clase', nombre: 'Lo dije en clase', desc: 'La cátedra aprobó un reclamo tuyo de puntos de clase.', icono: 'reclamo' },
  { id: 'podio', grupo: 'Ranking', nombre: 'Llegué al podio', desc: 'Estuviste alguna vez entre los 3 primeros de tu comisión.', icono: 'podio' },
  { id: 'primer-lugar', grupo: 'Ranking', nombre: 'Primer lugar', desc: 'Estuviste alguna vez en el primer lugar de tu comisión.', icono: 'primero' },
  { id: 'aporte-retro', grupo: 'Retrospectivas', nombre: 'Primer aporte', desc: 'Escribiste tu primer comentario en una retrospectiva.', icono: 'aporte' },
  { id: 'retro-3', grupo: 'Retrospectivas', nombre: 'Circuito de retros', desc: 'Participaste de 3 retrospectivas.', icono: 'ciclo3' },
  { id: 'perfil-completo', grupo: 'Comunidad', nombre: 'Perfil completo', desc: `Respondiste al menos ${Perfil.PARA_INSIGNIA} preguntas de tu perfil para "Conocé la comisión".`, icono: 'perfil', meta: Perfil.PARA_INSIGNIA },
  { id: 'preguntas-50', grupo: 'Juegos', nombre: 'Medio centenar', desc: 'Respondiste 50 preguntas en los juegos.', icono: 'cincuenta', meta: 50 },
  { id: 'preguntas-200', grupo: 'Juegos', nombre: 'Doscientas', desc: 'Respondiste 200 preguntas en los juegos.', icono: 'doscientas', meta: 200 },
  { id: 'dias-3', grupo: 'Juegos', nombre: 'Tres días seguidos', desc: 'Jugaste 3 días seguidos.', icono: 'cadena3' },
  { id: 'dias-7', grupo: 'Juegos', nombre: 'Semana completa', desc: 'Jugaste 7 días seguidos.', icono: 'cadena7' },
  { id: 'lampara', grupo: 'Juegos', nombre: 'Lámpara encendida', desc: 'Resolviste "Encendé la lámpara".', icono: 'lampara' },
  { id: 'pintor', grupo: 'Juegos', nombre: 'Pintor de Venn', desc: 'Resolviste "Pintá el Venn".', icono: 'pincel' },
  { id: 'dijkstra-juego', grupo: 'Juegos', nombre: 'Ruta más corta', desc: 'Resolviste "Camino mínimo".', icono: 'dijkstra' },
  { id: 'primer-acierto', grupo: 'Juegos', nombre: 'Fila verdadera', desc: 'Respondiste bien tu primera pregunta en un juego.', icono: 'fila' },
  { id: 'racha-5', grupo: 'Juegos', nombre: 'Camino de 5', desc: 'Cinco respuestas correctas seguidas.', icono: 'camino5' },
  { id: 'racha-15', grupo: 'Juegos', nombre: 'Camino hamiltoniano', desc: 'Quince respuestas correctas seguidas.', icono: 'hamilton' },
  { id: 'constancia', grupo: 'Juegos', nombre: 'Grafo completo', desc: 'Jugaste en 5 días distintos.', icono: 'k5' },
  { id: 'todos-juegos', grupo: 'Juegos', nombre: 'Recorrido euleriano', desc: 'Probaste todos los juegos.', icono: 'euler' },
];

async function insigniasDe(user, totalJuegos) {
  const ganadas = new Map(); // id → fecha si se conoce
  const marcar = (id, fecha) => { if (!ganadas.has(id)) ganadas.set(id, fecha || null); };

  // Persistentes (podio y primer lugar): se registran al calcular el ranking.
  if (user.comision_id) await ranking(user.comision_id);
  for (const r of (await db.all('SELECT insignia, ganada_at FROM insignias_ganadas WHERE user_id = ?', user.id))) marcar(r.insignia, r.ganada_at);

  const rounds = (await db.all(`SELECT game, correct, answered_at FROM game_rounds
                             WHERE user_id = ? AND answered_at IS NOT NULL ORDER BY answered_at`, user.id));
  const primer = rounds.find(r => r.correct); if (primer) marcar('primer-acierto', primer.answered_at);
  let racha = 0, mejor = 0;
  for (const r of rounds) { racha = r.correct ? racha + 1 : 0; mejor = Math.max(mejor, racha); }
  if (mejor >= 5) marcar('racha-5');
  if (mejor >= 15) marcar('racha-15');
  if (new Set(rounds.map(r => r.answered_at.slice(0, 10))).size >= 5) marcar('constancia');
  if (totalJuegos && new Set(rounds.map(r => r.game)).size >= totalJuegos) marcar('todos-juegos');
  const progreso = {};
  progreso['preguntas-50'] = Math.min(50, rounds.length); progreso['preguntas-200'] = Math.min(200, rounds.length);
  if (rounds.length >= 50) marcar('preguntas-50');
  if (rounds.length >= 200) marcar('preguntas-200');
  for (const [g, id] of [['lampara', 'lampara'], ['pintar', 'pintor'], ['camino', 'dijkstra-juego']]) {
    const x = rounds.find(r => r.game === g && r.correct); if (x) marcar(id, x.answered_at);
  }
  // Días seguidos jugando (fecha local).
  const dias = [...new Set(rounds.map(r => new Date(new Date(r.answered_at).getTime() + TZ * 3600e3).toISOString().slice(0, 10)))].sort();
  let seguidos = 1, mejorSeguidos = dias.length ? 1 : 0;
  for (let i = 1; i < dias.length; i++) {
    seguidos = (new Date(dias[i]) - new Date(dias[i - 1])) === 86400e3 ? seguidos + 1 : 1;
    mejorSeguidos = Math.max(mejorSeguidos, seguidos);
  }
  if (mejorSeguidos >= 3) marcar('dias-3');
  if (mejorSeguidos >= 7) marcar('dias-7');

  const pc = (await db.get("SELECT MIN(created_at) f FROM points WHERE user_id = ? AND category = 'participacion' AND amount > 0", user.id));
  if (pc.f) marcar('primer-punto-clase', pc.f);
  const an = (await db.get('SELECT COUNT(*) dias, SUM(clase) clases FROM animo WHERE user_id = ? AND humor IS NOT NULL', user.id));
  const clases = (await db.get('SELECT COUNT(*) n FROM animo WHERE user_id = ? AND clase = 1', user.id)).n;
  if (clases >= 5) marcar('presente-5');
  if (an.dias >= 7) marcar('bitacora');

  const rec = (await db.get("SELECT MIN(resuelto_at) f FROM reclamos WHERE user_id = ? AND estado = 'aprobado'", user.id));
  if (rec.f) marcar('reclamo-ok', rec.f);
  const resp = Perfil.respondidas((await Perfil.leerPerfil(user.id)).datos);
  progreso['perfil-completo'] = Math.min(Perfil.PARA_INSIGNIA, resp);
  if (resp >= Perfil.PARA_INSIGNIA) marcar('perfil-completo');

  const retros = (await db.get('SELECT COUNT(*) n FROM retro_participacion WHERE user_id = ?', user.id)).n;
  if (retros >= 3) marcar('retro-3');
  const aporte = (await db.get('SELECT 1 FROM retro_participacion rp WHERE rp.user_id = ? LIMIT 1', user.id));
  if (aporte) marcar('aporte-retro');

  if (user.comision_id) {
    const rec = await recorrido(user.comision_id);
    for (const nivel of [1, 2, 3]) {
      const us = rec.filter(u => u.nivel === nivel);
      if (us.length && us.every(u => u.terminada_at)) marcar('nivel-' + nivel);
    }
  }

  const sistema = INSIGNIAS.map(i => ({ ...i, ganada: ganadas.has(i.id), fecha: ganadas.get(i.id) || null, progreso: progreso[i.id] }));
  // Metas del mes: una insignia por cada mes en que sumó la meta de puntos de juegos.
  const meta = getSettingInt('meta_mensual_juegos');
  const porMes = (await db.all(`SELECT strftime('%Y-%m', datetime(created_at, '${TZ} hours')) mes, SUM(amount) t FROM points
                             WHERE user_id = ? AND category = 'juego' GROUP BY mes ORDER BY mes DESC`, user.id));
  const actual = mesLocal();
  const delMes = (porMes.find(m => m.mes === actual) || { t: 0 }).t;
  const meses = [];
  if (meta > 0) {
    meses.push({ id: 'mes-' + actual, grupo: 'Metas del mes', nombre: `Práctica de ${MESES[parseInt(actual.slice(5, 7), 10) - 1]}`, desc: `Sumá ${meta} puntos en juegos durante ${nombreMes(actual)}.`, icono: 'mes', ganada: delMes >= meta, progreso: Math.min(meta, delMes), meta, actual: true });
    for (const m of porMes) if (m.mes !== actual && m.t >= meta) meses.push({ id: 'mes-' + m.mes, grupo: 'Metas del mes', nombre: `Práctica de ${MESES[parseInt(m.mes.slice(5, 7), 10) - 1]}`, desc: `Sumaste ${m.t} puntos en juegos en ${nombreMes(m.mes)}.`, icono: 'mes', ganada: true });
  }
  // Insignias de actividades en clase: solo las de actividades a las que fue.
  const eventos = (await db.all(`SELECT a.id, a.titulo, a.fecha, a.insignia_nombre, a.insignia_icono FROM actividades a
                              JOIN actividad_asistentes aa ON aa.actividad_id = a.id
                              WHERE aa.user_id = ? AND a.insignia_nombre IS NOT NULL ORDER BY a.fecha DESC`, user.id))
    .map(a => ({ id: 'actividad-' + a.id, grupo: 'Estuve ahí', nombre: a.insignia_nombre, desc: `Estuviste en "${a.titulo}" (${a.fecha.split('-').reverse().join('/')}).`, icono: a.insignia_icono || 'estrella', ganada: true, fecha: a.fecha }));
  return [...meses, ...sistema, ...eventos];
}

async function mejorRacha(userId) {
  const rounds = (await db.all(`SELECT correct FROM game_rounds WHERE user_id = ? AND answered_at IS NOT NULL ORDER BY answered_at DESC LIMIT 200`, userId));
  let actual = 0;
  for (const r of rounds) { if (r.correct) actual++; else break; }
  return actual;
}

// Puntos de juegos del mes en curso, por estudiante de una comisión (para el "top del mes").
async function topJuegosMes(comisionId, limite = 5) {
  return (await db.all(`SELECT u.id, u.nombre, u.alias, u.avatar, SUM(p.amount) puntos FROM points p JOIN users u ON u.id = p.user_id
                     WHERE p.category = 'juego' AND u.comision_id = ? AND u.activo = 1 AND strftime('%Y-%m', datetime(p.created_at, '${TZ} hours')) = ?
                     GROUP BY u.id ORDER BY puntos DESC LIMIT ?`, comisionId || -1, mesLocal(), limite));
}

module.exports = { topJuegosMes, mesLocal, nombreMes, RANGOS, rangoPara, CATEGORIAS, CATEGORIAS_MANUALES, totalDe, ranking, copaComisiones, recorrido, INSIGNIAS, insigniasDe, mejorRacha };
