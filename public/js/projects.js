// ─── Projects Page ────────────────────────────────────────────────────────────
const PROJECT_COLORS = ['#6366f1','#2563EB','#059669','#D97706','#DC2626','#0891B2','#9333EA','EA580C','#0D9488','#DB2777'];
let selectedProjectColor = '#6366f1';
let editingProjectId = null;

const STATUS_META = {
  active:    { label: 'Active',     color: '#059669', bg: 'rgba(5,150,105,0.1)',  icon: '🟢' },
  on_hold:   { label: 'On Hold',    color: '#D97706', bg: 'rgba(217,119,6,0.1)',  icon: '🟡' },
  completed: { label: 'Completed',  color: '#6366f1', bg: 'rgba(99,102,241,0.1)', icon: '✅' },
  cancelled: { label: 'Cancelled',  color: '#DC2626', bg: 'rgba(220,38,38,0.1)',  icon: '❌' },
};

function statusBadge(status) {
  const m = STATUS_META[status] || STATUS_META.active;
  return `<span style="display:inline-flex; align-items:center; gap:5px; padding:3px 10px; border-radius:20px;
    background:${m.bg}; color:${m.color}; font-size:12px; font-weight:600;">${m.icon} ${m.label}</span>`;
}

async function loadProjects() {
  const projects = await getProjects(true);
  const content = document.getElementById('page-content');

  document.getElementById('header-actions').innerHTML = `
    <button class="btn btn-primary btn-sm" onclick="openProjectModal()">+ New Project</button>
  `;

  if (projects.length === 0) {
    content.innerHTML = `
      <div class="fade-in">
        <div class="empty-state">
          <div class="empty-icon">📁</div>
          <h3>No projects yet</h3>
          <p style="margin-bottom:20px;">Create your first project to start tracking time</p>
          <button class="btn btn-primary" onclick="openProjectModal()">+ Create Project</button>
        </div>
      </div>`;
    return;
  }

  // Group projects by status
  const grouped = { active: [], on_hold: [], completed: [], cancelled: [] };
  projects.forEach(p => { (grouped[p.status] || grouped.active).push(p); });

  content.innerHTML = `
    <div class="fade-in">
      <!-- Project Cards -->
      <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(340px, 1fr)); gap:18px; margin-bottom:28px;">
        ${projects.map(p => renderProjectCard(p)).join('')}
      </div>

      <!-- History Section placeholder -->
      <div id="project-history-section" style="display:none;">
        <div class="card">
          <div class="card-header">
            <div class="card-title" id="proj-history-title">📋 Time History</div>
            <button class="btn btn-secondary btn-sm" onclick="document.getElementById('project-history-section').style.display='none'">✕ Close</button>
          </div>
          <div id="proj-history-content"><div class="loader"></div></div>
        </div>
      </div>
    </div>

    <!-- ── Project Modal ───────────────────────────────── -->
    <div class="modal-overlay" id="project-modal">
      <div class="modal" style="max-width:620px; max-height:90vh; overflow-y:auto;">
        <div class="modal-header">
          <div class="modal-title" id="modal-title">New Project</div>
          <button class="modal-close" onclick="closeProjectModal()">✕</button>
        </div>

        <!-- Tabs -->
        <div style="display:flex; gap:0; border-bottom:2px solid var(--border); margin-bottom:20px;">
          <button class="tab-btn active" id="mtab-basic" onclick="switchModalTab('basic')" style="padding:10px 18px; background:none; border:none; cursor:pointer; font-weight:600; color:var(--accent); border-bottom:2px solid var(--accent); margin-bottom:-2px;">Basic</button>
          <button class="tab-btn" id="mtab-client" onclick="switchModalTab('client')" style="padding:10px 18px; background:none; border:none; cursor:pointer; font-weight:500; color:var(--text-muted);">Client</button>
          <button class="tab-btn" id="mtab-financial" onclick="switchModalTab('financial')" style="padding:10px 18px; background:none; border:none; cursor:pointer; font-weight:500; color:var(--text-muted);">Financial</button>
        </div>

        <!-- Basic Tab -->
        <div id="mtab-basic-content">
          <div class="form-group">
            <label class="form-label">Project Name *</label>
            <input type="text" class="form-control" id="proj-name" placeholder="e.g. Website Redesign" />
          </div>
          <div class="form-group">
            <label class="form-label">Description / Notes</label>
            <textarea class="form-control" id="proj-description" rows="3" placeholder="Project scope, deliverables, notes..."></textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Status</label>
              <select class="form-control" id="proj-status">
                <option value="active">🟢 Active</option>
                <option value="on_hold">🟡 On Hold</option>
                <option value="completed">✅ Completed</option>
                <option value="cancelled">❌ Cancelled</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Deadline</label>
              <input type="date" class="form-control" id="proj-deadline" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Project Color</label>
            <div class="color-picker" id="proj-color-picker">
              ${PROJECT_COLORS.map(c => `
                <div class="color-swatch ${c === selectedProjectColor ? 'selected' : ''}"
                  style="background:${c};" onclick="selectColor('${c}')"></div>
              `).join('')}
              <input type="color" id="proj-color-custom" value="${selectedProjectColor}"
                style="width:32px;height:32px;border-radius:50%;border:2px solid var(--border);padding:2px;cursor:pointer;"
                onchange="selectColor(this.value)" title="Custom color" />
            </div>
          </div>
        </div>

        <!-- Client Tab -->
        <div id="mtab-client-content" style="display:none;">
          <div class="form-group">
            <label class="form-label">Client / Company Name</label>
            <input type="text" class="form-control" id="proj-client" placeholder="e.g. Acme Corp" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Client Email</label>
              <input type="email" class="form-control" id="proj-client-email" placeholder="client@example.com" />
            </div>
            <div class="form-group">
              <label class="form-label">Client Phone</label>
              <input type="tel" class="form-control" id="proj-client-phone" placeholder="+91 98765 43210" />
            </div>
          </div>
        </div>

        <!-- Financial Tab -->
        <div id="mtab-financial-content" style="display:none;">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Hourly Rate</label>
              <input type="number" class="form-control" id="proj-rate" placeholder="0.00" min="0" step="0.01" />
            </div>
            <div class="form-group">
              <label class="form-label">Currency</label>
              <select class="form-control" id="proj-currency"></select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Project Budget (0 = no limit)</label>
            <input type="number" class="form-control" id="proj-budget" placeholder="e.g. 5000" min="0" step="0.01" />
            <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">Set a total budget cap for this project</div>
          </div>
        </div>

        <div style="display:flex; gap:12px; margin-top:24px;">
          <button class="btn btn-secondary" style="flex:1;" onclick="closeProjectModal()">Cancel</button>
          <button class="btn btn-primary" style="flex:1;" onclick="saveProject()">Save Project</button>
        </div>
      </div>
    </div>
  `;

  populateCurrencySelect('proj-currency');
}

function renderProjectCard(p) {
  const status = p.status || 'active';
  const m = STATUS_META[status] || STATUS_META.active;
  const now = new Date();
  const deadline = p.deadline ? new Date(p.deadline) : null;
  const isOverdue = deadline && deadline < now && status === 'active';
  const daysLeft = deadline ? Math.ceil((deadline - now) / (1000 * 60 * 60 * 24)) : null;

  return `
    <div class="card" style="border-left:4px solid ${p.color}; position:relative; overflow:visible;">
      <!-- Header -->
      <div style="display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:12px;">
        <div style="flex:1; min-width:0;">
          <div style="font-size:17px; font-weight:700; margin-bottom:4px; display:flex; align-items:center; gap:8px;">
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${p.name}</span>
          </div>
          ${statusBadge(status)}
        </div>
        <div style="display:flex; gap:6px; margin-left:10px; flex-shrink:0;">
          <button class="btn btn-sm btn-secondary" onclick="openProjectModal('${p._id}')" title="Edit">✏️</button>
          <button class="btn btn-sm btn-danger" onclick="deleteProject('${p._id}')" title="Delete">🗑</button>
        </div>
      </div>

      <!-- Client info -->
      ${p.client ? `
        <div style="font-size:13px; color:var(--text-secondary); margin-bottom:4px;">
          🏢 ${p.client}
          ${p.clientEmail ? `<a href="mailto:${p.clientEmail}" style="color:var(--accent); margin-left:8px; font-size:12px;">✉️ ${p.clientEmail}</a>` : ''}
        </div>
      ` : ''}

      <!-- Description -->
      ${p.description ? `
        <div style="font-size:12px; color:var(--text-muted); margin-bottom:10px; line-height:1.5;
          overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;">
          ${p.description}
        </div>
      ` : ''}

      <!-- Rate & Budget -->
      <div style="display:flex; gap:10px; margin-bottom:12px;">
        <div style="flex:1; background:var(--bg-input); border-radius:8px; padding:10px 12px; border:1px solid var(--border); text-align:center;">
          <div style="font-size:18px; font-weight:800; color:var(--accent);">${formatCurrency(p.hourlyRate, p.currency)}</div>
          <div style="font-size:11px; color:var(--text-muted);">per hour · ${p.currency}</div>
        </div>
        ${p.budget > 0 ? `
          <div style="flex:1; background:var(--bg-input); border-radius:8px; padding:10px 12px; border:1px solid var(--border); text-align:center;">
            <div style="font-size:18px; font-weight:800; color:var(--text-primary);">${formatCurrency(p.budget, p.currency)}</div>
            <div style="font-size:11px; color:var(--text-muted);">budget cap</div>
          </div>
        ` : ''}
      </div>

      <!-- Deadline -->
      ${deadline ? `
        <div style="font-size:12px; margin-bottom:10px; display:flex; align-items:center; gap:6px;
          color:${isOverdue ? 'var(--danger)' : daysLeft <= 7 ? 'var(--warning)' : 'var(--text-muted)'}; font-weight:${isOverdue ? '600' : '400'};">
          📅 Deadline: ${deadline.toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric'})}
          ${isOverdue ? '<span style="font-weight:700;">— OVERDUE</span>' : daysLeft <= 7 ? `(${daysLeft}d left)` : ''}
        </div>
      ` : ''}

      <!-- History button -->
      <button class="btn btn-secondary btn-sm" style="width:100%; margin-top:4px;"
        onclick="showProjectHistory('${p._id}', '${escapeHtml(p.name)}', '${p.color}', '${p.currency || 'USD'}')">
        📊 View Time History
      </button>
    </div>
  `;
}

function switchModalTab(tab) {
  ['basic','client','financial'].forEach(t => {
    const btn = document.getElementById(`mtab-${t}`);
    const content = document.getElementById(`mtab-${t}-content`);
    const isActive = t === tab;
    if (btn) {
      btn.style.color = isActive ? 'var(--accent)' : 'var(--text-muted)';
      btn.style.fontWeight = isActive ? '600' : '500';
      btn.style.borderBottom = isActive ? '2px solid var(--accent)' : '2px solid transparent';
    }
    if (content) content.style.display = isActive ? '' : 'none';
  });
}

function escapeHtml(str) {
  return String(str).replace(/'/g, "\\'").replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function populateCurrencySelect(elId, selected = 'USD') {
  const el = document.getElementById(elId);
  const list = window.CURRENCIES;
  if (!el || !list) return;
  el.innerHTML = list.map(c =>
    `<option value="${c.code}" ${c.code === selected ? 'selected' : ''}>${c.code} — ${c.name}</option>`
  ).join('');
}

function openProjectModal(id = null) {
  editingProjectId = id;
  selectedProjectColor = '#6366f1';
  switchModalTab('basic');
  document.getElementById('modal-title').textContent = id ? 'Edit Project' : 'New Project';

  if (id) {
    const p = _projects.find(p => p._id === id);
    if (p) {
      document.getElementById('proj-name').value = p.name || '';
      document.getElementById('proj-description').value = p.description || '';
      document.getElementById('proj-status').value = p.status || 'active';
      document.getElementById('proj-deadline').value = p.deadline ? new Date(p.deadline).toISOString().split('T')[0] : '';
      document.getElementById('proj-client').value = p.client || '';
      document.getElementById('proj-client-email').value = p.clientEmail || '';
      document.getElementById('proj-client-phone').value = p.clientPhone || '';
      document.getElementById('proj-rate').value = p.hourlyRate || '';
      document.getElementById('proj-budget').value = p.budget || '';
      selectedProjectColor = p.color || '#6366f1';
      populateCurrencySelect('proj-currency', p.currency);
    }
  } else {
    document.getElementById('proj-name').value = '';
    document.getElementById('proj-description').value = '';
    document.getElementById('proj-status').value = 'active';
    document.getElementById('proj-deadline').value = '';
    document.getElementById('proj-client').value = '';
    document.getElementById('proj-client-email').value = '';
    document.getElementById('proj-client-phone').value = '';
    document.getElementById('proj-rate').value = '';
    document.getElementById('proj-budget').value = '';
    populateCurrencySelect('proj-currency', 'USD');
  }

  document.querySelectorAll('.color-swatch').forEach(el => {
    el.classList.toggle('selected', el.style.background === selectedProjectColor || el.getAttribute('onclick')?.includes(selectedProjectColor));
  });
  const customColor = document.getElementById('proj-color-custom');
  if (customColor) customColor.value = selectedProjectColor;

  document.getElementById('project-modal').classList.add('show');
}

function closeProjectModal() {
  document.getElementById('project-modal').classList.remove('show');
}

function selectColor(color) {
  selectedProjectColor = color;
  document.querySelectorAll('.color-swatch').forEach(el => {
    el.classList.toggle('selected', el.getAttribute('onclick')?.includes(color));
  });
  const customColor = document.getElementById('proj-color-custom');
  if (customColor) customColor.value = color;
}

async function saveProject() {
  const name = document.getElementById('proj-name').value.trim();
  if (!name) { showToast('Project name is required', 'error'); return; }

  const deadline = document.getElementById('proj-deadline').value;
  const data = {
    name,
    description: document.getElementById('proj-description').value.trim(),
    status: document.getElementById('proj-status').value,
    deadline: deadline || null,
    client: document.getElementById('proj-client').value.trim(),
    clientEmail: document.getElementById('proj-client-email').value.trim(),
    clientPhone: document.getElementById('proj-client-phone').value.trim(),
    hourlyRate: parseFloat(document.getElementById('proj-rate').value) || 0,
    currency: document.getElementById('proj-currency').value,
    budget: parseFloat(document.getElementById('proj-budget').value) || 0,
    color: selectedProjectColor
  };

  try {
    if (editingProjectId) {
      await API.put(`/projects/${editingProjectId}`, data);
      showToast('Project updated!');
    } else {
      await API.post('/projects', data);
      showToast('Project created!');
    }
    _projects = [];
    closeProjectModal();
    loadProjects();
  } catch (err) {
    showToast('Failed to save project', 'error');
  }
}

async function deleteProject(id) {
  const proj = _projects.find(p => p._id === id);
  if (!proj) return;
  if (!confirm(`Delete project "${proj.name}"? Time entries will be kept.`)) return;

  try {
    await API.del(`/projects/${id}`);
    _projects = [];
    showToast('Project deleted', 'info');
    loadProjects();
  } catch (err) {
    showToast('Failed to delete project', 'error');
  }
}

async function showProjectHistory(projectId, projectName, color, currency = 'USD') {
  const section = document.getElementById('project-history-section');
  const title = document.getElementById('proj-history-title');
  const content = document.getElementById('proj-history-content');

  section.style.display = 'block';
  title.innerHTML = `<span class="color-dot" style="background:${color};"></span> ${projectName} — Time History`;
  content.innerHTML = '<div class="loader"></div>';
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const entries = await API.get('/time-entries', { projectId });
  if (!entries?.length) {
    content.innerHTML = '<div class="empty-state" style="padding:40px;"><div class="empty-icon">📋</div><p>No time entries yet</p></div>';
    return;
  }

  // Group by date
  const byDate = {};
  entries.forEach(e => {
    const d = e.date || new Date(e.startTime).toISOString().split('T')[0];
    if (!byDate[d]) byDate[d] = { entries: [], totalSec: 0, totalEarnings: 0 };
    byDate[d].entries.push(e);
    byDate[d].totalSec += e.duration;
    byDate[d].totalEarnings += e.earnings;
  });

  const totalSec = entries.reduce((s, e) => s + e.duration, 0);
  const totalEarnings = entries.reduce((s, e) => s + e.earnings, 0);
  const unbilledEarnings = entries.filter(e => !e.isBilled).reduce((s, e) => s + e.earnings, 0);

  content.innerHTML = `
    <div style="display:flex; gap:16px; margin-bottom:20px; flex-wrap:wrap;">
      <div class="stat-card" style="flex:1; min-width:120px; padding:14px;">
        <div class="stat-label">Total Hours</div>
        <div style="font-size:20px; font-weight:800; color:var(--accent);">${formatHours(totalSec/3600)}</div>
      </div>
      <div class="stat-card" style="flex:1; min-width:120px; padding:14px;">
        <div class="stat-label">Total Earned</div>
        <div style="font-size:20px; font-weight:800; color:var(--success);">${formatCurrency(totalEarnings, currency)}</div>
      </div>
      <div class="stat-card" style="flex:1; min-width:120px; padding:14px; border-left:3px solid var(--warning);">
        <div class="stat-label">Unbilled</div>
        <div style="font-size:20px; font-weight:800; color:var(--warning);">${formatCurrency(unbilledEarnings, currency)}</div>
      </div>
      <div class="stat-card" style="flex:1; min-width:120px; padding:14px;">
        <div class="stat-label">Sessions</div>
        <div style="font-size:20px; font-weight:800;">${entries.length}</div>
      </div>
    </div>

    ${Object.entries(byDate).sort(([a],[b]) => b.localeCompare(a)).map(([date, group]) => `
      <div style="margin-bottom:10px;">
        <div style="display:flex; align-items:center; justify-content:space-between; padding:9px 14px;
          background:var(--bg-primary); border-radius:8px; margin-bottom:3px; cursor:pointer;
          border:1px solid var(--border);" onclick="toggleDayGroup('dg-${date}')">
          <strong>${formatDate(date)}</strong>
          <span style="font-size:13px; color:var(--text-muted);">${formatHours(group.totalSec/3600)} · ${formatCurrency(group.totalEarnings, currency)}</span>
        </div>
        <div id="dg-${date}">
          ${group.entries.map(e => `
            <div style="display:flex; align-items:center; gap:10px;
              padding:9px 14px; border-bottom:1px solid var(--border); font-size:13px;">
              <button onclick="toggleProjectEntryBilling('${e._id}', ${!e.isBilled}, '${projectId}', '${escapeHtml(projectName)}', '${color}', '${currency}')"
                style="padding:2px 10px; border-radius:12px; font-size:11px; font-weight:600; cursor:pointer; white-space:nowrap;
                  ${e.isBilled ? 'background:var(--success-bg); color:var(--success); border:1px solid rgba(16,185,129,0.3);' : 'background:var(--warning-bg); color:var(--warning); border:1px solid rgba(245,158,11,0.3);'}">
                ${e.isBilled ? '✅ Billed' : '⚠️ Unbilled'}
              </button>
              <span style="color:var(--text-secondary); flex:2; white-space:nowrap;">${formatTime(e.startTime)} → ${e.endTime ? formatTime(e.endTime) : '(running)'}</span>
              <span style="color:var(--text-muted); flex:3; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-style:italic;">${e.notes || ''}</span>
              <span style="font-weight:600; flex:1; text-align:right;">${formatDuration(e.duration)}</span>
              <span style="color:var(--success); flex:1; text-align:right;">${formatCurrency(e.earnings, currency)}</span>
              <button onclick="deleteHistoryEntry('${e._id}', '${projectId}', '${escapeHtml(projectName)}', '${color}', '${currency}')"
                style="background:none; border:none; cursor:pointer; font-size:15px; color:var(--danger);" title="Delete">🗑</button>
            </div>
          `).join('')}
        </div>
      </div>
    `).join('')}
  `;
}

async function toggleProjectEntryBilling(entryId, markAsBilled, projectId, projectName, color, currency) {
  try {
    await fetch(`/api/time-entries/${entryId}/billing`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('aeva_token')}` },
      body: JSON.stringify({ isBilled: markAsBilled })
    });
    showToast(markAsBilled ? '✅ Marked as Billed' : '⚠️ Marked as Unbilled');
    showProjectHistory(projectId, projectName, color, currency);
  } catch {
    showToast('Failed to update billing', 'error');
  }
}

async function deleteHistoryEntry(entryId, projectId, projectName, color, currency) {
  if (!confirm('Delete this time entry? This cannot be undone.')) return;
  try {
    await API.del(`/time-entries/${entryId}`);
    showToast('Entry deleted', 'info');
    showProjectHistory(projectId, projectName, color, currency);
  } catch (err) {
    showToast('Failed to delete entry', 'error');
  }
}

function toggleDayGroup(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = el.style.display === 'none' ? '' : 'none';
}
