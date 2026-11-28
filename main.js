const { app, BrowserWindow, ipcMain, shell, Menu } = require('electron');
const path = require('path'), fs = require('fs');
const { Client } = require('minecraft-launcher-core');
const { Auth } = require('msmc');

const file = () => path.join(app.getPath('userData'), 'shard.json');
const root = () => path.join(app.getPath('appData'), '.shard');
const def = { profiles: [{ id: 1, name: 'Shard Standard', ver: '1.21.4' }], active: 1, set: { ram: 4, fs: false, close: false, java: '' } };
let st; try { st = { ...def, ...JSON.parse(fs.readFileSync(file())) }; } catch { st = def; }
const save = () => fs.writeFileSync(file(), JSON.stringify(st, null, 1));
let win, mc = null;
const logs = [];
const log = t => String(t).split(/\r?\n/).forEach(l => {
  if (!l.trim()) return;
  const x = '[' + new Date().toLocaleTimeString('de-DE') + '] ' + l;
  logs.push(x); if (logs.length > 3000) logs.shift();
  if (win && !win.isDestroyed()) win.webContents.send('ev', 'log', x);
});
process.on('uncaughtException', e => log('Fehler: ' + (e.stack || e)));
const view = () => ({ ...st, user: mc ? mc.name : null });
const dir = () => { const d = path.join(root(), 'profiles', String(st.active)); fs.mkdirSync(d, { recursive: true }); return d; };

function createWindow() {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1100, height: 700, minWidth: 900, minHeight: 600, backgroundColor: '#000000', icon: path.join(__dirname, 'icon.png'),
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#00000000', symbolColor: '#ffffff', height: 56 },
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true }
  });
  win.loadFile('index.html');
}

ipcMain.handle('state', () => view());
ipcMain.handle('logs', () => logs);
ipcMain.handle('clearLogs', () => { logs.length = 0; });
ipcMain.handle('save', (_, p) => { Object.assign(st, p); save(); return view(); });
ipcMain.handle('open', () => shell.openPath(dir()));
ipcMain.handle('logout', () => { mc = null; });
ipcMain.handle('login', async () => {
  try {
    log('Microsoft-Anmeldung gestartet ...');
    const x = await new Auth('select_account').launch('electron');
    mc = (await x.getMinecraft()).mclc();
    log('Angemeldet als ' + mc.name);
    return { name: mc.name };
  } catch (e) {
    log('Anmeldung fehlgeschlagen: ' + (e && e.message ? e.message : e)); return { error: 'Anmeldung fehlgeschlagen. Besitzt das Konto Minecraft Java?' }; }
});
ipcMain.handle('play', async () => {
  if (!mc) return { error: 'Bitte zuerst mit Microsoft anmelden.' };
  const p = st.profiles.find(x => x.id === st.active);
  if (!p) return { error: 'Kein Profil ausgewählt.' };
  const l = new Client(), send = (c, d) => win && win.webContents.send('ev', c, d);
  l.on('progress', e => send('progress', e));
  l.on('package-extract', () => send('status', 'Dateien werden entpackt …'));
  l.on('download-status', e => send('status', 'Lädt ' + (e.name || 'Dateien') + ' …'));
  l.on('debug', d => log(d));
  l.on('data', d => { log(d); send('status', 'Minecraft läuft.'); });
  l.on('close', c => { log('Minecraft beendet (Code ' + c + ')'); send('closed', c); if (win) win.show(); });
  log('Starte Minecraft ' + p.ver + ' ...');
  const o = {
    authorization: mc, root: root(), version: { number: p.ver, type: 'release' },
    memory: { max: st.set.ram + 'G', min: '1G' }, overrides: { gameDirectory: dir() }
  };
  if (st.set.fs) o.window = { fullscreen: true };
  if (st.set.java) o.javaPath = st.set.java;
  const proc = await l.launch(o);
  if (!proc) log('Start fehlgeschlagen. Java prüfen.');
  if (!proc) return { error: 'Start fehlgeschlagen. Ist Java installiert (für 1.21 Java 21)?' };
  if (st.set.close) win.hide();
  return { ok: 1 };
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
