// Accesorios para el avatar que se desbloquean al subir de rango (los dibuja public/visuales.js).
const ACCESORIOS = [
  { id: 'pin', rango: 2, nombre: 'Pin de conectivo', desc: 'Un pin con ∧ en la esquina.' },
  { id: 'banderin', rango: 3, nombre: 'Banderín V', desc: 'El banderín de las tautologías.' },
  { id: 'globos', rango: 4, nombre: 'Globos de Venn', desc: 'Dos conjuntos que flotan.' },
  { id: 'marco', rango: 5, nombre: 'Marco de Cayley', desc: 'Un marco cuadriculado como una tabla de operación.' },
  { id: 'orbita', rango: 6, nombre: 'Órbita de grafo', desc: 'Un grafo que gira alrededor del avatar.' },
  { id: 'laurel', rango: 7, nombre: 'Laureles de árbol', desc: 'Ramas de un árbol maximal.' },
  { id: 'ruta', rango: 8, nombre: 'Ruta de Dijkstra', desc: 'El camino mínimo marcado al pie.' },
  { id: 'aura', rango: 9, nombre: 'Aura inductiva', desc: 'Un marco dorado de fichas de dominó.' },
];
const accesorioValido = (id, nivelRango) => { const a = ACCESORIOS.find(x => x.id === id); return a && nivelRango >= a.rango ? a.id : null; };
module.exports = { ACCESORIOS, accesorioValido };
