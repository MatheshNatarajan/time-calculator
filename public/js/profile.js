// ─── Profile Page ─────────────────────────────────────────────────────────────
let profileSkills = [];

async function loadProfile() {
  const content = document.getElementById('page-content');
  content.innerHTML = '<div class="loader"></div>';

  const user = await API.get('/profile');
  if (!user) { content.innerHTML = '<div class="empty-state"><p>Failed to load profile.</p></div>'; return; }

  profileSkills = [...(user.skills || [])];

  content.innerHTML = `
    <div class="fade-in" style="max-width:640px; margin:0 auto;">

      <!-- Avatar Card -->
      <div class="card" style="margin-bottom:20px; text-align:center; padding:36px 32px;">
        <div style="position:relative; display:inline-block; margin-bottom:16px;">
          <div id="profile-avatar-display"
            style="width:96px; height:96px; border-radius:50%;
              background:linear-gradient(135deg, var(--accent), var(--accent-light));
              display:flex; align-items:center; justify-content:center;
              font-size:38px; font-weight:700; color:white;
              overflow:hidden; cursor:pointer; box-shadow:0 0 0 5px var(--accent-subtle);"
            onclick="document.getElementById('photo-upload').click()" title="Change photo">
            ${user.photo
              ? `<img src="${user.photo}" style="width:100%;height:100%;object-fit:cover;" />`
              : (user.name||'U')[0].toUpperCase()
            }
          </div>
          <button onclick="document.getElementById('photo-upload').click()"
            style="position:absolute; bottom:2px; right:2px; width:28px; height:28px; border-radius:50%;
              background:var(--accent); border:2px solid white; color:white; cursor:pointer;
              display:flex; align-items:center; justify-content:center;">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <input type="file" id="photo-upload" accept="image/*" style="display:none;" onchange="handlePhotoUpload(event)" />
        </div>
        <div style="font-size:21px; font-weight:700;">${user.name}</div>
        <div style="color:var(--text-muted); font-size:13.5px; margin-top:3px;">${user.email}</div>
        <div style="margin-top:10px;"><span class="badge badge-purple">Freelancer</span></div>
      </div>

      <!-- Personal Info -->
      <div class="card" style="margin-bottom:20px;">
        <div class="card-title" style="margin-bottom:20px;">Personal Info</div>

        <div class="form-group">
          <label class="form-label">Full Name</label>
          <input type="text" class="form-control" id="profile-name" value="${user.name||''}" placeholder="Your full name" />
        </div>

        <div class="form-group">
          <label class="form-label">Email Address</label>
          <input type="email" class="form-control" id="profile-email" value="${user.email||''}" disabled
            style="opacity:0.55; cursor:not-allowed;" />
          <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">Email address cannot be changed</div>
        </div>

        <div class="form-group">
          <label class="form-label">Skills</label>
          <div class="tag-container" id="skills-container" onclick="document.getElementById('skill-input').focus()">
            ${profileSkills.map(s => skillTag(s)).join('')}
            <input type="text" class="tag-input-field" id="skill-input"
              placeholder="Add a skill and press Enter" onkeydown="handleSkillKey(event)" />
          </div>
          <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">Press Enter to add, click x to remove</div>
        </div>
      </div>

      <!-- Preferences -->
      <div class="card" style="margin-bottom:20px;">
        <div class="card-title" style="margin-bottom:20px;">Preferences</div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Country</label>
            <select class="form-control" id="profile-country">
              <option value="">Select country</option>
              ${(window.COUNTRIES||[]).map(c =>
                `<option value="${c.name}" ${user.country===c.name?'selected':''}>${c.name}</option>`
              ).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Native Currency</label>
            <select class="form-control" id="profile-native-currency">
              ${(window.CURRENCIES||[]).map(c =>
                `<option value="${c.code}" ${user.nativeCurrency===c.code?'selected':''}>${c.code} — ${c.name}</option>`
              ).join('')}
            </select>
            <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">Used for earnings conversion on Dashboard</div>
          </div>
        </div>
        <button class="btn btn-primary" style="width:100%;" onclick="saveProfile()">Save Changes</button>
      </div>

      <!-- Stats -->
      <div class="card" id="profile-stats" style="margin-bottom:20px;">
        <div class="card-title" style="margin-bottom:16px;">Account Stats</div>
        <div class="loader" style="width:24px; height:24px;"></div>
      </div>

      <!-- Sign Out -->
      <div class="card" style="border-color:rgba(239,68,68,0.2);">
        <div class="card-header">
          <div class="card-title" style="color:var(--danger);">Sign Out</div>
        </div>
        <p style="font-size:13.5px; color:var(--text-muted); margin-bottom:16px;">
          You will be signed out of your account on this device.
        </p>
        <button class="btn btn-danger" onclick="logout()">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          Sign Out
        </button>
      </div>

    </div>
  `;

  loadProfileStats();
}

function skillTag(skill) {
  return `<span class="tag">${skill}<span class="tag-remove" onclick="removeSkill('${skill}')">×</span></span>`;
}

function handleSkillKey(e) {
  if (e.key === 'Enter' || e.key === ',') {
    e.preventDefault();
    const val = e.target.value.trim();
    if (val && !profileSkills.includes(val)) {
      profileSkills.push(val);
      const container = document.getElementById('skills-container');
      const input     = document.getElementById('skill-input');
      const span      = document.createElement('span');
      span.className  = 'tag';
      span.innerHTML  = `${val}<span class="tag-remove" onclick="removeSkill('${val}')">×</span>`;
      container.insertBefore(span, input);
      e.target.value = '';
    }
  }
}

function removeSkill(skill) {
  profileSkills = profileSkills.filter(s => s !== skill);
  const container = document.getElementById('skills-container');
  if (!container) return;
  container.innerHTML =
    profileSkills.map(s => skillTag(s)).join('') +
    `<input type="text" class="tag-input-field" id="skill-input"
      placeholder="Add a skill and press Enter" onkeydown="handleSkillKey(event)" />`;
}

function handlePhotoUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (file.size > 3 * 1024 * 1024) { showToast('Photo must be under 3MB', 'error'); return; }
  const reader = new FileReader();
  reader.onload = (e) => {
    const b64 = e.target.result;
    const el  = document.getElementById('profile-avatar-display');
    if (el) el.innerHTML = `<img src="${b64}" style="width:100%;height:100%;object-fit:cover;" />`;
    window._profilePhoto = b64;
    const sidebarAvatar = document.getElementById('sidebar-avatar');
    if (sidebarAvatar) sidebarAvatar.innerHTML = `<img src="${b64}" />`;
    showToast('Photo selected — click Save Changes to apply', 'info');
  };
  reader.readAsDataURL(file);
}

async function saveProfile() {
  const name = document.getElementById('profile-name')?.value?.trim();
  if (!name) { showToast('Name cannot be empty', 'error'); return; }

  const data = {
    name,
    photo:          window._profilePhoto || undefined,
    skills:         profileSkills,
    country:        document.getElementById('profile-country')?.value || '',
    nativeCurrency: document.getElementById('profile-native-currency')?.value || 'USD'
  };

  try {
    const updated = await API.put('/profile', data);
    if (updated) {
      const currentUser = getUser() || {};
      localStorage.setItem('aeva_user', JSON.stringify({
        ...currentUser,
        name: updated.name, email: updated.email, photo: updated.photo,
        skills: updated.skills, country: updated.country, nativeCurrency: updated.nativeCurrency
      }));
      window._profilePhoto = null;
      showToast('Profile saved successfully!');
      initUserUI();
    } else {
      showToast('Failed to save profile', 'error');
    }
  } catch(err) {
    showToast('Error: ' + err.message, 'error');
  }
}

async function loadProfileStats() {
  const el = document.getElementById('profile-stats');
  if (!el) return;

  const [allEntries, projects] = await Promise.all([API.get('/time-entries'), getProjects()]);
  const totalSec      = (allEntries||[]).reduce((s,e) => s+e.duration, 0);
  const totalEarnings = (allEntries||[]).reduce((s,e) => s+e.earnings, 0);
  const now           = new Date();
  const monthStart    = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthSec      = (allEntries||[]).filter(e => new Date(e.startTime) >= monthStart).reduce((s,e) => s+e.duration, 0);

  const svgClock  = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
  const svgMoney  = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`;
  const svgFolder = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`;
  const svgCalendar = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;

  el.innerHTML = `
    <div class="card-title" style="margin-bottom:16px;">Account Stats</div>
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon">${svgClock}</div>
        <div class="stat-label">Total Hours</div>
        <div class="stat-value">${formatHours(totalSec/3600)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">${svgMoney}</div>
        <div class="stat-label">Total Earnings</div>
        <div class="stat-value" style="font-size:20px;">$${totalEarnings.toFixed(0)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">${svgFolder}</div>
        <div class="stat-label">Projects</div>
        <div class="stat-value">${(projects||[]).length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">${svgCalendar}</div>
        <div class="stat-label">This Month</div>
        <div class="stat-value">${formatHours(monthSec/3600)}</div>
      </div>
    </div>
  `;
}
