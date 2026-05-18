const DEFAULT_SERVER = 'http://localhost:3000';
async function getServerUrl() { const r = await chrome.storage.local.get('serverUrl'); return r.serverUrl || DEFAULT_SERVER; }
async function getStoredToken() { const r = await chrome.storage.local.get('authToken'); return r.authToken || null; }
async function storeAuth(token, user) { await chrome.storage.local.set({ authToken: token, authUser: user }); }
async function clearAuth() { await chrome.storage.local.remove(['authToken', 'authUser']); }
function authHeaders(token) { return { 'Content-Type': 'application/json', 'X-Session-Token': token }; }

async function login(email, password) {
  const serverUrl = await getServerUrl();
  try {
    const r = await fetch(serverUrl + '/api/auth/extension-login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await r.json();
    if (data.success) { await storeAuth(data.token, data.user); return { success: true, user: data.user }; }
    return { success: false, error: data.error || 'Login failed' };
  } catch (e) { return { success: false, error: 'Cannot reach server' }; }
}

async function checkAuth() {
  const token = await getStoredToken();
  if (!token) return { authenticated: false };
  const serverUrl = await getServerUrl();
  try {
    const r = await fetch(serverUrl + '/api/auth/check', { headers: authHeaders(token) });
    const d = await r.json();
    if (d.success) return { authenticated: true, user: d.user };
    await clearAuth(); return { authenticated: false };
  } catch { return { authenticated: false }; }
}

async function captureCandidate(data) {
  const token = await getStoredToken();
  if (!token) return { success: false, error: 'Not logged in.', needsLogin: true };
  const serverUrl = await getServerUrl();
  try {
    const r = await fetch(serverUrl + '/api/candidates/capture', { method: 'POST', headers: authHeaders(token), body: JSON.stringify(data) });
    return await r.json();
  } catch(e) { return { success: false, error: 'Cannot reach server.' }; }
}

async function refreshCandidate(candidateId, newData) {
  const token = await getStoredToken();
  if (!token) return { success: false, error: 'Not logged in.', needsLogin: true };
  const serverUrl = await getServerUrl();
  try {
    const r = await fetch(serverUrl + '/api/candidates/refresh', {
      method: 'POST', headers: authHeaders(token),
      body: JSON.stringify({ candidateId, newData }),
    });
    return await r.json();
  } catch(e) { return { success: false, error: 'Cannot reach server.' }; }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'login') { login(msg.email, msg.password).then(sendResponse); return true; }
  if (msg.action === 'logout') { clearAuth().then(() => sendResponse({ success: true })); return true; }
  if (msg.action === 'capture') { captureCandidate(msg.data).then(sendResponse); return true; }
  if (msg.action === 'refresh') { refreshCandidate(msg.candidateId, msg.newData).then(sendResponse); return true; }
  if (msg.action === 'checkAuth') { checkAuth().then(sendResponse); return true; }
  if (msg.action === 'getStoredUser') { chrome.storage.local.get('authUser').then(r => sendResponse(r.authUser || null)); return true; }
  if (msg.action === 'profileDetected') { chrome.action.setBadgeText({ text: '●', tabId: sender.tab?.id }); chrome.action.setBadgeBackgroundColor({ color: '#2d9d6f' }); }
  if (msg.action === 'getServerUrl') { getServerUrl().then(url => sendResponse({ serverUrl: url })); return true; }
  if (msg.action === 'setServerUrl') { chrome.storage.local.set({ serverUrl: msg.url }).then(() => sendResponse({ success: true })); return true; }
});
chrome.tabs.onActivated.addListener(() => chrome.action.setBadgeText({ text: '' }));
