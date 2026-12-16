# Kit de perfil y avatares · AED Studio

Versión 1.0.0 · 16 de diciembre de 2026

Todo lo necesario para usar los avatares y la pantalla de perfil de AED Studio en otro sitio, con el sistema visual Inkthread. No tiene dependencias: funciona con HTML y JavaScript comunes, y trae un componente para React.

## Qué hay en el paquete

| Archivo | Para qué |
|---|---|
| `aed-avatar.js` | La biblioteca, como módulo ES (`import`). Opciones, dibujo, validación y código para guardar. |
| `aed-avatar.global.js` | La misma biblioteca para `<script>` común: queda en `window.AEDAvatar`. También sirve con `require` en Node (por ejemplo, para validar en el servidor). |
| `aed-perfil.css` | Colores, tipografía y componentes Inkthread del perfil: botones, etiquetas de rol, sello de profe, pestañas, opciones, tarjetas. Modo claro y oscuro (`.noche`). |
| `perfil.html` | Pantalla de perfil completa y funcionando: constructor de avatar, vista en ranking y foro, cambio Estudiante / Profe, tarjetas de cuenta y guardado. Sirve de ejemplo para copiar. |
| `react/Avatar.jsx` | Componentes `<Avatar>` y `<RolChip>` para React. |
| `svg/` | 13 avatares de muestra como archivos SVG sueltos (incluye los 4 de profe). |
| `lamina-de-opciones.png` | Hoja con los 10 tipos, los 16 peinados, lo que va en la cabeza y las 6 miradas. |

## Probarlo

`perfil.html` usa módulos ES, así que hay que abrirlo desde un servidor, no con doble clic:

```
cd aed-avatar-kit
python3 -m http.server 8000
```

y abrir `http://localhost:8000/perfil.html`.

## Uso rápido

### Con `<script>`

```html
<link rel="stylesheet" href="aed-perfil.css">
<script src="aed-avatar.global.js"></script>
<div class="aed">
  <span class="aed-av" id="yo"></span>
</div>
<script>
  const cfg = AEDAvatar.codigoAAvatar(localStorage.getItem('aed-avatar'));
  document.getElementById('yo').innerHTML = AEDAvatar.avatarSvg(cfg, 40);
</script>
```

### Como módulo

```js
import { avatarSvg, avatarACodigo, codigoAAvatar } from './aed-avatar.js';

const cfg = { tipo: 0, peinado: 3, colorPelo: 1, anteojos: 1, fondo: 1 };
el.innerHTML = avatarSvg(cfg, 64);
const codigo = avatarACodigo(cfg); // "a1:0003…" (32 caracteres)
```

### En React

```jsx
import { Avatar, RolChip } from './react/Avatar.jsx';

<Avatar config={usuario.avatar} rol={usuario.rol} profe={usuario.rol === 'profe'} size={40} />
<RolChip rol={usuario.rol} />
```

## Funciones

| Función | Qué hace |
|---|---|
| `avatar(cfg)` | Devuelve la lista de trazos `{ d, f, s, w }`: path, relleno, color de trazo y grosor. Sirve para dibujar en cualquier framework. |
| `avatarSvg(cfg, tamaño)` | Devuelve el `<svg>` como texto, cuadrado, con `viewBox="0 0 120 120"`. Es decorativo (`aria-hidden`). |
| `avatarDesc(cfg)` | Descripción en castellano para lectores de pantalla, por ejemplo «Avatar: gatito naranja, lisa». |
| `normalizarAvatar(cfg, rol)` | Completa lo que falta, descarta valores fuera de rango y cambia a Persona un avatar de profe si el rol no es `'profe'`. |
| `tiposPara(rol)` | Los tipos que puede elegir ese rol: 6 para estudiantes, 10 para profes. |
| `avatarACodigo(cfg)` / `codigoAAvatar(codigo, rol)` | Pasan el avatar a un código de 32 caracteres y lo leen de vuelta. Un código roto devuelve el avatar predeterminado. |
| `AV`, `AV_DEF`, `AV_GRUPOS`, `AV_COLORES`, `AV_PROFE` | Las opciones, los valores por defecto, qué grupos muestra cada tipo, cuáles grupos son colores (se eligen con muestras) y cuáles tipos son solo de profe. |

## Qué guarda cada usuario

Un avatar es un objeto de números: cada uno es el índice de una opción en `AV`. Para guardarlo, usá `avatarACodigo`: genera un texto de 32 caracteres (`a1:` más un carácter por opción). En una base alcanza con una columna `avatar TEXT`.

**Regla para versiones futuras:** las opciones nuevas se agregan siempre **al final** de cada lista, y las claves nuevas al final de `AV_DEF`. Así los códigos viejos se siguen leyendo igual.

## Opciones

| Tipo | Grupos |
|---|---|
| Persona | Forma de cara (3), piel (6), peinado (16), color de pelo (9), mirada (6), color de ojos (5), boca (6), detalles (7), anteojos (5), aros (3), en la cabeza (9), ropa (4), color de ropa (10), fondo (6) |
| Gatito | Pelaje (6), manchas (5), mirada, boca, collar, fondo |
| Perrito | Pelaje (6), orejas (2), manchas (4), mirada, boca, collar, fondo |
| Bloque | Color, arriba (5), panza (2), mirada, boca, fondo |
| Bichito | Color, ojos (1 a 3), boca, cabeza (4), manchas (2), fondo |
| Robot | Color, pantalla (4), mirada, boca, arriba, fondo |
| **Búho** (profe) | Plumaje (6), mirada, birrete (2), fondo |
| **Rombo** (profe) | Color, mirada, boca, birrete, fondo |
| **Pizarrón** (profe) | Pizarra (3), mirada, boca, fondo |
| **Bloque profe** (profe) | Color, mirada, boca, birrete, fondo |

Mirada (normales, contentos, guiño, sorpresa, aburridos, dormidos) y boca (sonrisa, risa, dientes, O, seria, lengua) se comparten entre los tipos.

## Profes y estudiantes

- **Los avatares de profe se controlan en el servidor.** Antes de guardar, pasá siempre el avatar por `normalizarAvatar(cfg, rolDeLaSesion)`, con el rol que sale de la sesión y no del pedido. Así un estudiante no puede guardarse un búho aunque arme el pedido a mano.
- **Etiqueta de rol:** `<span class="aed-chip profe">Profe</span>` (fondo azul) o `<span class="aed-chip estudiante">Estudiante</span>` (contorno gris).
- **Sello de profe:** cuadrado azul de 18 px con un birrete blanco, en la esquina inferior derecha del avatar. El HTML está en `perfil.html` (constante `sello`) y en `react/Avatar.jsx`.
- Los profes no aparecen en el ranking.

## Estilo

- **Dibujo:** trazo tinta `#231815` de 3 unidades en una caja de 120 × 120, colores planos, brillos blancos y mejillas rosadas. Fondo cuadrado y sin esquinas redondeadas, como en todo Inkthread.
- **Colores:** primero los de la marca (azul `#004098`, rojo `#df0615`, amarillo `#fcda00`, tinta, papel), después tonos suaves.
- **Tamaños probados:** 292 px (perfil), 54 px (miniaturas de opciones), 44 px (pestañas de tipo), 40 y 28 px (ranking y foro), 34 px (encabezado). A 28 px se siguen leyendo la silueta, el color de pelo y el fondo.
- **Fuentes** (Google Fonts): Bricolage Grotesque 700/800, Instrument Sans 400/600, Courier Prime 400/700.

## Accesibilidad

- Los avatares chicos son decorativos y van junto al nombre. El grande del perfil lleva `role="img"` y la descripción de `avatarDesc`.
- Cada opción del constructor es un botón con `aria-pressed` y una etiqueta con el nombre de la opción; los tipos son pestañas con `aria-selected`.
- El foco se ve con un anillo azul de 3 px, y se respeta `prefers-reduced-motion`.

## Licencia

Los dibujos y el código se hicieron para AED Studio, de la cátedra de Algoritmos y Estructuras de Datos (UTN FRRe), y son originales: no copian personajes de terceros. Úsenlos y modifíquenlos libremente en los sitios de la cátedra. Si los publican afuera, conviene agregar una licencia explícita, por ejemplo MIT para el código y CC BY 4.0 para los dibujos.
