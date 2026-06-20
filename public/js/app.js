// ─── App Router & Main Init ───────────────────────────────────────────────────

// Check auth
if (!localStorage.getItem('aeva_token')) {
  window.location.href = '/';
}

const pages = {
  dashboard: { title: 'Dashboard', subtitle: 'Your performance overview', load: loadDashboard },
  timer: { title: 'Timer', subtitle: 'Track your work time', load: loadTimer },
  projects: { title: 'Projects', subtitle: 'Manage your projects & rates', load: loadProjects },
  reports: { title: 'Reports', subtitle: 'Export and analyze your work', load: loadReports },
  currency: { title: 'Currency Converter', subtitle: 'Live exchange rate calculator', load: loadCurrency },
  profile: { title: 'Profile', subtitle: 'Manage your account', load: loadProfile }
};

let currentPage = 'dashboard';

function navigate(page) {
  if (!pages[page]) return;
  currentPage = page;

  // Update nav
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });

  // Update header
  document.getElementById('header-title').textContent = pages[page].title;
  document.getElementById('header-subtitle').textContent = pages[page].subtitle;
  document.getElementById('header-actions').innerHTML = '';

  // Load page
  document.getElementById('page-content').innerHTML = '<div class="loader"></div>';
  pages[page].load();

  // Hash
  history.replaceState(null, '', `#${page}`);
}

// Toast notifications
function showToast(msg, type = 'success') {
  const container = document.getElementById('toast-container');
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${icons[type]}</span> ${msg}`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(20px)'; toast.style.transition = 'all 0.3s'; setTimeout(() => toast.remove(), 300); }, 3500);
}

// Utility: format duration
function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function formatHours(hours) {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function formatCurrency(amount, code = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: code, minimumFractionDigits: 2 }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
}

// Global projects cache
let _projects = [];
async function getProjects(force = false) {
  if (!force && _projects.length) return _projects;
  _projects = await API.get('/projects') || [];
  return _projects;
}

// Timer badge
function updateTimerBadge() {
  const badge = document.getElementById('timer-badge');
  if (badge) badge.style.display = localStorage.getItem('aeva_running') ? 'block' : 'none';
}

// Init
window.addEventListener('DOMContentLoaded', () => {
  initUserUI();
  const hash = location.hash.slice(1);
  navigate(pages[hash] ? hash : 'dashboard');
  updateTimerBadge();
});
