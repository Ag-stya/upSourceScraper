import cron from 'node-cron';
import { generateIndividualReport, generateDirectorWeeklyReport, generateDirectorMonthlyReport } from './report-generator';
import { buildIndividualEmail, buildDirectorWeeklyEmail, buildDirectorMonthlyEmail } from './email-templates';
import { sendEmail } from './email-service';
import connectDB from '../db';
import User from '@/models/User';
import ReportSubscription from '@/models/ReportSubscription';
import ReportHistory from '@/models/ReportHistory';

// ─── Individual daily reports (Mon-Fri 6:30 PM IST) ────────
export async function sendIndividualDailyReports(triggeredBy = 'scheduler') {
  try {
    console.log('[Report] Generating individual daily reports...');
    await connectDB();
    const users = await User.find({ isActive: true, role: 'recruiter' }, 'email name').lean();
    let sent = 0, failed = 0;

    for (const user of users as any[]) {
      try {
        const data = await generateIndividualReport(user.email);
        if (!data) { failed++; continue; }
        const html = buildIndividualEmail(data);
        const subject = `⚡ Your UpSource Report — ${data.periodLabel}`;
        const ok = await sendEmail(user.email, subject, html);
        if (ok) sent++; else failed++;
        await new Promise(r => setTimeout(r, 300));
      } catch (e) {
        console.error(`[Report] Failed for ${user.email}:`, e);
        failed++;
      }
    }

    await ReportHistory.create({ reportType: 'individual_daily', status: failed === 0 ? 'success' : sent === 0 ? 'failed' : 'partial', recipientCount: sent, triggeredBy });
    console.log(`[Report] Individual daily: sent=${sent}, failed=${failed}`);
    return { success: true, sent, failed };
  } catch (err: any) {
    console.error('[Report] Individual daily failed:', err);
    await ReportHistory.create({ reportType: 'individual_daily', status: 'failed', recipientCount: 0, triggeredBy, error: err.message }).catch(() => {});
    return { success: false, error: err.message };
  }
}

// ─── Director weekly report (Monday 3 PM IST) ──────────────
export async function sendDirectorWeeklyReport(triggeredBy = 'scheduler') {
  try {
    console.log('[Report] Generating director weekly report...');
    await connectDB();
    const subs = await ReportSubscription.find({ reportType: 'director_weekly', isActive: true }, 'email').lean();
    if (subs.length === 0) { console.log('[Report] No director weekly subscribers'); return { success: true, sent: 0 }; }

    const data = await generateDirectorWeeklyReport();
    const html = buildDirectorWeeklyEmail(data);
    const subject = `📊 UpSource Weekly Report — ${data.weekLabel}`;
    let sent = 0, failed = 0;

    for (const sub of subs as any[]) {
      const ok = await sendEmail(sub.email, subject, html);
      if (ok) sent++; else failed++;
      await new Promise(r => setTimeout(r, 300));
    }

    await ReportHistory.create({ reportType: 'director_weekly', status: failed === 0 ? 'success' : 'partial', recipientCount: sent, triggeredBy });
    console.log(`[Report] Director weekly: sent=${sent}, failed=${failed}`);
    return { success: true, sent, failed };
  } catch (err: any) {
    console.error('[Report] Director weekly failed:', err);
    await ReportHistory.create({ reportType: 'director_weekly', status: 'failed', recipientCount: 0, triggeredBy, error: err.message }).catch(() => {});
    return { success: false, error: err.message };
  }
}

// ─── Director monthly report (1st of month 3 PM IST) ───────
export async function sendDirectorMonthlyReport(triggeredBy = 'scheduler') {
  try {
    console.log('[Report] Generating director monthly report...');
    await connectDB();
    const subs = await ReportSubscription.find({ reportType: 'director_monthly', isActive: true }, 'email').lean();
    if (subs.length === 0) { console.log('[Report] No director monthly subscribers'); return { success: true, sent: 0 }; }

    const data = await generateDirectorMonthlyReport();
    const html = buildDirectorMonthlyEmail(data);
    const subject = `📊 UpSource Monthly Report — ${data.monthLabel}`;
    let sent = 0, failed = 0;

    for (const sub of subs as any[]) {
      const ok = await sendEmail(sub.email, subject, html);
      if (ok) sent++; else failed++;
      await new Promise(r => setTimeout(r, 300));
    }

    await ReportHistory.create({ reportType: 'director_monthly', status: failed === 0 ? 'success' : 'partial', recipientCount: sent, triggeredBy });
    console.log(`[Report] Director monthly: sent=${sent}, failed=${failed}`);
    return { success: true, sent, failed };
  } catch (err: any) {
    console.error('[Report] Director monthly failed:', err);
    await ReportHistory.create({ reportType: 'director_monthly', status: 'failed', recipientCount: 0, triggeredBy, error: err.message }).catch(() => {});
    return { success: false, error: err.message };
  }
}

// ─── Legacy compat ──────────────────────────────────────────
export async function sendReport(type: string, triggeredBy = 'admin') {
  switch (type) {
    case 'individual_daily': return sendIndividualDailyReports(triggeredBy);
    case 'director_weekly': return sendDirectorWeeklyReport(triggeredBy);
    case 'director_monthly': return sendDirectorMonthlyReport(triggeredBy);
    // Legacy types
    case 'daily': return sendIndividualDailyReports(triggeredBy);
    case 'weekly': return sendDirectorWeeklyReport(triggeredBy);
    case 'monthly': return sendDirectorMonthlyReport(triggeredBy);
    default: return { success: false, error: 'Unknown report type' };
  }
}

// ─── Scheduler ──────────────────────────────────────────────
export function startScheduler() {
  // Individual daily: Mon-Fri 6:30 PM IST
  cron.schedule('30 18 * * 1-5', () => {
    console.log('[Report] Triggering individual daily reports...');
    sendIndividualDailyReports();
  }, { timezone: 'Asia/Kolkata' });

  // Director weekly: Monday 3:00 PM IST (previous week data)
  cron.schedule('0 15 * * 1', () => {
    console.log('[Report] Triggering director weekly report...');
    sendDirectorWeeklyReport();
  }, { timezone: 'Asia/Kolkata' });

  // Director monthly: 1st of month 3:00 PM IST (previous month data)
  cron.schedule('0 15 1 * *', () => {
    console.log('[Report] Triggering director monthly report...');
    sendDirectorMonthlyReport();
  }, { timezone: 'Asia/Kolkata' });

  console.log('[Report] ✅ Scheduler active (IST):');
  console.log('  📧 Individual daily  — Mon-Fri 6:30 PM');
  console.log('  📊 Director weekly   — Monday 3:00 PM');
  console.log('  📊 Director monthly  — 1st of month 3:00 PM');
}
