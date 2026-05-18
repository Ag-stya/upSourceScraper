(function(){
  'use strict';
  const CONFIG = window.UPSOURCE_CONFIG;
  if (!CONFIG) return;

  // Resdex/Naukri renders many profile sections lazily while scrolling.
  // We collect text snapshots during the scroll pass, then parse the merged text.
  // This prevents losing work-experience entries that are mounted only temporarily.
  const PAGE_TEXT_SNAPSHOTS = new Set();
  const WORK_TEXT_SNAPSHOTS = new Set();

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  function isProfilePage() { return CONFIG.profileUrlPatterns.some(p => p.test(window.location.href)); }

  const BAD_NAMES = /^(key skills|profile detail|attached cv|similar profiles|education|experience|employment|summary|personal details|it skills|projects|certifications|recruiters also viewed|ai matched|add to|send nvite|schedule|call candidate|whatsapp|view phone|profile|resdex|naukri|jobs|reports|responses|print|report|save|download|prev|next|view all|no comments|add comments|modified|active)/i;
  const SECTION_STOP = /^(key skills|education|employment|work experience|experience|it skills|projects|certifications|profile summary|personal details|desired job detail|other details|languages known|attached cv|resume|similar profiles|recruiters also viewed|ai matched)/i;

  function cleanText(value) {
    return String(value || '')
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n[ \t]+/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .trim();
  }

  function toLines(text) {
    return cleanText(text)
      .split(/\n+/)
      .map((line) => cleanText(line))
      .filter(Boolean);
  }

  function uniqBy(items, keyFn) {
    const seen = new Set();
    const out = [];
    for (const item of items) {
      const key = keyFn(item).toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
    return out;
  }

  function getSingleProfileTextSnapshot() {
    let root = document.querySelector('main') || document.body;
    let text = root.innerText || document.body.innerText || '';

    // Naukri keeps right-side similar-profile cards in the same page text. Cut them out.
    const cuts = [
      'AI matched similar profiles',
      'Recruiters also viewed',
      'Similar profiles found',
      'View all similar profiles',
      'Similar profiles',
    ];
    for (const cut of cuts) {
      const idx = text.toLowerCase().indexOf(cut.toLowerCase());
      if (idx > 300) {
        text = text.substring(0, idx);
        break;
      }
    }
    return cleanText(text);
  }

  function rememberCurrentPageText() {
    const snapshot = getSingleProfileTextSnapshot();
    if (snapshot && snapshot.length > 100) PAGE_TEXT_SNAPSHOTS.add(snapshot);
    rememberCurrentWorkText();
    return snapshot;
  }

  function directOwnText(el) {
    if (!el) return '';
    return Array.from(el.childNodes || [])
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => cleanText(node.textContent))
      .filter(Boolean)
      .join(' ');
  }

  function findWorkSectionTextFromBlock(rawText) {
    const lines = toLines(rawText);
    if (!lines.length) return '';

    const start = lines.findIndex((line) => /^work\s+experience$/i.test(line));
    if (start < 0) return '';

    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) {
      if (/^(education|it skills|tool experience|projects|certifications|other details|languages known|personal details|desired job detail|key skills|attached cv|resume|similar profiles|recruiters also viewed)$/i.test(lines[i])) {
        end = i;
        break;
      }
    }

    const section = lines.slice(start, end).join('\n');
    return section.length > 25 ? cleanText(section) : '';
  }

  function rememberCurrentWorkText() {
    try {
      const bodySection = findWorkSectionTextFromBlock(document.body.innerText || '');
      if (bodySection) WORK_TEXT_SNAPSHOTS.add(bodySection);

      // DOM-specific fallback: find the visible "Work experience" heading and save
      // its nearest useful parent. This handles Resdex virtual/lazy DOM where only
      // currently visible work cards are mounted while scrolling.
      const elements = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6,div,section,article,span,p'));
      for (const el of elements) {
        const own = directOwnText(el) || cleanText(el.textContent);
        if (!/^work\s+experience$/i.test(own)) continue;

        let node = el;
        for (let depth = 0; depth < 7 && node; depth++, node = node.parentElement) {
          const text = cleanText(node.innerText || '');
          if (!text || text.length < 40) continue;
          if (!/work\s+experience/i.test(text)) continue;
          if (text.length > 22000) continue;

          const section = findWorkSectionTextFromBlock(text) || text;
          if (section && section.length > 40) WORK_TEXT_SNAPSHOTS.add(section);
        }
      }
    } catch (e) {
      console.warn('[UpSource] Work snapshot capture failed:', e);
    }
  }

  function getProfileText() {
    rememberCurrentPageText();
    const joined = Array.from(PAGE_TEXT_SNAPSHOTS).join('\n\n--- UPSOURCE SNAPSHOT ---\n\n');
    return cleanText(joined || getSingleProfileTextSnapshot());
  }

  async function ensureLazySectionsLoaded() {
    // Resdex often lazy-loads or virtualizes deeper sections only after scrolling.
    // Important: we capture text at every scroll stop, not just after scrolling ends.
    const startX = window.scrollX;
    const startY = window.scrollY;
    rememberCurrentPageText();

    let lastHeight = 0;
    for (let pass = 0; pass < 3; pass++) {
      const height = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
      const step = Math.max(420, Math.floor(height / 10));
      for (let y = 0; y <= height; y += step) {
        window.scrollTo(0, y);
        await wait(180);
        rememberCurrentPageText();
      }
      window.scrollTo(0, height);
      await wait(350);
      rememberCurrentPageText();

      const nextHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
      if (nextHeight === lastHeight) break;
      lastHeight = nextHeight;
    }

    window.scrollTo(startX, startY);
    await wait(250);
    rememberCurrentPageText();
  }

  function sectionLines(text, startRegex, stopRegexes = []) {
    const lines = toLines(text);
    const startIndex = lines.findIndex((line) => startRegex.test(line));
    if (startIndex < 0) return [];
    const out = [];
    for (let i = startIndex + 1; i < lines.length; i++) {
      const line = lines[i];
      if (stopRegexes.some((r) => r.test(line))) break;
      out.push(line);
    }
    return out;
  }

  function findValueAfterLabel(lines, labelRegex) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (labelRegex.test(line)) {
        const inline = line.replace(labelRegex, '').replace(/^[:\-\s]+/, '').trim();
        if (inline && !labelRegex.test(inline)) return inline;
        for (let j = i + 1; j < Math.min(lines.length, i + 4); j++) {
          if (lines[j] && !SECTION_STOP.test(lines[j])) return lines[j];
        }
      }
    }
    return '';
  }

  async function revealPhone() {
    for (const btn of document.querySelectorAll('button, a, span')) {
      if (/view phone|view number|view contact/i.test(btn.textContent || '')) {
        btn.click();
        await wait(1500);
        return;
      }
    }
  }

  function extractName() {
    const bc = document.querySelector('[class*="breadcrumb"], nav[aria-label="breadcrumb"]');
    if (bc) {
      const links = bc.querySelectorAll('a, span');
      for (let i = links.length - 1; i >= 0; i--) {
        const t = cleanText(links[i].textContent);
        if (t && t.length > 2 && t.length < 50 && /^[A-Z][a-z]/.test(t) && !BAD_NAMES.test(t) && !/\d{3,}|found|profile|home|search/i.test(t)) return t;
      }
    }
    const titleText = cleanText(document.title.replace(/\s*[|\-–—].*$/, ''));
    if (titleText && titleText.length > 2 && titleText.length < 50 && /^[A-Z]/.test(titleText) && !BAD_NAMES.test(titleText)) return titleText;
    const bodyStart = (document.body.innerText || '').substring(0, 600);
    const bcMatch = bodyStart.match(/(?:profiles?\s+found|Similar\s+profiles)\s*(?:>|›|»)\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/);
    if (bcMatch) return cleanText(bcMatch[1]);
    const profileText = getProfileText();
    for (const el of document.querySelectorAll('h1, h2, h3')) {
      const t = cleanText(el.textContent);
      if (t && t.length > 2 && t.length < 50 && /^[A-Z][a-z]/.test(t) && !BAD_NAMES.test(t) && profileText.includes(t)) return t;
    }
    return '';
  }

  function extractEmail(text) {
    const all = text.match(/[\w.-]+@[\w.-]+\.\w{2,}/g) || [];
    return (all.find(e => !/posterity\.in|naukri\.com|info@|support@|admin@|no-?reply/i.test(e)) || '').toLowerCase();
  }

  function extractPhone(text) {
    for (const a of document.querySelectorAll('a[href^="tel:"]')) {
      const p = a.getAttribute('href').replace('tel:', '').replace(/[\s-+]/g, '');
      if (p.length >= 10) {
        let c = p;
        if (c.startsWith('91') && c.length === 12) c = c.slice(2);
        return c;
      }
    }
    const m1 = text.match(/(\d{10})\s*\(M\)/); if (m1) return m1[1];
    const m2 = text.match(/\+91[\s-]*(\d{10})/); if (m2) return m2[1];
    const m3 = text.match(/(?:phone|mobile)[:\s]*(?:\+?91[\s-]?)?(\d{10})/i); if (m3) return m3[1];
    const m4 = text.match(/\b([6-9]\d{9})\b/); if (m4) return m4[1];
    return '';
  }

  function extractExperience(text) {
    const header = text.substring(0, 900);
    const m = header.match(/(\d{1,2}\s*y(?:\s*\d{1,2}\s*m)?)\b/i);
    if (m) return cleanText(m[1]);
    return '';
  }

  function extractCTC(text) {
    let cur = '', exp = '';
    const full = text.match(/₹\s*(\d+\.?\d*)\s*(?:Lacs?|Lakhs?|LPA)\s*(?:\(expects?:\s*₹\s*(\d+\.?\d*)\s*(?:Lacs?|Lakhs?|LPA)\))?/i);
    if (full) {
      cur = '₹ ' + full[1] + ' Lacs';
      if (full[2]) exp = '₹ ' + full[2] + ' Lacs';
    }
    if (!cur) {
      const m = text.match(/(?:current\s*ctc|ctc)[:\s]*₹?\s*(\d+\.?\d*)\s*(?:Lacs?|Lakhs?|LPA)/i);
      if (m) cur = '₹ ' + m[1] + ' Lacs';
    }
    if (!exp) {
      const m = text.match(/expects?[:\s]*₹?\s*(\d+\.?\d*)\s*(?:Lacs?|Lakhs?|LPA)/i);
      if (m) exp = '₹ ' + m[1] + ' Lacs';
    }
    return { currentCtc: cur, expectedCtc: exp };
  }

  function normalizeRoleLine(line) {
    return cleanText(line)
      .replace(/\u00a0/g, ' ')
      // Naukri/Resdex frequently renders role + company in broken forms:
      // "Product ManageratNucleusTeq", "Product Manager atNucleusTeq",
      // "Product Managerat NucleusTeq". Normalize all of them to " at ".
      .replace(/([A-Za-z0-9)\/])\s*at(?=[A-Z][A-Za-z0-9&])/g, '$1 at ')
      .replace(/\bat(?=[A-Z][A-Za-z0-9&])/g, 'at ')
      .replace(/([A-Za-z0-9)\/])at\s+([A-Z][A-Za-z0-9&])/g, '$1 at $2')
      .replace(/\s+at\s+/gi, ' at ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stripInlineLabel(line) {
    return cleanText(line)
      .replace(/^(role|title|designation|company|organisation|organization|employer|duration|period|tenure)\s*[:\-]?\s*/i, '')
      .trim();
  }

  function isWorkMetaLabel(line) {
    return /^(role|title|designation|company|organisation|organization|employer|duration|period|tenure|from|to)$/i.test(cleanText(line));
  }

  function isTimelineOrDateOnly(line) {
    const text = cleanText(line);
    if (!text) return false;
    if (/^(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*'?\d{2,4}$/i.test(text)) return true;
    if (/^(?:19|20)\d{2}$/i.test(text)) return true;
    if (/^(?:\d+\s*y(?:\s*\d+\s*m)?|\d+\s*m)$/i.test(text)) return true;
    if (/^[\s•\-\.\|]+$/.test(text)) return true;
    return false;
  }

  function isLikelyRoleOnlyLine(line) {
    const text = stripInlineLabel(normalizeRoleLine(line));
    if (!text || text.length < 3 || text.length > 130) return false;
    if (BAD_NAMES.test(text) || SECTION_STOP.test(text)) return false;
    if (isResumeBullet(text) || isStrongWorkPeriod(text) || isTimelineOrDateOnly(text)) return false;
    if (/@|\+?91|\b[6-9]\d{9}\b|₹|lacs?|lakhs?|lpa/i.test(text)) return false;
    if (/^(company|employer|organisation|organization|duration|period|tenure|role|designation)$/i.test(text)) return false;
    if (/[.!?]$/.test(text) && text.split(/\s+/).length > 5) return false;
    if (text.split(/\s+/).length > 12) return false;
    return hasRoleSignal(text);
  }

  function isLikelyCompanyLine(line) {
    let text = stripInlineLabel(normalizeRoleLine(line));
    if (!text || text.length < 2 || text.length > 140) return false;
    if (BAD_NAMES.test(text) || SECTION_STOP.test(text)) return false;
    if (isResumeBullet(text) || isStrongWorkPeriod(text) || isTimelineOrDateOnly(text)) return false;
    if (/@|\+?91|\b[6-9]\d{9}\b|₹|lacs?|lakhs?|lpa/i.test(text)) return false;
    if (/^(role|title|designation|company|duration|period|tenure)$/i.test(text)) return false;
    if (/[.!?]$/.test(text) && text.split(/\s+/).length > 6) return false;
    if (text.split(/\s+/).length > 10) return false;
    return true;
  }

  function nextUsefulLine(lines, fromIndex, maxOffset = 6) {
    for (let j = fromIndex; j < Math.min(lines.length, fromIndex + maxOffset + 1); j++) {
      const raw = cleanText(lines[j] || '');
      if (!raw) continue;
      if (isWorkMetaLabel(raw)) continue;
      return { index: j, line: stripInlineLabel(raw) };
    }
    return null;
  }

  function isResumeBullet(line) {
    const text = cleanText(line);
    if (!text) return false;
    if (/^[•\-?]/.test(text)) return true;
    if (/^(owned|delivered|developed|managed|spearheaded|pioneered|prepared|collaborated|introduced|directed|recognized|led|analyzed|implemented|created|built|worked|responsible|handled|driving|designed|improved|reduced|increased|brought|partnering|targeting|monitoring|fostered|prepared|reported|presented)\b/i.test(text)) return true;
    if (/[.!?]$/.test(text) && text.split(/\s+/).length > 7) return true;
    return false;
  }

  function hasRoleSignal(title) {
    return /\b(product|project|program|manager|management|engineer|developer|consultant|analyst|scientist|architect|lead|head|director|designer|researcher|executive|specialist|associate|officer|administrator|admin|sales|marketing|data|ai|ml|software|technical|technology|business|founder|president|vp|avp|intern|trainee|qa|test|sdet|devops|scrum|agile|delivery|operations|strategy|growth|pre\s*sales|presales)\b/i.test(title);
  }

  function stripPeriodFromCompany(companyText) {
    let company = cleanText(companyText);
    let period = '';

    // Inline formats occasionally happen after DOM merging.
    const periodMatch = company.match(/\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*'?\d{2,4}\s*(?:till|to|-)\s*(?:Present|Current|Now|Date|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*'?\d{2,4})(?:\s*\([^)]*\))?|(?:since|from)\s+(?:\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*'?\d{2,4}).*)$/i);
    if (periodMatch) {
      period = cleanText(periodMatch[1]);
      company = cleanText(company.slice(0, periodMatch.index));
    }

    company = company
      .replace(/\s+(?:since|from)\s+.*$/i, '')
      .replace(/\s+\d{4}\s*$/i, '')
      .replace(/[,:;\-–—]+$/g, '')
      .trim();

    return { company, period };
  }

  function parseRoleLine(line) {
    const original = normalizeRoleLine(line);
    if (!original || original.length < 4 || original.length > 220) return null;
    if (isResumeBullet(original)) return null;
    if (/^(gap|career break|education|it skills|tool experience|languages known|personal details|desired job detail)$/i.test(original)) return null;
    if (!/\bat\b/i.test(original)) return null;

    // Use the LAST role/company separator, because role titles can contain "Data",
    // and some company names/titles include short connector tokens.
    const matches = Array.from(original.matchAll(/\bat\b/gi));
    for (let mi = matches.length - 1; mi >= 0; mi--) {
      const index = matches[mi].index;
      const before = cleanText(original.slice(0, index));
      const after = cleanText(original.slice(index + 2));
      if (!before || !after) continue;

      const { company, period } = stripPeriodFromCompany(after);
      const title = stripInlineLabel(before.replace(/^current\s+/i, ''));

      if (!title || !company) continue;
      if (title.length > 120 || company.length > 120) continue;
      if (title.split(/\s+/).length > 12) continue;
      if (!hasRoleSignal(title)) continue;
      if (/^(the|a|an|and|or|with|for|to|in|on|by|using|including)$/i.test(company)) continue;
      if (BAD_NAMES.test(title) || BAD_NAMES.test(company)) continue;
      if (/similar|profiles|view all|active in|download cv|send nvite|schedule video|recruiters/i.test(`${title} ${company}`)) continue;

      return { title, company, inlinePeriod: period };
    }
    return null;
  }

  function looksLikePeriod(line) {
    const text = cleanText(line);
    return /(?:\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*'?\d{2,4}\b|\b(?:19|20)\d{2}\b|\btill\b|\bpresent\b|\bcurrent\b|\bsince\b|\bfrom\b|\d+\s*y|\d+\s*m)/i.test(text);
  }

  function isStrongWorkPeriod(line) {
    const text = cleanText(line);
    return /(?:\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*'?\d{2,4}\b.*\b(?:till|to|-)\b|\b(?:since|from)\b\s+(?:\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*'?\d{2,4})|\(\s*\d+\s*y|\b\d+\s*y\s*\d*\s*m?\b)/i.test(text);
  }

  function extractDesignationEmployer(text) {
    const lines = toLines(text).slice(0, 80);
    for (const line of lines) {
      const parsed = parseRoleLine(line);
      if (parsed && parsed.title && parsed.company && parsed.title.length < 100 && parsed.company.length < 120 && !BAD_NAMES.test(parsed.title)) {
        return { designation: parsed.title, employer: parsed.company };
      }
    }
    return { designation: '', employer: '' };
  }

  function extractLocation(text) {
    for (const el of document.querySelectorAll('[class*="location" i]')) {
      const t = cleanText(el.textContent);
      if (t && t.length > 1 && t.length < 80 && /^[A-Z]/.test(t)) return t.replace(/\s*\(prefers.*$/i, '');
    }
    const lines = toLines(text).slice(0, 80);
    for (const line of lines) {
      const m = line.match(/(?:location|current location)[:\s]+([A-Z][A-Za-z /,.-]{2,80})/i);
      if (m) return cleanText(m[1]).replace(/\s*\(prefers.*$/i, '');
    }
    return '';
  }

  function extractDegree(text) {
    const m = text.match(/(?:highest\s*degree|qualification)\s+(.+?)(?:\n|$)/i);
    if (m && m[1].length > 2 && m[1].length < 160 && !/key skill|profile|attached/i.test(m[1])) return cleanText(m[1]);
    const known = text.match(/((?:B\.?Tech|M\.?Tech|B\.?E\.?|M\.?E\.?|MBA|PGDM|MCA|BCA|B\.?Sc|M\.?Sc|MS|Ph\.?D|PG\s*Diploma|Diploma|B\.?Com|M\.?Com)[^\n]{0,120})/i);
    if (known) return cleanText(known[1]);
    return '';
  }

  function extractNotice(text) {
    const lines = toLines(text);
    const direct = findValueAfterLabel(lines, /^(notice\s*period|notice)$/i);
    if (direct) return direct;
    const m = text.match(/(\d+\s*Months?)\s/i); if (m) return cleanText(m[1]);
    const m2 = text.match(/\b(immediate|serving notice)\b/i); if (m2) return cleanText(m2[1]);
    return '';
  }

  function extractPrefLocations(text) {
    const m = text.match(/pref(?:erred)?\.?\s*locations?\s+(.+?)(?:\n|$)/i);
    if (m) return m[1].split(/[,+]/).map(s => s.replace(/\d+\s*more/i, '').trim()).filter(s => s && s.length > 1);
    const line = toLines(text).find((l) => /prefers/i.test(l) && /[A-Za-z]/.test(l));
    if (line) {
      const inner = line.match(/prefers\s+(.+?)(?:\)|$)/i)?.[1] || '';
      return inner.split(/[,/]/).map((s) => cleanText(s)).filter(Boolean);
    }
    return [];
  }

  function extractProfileSummary(text) {
    const lines = sectionLines(text, /^profile summary$/i, [/^(key skills|education|employment|work experience|it skills|projects|certifications|personal details|desired job detail)/i]);
    return cleanText(lines.join('\n')).slice(0, 4000);
  }

  function isLikelyWorkHeading(line) {
    return !!parseRoleLine(line);
  }

  function getWorkScopes(text) {
    const scopes = [];
    const blocks = [
      ...Array.from(WORK_TEXT_SNAPSHOTS),
      ...String(text || '').split(/--- UPSOURCE SNAPSHOT ---/),
    ];

    for (const block of blocks) {
      const explicitSection = findWorkSectionTextFromBlock(block);
      const source = explicitSection || block;
      const lines = toLines(source);
      if (!lines.length) continue;

      const start = lines.findIndex((line) => /^work\s+experience$/i.test(line));
      let candidateLines = start >= 0 ? lines.slice(start + 1) : lines;

      const end = candidateLines.findIndex((line) => /^(education|it skills|tool experience|projects|certifications|other details|languages known|personal details|desired job detail|key skills|attached cv|resume|similar profiles|recruiters also viewed)$/i.test(line));
      if (end >= 0) candidateLines = candidateLines.slice(0, end);

      // Keep useful lines only, but do not remove labels because labeled parsing needs them.
      candidateLines = candidateLines
        .map((line) => cleanText(line))
        .filter(Boolean)
        .filter((line) => !/^(add to|send nvite|set reminder|forward|schedule video call|view all similar profiles|active today|active in)/i.test(line));

      if (candidateLines.length) scopes.push(candidateLines);
    }

    return scopes;
  }

  function getNearbyPeriod(lines, index) {
    // Work cards may be rendered as:
    // Role
    // Company
    // Nov '24 till Apr '26 (1y 5m)
    // or with labels between them. Search a little wider and ignore labels.
    for (let offset = 0; offset <= 9; offset++) {
      const candidate = stripInlineLabel(cleanText(lines[index + offset] || ''));
      if (!candidate) continue;
      if (offset > 0 && parseRoleLine(candidate)) return '';
      if (isStrongWorkPeriod(candidate)) return candidate;
    }
    for (let offset = 1; offset <= 2; offset++) {
      const candidate = stripInlineLabel(cleanText(lines[index - offset] || ''));
      if (candidate && isStrongWorkPeriod(candidate)) return candidate;
    }
    return '';
  }

  function parseSeparateRoleCompanyAt(lines, index) {
    const rawRole = stripInlineLabel(cleanText(lines[index] || ''));
    if (!isLikelyRoleOnlyLine(rawRole)) return null;

    // Try next useful line as company. This handles role/company rendered on
    // separate lines, which is the main reason older patches returned 0 rows.
    for (let offset = 1; offset <= 7; offset++) {
      const companyIndex = index + offset;
      let rawCompany = cleanText(lines[companyIndex] || '');
      if (!rawCompany) continue;
      if (isWorkMetaLabel(rawCompany)) continue;

      // If we hit a period before a company, this role block is not structured enough.
      if (isStrongWorkPeriod(rawCompany)) break;
      if (parseRoleLine(rawCompany)) break;

      rawCompany = stripInlineLabel(rawCompany).replace(/^at\s+/i, '');
      const { company, period: inlinePeriod } = stripPeriodFromCompany(rawCompany);
      if (!isLikelyCompanyLine(company)) continue;

      const combined = parseRoleLine(`${rawRole} at ${company}`);
      if (!combined) continue;

      const period = inlinePeriod || getNearbyPeriod(lines, companyIndex + 1) || getNearbyPeriod(lines, companyIndex);
      if (!period || !isStrongWorkPeriod(period)) continue;

      return {
        title: combined.title,
        company: combined.company,
        period,
        headingIndex: index,
        afterIndex: Math.max(companyIndex, index),
      };
    }

    return null;
  }

  function parseLabeledRoleCompanyAt(lines, index) {
    const line = cleanText(lines[index] || '');
    if (!/^(role|title|designation)\s*[:\-]?/i.test(line)) return null;

    const roleObj = nextUsefulLine(lines, index + 1, 4);
    if (!roleObj || !isLikelyRoleOnlyLine(roleObj.line)) return null;

    let companyObj = null;
    for (let j = roleObj.index + 1; j < Math.min(lines.length, roleObj.index + 9); j++) {
      const raw = cleanText(lines[j] || '');
      if (!raw) continue;
      if (/^(company|organisation|organization|employer)\s*[:\-]?/i.test(raw)) {
        companyObj = nextUsefulLine(lines, j + 1, 4);
        break;
      }
      if (!isWorkMetaLabel(raw) && isLikelyCompanyLine(raw)) {
        companyObj = { index: j, line: stripInlineLabel(raw) };
        break;
      }
    }
    if (!companyObj || !isLikelyCompanyLine(companyObj.line)) return null;

    const combined = parseRoleLine(`${roleObj.line} at ${companyObj.line}`);
    if (!combined) return null;

    const period = getNearbyPeriod(lines, companyObj.index) || getNearbyPeriod(lines, roleObj.index);
    if (!period || !isStrongWorkPeriod(period)) return null;

    return {
      title: combined.title,
      company: combined.company,
      period,
      headingIndex: index,
      afterIndex: companyObj.index,
    };
  }

  function parseWorkHeadingAt(lines, index) {
    const rawLine = cleanText(lines[index] || '');
    if (!rawLine || BAD_NAMES.test(rawLine) || rawLine.length > 260) return null;

    // Format A: "Product ManageratNucleusTeq Inc" / "Product Manager at NucleusTeq Inc"
    const inline = parseRoleLine(rawLine);
    if (inline) {
      const period = inline.inlinePeriod || getNearbyPeriod(lines, index + 1) || getNearbyPeriod(lines, index);
      if (period && isStrongWorkPeriod(period)) {
        return {
          title: inline.title,
          company: inline.company,
          period,
          headingIndex: index,
          afterIndex: index,
        };
      }
    }

    // Format B: labeled/separate lines: Role -> Product Manager -> Company -> Siemens -> Date
    const labeled = parseLabeledRoleCompanyAt(lines, index);
    if (labeled) return labeled;

    // Format C: separate lines: Product Manager / Siemens / Nov '24 till Apr '26
    const separate = parseSeparateRoleCompanyAt(lines, index);
    if (separate) return separate;

    return null;
  }

  function shouldStopWorkDescription(line, cursorStarted) {
    if (!line) return false;
    if (/^(education|it skills|tool experience|projects|certifications|other details|languages known|personal details|desired job detail|key skills|attached cv|resume|similar profiles|recruiters also viewed)$/i.test(line)) return true;
    if (cursorStarted && parseRoleLine(line)) return true;
    if (/^\d+\s+year\s+\d+\s+months?\s+gap/i.test(line)) return true;
    if (/^(skill|version|last used|experience)$/i.test(line)) return true;
    return false;
  }

  function extractDuration(period) {
    const text = cleanText(period);
    return cleanText(text.match(/\(([^)]+)\)/)?.[1] || text.match(/\b(\d+\s*y(?:\s*\d+\s*m)?|\d+\s*months?)\b/i)?.[1] || '');
  }

  function cleanWorkDescriptionLine(line) {
    return cleanText(line)
      .replace(/^[-•?]+\s*/, '')
      .replace(/^\.+\s*/, '')
      .trim();
  }

  function extractWorkHistory(text) {
    rememberCurrentWorkText();
    const history = [];
    const scopes = getWorkScopes(text);
    window.__UPSOURCE_DEBUG_WORK_SCOPES = scopes;

    for (const scopeLines of scopes) {
      for (let i = 0; i < scopeLines.length; i++) {
        const heading = parseWorkHeadingAt(scopeLines, i);
        if (!heading) continue;

        let cursor = heading.afterIndex + 1;
        while (cursor < scopeLines.length && cursor <= heading.afterIndex + 10) {
          const candidate = cleanText(scopeLines[cursor] || '');
          if (!candidate || isWorkMetaLabel(candidate) || candidate === heading.period || isStrongWorkPeriod(candidate) || isTimelineOrDateOnly(candidate)) {
            cursor += 1;
            continue;
          }
          break;
        }

        const description = [];
        for (let j = cursor; j < Math.min(scopeLines.length, cursor + 55); j++) {
          const rawNext = cleanText(scopeLines[j] || '');
          const next = cleanWorkDescriptionLine(rawNext);
          if (!next) continue;
          if (parseWorkHeadingAt(scopeLines, j)) break;
          if (shouldStopWorkDescription(next, j > cursor)) break;
          if (isStrongWorkPeriod(next) && next.length < 85) continue;
          if (isWorkMetaLabel(next)) continue;
          if (/^\d+\s+year\s+\d+\s+months?\s+gap/i.test(next)) continue;
          if (isTimelineOrDateOnly(next)) continue;
          if (next.length > 1100) continue;
          description.push(next);
        }

        history.push({
          title: heading.title,
          company: heading.company,
          period: heading.period,
          duration: extractDuration(heading.period),
          description: description.slice(0, 22),
          isCurrent: /since|present|current|now|till\s+(?:present|date|now)|Apr\s*'?26|2026/i.test(heading.period) || history.length === 0,
        });

        // Skip ahead inside the same card to reduce duplicate captures.
        i = Math.max(i, heading.afterIndex);
      }
    }

    let cleaned = uniqBy(history, (w) => `${w.title}|${w.company}|${w.period}`)
      .filter((w) => w.title && w.company)
      .slice(0, 30);

    // Last-resort fallback: never leave the detailed section blank if the top card
    // already gave us a current designation/employer. This is not a substitute for
    // full history, but it prevents "No work experience captured yet" for valid profiles.
    if (cleaned.length === 0) {
      const top = extractDesignationEmployer(text);
      const exp = extractExperience(text);
      if (top.designation && top.employer) {
        cleaned = [{
          title: top.designation,
          company: top.employer,
          period: exp || '',
          duration: exp || '',
          description: [],
          isCurrent: true,
        }];
      }
    }

    console.log('[UpSource] Work snapshots:', Array.from(WORK_TEXT_SNAPSHOTS).length);
    console.log('[UpSource] Work scopes:', scopes.length, scopes.map((s) => s.slice(0, 18)));
    console.log('[UpSource] Work experience entries captured:', cleaned.length, cleaned);
    window.__UPSOURCE_DEBUG_WORK_HISTORY = cleaned;
    return cleaned;
  }

  function getCvDownloadInfo() {
    const cvInfo = { available: false, url: '', lastUpdated: '' };
    for (const el of document.querySelectorAll('a, button')) {
      const t = cleanText(el.textContent).toLowerCase();
      if (t.includes('download cv') || t.includes('download resume') || /^cv$/i.test(t)) {
        cvInfo.available = true;
        if (el.href && !el.href.startsWith('javascript:')) cvInfo.url = el.href;
        break;
      }
    }
    const body = document.body.innerText || '';
    const cvUpdate = body.match(/(?:last\s+updated|attached\s+cv)[:\s]*(?:on\s+)?(\d{1,2}\s+\w+[\s,]*(?:'?\d{2,4})?)/i);
    if (cvUpdate) cvInfo.lastUpdated = cleanText(cvUpdate[1]);
    if (!cvInfo.available) {
      for (const el of document.querySelectorAll('[class*="cv" i], [class*="resume" i], [title*="CV" i]')) {
        if (el.textContent?.toLowerCase().includes('cv') || el.getAttribute('title')?.toLowerCase().includes('cv')) {
          cvInfo.available = true;
          break;
        }
      }
    }
    return cvInfo;
  }

  async function downloadCv(url) {
    if (!url) return null;
    try {
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) return null;
      const blob = await response.blob();
      if (blob.size < 100) return null;
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ base64: reader.result, mimeType: blob.type, size: blob.size });
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    } catch (e) {
      console.error('[UpSource] CV download failed:', e);
      return null;
    }
  }

  function extractSkills(text) {
    const skills = new Set(), seen = new Set();
    const mainText = text || getProfileText();
    for (const sel of ['[class*="chip"]', '[class*="skill"] span', '[class*="tag"]']) {
      try {
        document.querySelectorAll(sel).forEach(el => {
          let t = cleanText(el.textContent).replace(/[|\[\]{}]/g, '').trim();
          if (!t || t.startsWith('+') || t.length > 60 || t.length < 2) return;
          if (!mainText.includes(t)) return;
          const l = t.toLowerCase();
          if (!seen.has(l) && !BAD_NAMES.test(t)) { seen.add(l); skills.add(t); }
        });
      } catch(e) {}
      if (skills.size > 6) break;
    }

    const keyLines = sectionLines(mainText, /^key skills$/i, [/^(education|employment|work experience|it skills|projects|certifications|personal details|desired job detail)/i]);
    keyLines.join(' ').split(/[,|•]/).forEach((s) => {
      const skill = cleanText(s);
      if (skill && skill.length >= 2 && skill.length <= 60 && !BAD_NAMES.test(skill)) {
        const key = skill.toLowerCase();
        if (!seen.has(key)) { seen.add(key); skills.add(skill); }
      }
    });

    return Array.from(skills).slice(0, 80);
  }

  function extractITSkills(text) {
    const rawLines = sectionLines(text, /^it skills$/i, [/^(projects|certifications|other details|languages known|personal details|desired job detail|education|employment|work experience|attached cv|resume)/i]);
    const lines = rawLines.filter((l) => !/^(skill|version|last used|experience)$/i.test(l));
    const rows = [];

    for (const line of lines) {
      if (/\t/.test(line)) {
        const parts = line.split(/\t+/).map(cleanText).filter(Boolean);
        if (parts.length >= 2) rows.push({ skill: parts[0], version: parts[1] || '', lastUsed: parts[2] || '', experience: parts[3] || '' });
      }
    }

    if (rows.length === 0) {
      for (let i = 0; i < lines.length; i++) {
        const skill = lines[i];
        if (!skill || skill === '--' || looksLikePeriod(skill) || /^(read|write|speak)$/i.test(skill)) continue;
        const version = lines[i + 1] || '';
        const lastUsed = lines[i + 2] || '';
        const experience = lines[i + 3] || '';
        if ((version === '--' || version.length <= 40) && (lastUsed === '--' || /^\d{4}$/.test(lastUsed)) && (experience === '--' || /\d+\s*y|\d+\s*m/i.test(experience))) {
          rows.push({ skill, version, lastUsed, experience });
          i += 3;
        }
      }
    }

    return uniqBy(rows
      .map((r) => ({ skill: cleanText(r.skill), version: cleanText(r.version), lastUsed: cleanText(r.lastUsed), experience: cleanText(r.experience) }))
      .filter((r) => r.skill && r.skill.length <= 80 && !BAD_NAMES.test(r.skill)),
      (r) => `${r.skill}|${r.version}|${r.lastUsed}|${r.experience}`
    ).slice(0, 50);
  }

  function extractLanguages(text) {
    const lines = sectionLines(text, /^languages known$/i, [/^(personal details|desired job detail|education|employment|work experience|it skills|projects|certifications|attached cv|resume)/i]);
    return lines.map((line) => {
      const m = line.match(/^([A-Za-z ]+)\s*-\s*([A-Za-z ]+)(?:\s*\(([^)]+)\))?/);
      if (!m) return null;
      const abilities = (m[3] || '').toLowerCase();
      return {
        language: cleanText(m[1]),
        proficiency: cleanText(m[2]),
        canRead: /read/.test(abilities),
        canWrite: /write/.test(abilities),
        canSpeak: /speak/.test(abilities),
        raw: line,
      };
    }).filter(Boolean).slice(0, 20);
  }

  function extractPersonalDetails(text, knownGender) {
    const lines = sectionLines(text, /^personal details$/i, [/^(desired job detail|education|employment|work experience|it skills|projects|certifications|attached cv|resume|other details)/i]);
    const joined = lines.join('\n');
    const dob = joined.match(/\b(\d{1,2}\s+[A-Za-z]{3,}\s+\d{4})\b/)?.[1] || '';
    const marital = joined.match(/\b(single|married|divorced|widowed|separated)\b/i)?.[1] || '';
    const category = joined.match(/\b(general|obc|sc|st|ews|other)\b/i)?.[1] || '';
    const gender = joined.match(/\b(male|female|other)\b/i)?.[1] || knownGender || '';

    return {
      dateOfBirth: cleanText(dob),
      gender: cleanText(gender).toLowerCase(),
      maritalStatus: cleanText(marital),
      category: cleanText(category),
      raw: cleanText(joined),
    };
  }

  function extractDesiredJobDetails(text) {
    const lines = sectionLines(text, /^desired job detail$/i, [/^(education|employment|work experience|it skills|projects|certifications|attached cv|resume|personal details|other details)/i]);
    const raw = cleanText(lines.join('\n'));
    const details = { raw };
    const labels = [
      ['jobType', /job\s*type/i],
      ['employmentStatus', /employment\s*status/i],
      ['desiredShift', /desired\s*shift/i],
      ['desiredLocation', /desired\s*location/i],
      ['desiredIndustry', /desired\s*industry/i],
      ['desiredRole', /desired\s*role/i],
    ];
    for (const [key, regex] of labels) {
      const value = findValueAfterLabel(lines, regex);
      if (value) details[key] = value;
    }
    return details;
  }

  function extractEducationHistory(text) {
    const lines = sectionLines(text, /^education$/i, [/^(employment|work experience|it skills|projects|certifications|personal details|desired job detail|attached cv|resume)/i]);
    const rows = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!/(B\.?Tech|M\.?Tech|B\.?E\.?|M\.?E\.?|MBA|PGDM|MCA|BCA|B\.?Sc|M\.?Sc|MS|Ph\.?D|Diploma|B\.?Com|M\.?Com)/i.test(line)) continue;
      const year = line.match(/\b(19\d{2}|20\d{2})\b/)?.[1] || lines[i + 1]?.match(/\b(19\d{2}|20\d{2})\b/)?.[1] || '';
      rows.push({ degree: cleanText(line), institute: cleanText(lines[i + 1] || ''), year });
    }
    return uniqBy(rows, (r) => `${r.degree}|${r.institute}|${r.year}`).slice(0, 20);
  }

  async function extractCandidateData() {
    await ensureLazySectionsLoaded();
    await revealPhone();

    const text = getProfileText();
    const name = extractName();
    const email = extractEmail(text);
    const mobile = extractPhone(text);
    const exp = extractExperience(text);
    const { currentCtc, expectedCtc } = extractCTC(text);
    const { designation, employer } = extractDesignationEmployer(text);
    const location = extractLocation(text);
    const degree = extractDegree(text);
    const notice = extractNotice(text);
    const prefs = extractPrefLocations(text);
    const skills = extractSkills(text);
    const workHistory = extractWorkHistory(text);
    const itSkills = extractITSkills(text);
    const languages = extractLanguages(text);
    const profileSummary = extractProfileSummary(text);
    let gender = '';
    const gm = text.match(/\b(male|female|other)\b/i); if (gm) gender = gm[1].toLowerCase();
    const personalDetails = extractPersonalDetails(text, gender);
    if (personalDetails.gender) gender = personalDetails.gender;
    const desiredJobDetails = extractDesiredJobDetails(text);
    const educationHistory = extractEducationHistory(text);
    const cvInfo = getCvDownloadInfo();

    let cvData = null;
    if (cvInfo.url) cvData = await downloadCv(cvInfo.url);

    return {
      name, email, mobile,
      currentDesignation: designation,
      currentEmployer: employer,
      totalExperience: exp,
      currentCtc, expectedCtc,
      currentLocation: location,
      highestDegree: degree,
      noticePeriod: notice,
      gender: gender || 'not_specified',
      skills,
      preferredLocations: prefs,
      profileSummary,
      workExperience: workHistory,
      itSkills,
      languages,
      personalDetails,
      desiredJobDetails,
      educationHistory,
      cvInfo: { available: cvInfo.available, lastUpdated: cvInfo.lastUpdated },
      cvData,
      sourceUrl: window.location.href,
      sourcePlatform: 'naukri',
      rawCapturedText: text.slice(0, 20000),
      parsedJson: {
        workExperience: workHistory,
        itSkills,
        languages,
        personalDetails,
        desiredJobDetails,
        educationHistory,
        profileSummary,
      },
      experienceCapturedAt: new Date().toISOString(),
    };
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === 'extractCandidate') {
      extractCandidateData()
        .then(data => sendResponse({ success: true, data }))
        .catch(err => sendResponse({ success: false, error: err.message }));
      return true;
    }
    if (msg.action === 'checkProfile') { sendResponse({ isProfile: isProfilePage() }); return true; }
  });
  if (isProfilePage()) chrome.runtime.sendMessage({ action: 'profileDetected', url: window.location.href });
})();

// Enhanced CV capture: observe CV links generated after user interaction.
(function() {
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (node.nodeType === 1) {
          const links = node.querySelectorAll ? node.querySelectorAll('a[href*="resume"], a[href*="cv"], a[href*=".pdf"]') : [];
          for (const link of links) {
            if (link.href && !link.dataset.upsourceSeen) {
              link.dataset.upsourceSeen = 'true';
              console.log('[UpSource] CV link detected:', link.href);
            }
          }
        }
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
