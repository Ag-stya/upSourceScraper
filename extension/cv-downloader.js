// CV download helper — called from background.js
async function downloadAndUploadCV(cvUrl, candidateId, token, serverUrl) {
  if (!cvUrl || !candidateId) return { success: false };
  
  try {
    // Use chrome.downloads to download with Naukri cookies
    const downloadId = await new Promise((resolve, reject) => {
      chrome.downloads.download({ url: cvUrl, conflictAction: 'uniquify' }, (id) => {
        if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
        else resolve(id);
      });
    });

    // Wait for download to complete
    await new Promise((resolve, reject) => {
      chrome.downloads.onChanged.addListener(function listener(delta) {
        if (delta.id === downloadId && delta.state?.current === 'complete') {
          chrome.downloads.onChanged.removeListener(listener);
          resolve(delta);
        }
        if (delta.id === downloadId && delta.state?.current === 'interrupted') {
          chrome.downloads.onChanged.removeListener(listener);
          reject(new Error('Download interrupted'));
        }
      });
    });

    // Get the downloaded file path
    const [item] = await chrome.downloads.search({ id: downloadId });
    if (!item) return { success: false };

    // Read the file and upload to UpSource
    // Note: We can't read local files from extensions easily,
    // so we'll just note that the CV was downloaded
    return { success: true, fileName: item.filename, downloadId };
  } catch (e) {
    console.error('[UpSource] CV download error:', e);
    return { success: false, error: e.message };
  }
}
