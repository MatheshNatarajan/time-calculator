// ─── Dashboard Page ───────────────────────────────────────────────────────────
let dashPeriod = 'week';
let dashCharts = {};

async function loadDashboard() {
  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="fade-in">
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:24px;">
        <div class="toggle-group">
          <button class="toggle-btn active" id="dash-week-btn" onclick="switchDashPeriod('week')">This Week</button>
          <button class="toggle-btn" id="dash-month-btn" onclick="switchDashPeriod('month')">This Month</button>
        </div>
        <div style="color:var(--text-muted); font-size:13px;" id="dash-date-range"></div>
      </div>

      <div class="stats-grid" id="dash-stats">
        ${[1,2,3,4].map(() => `<div class="stat-card"><div class="loader" style="width:24px;height:24px;margin:8px 0;"></div></div>`).join('')}
      </div>

      <div style="display:grid; grid-template-columns:2fr 1fr; gap:20px; margin-bottom:20px;">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Hours per Day</div>
          </div>
          <div class="chart-container" style="height:240px;">
            <canvas id="hours-chart"></canvas>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <div class="card-title">By Project</div>
          </div>
          <div class="chart-container" style="height:240px; display:flex; align-items:center; justify-content:center;">
            <canvas id="project-chart"></canvas>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">Recent Sessions</div>
        </div>
        <div id="dash-recent"></div>
      </div>
    </div>
  `;

  await fetchDashboardData();
}

async function switchDashPeriod(period) {
  dashPeriod = period;
  document.getElementById('dash-week-btn')?.classList.toggle('active', period === 'week');
  document.getElementById('dash-month-btn')?.classList.toggle('active', period === 'month');
  await fetchDashboardData();
}

async function fetchDashboardData() {
  const data = await API.get('/dashboard', { period: dashPeriod });
  if (!data) return;

  renderStats(data);
  renderHoursChart(data);
  renderProjectChart(data);
  renderRecentSessions(data);
  renderDateRange();
  await updateNativeEarnings(data);
}

async function updateNativeEarnings(data) {
  const user = getUser();
  const nativeCode = user?.nativeCurrency || 'USD';

  try {
    const res = await fetch(`https://open.er-api.com/v6/latest/USD`);
    const ratesData = await res.json();
    if (ratesData.result !== 'success') return;
    const rates = ratesData.rates;
    const targetRate = rates[nativeCode];

    let totalInUSD = 0;
    Object.values(data.byProject).forEach(p => {
      const rateToUSD = rates[p.currency || 'USD'] || 1;
      totalInUSD += p.earnings / rateToUSD;
    });

    const totalNative = totalInUSD * targetRate;
    const totalEarningsEl = document.getElementById('dash-total-earnings');
    const avgRateEl = document.getElementById('dash-avg-rate');
    const currencies = [...new Set(Object.values(data.byProject).map(p => p.currency || 'USD'))];

    if (totalEarningsEl) {
      let html = currencies.length === 1
        ? `<div>${formatCurrency(data.totalEarnings, currencies[0])}</div>`
        : `<div style="font-size:14px;">${currencies.length} currencies</div>`;
      if (nativeCode && !(currencies.length === 1 && currencies[0] === nativeCode)) {
        html += `<div style="font-size:13px; color:var(--text-muted); margin-top:2px;">≈ ${formatCurrency(totalNative, nativeCode)}</div>`;
      }
      totalEarningsEl.innerHTML = html;
    }

    if (avgRateEl && data.totalHours > 0) {
      const avgNative = totalNative / data.totalHours;
      let html = currencies.length === 1
        ? `<div>${formatCurrency(data.totalEarnings / data.totalHours, currencies[0])}/h</div>`
        : '';
      if (nativeCode && !(currencies.length === 1 && currencies[0] === nativeCode)) {
        html += `<div style="font-size:13px; color:var(--text-muted); margin-top:2px;">≈ ${formatCurrency(avgNative, nativeCode)}/h</div>`;
      }
      avgRateEl.innerHTML = html || '-';
    }
  } catch (err) {
    console.error('Currency conversion error:', err);
  }
}

function renderDateRange() {
  const el = document.getElementById('dash-date-range');
  if (!el) return;
  const now = new Date();
  if (dashPeriod === 'week') {
    const day = now.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const mon = new Date(now); mon.setDate(now.getDate() + diff);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    el.textContent = `${mon.toLocaleDateString('en-GB',{day:'2-digit',month:'short'})} – ${sun.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}`;
  } else {
    el.textContent = now.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  }
}

function renderStats(data) {
  const el = document.getElementById('dash-stats');
  if (!el) return;

  const svgClock = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
  const svgMoney = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`;
  const svgFolder = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`;
  const svgChart = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`;

  el.innerHTML = `
    <div class="stat-card">
      <div class="stat-icon">${svgClock}</div>
      <div class="stat-label">Total Hours</div>
      <div class="stat-value">${formatHours(data.totalHours)}</div>
      <div class="stat-sub">${dashPeriod === 'week' ? 'This week' : 'This month'}</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">${svgMoney}</div>
      <div class="stat-label">Earnings</div>
      <div class="stat-value" id="dash-total-earnings" style="display:flex; flex-direction:column; align-items:flex-start; line-height:1.3;">—</div>
      <div class="stat-sub">Across projects</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">${svgFolder}</div>
      <div class="stat-label">Active Projects</div>
      <div class="stat-value">${data.activeProjects}</div>
      <div class="stat-sub">With tracked time</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">${svgChart}</div>
      <div class="stat-label">Avg Hourly Rate</div>
      <div class="stat-value" id="dash-avg-rate" style="display:flex; flex-direction:column; align-items:flex-start; line-height:1.3;">—</div>
      <div class="stat-sub">Across projects</div>
    </div>
  `;

  // Populate earnings synchronously first, then async update will overlay native currency
  const currencies = [...new Set(Object.values(data.byProject).map(p => p.currency || 'USD'))];
  const earningsEl = document.getElementById('dash-total-earnings');
  const rateEl = document.getElementById('dash-avg-rate');

  if (earningsEl) {
    earningsEl.textContent = currencies.length === 1
      ? formatCurrency(data.totalEarnings, currencies[0])
      : currencies.length > 0 ? `${currencies.length} currencies` : '—';
  }
  if (rateEl) {
    rateEl.textContent = (currencies.length === 1 && data.totalHours > 0)
      ? formatCurrency(data.totalEarnings / data.totalHours, currencies[0]) + '/h'
      : '—';
  }
}

function renderHoursChart(data) {
  const ctx = document.getElementById('hours-chart');
  if (!ctx) return;
  if (dashCharts.hours) dashCharts.hours.destroy();

  let labels = [], values = [], earningsValues = [];

  if (dashPeriod === 'week') {
    const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const now = new Date();
    const day = now.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + diff + i);
      const key = d.toISOString().split('T')[0];
      labels.push(days[i]);
      values.push(parseFloat((data.byDate[key]?.hours || 0).toFixed(2)));
      earningsValues.push(parseFloat((data.byDate[key]?.earnings || 0).toFixed(2)));
    }
  } else {
    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    for (let i = 1; i <= daysInMonth; i++) {
      const key = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(i).padStart(2,'0')}`;
      labels.push(i);
      values.push(parseFloat((data.byDate[key]?.hours || 0).toFixed(2)));
      earningsValues.push(parseFloat((data.byDate[key]?.earnings || 0).toFixed(2)));
    }
  }

  dashCharts.hours = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Hours',
        data: values,
        backgroundColor: 'rgba(99,102,241,0.75)',
        borderColor: '#6366f1',
        borderWidth: 2,
        borderRadius: 4,
        yAxisID: 'y'
      }, {
        label: 'Earnings',
        data: earningsValues,
        type: 'line',
        borderColor: '#a855f7',
        backgroundColor: 'rgba(168,85,247,0.08)',
        borderWidth: 2,
        pointBackgroundColor: '#a855f7',
        fill: true,
        tension: 0.4,
        yAxisID: 'y1'
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#64748b', font: { family:'Inter', size:12 } } } },
      scales: {
        x: { ticks: { color:'#64748b', font:{family:'Inter',size:11} }, grid: { color:'rgba(0,0,0,0.04)' } },
        y: { ticks: { color:'#64748b', font:{family:'Inter',size:11} }, grid: { color:'rgba(0,0,0,0.04)' }, title: { display:true, text:'Hours', color:'#94a3b8', font:{size:11} } },
        y1: { position:'right', ticks: { color:'#64748b', font:{family:'Inter',size:11} }, grid: { drawOnChartArea:false }, title: { display:true, text:'Earnings', color:'#94a3b8', font:{size:11} } }
      }
    }
  });
}

function renderProjectChart(data) {
  const ctx = document.getElementById('project-chart');
  if (!ctx) return;
  if (dashCharts.project) dashCharts.project.destroy();

  const projects = Object.values(data.byProject || {});
  if (!projects.length) {
    ctx.parentElement.innerHTML = '<div style="text-align:center; padding:40px; color:var(--text-muted); font-size:13px;">No project data yet</div>';
    return;
  }

  dashCharts.project = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: projects.map(p => p.name),
      datasets: [{
        data: projects.map(p => parseFloat(p.hours.toFixed(2))),
        backgroundColor: projects.map(p => p.color || '#6366f1'),
        borderColor: '#ffffff',
        borderWidth: 3,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position:'bottom', labels: { color:'#64748b', font:{family:'Inter',size:11}, padding:14, boxWidth:10 } } },
      cutout: '65%'
    }
  });
}

function renderRecentSessions(data) {
  const el = document.getElementById('dash-recent');
  if (!el) return;
  const entries = (data.entries || []).slice(0, 10);
  if (!entries.length) {
    el.innerHTML = '<div style="text-align:center; padding:40px; color:var(--text-muted); font-size:14px;">No sessions yet — start a timer to track your work.</div>';
    return;
  }
  el.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead><tr><th>Project</th><th>Date</th><th>Start</th><th>End</th><th>Duration</th><th>Earnings</th></tr></thead>
        <tbody>
          ${entries.map(e => `
            <tr>
              <td><span class="color-dot" style="background:${e.projectId?.color||'#6366f1'}; margin-right:8px;"></span>${e.projectId?.name || 'Unknown'}</td>
              <td>${formatDate(e.startTime)}</td>
              <td>${formatTime(e.startTime)}</td>
              <td>${e.endTime ? formatTime(e.endTime) : '<span class="badge badge-green">Running</span>'}</td>
              <td>${formatDuration(e.duration)}</td>
              <td style="font-weight:600; color:var(--success);">${formatCurrency(e.earnings, e.projectId?.currency || 'USD')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}
