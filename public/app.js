/* Game Discreta — navegación, ingreso y arranque. */
'use strict';

const NAV_ALUMNO = [['#/', 'Inicio'], ['#/ranking', 'Ranking'], ['#/comision', 'Comisión'], ['#/juegos', 'Juegos'], ['#/retros', 'Retros'], ['#/perfil', 'Perfil']];
const NAV_DOCENTE = [['#/', 'Panel'], ['#/alumnos', 'Alumnos'], ['#/puntos', 'Puntos'], ['#/reclamos', 'Reclamos'], ['#/recorrido', 'Recorrido'], ['#/retros', 'Retros'], ['#/actividades', 'Actividades'], ['#/ranking', 'Ranking'], ['#/juegos', 'Juegos'], ['#/ajustes', 'Ajustes']];

function pintarTopbar(retrosPendientes) {
  const tb = $('#topbar');
  if (!USER || USER.mustChange) { tb.hidden = true; return; }
  tb.hidden = false;
  const items = USER.role === 'docente' ? NAV_DOCENTE : NAV_ALUMNO;
  const actual = '#/' + (location.hash.replace(/^#\//, '').split('/')[0] || '');
  $('#nav').innerHTML = items.map(([h, t]) => `<a href="${h}" ${h === actual ? 'aria-current="page"' : ''}>${esc(t)}${t === 'Retros' && retrosPendientes ? '<span class="dot" title="Hay una retro abierta"></span>' : ''}${t === 'Reclamos' && RECLAMOS_PEND ? `<span class="cuenta-nav" title="Reclamos esperando revisión">${RECLAMOS_PEND}</span>` : ''}</a>`).join('');
  $('#who').innerHTML = `<a class="yo-link" href="#/perfil" title="Tu perfil y avatar">${avatarHTML(USER.avatar, 34, rolDe(USER), USER.accesorio)}</a><span class="nombre">${esc(USER.alias || USER.nombre)}${USER.comision ? ' · ' + esc(USER.comision) : ''}</span><button class="btn-salir" id="salir">Salir</button>`;
  $('#salir').onclick = async () => { await POST('/api/logout'); USER = null; location.hash = '#/login'; };
}

const RUTAS_ALUMNO = { '': vistaInicioAlumno, ranking: vistaRanking, juegos: vistaJuegos, retros: vistaRetrosAlumno, perfil: vistaPerfil, comision: vistaConoce };
const RUTAS_DOCENTE = { '': vistaPanel, alumnos: vistaAlumnos, puntos: vistaPuntos, reclamos: vistaReclamos, comision: vistaConoce, recorrido: vistaRecorrido, retros: vistaRetrosDocente, actividades: vistaActividades, ranking: vistaRanking, juegos: vistaJuegos, ajustes: vistaAjustes, perfil: vistaPerfil };

async function router(ev, mantenerModal) {
  limpiarTimers();
  if (!mantenerModal) cerrarModal();
  const partes = location.hash.replace(/^#\/?/, '').split('/');
  if (!USER) { try { const me = await GET('/api/me'); USER = me.user; RECLAMOS_PEND = me.reclamosPendientes || 0; } catch { USER = null; } }
  if (!USER) { pintarTopbar(); return vistaLogin(); }
  if (USER.mustChange) { pintarTopbar(); return vistaPrimerIngreso(); }
  if (partes[0] === 'login' || partes[0] === 'primer-ingreso') { location.hash = '#/'; return; }
  pintarTopbar();
  const rutas = USER.role === 'docente' ? RUTAS_DOCENTE : RUTAS_ALUMNO;
  const vista = rutas[partes[0]] || rutas[''];
  if (!mantenerModal) main.innerHTML = '<p class="cargando">Cargando…</p>';
  try { await vista(...partes.slice(1)); }
  catch (e) { if (e.status !== 401 && e.status !== 403) main.innerHTML = `<div class="panel vacio-estado"><h3>No se pudo cargar esta sección</h3><p>${esc(e.message)}</p><p style="margin-top:14px"><button class="btn" onclick="router()">Reintentar</button></p></div>`; }
  if (!mantenerModal) main.focus({ preventScroll: true });
}
window.router = router;
window.addEventListener('hashchange', router);

function vistaLogin() {
  main.innerHTML = `
  <div class="login-wrap">
    <section class="login-hero">
      <h1>Game<br>Discreta</h1>
      <p class="lead">Lógica y Estructuras Discretas. Sumá puntos participando en clase, jugando y en las retrospectivas.</p>
      <table class="tabla-verdad" aria-label="Tabla de verdad de p implica q">
        <thead><tr><th>p</th><th>q</th><th>p → q</th></tr></thead>
        <tbody><tr><td class="v">V</td><td class="v">V</td><td class="v">V</td></tr><tr class="marcada"><td class="v">V</td><td class="f">F</td><td class="f">F</td></tr>
          <tr><td class="f">F</td><td class="v">V</td><td class="v">V</td></tr><tr><td class="f">F</td><td class="f">F</td><td class="v">V</td></tr></tbody>
      </table>
    </section>
    <section class="login-card">
      <h2>Ingresar</h2>
      <form id="f-login" novalidate>
        <label class="campo">Usuario<span class="ayuda">Estudiantes: tu legajo. Docentes: tu nombre de usuario.</span><input class="input" name="legajo" autocomplete="username" required autofocus></label>
        <label class="campo">Contraseña<input class="input" type="password" name="password" autocomplete="current-password" required></label>
        <button class="btn primario" style="width:100%">Ingresar</button>
        <p class="small muted">La primera vez, usá la contraseña inicial que te dio la cátedra. Te vamos a pedir que la cambies.</p>
        <p class="error-msg" id="login-err" hidden></p>
      </form>
    </section>
  </div>`;
  $('#f-login').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, err = $('#login-err');
    err.hidden = true;
    try { const { user } = await POST('/api/login', { legajo: f.legajo.value, password: f.password.value }); USER = user; location.hash = user.mustChange ? '#/primer-ingreso' : '#/'; router(); }
    catch (ex) { err.textContent = ex.message; err.hidden = false; }
  };
}
function vistaPrimerIngreso() {
  const nombre = USER.nombre.includes(',') ? USER.nombre.split(',')[1].trim().split(' ')[0] : USER.nombre.split(' ')[0];
  main.innerHTML = `<div class="login-wrap"><section class="login-hero"><h1>Hola, ${esc(nombre)}</h1>
    <p class="lead">Antes de empezar, elegí una contraseña propia. La contraseña inicial deja de funcionar cuando la cambies.</p></section>
    <section class="login-card">${formCambioClave('Elegí tu contraseña', 'Tu usuario es ' + USER.legajo + '.', 'Guardar y entrar')}
    <p class="small" style="margin-top:14px"><a href="#" id="otra-cuenta">No soy yo, salir</a></p></section></div>`;
  conectarCambioClave(() => { toast('Listo, ya tenés tu contraseña.'); location.hash = USER.role === 'alumno' ? '#/perfil/bienvenida' : '#/'; router(); });
  $('#otra-cuenta').onclick = async e => { e.preventDefault(); await POST('/api/logout'); USER = null; router(); };
}

router();
