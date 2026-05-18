(function(){
  const $ = id => document.getElementById(id);
  let extractedData = null, serverUrl = 'http://localhost:3000', dupeCandidate = null;

  function showState(id) {
    ['notNaukri','profileReady','saving','success','duplicate','updated','error'].forEach(s => $(s).style.display = 'none');
    if ($(id)) $(id).style.display = '';
  }

  function showAuth(authed, user) {
    const bar = $('authBar');
    if (authed && user) {
      bar.className = 'auth-bar authenticated';
      $('authText').innerHTML = '✓ ' + (user.name || user.email) + ' <a id="logoutLink" href="#" style="margin-left:8px;color:#7a746a;font-size:11px">logout</a>';
      $('loginPanel').style.display = 'none';
      $('mainContent').style.display = '';
      document.getElementById('logoutLink')?.addEventListener('click', async (e) => {
        e.preventDefault();
        await chrome.runtime.sendMessage({ action: 'logout' });
        showAuth(false);
      });
    } else {
      bar.className = 'auth-bar error';
      $('authText').textContent = 'Not logged in';
      $('loginPanel').style.display = '';
      $('mainContent').style.display = 'none';
    }
  }

  async function checkAuth() {
    const r = await chrome.runtime.sendMessage({ action: 'checkAuth' });
    showAuth(r?.authenticated, r?.user);
    return r?.authenticated;
  }

  $('loginBtn').addEventListener('click', async () => {
    const email = $('loginEmail').value.trim(), pw = $('loginPassword').value;
    if (!email || !pw) return;
    $('loginBtn').disabled = true; $('loginBtn').textContent = 'Signing in...'; $('loginError').style.display = 'none';
    const r = await chrome.runtime.sendMessage({ action: 'login', email, password: pw });
    $('loginBtn').disabled = false; $('loginBtn').textContent = 'Sign In';
    if (r?.success) { showAuth(true, r.user); extractAndPreview(); }
    else { $('loginError').textContent = r?.error || 'Login failed'; $('loginError').style.display = ''; }
  });
  $('loginPassword').addEventListener('keydown', e => { if (e.key === 'Enter') $('loginBtn').click(); });

  async function extractAndPreview() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.url?.includes('naukri.com')) { showState('notNaukri'); return; }
      let r;
      try { r = await chrome.tabs.sendMessage(tab.id, { action: 'extractCandidate' }); }
      catch (e) {
        $('notNaukri').innerHTML = '<div class="state-icon">🔄</div><h3>Refresh this page</h3><p>Please <b>refresh the Naukri tab</b> (Cmd+R) then click UpSource again.</p>';
        showState('notNaukri'); return;
      }
      if (!r?.success || !r?.data) { showState('notNaukri'); return; }
      extractedData = r.data;
      $('previewName').textContent = r.data.name || 'Unknown';
      $('previewDesignation').textContent = [r.data.currentDesignation, r.data.currentEmployer].filter(Boolean).join(' at ') || '—';
      $('previewEmail').textContent = r.data.email || '—';
      $('previewMobile').textContent = r.data.mobile || '—';
      $('previewLocation').textContent = r.data.currentLocation || '—';
      $('previewExp').textContent = r.data.totalExperience || '—';
      $('previewEmployer').textContent = r.data.currentEmployer || '—';
      $('previewCtc').textContent = r.data.currentCtc || '—';
      const sc = $('previewSkills'); sc.innerHTML = '';
      (r.data.skills || []).slice(0,10).forEach(s => { const c = document.createElement('span'); c.className='skill-chip'; c.textContent=s; sc.appendChild(c); });
      // CV badge
      const cb = document.getElementById("cvBadge");
      if (r.data.cvInfo?.available) { cb.textContent = r.data.cvData ? "📎 CV will be saved automatically" : "📎 CV available on Naukri"; cb.className = "cv-badge"; cb.style.display = "flex"; }
      else { cb.textContent = "No CV attached"; cb.className = "cv-badge no-cv"; cb.style.display = "flex"; }
      // Structured capture counts
      const wc = document.getElementById("workCount");
      const counts = [];
      if (r.data.workExperience?.length > 0) counts.push(r.data.workExperience.length + " work ex");
      if (r.data.itSkills?.length > 0) counts.push(r.data.itSkills.length + " IT skills");
      if (r.data.languages?.length > 0) counts.push(r.data.languages.length + " languages");
      if (r.data.educationHistory?.length > 0) counts.push(r.data.educationHistory.length + " education entries");
      if (counts.length > 0) { wc.textContent = "📋 Captured: " + counts.join(" • "); wc.style.display = "block"; }
      else { wc.style.display = "none"; }
      showState("profileReady");
    } catch(e) { console.error('[UpSource]', e); showState('notNaukri'); }
  }

  // ===== SAVE =====
  $('saveBtn').addEventListener('click', async () => {
    if (!extractedData) return;
    showState('saving');
    const r = await chrome.runtime.sendMessage({ action: 'capture', data: extractedData });
    if (r?.success) {
      $('successTitle').textContent = r.data?.possibleDuplicate ? 'Saved (Review Needed)' : 'Saved!';
      $('successMessage').textContent = r.message || 'Candidate added';
      if (r.data?._id) { $('viewLink').href = serverUrl+'/candidates/'+r.data._id; $('viewLink').style.display=''; }
      showState('success');
    } else if (r?.data?.duplicate) {
      // Show comparison view
      dupeCandidate = r.data.existingCandidate;
      const newData = r.data.newData || extractedData;
      $('dupeMessage').textContent = `Matched by ${r.data.matchType}`;
      if (dupeCandidate?._id) {
        $('dupeLink').href = serverUrl + '/candidates/' + dupeCandidate._id;
      }
      // Build changes list
      const changesEl = $('dupeChanges');
      changesEl.innerHTML = '';
      const fields = [
        { key: 'currentEmployer', label: 'Employer' },
        { key: 'currentDesignation', label: 'Title' },
        { key: 'currentCtc', label: 'CTC' },
        { key: 'expectedCtc', label: 'Exp CTC' },
        { key: 'totalExperience', label: 'Exp' },
        { key: 'currentLocation', label: 'Location' },
        { key: 'noticePeriod', label: 'Notice' },
        { key: 'mobile', label: 'Phone' },
        { key: 'highestDegree', label: 'Degree' },
      ];
      let hasChanges = false;
      for (const f of fields) {
        const oldVal = dupeCandidate[f.key] || '';
        const newVal = newData[f.key] || '';
        if (newVal && newVal !== '—' && newVal !== oldVal) {
          hasChanges = true;
          const row = document.createElement('div');
          row.className = 'dupe-row';
          row.innerHTML = `<span class="dupe-field">${f.label}</span><span class="dupe-old" title="${oldVal}">${oldVal || '—'}</span><span class="dupe-arrow">→</span><span class="dupe-new" title="${newVal}">${newVal}</span>`;
          changesEl.appendChild(row);
        }
      }
      if (!hasChanges) {
        changesEl.innerHTML = '<div style="padding:12px;text-align:center;color:#7a746a;font-size:12px">No field changes detected — profile is up to date.</div>';
        $('updateBtn').style.display = 'none';
      } else {
        $('updateBtn').style.display = '';
      }
      showState('duplicate');
    } else {
      $('errorMessage').textContent = r?.error || 'Unknown error';
      if (r?.needsLogin) { showAuth(false); return; }
      showState('error');
    }
  });

  // ===== UPDATE EXISTING =====
  $('updateBtn').addEventListener('click', async () => {
    if (!dupeCandidate?._id || !extractedData) return;
    $('updateBtn').disabled = true; $('updateBtn').textContent = '⏳ Updating...';
    const r = await chrome.runtime.sendMessage({
      action: 'refresh',
      candidateId: dupeCandidate._id,
      newData: extractedData,
    });
    $('updateBtn').disabled = false; $('updateBtn').textContent = '🔄 Update Profile';
    if (r?.success) {
      $('updatedTitle').textContent = r.data?.updated ? 'Profile Updated!' : 'Already Up to Date';
      $('updatedMessage').textContent = r.message || '';
      $('updatedLink').href = serverUrl + '/candidates/' + dupeCandidate._id;
      showState('updated');
    } else {
      $('errorMessage').textContent = r?.error || 'Update failed';
      showState('error');
    }
  });

  $('retryBtn').addEventListener('click', () => showState('profileReady'));

  $('settingsBtn').addEventListener('click', async () => {
    const r = await chrome.runtime.sendMessage({ action: 'getServerUrl' });
    $('serverUrlInput').value = r?.serverUrl || serverUrl;
    $('mainContent').style.display = $('loginPanel').style.display = 'none';
    $('settingsPanel').style.display = '';
  });
  $('saveSettings').addEventListener('click', async () => {
    const url = $('serverUrlInput').value.trim().replace(/\/$/,'');
    if (!url) return;
    await chrome.runtime.sendMessage({ action: 'setServerUrl', url });
    serverUrl = url; $('settingsPanel').style.display = 'none'; init();
  });
  $('cancelSettings').addEventListener('click', () => { $('settingsPanel').style.display = 'none'; init(); });

  async function init() {
    const r = await chrome.runtime.sendMessage({ action: 'getServerUrl' });
    serverUrl = r?.serverUrl || serverUrl;
    const authed = await checkAuth();
    if (authed) extractAndPreview();
  }
  init();
})();
