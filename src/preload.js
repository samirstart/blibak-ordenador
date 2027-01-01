/*
 * Puente entre la página del sitio y la app de ordenador (con aislamiento: la página solo ve
 * window.BlibakDesktop, nada más). Lo llama el tema del sitio cada vez que cuenta los avisos
 * y mensajes sin leer (/user/notifications.php?mode=counts).
 */
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

let lastId = null, lastN = -1;

/** Número rojo para el icono de la barra de tareas de Windows (lo dibuja la página: el programa no puede). */
function badgePng(n) {
  try {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#ef4444'; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const s = n > 99 ? '99+' : String(n);
    g.font = 'bold ' + (s.length > 2 ? 26 : 34) + 'px sans-serif';
    g.fillText(s, 32, 34);
    return c.toDataURL('image/png');
  } catch (e) { return ''; }
}

contextBridge.exposeInMainWorld('BlibakDesktop', {
  /** Llega una llamada (la ve Mensajes): la ventana sale delante y parpadea en la barra de tareas. */
  call() { ipcRenderer.send('bk:ring'); },
  /** data = respuesta de «counts»: unread_notif, unread_messages y latest (el último aviso sin leer). */
  counts(data) {
    if (!data || typeof data !== 'object') return;
    const n = (parseInt(data.unread_notif, 10) || 0) + (parseInt(data.unread_messages, 10) || 0);
    if (n !== lastN) { lastN = n; ipcRenderer.send('bk:badge', n, n > 0 ? badgePng(n) : ''); }
    const l = data.latest;
    if (!l || !l.id) return;
    if (lastId === null) { lastId = l.id; return; }   // al abrir: solo se fija por dónde va (no se avisa de lo viejo)
    if (l.id <= lastId) return;
    lastId = l.id;
    const actor = l.actor && l.actor.name ? l.actor : null;
    ipcRenderer.send('bk:notify', {
      title: actor ? actor.name : l.title, body: actor ? l.title : l.body,
      link: l.link || '', type: l.type || '', avatar: actor ? actor.avatar : ''
    });
  }
});
