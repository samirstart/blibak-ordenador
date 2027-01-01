/*
 * Cómo se crean los instaladores (electron-builder). Los datos salen de blibak.json,
 * que prepara el panel de Blibak: nombre, identificador, nombre de los archivos y
 * (si lo hay) el repositorio de GitHub donde se publican las versiones nuevas.
 *
 * Nombres fijos de los archivos (sin número de versión) para que el enlace
 * «…/releases/latest/download/<archivo>» de GitHub lleve siempre a la última:
 *   Windows  <fileName>-Windows.exe
 *   Mac      <fileName>-Mac.dmg  (+ .zip para las actualizaciones)
 *   Linux    <fileName>-Linux.AppImage  y  <fileName>-Linux.deb
 */
const cfg = require('./blibak.json');
const [owner, repo] = String(cfg.updateRepo || '').split('/');
const signMac = !!(process.env.CSC_LINK || process.env.CSC_NAME);   // sin certificado de Apple, sin firmar

module.exports = {
  appId: cfg.appId,
  productName: cfg.appName,
  copyright: '© ' + new Date().getFullYear() + ' ' + cfg.appName,
  directories: { output: 'dist', buildResources: 'build' },
  files: ['src/**/*', 'blibak.json', 'package.json'],
  asar: true,

  win: {
    target: [{ target: 'nsis', arch: ['x64'] }],
    icon: 'build/icon.png',
    artifactName: cfg.fileName + '-Windows.${ext}'
  },
  // Instalación con pasos (no de un clic): elegir carpeta, accesos directos y abrir al terminar
  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: cfg.appName,
    uninstallDisplayName: cfg.appName,
    runAfterFinish: true,
    deleteAppDataOnUninstall: false,
    installerIcon: 'build/icon.ico',
    uninstallerIcon: 'build/icon.ico',
    installerSidebar: 'build/installerSidebar.bmp',
    uninstallerSidebar: 'build/installerSidebar.bmp',
    installerHeader: 'build/installerHeader.bmp',
    multiLanguageInstaller: true,
    installerLanguages: ['es_ES', 'en_US', 'ar_SA', 'fr_FR']
  },

  mac: {
    target: [{ target: 'dmg', arch: ['universal'] }, { target: 'zip', arch: ['universal'] }],
    icon: 'build/icon.png',
    category: 'public.app-category.social-networking',
    artifactName: cfg.fileName + '-Mac.${ext}',
    identity: signMac ? undefined : null,
    hardenedRuntime: signMac,
    extendInfo: {
      NSMicrophoneUsageDescription: 'Para hablar en las llamadas.',
      NSCameraUsageDescription: 'Para las videollamadas y hacer fotos.'
    }
  },
  dmg: {
    title: cfg.appName,
    background: 'build/background.png',
    window: { width: 540, height: 380 },
    contents: [{ x: 140, y: 190 }, { x: 400, y: 190, type: 'link', path: '/Applications' }]
  },

  linux: {
    target: [{ target: 'AppImage', arch: ['x64'] }, { target: 'deb', arch: ['x64'] }],
    icon: 'build/icon.png',
    category: 'Network',
    artifactName: cfg.fileName + '-Linux.${ext}',
    synopsis: cfg.appName
  },

  // Actualizaciones automáticas: solo si hay un repositorio de GitHub en blibak.json
  publish: owner && repo ? [{ provider: 'github', owner, repo, releaseType: 'release' }] : null
};
