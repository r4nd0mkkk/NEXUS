const statusEl = document.getElementById('liveStatus');
const control = document.getElementById('liveControl');
const unlock = document.getElementById('adminUnlock');
const alertEl = document.getElementById('liveAlert');
const editor = document.getElementById('editor');
const input = document.getElementById('input');
const publishButton = document.getElementById('publishButton');
const copyIpButton = document.getElementById('copyIpButton');
let currentLive = false;
let csrf = '';

function setLive(status) {
  currentLive = Boolean(status.live);
  document.body.classList.toggle('is-live', currentLive);
  statusEl.textContent = currentLive ? 'EM LIVE' : 'OFFLINE';
  statusEl.classList.toggle('live', currentLive);
  alertEl.hidden = !currentLive;
  control.textContent = currentLive ? 'ENCERRAR LIVE' : 'ENTRAR EM LIVE';
}
function activateOwnerArea(token) {
  csrf = token;
  unlock.hidden = true;
  control.hidden = false;
  editor.hidden = false;
}
async function fetchJson(url, options = {}) {
  const response = await fetch(url, { credentials: 'same-origin', ...options });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || 'Não foi possível concluir a ação.');
  return payload;
}
async function loadAnnouncement() {
  try {
    const notice = await fetchJson('/api/announcement');
    document.getElementById('date').textContent = notice.date;
    document.getElementById('text').textContent = notice.text;
  } catch { document.getElementById('date').textContent = 'INDISPONÍVEL'; }
}
async function unlockOwnerArea() {
  const token = window.prompt('Digite sua chave de administrador:');
  if (!token) return;
  try {
    const session = await fetchJson('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
    activateOwnerArea(session.csrf);
  } catch (error) { window.alert(error.message); }
}
async function publish() {
  const text = input.value.trim();
  if (!text) return;
  publishButton.disabled = true;
  try {
    await fetchJson('/api/announcement', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify({ text }) });
    input.value = '';
    await loadAnnouncement();
  } catch (error) { window.alert(error.message); }
  finally { publishButton.disabled = false; }
}
async function toggleLive() {
  control.disabled = true;
  try {
    const status = await fetchJson('/api/live', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify({ live: !currentLive }) });
    setLive(status);
  } catch (error) { window.alert(error.message); }
  finally { control.disabled = false; }
}
async function setupAdmin() {
  try {
    const admin = await fetchJson('/api/admin');
    if (admin.authorized && admin.csrf) activateOwnerArea(admin.csrf);
    else if (admin.canLogin) { unlock.hidden = false; unlock.addEventListener('click', unlockOwnerArea); }
  } catch { /* visitantes seguem vendo somente o conteúdo público */ }
}
function setupLiveEvents() {
  const events = new EventSource('/api/events');
  events.addEventListener('live', event => setLive(JSON.parse(event.data)));
}
copyIpButton.addEventListener('click', async () => {
  await navigator.clipboard.writeText('jogar.fornicity.com.br');
  copyIpButton.firstChild.textContent = '✓ IP COPIADO!';
});
publishButton.addEventListener('click', publish);
control.addEventListener('click', toggleLive);
loadAnnouncement();
fetchJson('/api/live').then(setLive).catch(() => {});
setupAdmin();
setupLiveEvents();
