/* Game Discreta — utilidades y vistas compartidas por estudiantes y docentes. */
'use strict';

/* ================= Utilidades ================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { fmtExpr, exprLeida, icono, iconoEn, ICONO_UNIDAD, ICONOS_ACTIVIDAD, ACCESORIOS_SVG, avatarSvgCon, avatarHTML, visualHTML, visLlaves, visPintar, visCamino, evalLlaves } = window.Visuales;
const main = $('#main');
let USER = null;
let timers = [];
const limpiarTimers = () => { timers.forEach(clearInterval); timers = []; };

async function api(method, url, body) {
  const res = await fetch(url, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  let data = {};
  try { data = await res.json(); } catch { /* sin cuerpo */ }
  if (res.status === 401 && !url.startsWith('/api/login') && !url.startsWith('/api/password')) { USER = null; location.hash = '#/login'; }
  if (res.status === 403 && data.mustChange) location.hash = '#/primer-ingreso';
  if (!res.ok) { const e = new Error(data.error || 'No se pudo completar la operación.'); e.status = res.status; throw e; }
  return data;
}
const GET = u => api('GET', u);
const POST = (u, b) => api('POST', u, b || {});
const PATCH = (u, b) => api('PATCH', u, b || {});
const PUT = (u, b) => api('PUT', u, b || {});
const DEL = u => api('DELETE', u);

let toastT;
function toast(msg, tipo) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast visible' + (tipo === 'error' ? ' error' : '');
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.className = 'toast'; }, 3400);
}
const errorToast = e => toast(e.message, 'error');

function abrirModal(html, onMount) {
  const m = $('#modal');
  $('#modal-body').innerHTML = `<div class="modal-inner">${html}</div>`;
  if (!m.open) m.showModal();
  if (onMount) onMount($('#modal-body'));
  return m;
}
const cerrarModal = () => { const m = $('#modal'); if (m.open) m.close(); };
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') cerrarModal(); });
window.cerrarModal = cerrarModal;

const fmtFecha = iso => new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const fmtDia = iso => new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
const fmtFechaCorta = ymd => { const [y, m, d] = String(ymd).split('-'); return `${+d}/${+m}`; };
const fmtFechaLarga = ymd => new Date(ymd + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
const plural = (n, s, p) => `${n} ${n === 1 ? s : (p || s + 's')}`;
const signo = n => (n > 0 ? '+' : '') + n;
const rolDe = u => (u && u.role === 'docente' ? 'profe' : 'estudiante');
const romano = n => ['', 'I', 'II', 'III', 'IV'][n] || n;
const hoyISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

function descargar(nombre, texto, tipo = 'text/csv;charset=utf-8') {
  const blob = new Blob(['﻿' + texto], { type: tipo });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const csvCelda = v => `"${String(v ?? '').replace(/"/g, '""')}"`;

function restante(iso) {
  const ms = new Date(iso) - Date.now();
  if (ms <= 0) return '00:00';
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(ss).padStart(2, '0');
}
function arrancarRelojes(onFin) {
  const tick = () => {
    for (const el of $$('[data-cierra]')) {
      const left = new Date(el.dataset.cierra) - Date.now();
      el.textContent = restante(el.dataset.cierra);
      el.classList.toggle('urgente', left < 60000);
      if (left <= 0 && !el.dataset.fin) { el.dataset.fin = '1'; onFin && onFin(); }
    }
  };
  tick();
  timers.push(setInterval(tick, 1000));
}

/* ================= Ánimo: caras y tracker ================= */
const HUMOR = [
  null,
  { nombre: 'Muy mal', color: '#F4A9A9', boca: 'M15 30Q20 24 25 30' },
  { nombre: 'Mal', color: '#F8CBA4', boca: 'M15.5 29Q20 26 24.5 29' },
  { nombre: 'Más o menos', color: '#FFE38F', boca: 'M15 28H25' },
  { nombre: 'Bien', color: '#C9EBB8', boca: 'M15 26Q20 31 25 26' },
  { nombre: 'Muy bien', color: '#94DDB0', boca: 'M14 25Q20 34 26 25Z' },
];
function cara(n, size = 40) {
  const h = HUMOR[n];
  if (!h) return '';
  return `<svg class="cara" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="${h.color}" stroke="#1A2547" stroke-width="2.2"/>
    <circle cx="14.5" cy="16" r="2" fill="#1A2547"/><circle cx="25.5" cy="16" r="2" fill="#1A2547"/>
    <path d="${h.boca}" fill="${n === 5 ? '#fff' : 'none'}" stroke="#1A2547" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
// Cuadrícula de los últimos días: color = ánimo, punto = fue a clase.
function trackerHTML(registros, dias = 28, hoy = hoyISO()) {
  const m = Object.fromEntries((registros || []).map(r => [r.fecha, r]));
  const base = new Date(hoy + 'T12:00:00');
  const celdas = [];
  for (let i = dias - 1; i >= 0; i--) {
    const d = new Date(base.getTime() - i * 86400e3).toISOString().slice(0, 10);
    const r = m[d];
    const titulo = `${fmtFechaLarga(d)}: ${r && r.humor ? HUMOR[r.humor].nombre : 'sin registro'}${r && r.clase ? ', fue a clase' : ''}`;
    celdas.push(`<span class="celda${d === hoy ? ' hoy' : ''}${r && r.humor ? '' : ' vacia'}" style="${r && r.humor ? `background:${HUMOR[r.humor].color}` : ''}" title="${esc(titulo)}">${r && r.clase ? '<i></i>' : ''}<span class="sr-only">${esc(titulo)}</span></span>`);
  }
  return `<div class="tracker" style="grid-template-columns:repeat(${Math.min(dias, 14)}, 1fr)">${celdas.join('')}</div>`;
}

/* ================= Recorrido: grafo dirigido de unidades ================= */
function partirEtiqueta(t) {
  if (t.length <= 14) return [t];
  const w = t.split(' '); let best = [t], dif = Infinity;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '); const d = Math.abs(a.length - b.length); if (d < dif) { dif = d; best = [a, b]; } }
  return best;
}
let idRec = 0;
function recorridoSVG(unidades, modo) {
  const id = 'flecha' + (++idRec);
  const hechos = new Set(unidades.filter(u => u.terminada_at).map(u => u.id));
  const actual = unidades.find(u => !u.terminada_at);
  const R = 30;
  let pos;
  if (modo === 'ancho') pos = unidades.map((u, i) => ({ x: 75 + i * 158, y: i % 2 ? 228 : 152 }));
  else {
    let y = 70, prev = unidades[0] ? unidades[0].nivel : 1;
    pos = unidades.map(u => { if (u.nivel !== prev) { y += 48; prev = u.nivel; } const p = { x: 42, y }; y += 84; return p; });
  }
  const W = modo === 'ancho' ? 1100 : 360;
  const H = modo === 'ancho' ? 332 : (pos.length ? pos[pos.length - 1].y + 50 : 100);
  let bandas = '';
  for (const n of [...new Set(unidades.map(u => u.nivel))]) {
    const idx = unidades.map((u, i) => (u.nivel === n ? i : -1)).filter(i => i >= 0);
    const a = pos[idx[0]], b = pos[idx[idx.length - 1]];
    if (modo === 'ancho') bandas += `<rect x="${a.x - 62}" y="30" width="${b.x - a.x + 124}" height="294" rx="14" class="banda"/><text class="nivel-titulo" x="${(a.x + b.x) / 2}" y="20">Nivel ${romano(n)}</text>`;
    else bandas += `<text class="nivel-titulo" x="${a.x + 40}" y="${a.y - 44}" style="text-anchor:start">Nivel ${romano(n)}</text>`;
  }
  let aristas = '';
  for (let i = 0; i < unidades.length - 1; i++) {
    const a = pos[i], b = pos[i + 1];
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    const hecha = hechos.has(unidades[i].id);
    aristas += `<line class="arista${hecha ? ' hecha' : ''}" x1="${(a.x + ux * (R + 2)).toFixed(1)}" y1="${(a.y + uy * (R + 2)).toFixed(1)}" x2="${(b.x - ux * (R + 9)).toFixed(1)}" y2="${(b.y - uy * (R + 9)).toFixed(1)}" marker-end="url(#${id}${hecha ? 'h' : ''})"/>`;
  }
  const nodos = unidades.map((u, i) => {
    const p = pos[i];
    const cls = hechos.has(u.id) ? 'hecho' : (actual && actual.id === u.id ? 'proximo' : '');
    const lineas = modo === 'ancho' ? [`Unidad ${u.numero}`, ...partirEtiqueta(u.nombre)] : [`Unidad ${u.numero}`, u.nombre];
    const extra = hechos.has(u.id) ? 1 : 0;
    const etqY = modo === 'ancho' ? (i % 2 ? p.y + 54 : p.y - 46 - (lineas.length - 1 + extra) * 16) : p.y - 4;
    const etqX = modo === 'ancho' ? p.x : p.x + 42;
    const estado = hechos.has(u.id) ? `terminada el ${fmtFechaCorta(u.terminada_at)}` : (cls === 'proximo' ? 'en curso' : 'pendiente');
    return `<g class="nodo ${cls}"><title>Unidad ${u.numero}: ${esc(u.nombre)} (${estado})</title>
      ${cls === 'proximo' ? `<circle class="halo" cx="${p.x}" cy="${p.y}" r="${R}"/>` : ''}
      <circle cx="${p.x}" cy="${p.y}" r="${R}"/>${iconoEn(ICONO_UNIDAD[u.numero] || 'prop', p.x - 18, p.y - 18, 36)}
      <text class="etq" x="${etqX}" y="${etqY}" ${modo === 'ancho' ? '' : 'style="text-anchor:start"'}>${lineas.map((l, k) => `<tspan x="${etqX}" dy="${k ? 16 : 0}" class="${k ? '' : 'cod'}">${esc(l)}</tspan>`).join('')}${hechos.has(u.id) ? `<tspan x="${etqX}" dy="16" class="fecha">✓ ${fmtFechaCorta(u.terminada_at)}</tspan>` : ''}</text></g>`;
  }).join('');
  const marcador = (sufijo, clase) => `<marker id="${id}${sufijo}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" class="${clase}"/></marker>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Recorrido de la comisión: ${hechos.size} de ${unidades.length} unidades terminadas" class="mapa-${modo}">
    <defs>${marcador('', 'punta')}${marcador('h', 'punta hecha')}</defs>${bandas}${aristas}${nodos}</svg>`;
}
function recorridoHTML(unidades) {
  return `<div class="mapa"><div class="solo-ancho">${recorridoSVG(unidades, 'ancho')}</div><div class="solo-angosto">${recorridoSVG(unidades, 'angosto')}</div></div>`;
}

/* ================= Podio ================= */
function podioHTML(top) {
  const orden = [[top[1], 'p2', 2], [top[0], 'p1', 1], [top[2], 'p3', 3]];
  return `<div class="podio" aria-label="Podio">${orden.map(([t, cls, n]) => `
    <div class="lugar ${cls} ${t ? '' : 'vacio'}">
      ${t && t.avatar ? `<div class="podio-av">${avatarHTML(t.avatar, cls === 'p1' ? 76 : 60, 'estudiante', t.accesorio)}</div>` : ''}
      <div class="quien">${t ? esc(t.nombre) : '&nbsp;'}</div>
      <div class="pts">${t ? `${t.puntos} ${esc(t.sufijo || 'puntos')}` : 'libre'}</div>
      <div class="bloque">${n}</div></div>`).join('')}</div><div class="podio-base"></div>`;
}

/* ================= Contraseña ================= */
function formCambioClave(titulo, intro, boton) {
  return `
  <h2>${esc(titulo)}</h2>
  <p class="muted" style="margin-top:8px">${esc(intro)}</p>
  <form id="f-clave" style="margin-top:18px" novalidate>
    <div class="stack">
      <label class="campo">Contraseña actual<input class="input" type="password" name="actual" autocomplete="current-password" required></label>
      <label class="campo">Nueva contraseña<span class="ayuda">Al menos 8 caracteres. No puede ser tu usuario ni la contraseña inicial.</span><input class="input" type="password" name="nueva" autocomplete="new-password" minlength="8" required></label>
      <label class="campo">Repetí la nueva contraseña<input class="input" type="password" name="repetir" autocomplete="new-password" required></label>
      <button class="btn primario">${esc(boton)}</button>
      <p class="error-msg" id="clave-err" hidden></p>
    </div>
  </form>`;
}
function conectarCambioClave(onOk) {
  $('#f-clave').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, err = $('#clave-err');
    err.hidden = true;
    if (f.nueva.value !== f.repetir.value) { err.textContent = 'Las dos contraseñas nuevas no coinciden.'; err.hidden = false; return; }
    try { const { user } = await POST('/api/password', { actual: f.actual.value, nueva: f.nueva.value }); USER = user; f.reset(); onOk(); }
    catch (ex) { err.textContent = ex.message; err.hidden = false; }
  };
}

/* ================= Perfil (avatar, accesorios, apodo, contraseña) ================= */
async function vistaPerfil(modo) {
  const rol = rolDe(USER);
  main.innerHTML = `<div class="page-head"><div><h1>Tu perfil</h1><p>${esc(USER.nombre)} · usuario ${esc(USER.legajo)}${USER.comision ? ' · ' + esc(USER.comision) : ''}
      <span class="aed-chip ${rol}">${rol === 'profe' ? 'Profe' : 'Estudiante'}</span></p></div></div>
    <section class="panel" id="avatar-builder"></section>
    ${USER.role === 'alumno' ? '<section class="panel" id="accesorios" style="margin-top:18px"></section><section class="panel" id="perfil-comision" style="margin-top:18px"></section>' : ''}
    <div class="grid-2" style="margin-top:18px">
      ${USER.role === 'alumno' ? `<section class="panel"><h2>Apodo para el ranking</h2><p class="muted" style="margin-top:8px">Si elegís un apodo, tus compañeros lo ven en el podio en lugar de tu nombre. La cátedra siempre ve tu nombre.</p>
        <form id="f-alias" class="stack" style="margin-top:14px"><label class="campo">Apodo<input class="input" name="alias" maxlength="24" value="${esc(USER.alias || '')}" placeholder="Ej.: El Tautólogo"></label>
        <div class="btn-row"><button class="btn primario">Guardar apodo</button>${USER.alias ? '<button type="button" class="btn" id="quitar-alias">Usar mi nombre</button>' : ''}</div></form></section>` : ''}
      <section class="panel">${formCambioClave('Cambiar contraseña', 'Vas a seguir con la sesión abierta en este dispositivo.', 'Cambiar contraseña')}</section>
    </div>`;
  conectarCambioClave(() => toast('Contraseña actualizada.'));
  const fa = $('#f-alias');
  if (fa) {
    const guardar = async alias => { try { USER = (await PATCH('/api/me', { alias })).user; toast(alias ? 'Apodo guardado.' : 'Vas a aparecer con tu nombre.'); router(); } catch (e) { errorToast(e); } };
    fa.onsubmit = e => { e.preventDefault(); guardar(fa.alias.value); };
    const q = $('#quitar-alias'); if (q) q.onclick = () => guardar('');
  }
  if (!window.AEDAvatar) { $('#avatar-builder').innerHTML = '<p class="muted">No se pudo cargar el constructor de avatares.</p>'; return; }
  const ctl = constructorAvatar($('#avatar-builder'), rol);
  if (USER.role === 'alumno') await Promise.all([pintarAccesorios($('#accesorios'), ctl), seccionPerfilComision($('#perfil-comision'), modo === 'bienvenida')]);
}

async function pintarAccesorios(box, ctl) {
  const { accesorios, actual } = await GET('/api/me/accesorios');
  const A = window.AEDAvatar;
  const cfg = () => A.codigoAAvatar(USER.avatar, 'estudiante');
  const pintar = (sel) => {
    box.innerHTML = `<div class="mapa-head"><h2>Accesorios</h2><span class="small muted">Se desbloquean al subir de rango</span></div>
      <div class="accesorios">
        <button type="button" class="accesorio${!sel ? ' elegido' : ''}" data-acc="" aria-pressed="${!sel}"><span class="aed-av">${A.avatarSvg(cfg(), 76)}</span><b>Sin accesorio</b></button>
        ${accesorios.map(a => `<button type="button" class="accesorio${a.desbloqueado ? '' : ' bloqueado'}${sel === a.id ? ' elegido' : ''}" data-acc="${a.id}" aria-pressed="${sel === a.id}" ${a.desbloqueado ? '' : 'aria-disabled="true"'} title="${esc(a.desc)}">
          <span class="aed-av">${avatarSvgCon(cfg(), 76, a.id)}</span><b>${esc(a.nombre)}</b>
          <span class="small muted">${a.desbloqueado ? esc(a.desc) : `Rango ${esc(a.rangoNombre)} · ${a.puntos} puntos`}</span></button>`).join('')}
      </div>`;
    $$('.accesorio', box).forEach(b => b.onclick = async () => {
      const a = accesorios.find(x => x.id === b.dataset.acc);
      if (a && !a.desbloqueado) { toast(`Se desbloquea al llegar a ${a.rangoNombre} (${a.puntos} puntos).`); return; }
      try { USER = (await PUT('/api/me/accesorio', { accesorio: b.dataset.acc || null })).user; pintar(USER.accesorio); pintarTopbar(); ctl.refrescar(); toast(USER.accesorio ? 'Accesorio puesto.' : 'Sin accesorio.'); }
      catch (e) { errorToast(e); }
    });
  };
  pintar(actual);
  ctl.alGuardar = () => pintar(USER.accesorio);
}

/* Constructor de avatar: misma estructura que perfil.html del kit de AED Studio. */
function constructorAvatar(box, rol) {
  const A = window.AEDAvatar;
  let cfg = A.codigoAAvatar(USER.avatar, rol);
  let guardado = A.avatarACodigo(cfg), timer = null, estado = 'Guardado';
  const ctl = { alGuardar: null, refrescar: () => pintar() };
  const nombreOpcion = (k, i) => { const o = A.AV[k][i]; return Array.isArray(o) ? o[0] : o; };
  const pestañas = lista => `<div class="aed-tabs" role="tablist" aria-label="Tipo de avatar">${lista.map(({ t, i }) =>
    `<button class="aed-tab" role="tab" type="button" data-tipo="${i}" aria-selected="${i === cfg.tipo}"><span class="aed-av">${A.avatarSvg({ ...cfg, tipo: i }, 44)}</span>${esc(t)}</button>`).join('')}</div>`;
  const pintar = () => {
    const tipo = A.AV.tipo[cfg.tipo];
    const deProfe = A.tiposPara(rol).filter(x => A.AV_PROFE.includes(x.t));
    const grupos = A.AV_GRUPOS[tipo].map(([titulo, k]) => {
      const color = A.AV_COLORES.includes(k);
      const ops = A.AV[k].map((o, i) => {
        const etq = esc(nombreOpcion(k, i));
        const dentro = color ? `<span class="aed-muestra" style="background:${o[1]}"></span>` : A.avatarSvg({ ...cfg, [k]: i }, 54);
        return `<button type="button" class="aed-opcion${color ? ' color' : ''}" data-k="${k}" data-i="${i}" aria-pressed="${cfg[k] === i}" aria-label="${etq}" title="${etq}">${dentro}</button>`;
      }).join('');
      return `<fieldset class="aed-grupo${color ? '' : ' ancho'}"><legend>${esc(titulo)} <span class="muted small">· ${esc(nombreOpcion(k, cfg[k]))}</span></legend><div class="aed-opciones">${ops}</div></fieldset>`;
    }).join('');
    const acc = rol === 'profe' ? null : USER.accesorio;
    box.innerHTML = `
      <div class="mapa-head"><h2>Tu avatar</h2><span class="small muted" aria-live="polite" id="av-estado">${esc(estado)}</span></div>
      <p class="muted" style="margin-top:6px">${rol === 'profe' ? 'Los profes tienen cuatro avatares propios y un sello azul. No aparecen en el ranking.' : 'Tu avatar aparece en el encabezado, en tu inicio y en el ranking de tu comisión.'}</p>
      <div class="aed-cuerpo">
        <div class="aed-vista">
          <span class="aed-av-grande">${avatarSvgCon(cfg, 240, acc).replace('aria-hidden="true"', `role="img" aria-label="${esc(A.avatarDesc(cfg))}"`)}</span>
          <div class="btn-row"><button class="btn" type="button" data-accion="azar">Al azar</button><button class="btn" type="button" data-accion="reset">Restablecer</button></div>
        </div>
        <div class="aed-elegir">
          ${pestañas(A.tiposPara('estudiante'))}
          ${deProfe.length ? `<div><span class="small muted">Solo para profes</span>${pestañas(deProfe)}</div>` : ''}
          <div class="aed-grupos">${grupos}</div>
        </div>
      </div>`;
  };
  const guardar = () => {
    clearTimeout(timer);
    const codigo = A.avatarACodigo(cfg);
    if (codigo === guardado) return;
    estado = 'Guardando…';
    timer = setTimeout(async () => {
      try { USER = (await PUT('/api/me/avatar', { codigo })).user; guardado = USER.avatar; estado = 'Guardado'; pintarTopbar(); if (ctl.alGuardar) ctl.alGuardar(); }
      catch (e) { estado = 'No se pudo guardar. Probá de nuevo.'; errorToast(e); }
      const el = $('#av-estado', box); if (el) el.textContent = estado;
    }, 600);
  };
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !box.contains(b)) return;
    const foco = b.dataset.tipo ? `[data-tipo="${b.dataset.tipo}"]` : b.dataset.k ? `[data-k="${b.dataset.k}"][data-i="${b.dataset.i}"]` : b.dataset.accion ? `[data-accion="${b.dataset.accion}"]` : null;
    if (b.dataset.tipo) cfg = { ...cfg, tipo: +b.dataset.tipo };
    else if (b.dataset.k) cfg = { ...cfg, [b.dataset.k]: +b.dataset.i };
    else if (b.dataset.accion === 'azar') { const n = { tipo: cfg.tipo }; for (const k in cfg) if (k !== 'tipo') n[k] = Math.floor(Math.random() * A.AV[k].length); cfg = n; }
    else if (b.dataset.accion === 'reset') cfg = A.normalizarAvatar({ tipo: cfg.tipo }, rol);
    else return;
    cfg = A.normalizarAvatar(cfg, rol);
    guardar(); pintar();
    if (foco) { const f = $(foco, box); if (f) f.focus(); }
  });
  pintar();
  return ctl;
}

/* ================= Ranking ================= */
async function vistaRanking() {
  const esDoc = USER.role === 'docente';
  const comisiones = esDoc ? (await GET('/api/docente/comisiones')).comisiones : [];
  const sel = sessionStorage.getItem('com') || (comisiones[0] ? String(comisiones[0].id) : '');
  main.innerHTML = `
    <div class="page-head"><div><h1>Ranking</h1><p>${esDoc ? 'Podio por comisión y copa entre comisiones.' : 'Tu comisión y la copa entre comisiones. Si no querés que aparezca tu nombre, elegí un apodo en tu perfil.'}</p></div>
      <div class="btn-row">
        ${esDoc ? `${selectorComision(comisiones, sel, 'rk-sel', true)}<a class="btn" id="rk-csv" href="#">Descargar CSV</a>` : ''}
        <div class="tabs" role="tablist"><button role="tab" aria-selected="true" data-t="com">Comisión</button><button role="tab" aria-selected="false" data-t="copa">Copa de comisiones</button></div>
      </div></div>
    <div id="rk-body"></div>`;
  let tab = 'com';
  const pintar = async () => {
    const body = $('#rk-body');
    if (tab === 'copa') {
      const { copa, miComision } = await GET('/api/copa');
      body.innerHTML = `<section class="panel"><h2>Copa de comisiones</h2><p class="small muted">Promedio de puntos por estudiante, para que el tamaño de la comisión no influya.</p>
        ${podioHTML(copa.slice(0, 3).map(c => ({ nombre: c.nombre, puntos: c.promedio, sufijo: 'pts promedio' })))}
        <div class="tabla-scroll" style="margin-top:22px"><table class="tabla"><thead><tr><th>#</th><th>Comisión</th><th class="num">Estudiantes</th><th class="num">Total</th><th class="num">Promedio</th></tr></thead>
        <tbody>${copa.map((c, i) => `<tr class="${c.id === miComision ? 'yo' : ''}"><td class="pos">${i + 1}</td><td>${esc(c.nombre)}</td><td class="num">${c.alumnos}</td><td class="num">${c.total}</td><td class="num">${c.promedio}</td></tr>`).join('')}</tbody></table></div></section>`;
      return;
    }
    const c = esDoc ? ($('#rk-sel').value || '') : '';
    const { comision, filas } = await GET('/api/ranking' + (c ? '?comision=' + c : ''));
    if (!filas.length) { body.innerHTML = `<section class="panel vacio-estado"><h3>Todavía no hay estudiantes ${comision ? 'en ' + esc(comision.nombre) : ''}</h3><p>${esDoc ? 'Importá el CSV de inscriptos desde Alumnos.' : 'Cuando la cátedra cargue tu comisión, vas a ver el podio acá.'}</p></section>`; return; }
    body.innerHTML = `<section class="panel"><h2>${comision ? esc(comision.nombre) : 'Todas las comisiones'}</h2>
      ${podioHTML(filas.filter(f => f.posicion <= 3 && f.puntos > 0).slice(0, 3))}
      <div class="tabla-scroll" style="margin-top:22px"><table class="tabla"><thead><tr><th>#</th><th>${esDoc ? 'Estudiante' : 'Nombre o apodo'}</th>${esDoc ? '<th>Legajo</th>' : ''}${!comision ? '<th>Comisión</th>' : ''}<th>Rango</th><th class="num">Puntos</th></tr></thead>
      <tbody>${filas.map(f => `<tr class="${f.yo ? 'yo' : ''}"><td class="pos">${f.posicion}</td><td><span class="con-avatar">${avatarHTML(f.avatar, 28, 'estudiante', f.accesorio)}<span>${esc(f.nombre)}${esDoc && f.alias ? ` <span class="small muted">(${esc(f.alias)})</span>` : ''}${f.yo ? ' <span class="etiqueta ok">vos</span>' : ''}</span></span></td>${esDoc ? `<td>${esc(f.legajo)}</td>` : ''}${!comision ? `<td>${esc(f.comision || '—')}</td>` : ''}<td class="small">${esc(f.rango)}</td><td class="num"><b>${f.puntos}</b></td></tr>`).join('')}</tbody></table></div></section>`;
  };
  $$('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; $$('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b)); pintar().catch(errorToast); });
  if (esDoc) {
    $('#rk-sel').onchange = () => { sessionStorage.setItem('com', $('#rk-sel').value); pintar().catch(errorToast); };
    $('#rk-csv').onclick = e => { e.preventDefault(); const c = $('#rk-sel').value; location.href = '/api/docente/export/ranking.csv' + (c ? '?comision=' + c : ''); };
  }
  await pintar();
}
function selectorComision(comisiones, sel, id, conTodas) {
  return `<select class="input" id="${id}" style="margin:0;width:auto" aria-label="Comisión">${comisiones.map(c => `<option value="${c.id}" ${String(c.id) === String(sel) ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}${conTodas ? `<option value="" ${sel === '' ? 'selected' : ''}>Todas</option>` : ''}</select>`;
}

/* ================= Insignias ================= */
function insigniasHTML(insig) {
  return [...new Set(insig.map(i => i.grupo))].map(g => `<h3 class="grupo-insig">${esc(g)}</h3>
    <div class="insignias">${insig.filter(i => i.grupo === g).map(i => `
      <div class="insignia ${i.ganada ? 'ganada' : 'bloqueada'}" title="${esc(i.desc)}">
        <div class="medalla">${icono(i.icono, 44)}</div>${esc(i.nombre)}
        ${!i.ganada && i.meta ? `<div class="mini-barra" aria-label="${i.progreso || 0} de ${i.meta}"><i style="width:${Math.min(100, (i.progreso || 0) / i.meta * 100)}%"></i></div><span class="small muted">${i.progreso || 0}/${i.meta}</span>` : ''}
        <span class="sr-only">${i.ganada ? 'Ganada' : 'Pendiente'}: ${esc(i.desc)}</span></div>`).join('')}</div>`).join('');
}
