// ─── INDIVIDUAL DAILY EMAIL ─────────────────────────────────
export function buildIndividualEmail(data: any): string {
  const { user: u, top3Week, totalTeam, teamTotalToday, periodLabel, weekLabel, monthLabel } = data;
  const medal = (r: number) => r === 1 ? '🥇' : r === 2 ? '🥈' : r === 3 ? '🥉' : `#${r}`;
  const arrow = (r: number, total: number) => r <= 3 ? '🟢' : r <= Math.ceil(total / 2) ? '🟡' : '🔴';

  return `<div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e5e5">
    <div style="background:linear-gradient(135deg,#0070f3,#005ad4);padding:28px 32px">
      <h1 style="color:#fff;margin:0;font-size:20px;font-weight:700">⚡ Your Daily UpSource Report</h1>
      <p style="color:rgba(255,255,255,0.75);margin:6px 0 0;font-size:13px">${periodLabel} · ${u.name}</p>
    </div>

    <div style="padding:24px 32px">
      <!-- Today's summary -->
      <div style="background:#f0f7ff;border-radius:10px;padding:20px;margin-bottom:20px;text-align:center">
        <div style="font-size:36px;font-weight:800;color:#0070f3">${u.today}</div>
        <div style="font-size:13px;color:#555;margin-top:2px">candidates added today</div>
        <div style="font-size:12px;color:#999;margin-top:4px">Team total today: ${teamTotalToday}</div>
      </div>

      <!-- Ranks -->
      <h3 style="font-size:13px;color:#333;margin:0 0 12px;text-transform:uppercase;letter-spacing:0.05em">Your Rankings</h3>
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
        <tr>
          <td style="padding:12px;text-align:center;background:#fafafa;border-radius:8px">
            <div style="font-size:11px;color:#888;margin-bottom:4px">Today</div>
            <div style="font-size:22px;font-weight:700">${arrow(u.rankToday, totalTeam)} ${medal(u.rankToday)}</div>
            <div style="font-size:11px;color:#999">of ${totalTeam}</div>
          </td>
          <td style="width:8px"></td>
          <td style="padding:12px;text-align:center;background:#fafafa;border-radius:8px">
            <div style="font-size:11px;color:#888;margin-bottom:4px">This Week</div>
            <div style="font-size:22px;font-weight:700">${arrow(u.rankWeek, totalTeam)} ${medal(u.rankWeek)}</div>
            <div style="font-size:11px;color:#999">of ${totalTeam}</div>
          </td>
          <td style="width:8px"></td>
          <td style="padding:12px;text-align:center;background:#fafafa;border-radius:8px">
            <div style="font-size:11px;color:#888;margin-bottom:4px">This Month</div>
            <div style="font-size:22px;font-weight:700">${arrow(u.rankMonth, totalTeam)} ${medal(u.rankMonth)}</div>
            <div style="font-size:11px;color:#999">of ${totalTeam}</div>
          </td>
        </tr>
      </table>

      <!-- Stats -->
      <h3 style="font-size:13px;color:#333;margin:0 0 12px;text-transform:uppercase;letter-spacing:0.05em">Your Performance</h3>
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 0;font-size:13px;color:#666">This Week (${weekLabel})</td>
          <td style="padding:10px 0;font-size:15px;font-weight:700;color:#333;text-align:right">${u.thisWeek}</td>
        </tr>
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 0;font-size:13px;color:#666">This Month (${monthLabel})</td>
          <td style="padding:10px 0;font-size:15px;font-weight:700;color:#333;text-align:right">${u.thisMonth}</td>
        </tr>
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 0;font-size:13px;color:#666">Avg / Working Day</td>
          <td style="padding:10px 0;font-size:15px;font-weight:700;color:#333;text-align:right">${u.avgPerDay}</td>
        </tr>
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 0;font-size:13px;color:#666">🏆 Personal Best (single day)</td>
          <td style="padding:10px 0;font-size:15px;font-weight:700;color:#d97706;text-align:right">${u.bestDay}</td>
        </tr>
        <tr>
          <td style="padding:10px 0;font-size:13px;color:#666">🎯 Next Target (+10%)</td>
          <td style="padding:10px 0;font-size:15px;font-weight:700;color:#0070f3;text-align:right">${u.target} this month</td>
        </tr>
      </table>

      <!-- Top 3 Leaderboard -->
      <h3 style="font-size:13px;color:#333;margin:0 0 12px;text-transform:uppercase;letter-spacing:0.05em">🏆 Weekly Leaderboard — Top 3</h3>
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
        ${top3Week.map((r: any, i: number) => `
        <tr style="border-bottom:1px solid #f0f0f0;${r.email === u.email ? 'background:#f0f7ff' : ''}">
          <td style="padding:10px 8px;font-size:18px">${medal(i + 1)}</td>
          <td style="padding:10px 8px;font-size:14px;font-weight:${r.email === u.email ? '700' : '500'};color:#333">${r.name}${r.email === u.email ? ' (You)' : ''}</td>
          <td style="padding:10px 8px;font-size:14px;font-weight:700;color:#0070f3;text-align:right">${r.thisWeek}</td>
        </tr>`).join('')}
      </table>

      <div style="text-align:center;padding:12px 0">
        <div style="font-size:12px;color:#999">${u.allTime} candidates captured all time</div>
      </div>
    </div>
    <div style="padding:14px 32px;background:#f9fafb;text-align:center;font-size:11px;color:#bbb;border-top:1px solid #eee">UpSource Candidate Vault — Posterity Internal · All times IST</div>
  </div>`;
}

// ─── DIRECTOR WEEKLY EMAIL ──────────────────────────────────
export function buildDirectorWeeklyEmail(data: any): string {
  const { weekLabel, totalNew, dupes, totalVault, avgPerDay, avgPerRecruiter, activeRecruiters, allUsers, prevTotal, wowChange, sources, top3, bottom3, dailyTotals } = data;
  const medal = (i: number) => i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
  const changeColor = (v: number) => v > 0 ? '#16a34a' : v < 0 ? '#dc2626' : '#666';
  const changeArrow = (v: number) => v > 0 ? '▲' : v < 0 ? '▼' : '—';

  return `<div style="font-family:'Segoe UI',Arial,sans-serif;max-width:700px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e5e5">
    <div style="background:linear-gradient(135deg,#1e293b,#334155);padding:28px 32px">
      <h1 style="color:#fff;margin:0;font-size:20px;font-weight:700">📊 UpSource Weekly Director Report</h1>
      <p style="color:rgba(255,255,255,0.7);margin:6px 0 0;font-size:13px">${weekLabel}</p>
    </div>

    <div style="padding:24px 32px">
      <!-- KPI Cards -->
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
        <tr>
          <td style="padding:16px;text-align:center;background:#f0f7ff;border-radius:8px">
            <div style="font-size:28px;font-weight:800;color:#0070f3">${totalNew}</div>
            <div style="font-size:11px;color:#666">New Candidates</div>
            <div style="font-size:11px;color:${changeColor(wowChange)};margin-top:2px">${changeArrow(wowChange)} ${Math.abs(wowChange)}% vs prev week</div>
          </td>
          <td style="width:8px"></td>
          <td style="padding:16px;text-align:center;background:#fef3c7;border-radius:8px">
            <div style="font-size:28px;font-weight:800;color:#d97706">${dupes}</div>
            <div style="font-size:11px;color:#666">Duplicates Caught</div>
          </td>
          <td style="width:8px"></td>
          <td style="padding:16px;text-align:center;background:#f0fdf4;border-radius:8px">
            <div style="font-size:28px;font-weight:800;color:#16a34a">${totalVault}</div>
            <div style="font-size:11px;color:#666">Total Vault</div>
          </td>
        </tr>
      </table>

      <!-- Averages -->
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;background:#fafafa;border-radius:8px">
        <tr>
          <td style="padding:14px 16px;text-align:center;border-right:1px solid #eee">
            <div style="font-size:22px;font-weight:700;color:#333">${avgPerDay}</div>
            <div style="font-size:11px;color:#888">Avg / Day</div>
          </td>
          <td style="padding:14px 16px;text-align:center;border-right:1px solid #eee">
            <div style="font-size:22px;font-weight:700;color:#333">${avgPerRecruiter}</div>
            <div style="font-size:11px;color:#888">Avg / Recruiter</div>
          </td>
          <td style="padding:14px 16px;text-align:center">
            <div style="font-size:22px;font-weight:700;color:#333">${activeRecruiters}/${allUsers}</div>
            <div style="font-size:11px;color:#888">Active / Total</div>
          </td>
        </tr>
      </table>

      <!-- Top 3 -->
      <h3 style="font-size:13px;color:#333;margin:0 0 10px;text-transform:uppercase;letter-spacing:0.05em">🏆 Top 3 Recruiters</h3>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
        ${top3.map((r: any, i: number) => `
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 8px;font-size:16px">${medal(i)}</td>
          <td style="padding:10px 8px;font-size:14px;font-weight:600;color:#333">${r.name}</td>
          <td style="padding:10px 8px;font-size:14px;font-weight:700;color:#16a34a;text-align:right">${r.count} candidates</td>
        </tr>`).join('')}
      </table>

      <!-- Bottom 3 -->
      ${bottom3.length > 0 ? `
      <h3 style="font-size:13px;color:#333;margin:0 0 10px;text-transform:uppercase;letter-spacing:0.05em">⚠️ Needs Attention — Bottom 3</h3>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
        ${bottom3.map((r: any, i: number) => `
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 8px;font-size:14px;color:#666">${r.name}</td>
          <td style="padding:10px 8px;font-size:14px;font-weight:600;color:#dc2626;text-align:right">${r.count} candidates</td>
        </tr>`).join('')}
      </table>` : ''}

      <!-- Sources -->
      ${sources.length > 0 ? `
      <h3 style="font-size:13px;color:#333;margin:0 0 8px;text-transform:uppercase;letter-spacing:0.05em">📡 Source Breakdown</h3>
      <p style="font-size:13px;color:#666;margin:0 0 20px">${sources.map((s: any) => `${s._id || 'Unknown'}: <strong>${s.count}</strong>`).join(' · ')}</p>` : ''}

      <!-- Daily breakdown -->
      ${dailyTotals.length > 0 ? `
      <h3 style="font-size:13px;color:#333;margin:0 0 10px;text-transform:uppercase;letter-spacing:0.05em">📅 Daily Breakdown</h3>
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
        <tr style="background:#0070f3">${dailyTotals.map((d: any) => `<th style="padding:8px 6px;font-size:11px;color:#fff;text-align:center">${new Date(d._id).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}</th>`).join('')}<th style="padding:8px 6px;font-size:11px;color:#fff;text-align:center;background:#1e40af">TOTAL</th></tr>
        <tr>${dailyTotals.map((d: any) => `<td style="padding:10px 6px;font-size:14px;font-weight:700;text-align:center;border:1px solid #eee">${d.count}</td>`).join('')}<td style="padding:10px 6px;font-size:15px;font-weight:800;text-align:center;border:1px solid #eee;background:#f0f7ff;color:#0070f3">${totalNew}</td></tr>
      </table>` : ''}
    </div>
    <div style="padding:14px 32px;background:#f9fafb;text-align:center;font-size:11px;color:#bbb;border-top:1px solid #eee">UpSource Director Report — Posterity Internal · All times IST</div>
  </div>`;
}

// ─── DIRECTOR MONTHLY EMAIL ─────────────────────────────────
export function buildDirectorMonthlyEmail(data: any): string {
  const { monthLabel, totalNew, dupes, totalVault, avgPerDay, avgPerWeek, avgPerRecruiter, activeRecruiters, allUsers, prevTotal, momChange, sources, top3, bottom3, perUser } = data;
  const medal = (i: number) => i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
  const changeColor = (v: number) => v > 0 ? '#16a34a' : v < 0 ? '#dc2626' : '#666';
  const changeArrow = (v: number) => v > 0 ? '▲' : v < 0 ? '▼' : '—';

  return `<div style="font-family:'Segoe UI',Arial,sans-serif;max-width:700px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e5e5">
    <div style="background:linear-gradient(135deg,#1e293b,#334155);padding:28px 32px">
      <h1 style="color:#fff;margin:0;font-size:20px;font-weight:700">📊 UpSource Monthly Director Report</h1>
      <p style="color:rgba(255,255,255,0.7);margin:6px 0 0;font-size:13px">${monthLabel}</p>
    </div>

    <div style="padding:24px 32px">
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
        <tr>
          <td style="padding:16px;text-align:center;background:#f0f7ff;border-radius:8px">
            <div style="font-size:28px;font-weight:800;color:#0070f3">${totalNew}</div>
            <div style="font-size:11px;color:#666">New Candidates</div>
            <div style="font-size:11px;color:${changeColor(momChange)};margin-top:2px">${changeArrow(momChange)} ${Math.abs(momChange)}% vs prev month (${prevTotal})</div>
          </td>
          <td style="width:8px"></td>
          <td style="padding:16px;text-align:center;background:#fef3c7;border-radius:8px">
            <div style="font-size:28px;font-weight:800;color:#d97706">${dupes}</div>
            <div style="font-size:11px;color:#666">Duplicates Caught</div>
          </td>
          <td style="width:8px"></td>
          <td style="padding:16px;text-align:center;background:#f0fdf4;border-radius:8px">
            <div style="font-size:28px;font-weight:800;color:#16a34a">${totalVault}</div>
            <div style="font-size:11px;color:#666">Total in Vault</div>
          </td>
        </tr>
      </table>

      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;background:#fafafa;border-radius:8px">
        <tr>
          <td style="padding:14px;text-align:center;border-right:1px solid #eee">
            <div style="font-size:22px;font-weight:700">${avgPerDay}</div><div style="font-size:11px;color:#888">Avg / Day</div>
          </td>
          <td style="padding:14px;text-align:center;border-right:1px solid #eee">
            <div style="font-size:22px;font-weight:700">${avgPerWeek}</div><div style="font-size:11px;color:#888">Avg / Week</div>
          </td>
          <td style="padding:14px;text-align:center;border-right:1px solid #eee">
            <div style="font-size:22px;font-weight:700">${avgPerRecruiter}</div><div style="font-size:11px;color:#888">Avg / Recruiter</div>
          </td>
          <td style="padding:14px;text-align:center">
            <div style="font-size:22px;font-weight:700">${activeRecruiters}/${allUsers}</div><div style="font-size:11px;color:#888">Active / Total</div>
          </td>
        </tr>
      </table>

      <h3 style="font-size:13px;color:#333;margin:0 0 10px;text-transform:uppercase;letter-spacing:0.05em">🏆 Top 3 Recruiters</h3>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
        ${top3.map((r: any, i: number) => `<tr style="border-bottom:1px solid #f0f0f0"><td style="padding:10px 8px;font-size:16px">${medal(i)}</td><td style="padding:10px 8px;font-size:14px;font-weight:600">${r.name}</td><td style="padding:10px 8px;font-size:14px;font-weight:700;color:#16a34a;text-align:right">${r.count}</td></tr>`).join('')}
      </table>

      ${bottom3.length > 0 ? `<h3 style="font-size:13px;color:#333;margin:0 0 10px;text-transform:uppercase;letter-spacing:0.05em">⚠️ Needs Attention — Bottom 3</h3>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
        ${bottom3.map((r: any) => `<tr style="border-bottom:1px solid #f0f0f0"><td style="padding:10px 8px;font-size:14px;color:#666">${r.name}</td><td style="padding:10px 8px;font-size:14px;font-weight:600;color:#dc2626;text-align:right">${r.count}</td></tr>`).join('')}
      </table>` : ''}

      <!-- Full team table -->
      <h3 style="font-size:13px;color:#333;margin:0 0 10px;text-transform:uppercase;letter-spacing:0.05em">📋 Full Team — ${monthLabel}</h3>
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
        <tr style="background:#0070f3"><th style="padding:8px 10px;font-size:11px;color:#fff;text-align:left">#</th><th style="padding:8px 10px;font-size:11px;color:#fff;text-align:left">Recruiter</th><th style="padding:8px 10px;font-size:11px;color:#fff;text-align:right">Candidates</th></tr>
        ${perUser.map((r: any, i: number) => `<tr style="background:${i % 2 === 0 ? '#fff' : '#fafafa'}"><td style="padding:8px 10px;font-size:13px;border:1px solid #eee">${medal(i)}</td><td style="padding:8px 10px;font-size:13px;font-weight:600;border:1px solid #eee">${r.name}</td><td style="padding:8px 10px;font-size:14px;font-weight:700;text-align:right;border:1px solid #eee;color:#0070f3">${r.count}</td></tr>`).join('')}
      </table>

      ${sources.length > 0 ? `<p style="font-size:13px;color:#666;margin:0 0 8px"><strong>Sources:</strong> ${sources.map((s: any) => `${s._id || 'Unknown'}: ${s.count}`).join(' · ')}</p>` : ''}
    </div>
    <div style="padding:14px 32px;background:#f9fafb;text-align:center;font-size:11px;color:#bbb;border-top:1px solid #eee">UpSource Monthly Director Report — Posterity Internal · All times IST</div>
  </div>`;
}
