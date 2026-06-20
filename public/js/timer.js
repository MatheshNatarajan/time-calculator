// ─── Timer Page ───────────────────────────────────────────────────────────────
let timerInterval = null;

async function loadTimer() {
  const projects = await getProjects();
  const content  = document.getElementById('page-content');
  const running  = JSON.parse(localStorage.getItem('aeva_running') || 'null');
  const isRunning = !!running;

  content.innerHTML = `
    <div class="fade-in">

      <!-- Tab buttons -->
      <div style="display:flex; gap:10px; margin-bottom:24px;">
        <button class="btn btn-secondary" id="tab-live"
          style="${!isRunning ? 'background:var(--accent);color:white;border-color:var(--accent);' : ''}"
          onclick="switchTimerTab('live')">Live Timer</button>
        <button class="btn btn-secondary" id="tab-manual"
          onclick="switchTimerTab('manual')">Manual Entry</button>
      </div>

      <div style="display:grid; grid-template-columns:1fr 360px; gap:22px; align-items:start;">

        <!-- ── Live Timer Card ── -->
        <div id="timer-live-card">

          ${!projects.length ? `
            <div style="background:var(--warning-bg); border:1px solid rgba(245,158,11,0.25); border-radius:var(--radius-sm);
              padding:13px 16px; margin-bottom:20px; font-size:13.5px; color:var(--warning); font-weight:500;">
              No projects yet —
              <a href="#" onclick="navigate('projects')" style="color:var(--accent); text-decoration:none; font-weight:600;">
                create one first
              </a>
            </div>
          ` : ''}

          <div class="card" style="text-align:center; padding:44px 32px;">

            <!-- Project selector -->
            <div style="text-align:left; margin-bottom:28px;">
              <label class="form-label">Project</label>
              <select class="form-control" id="timer-project" onchange="updateTimerProject()" ${isRunning ? 'disabled' : ''}>
                <option value="">— Select a project —</option>
                ${projects.map(p => `
                  <option value="${p._id}" data-rate="${p.hourlyRate}" data-currency="${p.currency}" data-color="${p.color}"
                    ${running && running.projectId === p._id ? 'selected' : ''}>
                    ${p.name}${p.client ? ` — ${p.client}` : ''} &nbsp;|&nbsp; ${p.currency} ${p.hourlyRate}/hr
                  </option>`).join('')}
              </select>
            </div>

            <!-- Rate info -->
            <div id="timer-rate-display" style="display:none; margin-bottom:20px; font-size:13px; color:var(--text-muted);">
              Rate: <span id="timer-rate-text" style="font-weight:600; color:var(--accent);"></span>
            </div>

            <!-- Timer display -->
            <div id="timer-display"
              style="font-size:72px; font-weight:800; letter-spacing:-3px; font-variant-numeric:tabular-nums;
                color:var(--text-primary); margin-bottom:8px; line-height:1; font-feature-settings:'tnum';">
              ${isRunning ? formatDuration(Math.floor((Date.now() - new Date(running.startTime).getTime())/1000)) : '00:00:00'}
            </div>

            <!-- Live earnings -->
            <div id="timer-earnings"
              style="font-size:17px; font-weight:600; color:var(--success); margin-bottom:36px; min-height:26px;">
              ${isRunning ? 'Calculating...' : ''}
            </div>

            <!-- Start / Stop button -->
            <button id="timer-btn" onclick="toggleTimer()"
              style="width:148px; height:148px; border-radius:50%; border:none; cursor:pointer;
                font-size:18px; font-weight:700; color:white; font-family:'Inter',sans-serif;
                transition:all 0.3s cubic-bezier(0.4,0,0.2,1); letter-spacing:0.5px;
                ${isRunning
                  ? 'background:var(--danger); box-shadow:0 0 0 0 rgba(239,68,68,0.35);'
                  : 'background:var(--success); box-shadow:0 8px 24px rgba(16,185,129,0.3);'
                }">
              ${isRunning ? 'STOP' : 'START'}
            </button>

            ${isRunning ? `
              <div style="margin-top:18px; font-size:12px; color:var(--text-muted);">
                Started at ${formatTime(running.startTime)}
              </div>
              <div style="margin-top:20px; text-align:left;">
                <label class="form-label">Session Note</label>
                <input type="text" class="form-control" id="timer-note"
                  placeholder="What are you working on?" value="${running.note || ''}" />
              </div>
            ` : ''}

          </div>
        </div>

        <!-- ── Manual Entry Card ── -->
        <div id="timer-manual-card" style="display:none;">
          <div class="card">
            <div class="card-header">
              <div class="card-title">Log Time Manually</div>
            </div>

            <div class="form-group">
              <label class="form-label">Project</label>
              <select class="form-control" id="manual-project">
                <option value="">— Select a project —</option>
                ${projects.map(p => `
                  <option value="${p._id}" data-rate="${p.hourlyRate}" data-currency="${p.currency}">
                    ${p.name} — ${p.currency} ${p.hourlyRate}/hr
                  </option>`).join('')}
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Date</label>
              <input type="date" class="form-control" id="manual-date" value="${new Date().toISOString().split('T')[0]}" />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Start Time</label>
                <input type="time" class="form-control" id="manual-start" value="09:00" />
              </div>
              <div class="form-group">
                <label class="form-label">End Time</label>
                <input type="time" class="form-control" id="manual-end" value="10:00" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Note</label>
              <input type="text" class="form-control" id="manual-note" placeholder="What did you work on?" />
            </div>

            <button class="btn btn-primary" style="width:100%;" onclick="saveManualEntry()">Save Entry</button>
          </div>
        </div>

        <!-- ── Today's Sessions ── -->
        <div>
          <div class="card">
            <div class="card-header">
              <div class="card-title">Today's Sessions</div>
              <div id="today-summary" style="font-size:12px; color:var(--text-muted); font-weight:500;"></div>
            </div>
            <div id="today-sessions"><div class="loader" style="width:24px;height:24px;margin:20px auto;"></div></div>
          </div>
        </div>

      </div>
    </div>
  `;

  // Inject timer CSS once
  if (!document.getElementById('timer-style')) {
    const s = document.createElement('style');
    s.id = 'timer-style';
    s.textContent = `
      #timer-btn:hover { transform:scale(1.05); }
      #timer-btn.running { animation: timerPulse 2s infinite; }
      @keyframes timerPulse {
        0%   { box-shadow:0 0 0 0 rgba(239,68,68,0.35); }
        70%  { box-shadow:0 0 0 20px rgba(239,68,68,0); }
        100% { box-shadow:0 0 0 0 rgba(239,68,68,0); }
      }
    `;
    document.head.appendChild(s);
  }
  if (isRunning) document.getElementById('timer-btn')?.classList.add('running');

  updateTimerProject();
  loadTodaySessions();
  if (isRunning) startTick(new Date(running.startTime), running.rate||0, running.currency||'USD');
}

function updateTimerProject() {
  const sel = document.getElementById('timer-project');
  if (!sel) return;
  const opt = sel.options[sel.selectedIndex];
  const rate = parseFloat(opt?.dataset?.rate || 0);
  const currency = opt?.dataset?.currency || 'USD';
  const rateDisplay = document.getElementById('timer-rate-display');
  const rateText    = document.getElementById('timer-rate-text');
  if (rateText) rateText.textContent = rate > 0 ? `${currency} ${rate.toFixed(2)}/hr` : '';
  if (rateDisplay) rateDisplay.style.display = rate > 0 ? 'block' : 'none';
}

async function toggleTimer() {
  const running = JSON.parse(localStorage.getItem('aeva_running') || 'null');

  if (!running) {
    const sel = document.getElementById('timer-project');
    if (!sel?.value) { showToast('Select a project first', 'error'); return; }
    const opt = sel.options[sel.selectedIndex];
    const rate = parseFloat(opt.dataset.rate || 0);
    localStorage.setItem('aeva_running', JSON.stringify({
      projectId:   sel.value,
      projectName: opt.text.split('—')[0].trim(),
      startTime:   new Date().toISOString(),
      rate,
      currency:    opt.dataset.currency || 'USD',
      color:       opt.dataset.color    || '#6366f1',
      note: ''
    }));
    updateTimerBadge();
    loadTimer();
  } else {
    const endTime   = new Date();
    const startTime = new Date(running.startTime);
    const duration  = Math.floor((endTime - startTime) / 1000);
    const earnings  = (duration / 3600) * (running.rate || 0);
    const note      = document.getElementById('timer-note')?.value || '';

    clearInterval(timerInterval);
    timerInterval = null;

    try {
      await API.post('/time-entries', {
        projectId: running.projectId,
        startTime: running.startTime,
        endTime:   endTime.toISOString(),
        duration, earnings, notes: note,
        date: new Date(running.startTime).toISOString().split('T')[0]
      });
      showToast(`Session saved — ${formatDuration(duration)} | ${formatCurrency(earnings, running.currency)}`);
    } catch {
      showToast('Failed to save session', 'error');
    }

    localStorage.removeItem('aeva_running');
    updateTimerBadge();
    loadTimer();
  }
}

function startTick(startTime, rate, currency) {
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    const elapsed  = Math.floor((Date.now() - startTime.getTime()) / 1000);
    const display  = document.getElementById('timer-display');
    const earnings = document.getElementById('timer-earnings');
    if (display)  display.textContent  = formatDuration(elapsed);
    if (earnings) earnings.textContent = rate > 0
      ? `${formatCurrency((elapsed/3600)*rate, currency)} earned`
      : '';
  }, 1000);
}

async function loadTodaySessions() {
  const today   = new Date().toISOString().split('T')[0];
  const entries = await API.get('/time-entries', { startDate: today, endDate: today });
  const el      = document.getElementById('today-sessions');
  const sumEl   = document.getElementById('today-summary');
  if (!el) return;

  if (!entries?.length) {
    el.innerHTML = `<div style="padding:28px; text-align:center; color:var(--text-muted); font-size:13.5px;">
      No sessions logged today yet.
    </div>`;
    return;
  }

  const totalSec = entries.reduce((s,e) => s+e.duration, 0);
  if (sumEl) sumEl.textContent = formatHours(totalSec/3600) + ' worked';

  el.innerHTML = entries.map(e => `
    <div style="display:flex; align-items:center; gap:12px; padding:12px 0; border-bottom:1px solid var(--border);">
      <span class="color-dot" style="background:${e.projectId?.color||'#6366f1'}; flex-shrink:0;"></span>
      <div style="flex:1; min-width:0;">
        <div style="font-weight:600; font-size:13.5px;">${e.projectId?.name || 'Unknown'}</div>
        <div style="font-size:12px; color:var(--text-muted); margin-top:1px;">
          ${formatTime(e.startTime)} &rarr; ${e.endTime ? formatTime(e.endTime) : '<span style="color:var(--success)">Running</span>'}
          ${e.notes ? `<span style="margin-left:8px; font-style:italic;">${e.notes}</span>` : ''}
        </div>
      </div>
      <div style="text-align:right; flex-shrink:0;">
        <div style="font-weight:600; font-size:13.5px;">${formatDuration(e.duration)}</div>
        <div style="font-size:12px; color:var(--success);">${formatCurrency(e.earnings, e.projectId?.currency||'USD')}</div>
      </div>
      <button onclick="deleteEntry('${e._id}')"
        style="background:none; border:none; cursor:pointer; color:var(--text-muted); font-size:16px; padding:4px 6px;
          border-radius:6px; transition:all 0.2s; flex-shrink:0;"
        onmouseover="this.style.color='var(--danger)';this.style.background='var(--danger-bg)'"
        onmouseout="this.style.color='var(--text-muted)';this.style.background='none'"
        title="Delete session">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
          <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
        </svg>
      </button>
    </div>
  `).join('') + `
    <div style="padding:12px 0; display:flex; justify-content:space-between; font-size:13px; font-weight:600; color:var(--text-secondary);">
      <span>Total today</span><span style="color:var(--success);">${formatHours(totalSec/3600)}</span>
    </div>
  `;
}

async function deleteEntry(id) {
  if (!confirm('Delete this time entry?')) return;
  try {
    await API.del(`/time-entries/${id}`);
    showToast('Entry deleted', 'info');
    loadTodaySessions();
  } catch(err) {
    showToast('Failed to delete entry', 'error');
  }
}

function switchTimerTab(tab) {
  const isLive = tab === 'live';
  const liveBtn   = document.getElementById('tab-live');
  const manualBtn = document.getElementById('tab-manual');
  const liveCard  = document.getElementById('timer-live-card');
  const manualCard= document.getElementById('timer-manual-card');

  if (liveBtn) {
    liveBtn.style.background   = isLive ? 'var(--accent)' : '';
    liveBtn.style.color        = isLive ? 'white'         : '';
    liveBtn.style.borderColor  = isLive ? 'var(--accent)' : '';
  }
  if (manualBtn) {
    manualBtn.style.background  = !isLive ? 'var(--accent)' : '';
    manualBtn.style.color       = !isLive ? 'white'         : '';
    manualBtn.style.borderColor = !isLive ? 'var(--accent)' : '';
  }
  if (liveCard)   liveCard.style.display   = isLive ? '' : 'none';
  if (manualCard) manualCard.style.display = !isLive ? '' : 'none';
}

async function saveManualEntry() {
  const pid   = document.getElementById('manual-project').value;
  const date  = document.getElementById('manual-date').value;
  const start = document.getElementById('manual-start').value;
  const end   = document.getElementById('manual-end').value;
  const note  = document.getElementById('manual-note').value;

  if (!pid || !date || !start || !end) {
    showToast('Please fill in all required fields', 'error');
    return;
  }

  const startTime = new Date(`${date}T${start}`);
  const endTime   = new Date(`${date}T${end}`);
  if (endTime <= startTime) { showToast('End time must be after start time', 'error'); return; }

  const duration = (endTime - startTime) / 1000;
  const sel = document.getElementById('manual-project');
  const opt = sel.options[sel.selectedIndex];
  const rate = parseFloat(opt.dataset.rate || 0);

  try {
    await API.post('/time-entries', {
      projectId: pid,
      startTime: startTime.toISOString(),
      endTime:   endTime.toISOString(),
      duration,
      earnings:  (duration / 3600) * rate,
      notes:     note,
      date
    });
    showToast('Entry saved!');
    loadTodaySessions();
    document.getElementById('manual-note').value = '';
  } catch {
    showToast('Failed to save entry', 'error');
  }
}
