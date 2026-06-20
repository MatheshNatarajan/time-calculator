// ─── Auth Module ──────────────────────────────────────────────────────────────
function getUser() {
  const u = localStorage.getItem('aeva_user');
  return u ? JSON.parse(u) : null;
}

function logout() {
  localStorage.removeItem('aeva_token');
  localStorage.removeItem('aeva_user');
  localStorage.removeItem('aeva_running');
  window.location.href = '/';
}

function initUserUI() {
  const user = getUser();
  if (!user) { logout(); return; }

  const nameEl = document.getElementById('sidebar-name');
  const emailEl = document.getElementById('sidebar-email');
  const avatarEl = document.getElementById('sidebar-avatar');

  if (nameEl) nameEl.textContent = user.name || 'User';
  if (emailEl) emailEl.textContent = user.email || '';
  if (avatarEl) {
    if (user.photo) {
      avatarEl.innerHTML = `<img src="${user.photo}" alt="${user.name}" />`;
    } else {
      avatarEl.textContent = (user.name || 'U')[0].toUpperCase();
    }
  }

  const subtitle = document.getElementById('header-subtitle');
  if (subtitle) {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    subtitle.textContent = `${greeting}, ${user.name?.split(' ')[0] || 'there'} 👋`;
  }
}
