/* Textos de la app de ordenador (lo que no es la web): menú del icono, sin conexión, actualizaciones. */
const T = {
  es: { open: 'Abrir {app}', quit: 'Salir', autostart: 'Abrir al iniciar el ordenador', offline: 'Sin conexión', offlineText: 'Comprueba tu conexión a internet. Lo intentamos otra vez solos en unos segundos.', retry: 'Reintentar', updTitle: 'Hay una versión nueva de {app}', updText: 'Se instalará al cerrar la app. ¿Reiniciar ahora?', updNow: 'Reiniciar ahora', updLater: 'Más tarde', reload: 'Recargar', back: 'Atrás', forward: 'Adelante', zoomIn: 'Ampliar', zoomOut: 'Reducir', zoomReset: 'Tamaño normal', fullscreen: 'Pantalla completa', running: '{app} sigue abierta aquí', runningText: 'Para salir del todo, usa «Salir» en este icono.' },
  en: { open: 'Open {app}', quit: 'Quit', autostart: 'Open when the computer starts', offline: 'No connection', offlineText: 'Check your internet connection. We will try again automatically in a few seconds.', retry: 'Try again', updTitle: 'A new version of {app} is available', updText: 'It will be installed when you close the app. Restart now?', updNow: 'Restart now', updLater: 'Later', reload: 'Reload', back: 'Back', forward: 'Forward', zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomReset: 'Actual size', fullscreen: 'Full screen', running: '{app} is still running here', runningText: 'To quit completely, use “Quit” in this icon.' },
  ar: { open: 'فتح {app}', quit: 'خروج', autostart: 'الفتح عند تشغيل الحاسوب', offline: 'لا يوجد اتصال', offlineText: 'تحقق من اتصالك بالإنترنت. سنحاول مجدداً تلقائياً بعد ثوانٍ.', retry: 'إعادة المحاولة', updTitle: 'يتوفر إصدار جديد من {app}', updText: 'سيُثبَّت عند إغلاق التطبيق. هل تريد إعادة التشغيل الآن؟', updNow: 'إعادة التشغيل الآن', updLater: 'لاحقاً', reload: 'إعادة التحميل', back: 'رجوع', forward: 'تقدّم', zoomIn: 'تكبير', zoomOut: 'تصغير', zoomReset: 'الحجم العادي', fullscreen: 'ملء الشاشة', running: 'لا يزال {app} مفتوحاً هنا', runningText: 'للخروج نهائياً، استخدم «خروج» في هذه الأيقونة.' },
  fr: { open: 'Ouvrir {app}', quit: 'Quitter', autostart: "Ouvrir au démarrage de l'ordinateur", offline: 'Pas de connexion', offlineText: 'Vérifiez votre connexion internet. Nouvel essai automatique dans quelques secondes.', retry: 'Réessayer', updTitle: 'Une nouvelle version de {app} est disponible', updText: "Elle sera installée à la fermeture de l'application. Redémarrer maintenant ?", updNow: 'Redémarrer maintenant', updLater: 'Plus tard', reload: 'Recharger', back: 'Retour', forward: 'Suivant', zoomIn: 'Agrandir', zoomOut: 'Réduire', zoomReset: 'Taille normale', fullscreen: 'Plein écran', running: '{app} reste ouverte ici', runningText: 'Pour quitter complètement, utilisez « Quitter » dans cette icône.' }
};

/** Idioma del ordenador si la app lo tiene; si no, el del sitio; si no, inglés. */
function pick(locale, siteLang) {
  const l = String(locale || '').slice(0, 2).toLowerCase();
  if (T[l]) return l;
  return T[siteLang] ? siteLang : 'en';
}

function make(lang, app) {
  const d = T[lang] || T.en;
  return (k) => String(d[k] || T.en[k] || k).replace('{app}', app);
}

module.exports = { pick, make, rtl: (lang) => lang === 'ar' };
