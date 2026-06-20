// ─── Reports Page ─────────────────────────────────────────────────────────────
let _reportBilledFilter = 'all';

async function loadReports() {
  const content = document.getElementById('page-content');
  const today = new Date().toISOString().split('T')[0];
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  _reportBilledFilter = 'all';

  content.innerHTML = `
    <div class="fade-in">
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div class="card-title">Report Settings</div>
        </div>
        <div style="display:flex; gap:14px; align-items:flex-end; flex-wrap:wrap;">
          <div class="form-group" style="margin:0; flex:1; min-width:130px;">
            <label class="form-label">From</label>
            <input type="date" class="form-control" id="report-start" value="${monthStart}" />
          </div>
          <div class="form-group" style="margin:0; flex:1; min-width:130px;">
            <label class="form-label">To</label>
            <input type="date" class="form-control" id="report-end" value="${today}" />
          </div>
          <button class="btn btn-primary" onclick="generateReport()">Generate Report</button>
        </div>
        <div style="display:flex; gap:8px; margin-top:14px; flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" onclick="setQuickRange('week')">This Week</button>
          <button class="btn btn-secondary btn-sm" onclick="setQuickRange('month')">This Month</button>
          <button class="btn btn-secondary btn-sm" onclick="setQuickRange('last-month')">Last Month</button>
          <button class="btn btn-secondary btn-sm" onclick="setQuickRange('all')">All Time</button>
        </div>
        <div style="display:flex; gap:8px; margin-top:16px; padding-top:16px; border-top:1px solid var(--border); align-items:center;">
          <span style="font-size:12px; color:var(--text-muted); font-weight:600; text-transform:uppercase; letter-spacing:0.5px;">Filter:</span>
          <div class="toggle-group">
            <button class="toggle-btn active" id="filter-all"      onclick="setBillingFilter('all')">All</button>
            <button class="toggle-btn"        id="filter-unbilled" onclick="setBillingFilter('unbilled')">Unbilled</button>
            <button class="toggle-btn"        id="filter-billed"   onclick="setBillingFilter('billed')">Billed</button>
          </div>
        </div>
      </div>
      <div id="report-content">
        <div class="empty-state">
          <div style="font-size:42px; margin-bottom:12px; opacity:0.4;">
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          </div>
          <h3>No report generated yet</h3>
          <p>Select a date range and click Generate Report</p>
        </div>
      </div>
    </div>
  `;
}

function setBillingFilter(filter) {
  _reportBilledFilter = filter;
  ['all','unbilled','billed'].forEach(f => {
    document.getElementById(`filter-${f}`)?.classList.toggle('active', f === filter);
  });
  generateReport();
}

function setQuickRange(range) {
  const now = new Date();
  let start, end = now.toISOString().split('T')[0];
  if (range === 'week') {
    const day = now.getDay(), diff = day === 0 ? -6 : 1 - day;
    const mon = new Date(now); mon.setDate(now.getDate() + diff);
    start = mon.toISOString().split('T')[0];
  } else if (range === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  } else if (range === 'last-month') {
    start = new Date(now.getFullYear(), now.getMonth()-1, 1).toISOString().split('T')[0];
    end   = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];
  } else { start = '2020-01-01'; }
  document.getElementById('report-start').value = start;
  document.getElementById('report-end').value   = end;
  generateReport();
}

async function generateReport() {
  const start = document.getElementById('report-start')?.value;
  const end   = document.getElementById('report-end')?.value;
  const rc    = document.getElementById('report-content');
  if (!start || !end) { showToast('Select a date range', 'error'); return; }

  rc.innerHTML = '<div class="loader"></div>';

  const params = { startDate: start, endDate: end };
  if (_reportBilledFilter === 'billed')   params.billed = 'true';
  if (_reportBilledFilter === 'unbilled') params.billed = 'false';

  const entries = await API.get('/reports', params);
  if (!entries?.length) {
    rc.innerHTML = `<div class="empty-state">
      <h3>No entries found</h3>
      <p>Try a different date range or filter</p>
    </div>`;
    return;
  }

  window._reportEntries = entries;
  window._reportStart   = start;
  window._reportEnd     = end;

  const totalSec      = entries.reduce((s,e) => s + e.duration, 0);
  const totalEarnings = entries.reduce((s,e) => s + e.earnings, 0);
  const billedEntr    = entries.filter(e =>  e.isBilled);
  const unbilledEntr  = entries.filter(e => !e.isBilled);
  const billedTotal   = billedEntr.reduce((s,e) => s + e.earnings, 0);
  const unbilledTotal = unbilledEntr.reduce((s,e) => s + e.earnings, 0);
  const currencies    = [...new Set(entries.map(e => e.projectId?.currency || 'USD'))];
  const pc            = currencies[0] || 'USD';
  const fmt           = (v) => currencies.length === 1 ? formatCurrency(v, pc) : `${v.toFixed(2)}`;

  const byProject = {};
  entries.forEach(e => {
    const pid = e.projectId?._id || 'unknown';
    if (!byProject[pid]) byProject[pid] = { name: e.projectId?.name||'Unknown', color: e.projectId?.color||'#6366f1', currency: e.projectId?.currency||'USD', totalSec:0, totalEarnings:0 };
    byProject[pid].totalSec += e.duration;
    byProject[pid].totalEarnings += e.earnings;
  });

  rc.innerHTML = `
    <!-- Stats -->
    <div class="stats-grid" style="margin-bottom:20px;">
      <div class="stat-card">
        <div class="stat-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
        <div class="stat-label">Hours Worked</div>
        <div class="stat-value">${formatHours(totalSec/3600)}</div>
        <div class="stat-sub">${entries.length} sessions</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></div>
        <div class="stat-label">Total Earnings</div>
        <div class="stat-value" style="font-size:20px;">${fmt(totalEarnings)}</div>
      </div>
      <div class="stat-card" style="border-left:3px solid var(--warning);">
        <div class="stat-icon" style="background:var(--warning-bg); color:var(--warning);">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <div class="stat-label">Unbilled</div>
        <div class="stat-value" style="font-size:20px; color:var(--warning);">${fmt(unbilledTotal)}</div>
        <div class="stat-sub">${unbilledEntr.length} sessions</div>
      </div>
      <div class="stat-card" style="border-left:3px solid var(--success);">
        <div class="stat-icon" style="background:var(--success-bg); color:var(--success);">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <div class="stat-label">Billed</div>
        <div class="stat-value" style="font-size:20px; color:var(--success);">${fmt(billedTotal)}</div>
        <div class="stat-sub">${billedEntr.length} sessions</div>
      </div>
    </div>

    <!-- Unbilled alert -->
    ${unbilledEntr.length > 0 && _reportBilledFilter !== 'billed' ? `
      <div style="background:var(--warning-bg); border:1px solid rgba(245,158,11,0.3); border-radius:var(--radius-sm);
        padding:13px 18px; margin-bottom:20px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
        <div style="font-size:13.5px;">
          <span style="font-weight:600; color:var(--warning);">${unbilledEntr.length} unbilled session${unbilledEntr.length>1?'s':''}</span>
          <span style="color:var(--text-secondary); margin-left:8px;">totalling ${fmt(unbilledTotal)}</span>
        </div>
        <button class="btn btn-sm" style="background:var(--warning); color:white; border:none;" onclick="markAllAsBilled()">Mark All as Billed</button>
      </div>
    ` : ''}

    <!-- Project breakdown -->
    <div class="card" style="margin-bottom:20px;">
      <div class="card-header"><div class="card-title">By Project</div></div>
      <div class="table-wrapper">
        <table>
          <thead><tr><th>Project</th><th>Hours</th><th>Earnings</th><th>Share</th></tr></thead>
          <tbody>
            ${Object.values(byProject).map(p => `
              <tr>
                <td><span class="color-dot" style="background:${p.color}; margin-right:8px;"></span>${p.name}</td>
                <td>${formatHours(p.totalSec/3600)}</td>
                <td style="color:var(--success); font-weight:600;">${formatCurrency(p.totalEarnings, p.currency)}</td>
                <td>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <div style="flex:1; height:5px; background:var(--border); border-radius:3px; max-width:80px;">
                      <div style="height:100%; background:${p.color}; border-radius:3px; width:${((p.totalSec/totalSec)*100).toFixed(0)}%"></div>
                    </div>
                    <span style="font-size:12px; color:var(--text-muted); min-width:30px;">${((p.totalSec/totalSec)*100).toFixed(0)}%</span>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Sessions table -->
    <div class="card">
      <div class="card-header">
        <div class="card-title">Sessions</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" onclick="downloadCSV()">Export CSV</button>
          <button class="btn btn-secondary btn-sm" onclick="downloadCSV('unbilled')">Unbilled CSV</button>
          <button class="btn btn-primary btn-sm" onclick="downloadPDF()">Download PDF</button>
        </div>
      </div>
      <div class="table-wrapper" style="max-height:460px; overflow-y:auto;">
        <table>
          <thead>
            <tr><th>Status</th><th>Date</th><th>Project</th><th>Duration</th><th>Earnings</th><th>Notes</th></tr>
          </thead>
          <tbody>
            ${entries.map(e => `
              <tr id="entry-row-${e._id}" style="${e.isBilled ? 'opacity:0.72;' : ''}">
                <td>
                  <button onclick="toggleBillingStatus('${e._id}', ${!e.isBilled})"
                    style="padding:3px 11px; border-radius:20px; font-size:11px; font-weight:600; cursor:pointer; border:1px solid; transition:all 0.2s;
                      ${e.isBilled
                        ? 'background:var(--success-bg); color:var(--success); border-color:rgba(16,185,129,0.25);'
                        : 'background:var(--warning-bg); color:var(--warning); border-color:rgba(245,158,11,0.25);'
                      }">
                    ${e.isBilled ? 'Billed' : 'Unbilled'}
                  </button>
                </td>
                <td style="white-space:nowrap;">${formatDate(e.startTime)}</td>
                <td><span class="color-dot" style="background:${e.projectId?.color||'#6366f1'}; margin-right:7px;"></span>${e.projectId?.name||'Unknown'}</td>
                <td>${formatDuration(e.duration)}</td>
                <td style="color:var(--success); font-weight:600;">${formatCurrency(e.earnings, e.projectId?.currency||'USD')}</td>
                <td style="color:var(--text-muted); font-size:12px; max-width:160px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${e.notes || '—'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function toggleBillingStatus(entryId, markAsBilled) {
  try {
    const row = document.getElementById(`entry-row-${entryId}`);
    const btn = row?.querySelector('button');
    if (btn) {
      btn.textContent = markAsBilled ? 'Billed' : 'Unbilled';
      btn.style.background     = markAsBilled ? 'var(--success-bg)'  : 'var(--warning-bg)';
      btn.style.color          = markAsBilled ? 'var(--success)'     : 'var(--warning)';
      btn.style.borderColor    = markAsBilled ? 'rgba(16,185,129,0.25)' : 'rgba(245,158,11,0.25)';
      btn.setAttribute('onclick', `toggleBillingStatus('${entryId}', ${!markAsBilled})`);
      if (row) row.style.opacity = markAsBilled ? '0.72' : '1';
    }
    if (window._reportEntries) {
      const e = window._reportEntries.find(e => e._id === entryId);
      if (e) e.isBilled = markAsBilled;
    }
    await fetch(`/api/time-entries/${entryId}/billing`, {
      method: 'PATCH',
      headers: { 'Content-Type':'application/json', 'Authorization':`Bearer ${localStorage.getItem('aeva_token')}` },
      body: JSON.stringify({ isBilled: markAsBilled })
    });
    showToast(markAsBilled ? 'Marked as Billed' : 'Marked as Unbilled', 'success');
  } catch { showToast('Failed to update billing status', 'error'); }
}

async function markAllAsBilled() {
  const unbilled = (window._reportEntries||[]).filter(e => !e.isBilled);
  if (!unbilled.length) { showToast('No unbilled entries', 'info'); return; }
  if (!confirm(`Mark all ${unbilled.length} unbilled entries as billed?`)) return;
  try {
    await fetch('/api/time-entries/bulk/billing', {
      method:'PATCH',
      headers: { 'Content-Type':'application/json', 'Authorization':`Bearer ${localStorage.getItem('aeva_token')}` },
      body: JSON.stringify({ ids: unbilled.map(e=>e._id), isBilled:true })
    });
    showToast(`${unbilled.length} entries marked as billed`);
    generateReport();
  } catch { showToast('Failed to update entries', 'error'); }
}

function downloadCSV(type = 'all') {
  let entries = window._reportEntries || [];
  const start = window._reportStart, end = window._reportEnd;
  if (!entries.length) { showToast('Generate a report first', 'error'); return; }
  if (type === 'billed')   entries = entries.filter(e =>  e.isBilled);
  if (type === 'unbilled') entries = entries.filter(e => !e.isBilled);
  if (!entries.length) { showToast(`No ${type} entries to export`, 'info'); return; }

  const rows = [['Billing Status','Date','Project','Client','Start','End','Duration (hrs)','Earnings','Currency','Notes']];
  entries.forEach(e => rows.push([
    e.isBilled ? 'Billed' : 'Unbilled',
    formatDate(e.startTime), e.projectId?.name||'Unknown', e.projectId?.client||'',
    formatTime(e.startTime), e.endTime ? formatTime(e.endTime) : '',
    (e.duration/3600).toFixed(4), e.earnings.toFixed(2),
    e.projectId?.currency||'USD', e.notes||''
  ]));

  const csv  = rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type:'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = `aeva-${type}-${start}-to-${end}.csv`;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
  showToast('CSV downloaded');
}

// ─── Professional PDF (emoji-free — jsPDF uses latin fonts only) ──────────────
function downloadPDF() {
  const entries = window._reportEntries || [];
  const start   = window._reportStart;
  const end     = window._reportEnd;
  const user    = getUser();

  if (!entries.length) { showToast('Generate a report first', 'error'); return; }

  let jsPDF = null;
  if (window.jspdf?.jsPDF) jsPDF = window.jspdf.jsPDF;
  else if (window.jsPDF)   jsPDF = window.jsPDF;
  if (!jsPDF) { showToast('PDF engine not ready, please wait', 'error'); return; }

  const doc = new jsPDF({ orientation:'portrait', unit:'mm', format:'a4' });
  const PW = 210, ML = 15, MR = 15, CW = PW - ML - MR;

  // Strip non-latin characters (emoji = garbage in helvetica)
  const safe = v => String(v||'').replace(/[^\x20-\x7E]/g, '').trim();

  // Shorthand helpers
  const setF   = (style, size) => { doc.setFont('helvetica', style); doc.setFontSize(size); };
  const setTxt = (...rgb)      => doc.setTextColor(...rgb);
  const setFil = (...rgb)      => doc.setFillColor(...rgb);
  const setStr = (...rgb)      => doc.setDrawColor(...rgb);
  const setLW  = w             => doc.setLineWidth(w);
  const hline  = (y, lw=0.3, ...rgb) => {
    setStr(...(rgb.length ? rgb : [226,232,240])); setLW(lw);
    doc.line(ML, y, PW-MR, y);
  };

  // ─── Derived values ───────────────────────────────────────────────────────
  const totalSec      = entries.reduce((a,e) => a+e.duration, 0);
  const totalEarnings = entries.reduce((a,e) => a+e.earnings, 0);
  const billedEntr    = entries.filter(e =>  e.isBilled);
  const unbilledEntr  = entries.filter(e => !e.isBilled);
  const billedTotal   = billedEntr.reduce((a,e) => a+e.earnings, 0);
  const unbilledTotal = unbilledEntr.reduce((a,e) => a+e.earnings, 0);
  const currencies    = [...new Set(entries.map(e => e.projectId?.currency||'USD'))];
  const pc            = currencies[0] || 'USD';
  const fmtE = v => safe(currencies.length===1 ? formatCurrency(v,pc) : v.toFixed(2));

  // ─── HEADER ───────────────────────────────────────────────────────────────
  setFil(99,102,241); doc.rect(0,0,PW,38,'F');
  setFil(79,82,221);  doc.rect(0,37,PW,1.5,'F');   // accent line

  setF('bold',24); setTxt(255,255,255);
  doc.text('Aeva', ML, 17);

  setF('normal',7.5); setTxt(199,210,254);
  doc.text('FREELANCE TIME REPORT', ML, 25);
  doc.text('Period : '+safe(formatDate(start))+'  to  '+safe(formatDate(end)), PW-MR, 18, {align:'right'});
  doc.text('Created: '+safe(new Date().toLocaleString('en-GB')),               PW-MR, 25, {align:'right'});

  // ─── FREELANCER BLOCK ─────────────────────────────────────────────────────
  let y = 50;
  setF('bold',10); setTxt(15,23,42);
  doc.text('Freelancer Details', ML, y);

  y += 7;
  const infoRows = [
    ['Name',    safe(user?.name  || 'Freelancer')],
    ['Email',   safe(user?.email || 'N/A')],
  ];
  if (user?.country) infoRows.push(['Country', safe(user.country)]);

  infoRows.forEach(([label, value]) => {
    setF('normal',8); setTxt(100,116,139);
    doc.text(label, ML, y);
    setTxt(15,23,42);
    doc.text(value, ML+22, y);
    y += 6;
  });

  // ─── SUMMARY BOX ─────────────────────────────────────────────────────────
  const BX=118, BY=47, BW=77, BH=34;
  setFil(238,242,255); setStr(199,210,254); setLW(0.4);
  doc.roundedRect(BX,BY,BW,BH,3,3,'FD');

  setF('bold',8); setTxt(79,70,229);
  doc.text('Report Summary', BX+4, BY+7);

  [
    ['Total Hours',  safe(formatHours(totalSec/3600))],
    ['Sessions',     String(entries.length)],
    ['Total Earned', fmtE(totalEarnings)],
    ['Unbilled',     fmtE(unbilledTotal)],
  ].forEach(([label,value], i) => {
    setF('normal',7.5); setTxt(100,116,139);
    doc.text(label, BX+4, BY+14+i*6);
    setF('bold',7.5); setTxt(15,23,42);
    doc.text(value, BX+BW-3, BY+14+i*6, {align:'right'});
  });

  // ─── UNBILLED CALLOUT ─────────────────────────────────────────────────────
  y = Math.max(y+6, 88);
  if (unbilledTotal > 0) {
    setFil(255,251,235); setStr(180,120,0); setLW(0.6);
    doc.roundedRect(ML, y, CW, 11, 2, 2, 'FD');
    setF('bold',9); setTxt(146,64,14);
    doc.text('UNBILLED AMOUNT: '+fmtE(unbilledTotal), ML+4, y+7.5);
    setF('normal',7.5);
    doc.text(unbilledEntr.length+' session(s) pending invoice', PW-MR-3, y+7.5, {align:'right'});
    y += 15;
  }

  hline(y, 0.5, 203,213,225); y += 8;

  // ─── TABLE ────────────────────────────────────────────────────────────────
  // Col widths: Status | Date | Project | Session | Duration | Earnings
  const COLS = [20,24,45,40,20,24];
  const COLX = [ML];
  COLS.forEach((w,i) => { if(i>0) COLX.push(COLX[i-1]+COLS[i-1]); });
  const RH=8, TH=8;
  const heads = ['Status','Date','Project','Session Time','Duration','Earnings'];

  const drawHead = (py) => {
    setFil(99,102,241); doc.rect(ML, py, CW, TH, 'F');
    setF('bold',7.5); setTxt(255,255,255);
    heads.forEach((h,i) => doc.text(h, COLX[i]+2, py+TH/2+2));
    return py+TH;
  };

  y = drawHead(y);

  entries.forEach((e,idx) => {
    if (y+RH > 270) { doc.addPage(); y = 18; y = drawHead(y); }

    if (idx%2===0) { setFil(248,250,252); doc.rect(ML,y,CW,RH,'F'); }

    const billed = !!e.isBilled;
    const mid    = y + RH/2 + 1.5;

    // Status pill
    if (billed) { setFil(209,250,229); setStr(4,120,87); }
    else        { setFil(254,243,199); setStr(146,64,14); }
    setLW(0.3);
    doc.roundedRect(COLX[0]+1, y+1.5, COLS[0]-2, RH-3, 1.5, 1.5, 'FD');
    setF('bold',7); setTxt(...(billed ? [4,120,87] : [146,64,14]));
    doc.text(billed?'Billed':'Unbilled', COLX[0]+COLS[0]/2, mid, {align:'center'});

    setF('normal',7.5); setTxt(15,23,42);
    doc.text(safe(formatDate(e.startTime)), COLX[1]+2, mid);

    const pn = doc.splitTextToSize(safe(e.projectId?.name||'Unknown'), COLS[2]-3)[0];
    doc.text(pn, COLX[2]+2, mid);

    setF('normal',7); setTxt(71,85,105);
    const sess = safe(formatTime(e.startTime))+' - '+safe(e.endTime?formatTime(e.endTime):'Running');
    doc.text(sess, COLX[3]+2, mid);

    setF('normal',7.5); setTxt(15,23,42);
    doc.text(safe(formatDuration(e.duration)), COLX[4]+2, mid);

    setF('bold',7.5); setTxt(5,150,105);
    const earn = safe(e.projectId?.currency||pc)+' '+e.earnings.toFixed(2);
    doc.text(earn, COLX[5]+COLS[5]-2, mid, {align:'right'});

    setStr(226,232,240); setLW(0.2);
    doc.line(ML,y+RH,PW-MR,y+RH);
    y += RH;
  });

  // ─── TOTALS ───────────────────────────────────────────────────────────────
  y += 8;
  if (y > 248) { doc.addPage(); y = 20; }
  hline(y, 0.5, 203,213,225); y += 8;

  setF('bold',9.5); setTxt(15,23,42);
  doc.text('Report Totals', ML, y); y += 7;

  [
    ['Total Hours Worked',  safe(formatHours(totalSec/3600)), [15,23,42],  false],
    ['Total Sessions',      String(entries.length),            [71,85,105], false],
    ['Billed Sessions',     String(billedEntr.length),         [5,150,105], false],
    ['Billed Earnings',     fmtE(billedTotal),                 [5,150,105], false],
    ['Unbilled Sessions',   String(unbilledEntr.length),       [146,64,14], false],
    ['Unbilled Earnings',   fmtE(unbilledTotal),               [146,64,14], true ],
    ['Total Earnings',      fmtE(totalEarnings),               [15,23,42],  true ],
  ].forEach(([label,value,color,bold]) => {
    setF(bold?'bold':'normal', 8.5); setTxt(71,85,105);
    doc.text(label, ML+2,  y);
    setF(bold?'bold':'normal', 8.5); setTxt(...color);
    doc.text(value, 105,  y, {align:'right'});
    y += 6.5;
  });

  // ─── SIGNATURE ────────────────────────────────────────────────────────────
  y += 10;
  if (y > 256) { doc.addPage(); y = 20; }
  setF('normal',8); setTxt(100,116,139);
  doc.text('Authorized by:', ML, y); y += 9;
  setF('bold',13); setTxt(15,23,42);
  doc.text(safe(user?.name || '_____________________________'), ML, y); y += 3;
  setStr(203,213,225); setLW(0.4);
  doc.line(ML, y, ML+80, y);

  // ─── FOOTER (every page) ─────────────────────────────────────────────────
  const totalPages = doc.internal.getNumberOfPages();
  for (let p=1; p<=totalPages; p++) {
    doc.setPage(p);
    hline(283, 0.3, 226,232,240);
    setF('normal',6.5); setTxt(148,163,184);
    doc.text('Generated via Aeva - The Premium Time Tracker for Freelancers', PW/2, 287, {align:'center'});
    doc.text('(c) Aeva. All rights reserved.',                                 PW/2, 291, {align:'center'});
    setF('bold',6.5);
    doc.text('Page '+p+' / '+totalPages, PW-MR, 287, {align:'right'});
  }

  doc.save('aeva-report-'+safe(start)+'-to-'+safe(end)+'.pdf');
  showToast('PDF downloaded successfully!');
}
