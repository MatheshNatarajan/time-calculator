// ─── Currency Converter Page ──────────────────────────────────────────────────
let exchangeRates = null;
let ratesBase = 'USD';

async function loadCurrency() {
  const content = document.getElementById('page-content');

  content.innerHTML = `
    <div class="fade-in" style="max-width:600px; margin:0 auto;">
      <div class="card">
        <div class="card-header">
          <div class="card-title">💱 Live Currency Converter</div>
          <div id="rates-updated" style="font-size:12px; color:var(--text-muted);"></div>
        </div>

        <!-- Currency Pair -->
        <div style="display:grid; grid-template-columns:1fr auto 1fr; gap:16px; align-items:end; margin-bottom:20px;">
          <div>
            <label class="form-label">From</label>
            <select class="form-control" id="conv-from" onchange="convert()"></select>
          </div>
          <button onclick="swapCurrencies()" title="Swap"
            style="background:var(--accent-subtle); border:1px solid var(--border);
            color:var(--accent); border-radius:50%; width:44px; height:44px; cursor:pointer;
            font-size:20px; display:flex; align-items:center; justify-content:center;
            transition:transform 0.3s; flex-shrink:0;"
            onmouseover="this.style.transform='rotate(180deg)'"
            onmouseout="this.style.transform='rotate(0deg)'">⇄</button>
          <div>
            <label class="form-label">To</label>
            <select class="form-control" id="conv-to" onchange="convert()"></select>
          </div>
        </div>

        <!-- Amount & Result -->
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:20px;">
          <div>
            <label class="form-label">Amount</label>
            <input type="number" class="form-control" id="conv-amount" value="1" min="0" step="any" oninput="convert()" />
          </div>
          <div>
            <label class="form-label">Result</label>
            <div id="conv-result"
              style="padding:11px 14px; background:var(--accent-subtle); border:1px solid var(--border);
              border-radius:var(--radius-sm); font-size:16px; font-weight:700; color:var(--accent); min-height:46px;">
              —
            </div>
          </div>
        </div>

        <!-- Rate Info Bar -->
        <div id="conv-rate-info"
          style="text-align:center; color:var(--text-muted); font-size:13px; padding:12px;
          background:var(--bg-input); border-radius:10px; border:1px solid var(--border);">
          Loading exchange rates…
        </div>
      </div>
    </div>
  `;

  // Populate selects
  const from = document.getElementById('conv-from');
  const to   = document.getElementById('conv-to');
  const list = window.CURRENCIES || [];
  list.forEach(c => {
    const opt = (sel) => `<option value="${c.code}" ${c.code === sel ? 'selected' : ''}>${c.code} — ${c.name}</option>`;
    from.insertAdjacentHTML('beforeend', opt('USD'));
    to.insertAdjacentHTML('beforeend', opt('INR'));
  });

  await fetchRates();
}

async function fetchRates(base = 'USD') {
  try {
    const res  = await fetch(`https://open.er-api.com/v6/latest/${base}`);
    const data = await res.json();
    if (data.result === 'success') {
      exchangeRates    = data.rates;
      ratesBase        = base;
      const updated    = document.getElementById('rates-updated');
      if (updated) updated.textContent = `Updated: ${new Date(data.time_last_update_utc).toLocaleString()}`;
      convert();
    }
  } catch {
    showToast('Failed to load exchange rates. Check your connection.', 'error');
  }
}

function convert() {
  const from     = document.getElementById('conv-from')?.value;
  const to       = document.getElementById('conv-to')?.value;
  const amount   = parseFloat(document.getElementById('conv-amount')?.value) || 0;
  const resultEl = document.getElementById('conv-result');
  const infoEl   = document.getElementById('conv-rate-info');
  if (!exchangeRates || !from || !to) return;

  const fromRate = exchangeRates[from] || 1;
  const toRate   = exchangeRates[to]   || 1;
  const result   = (amount / fromRate) * toRate;
  const rate     = toRate / fromRate;

  if (resultEl) resultEl.textContent = `${result.toFixed(6).replace(/\.?0+$/, '')} ${to}`;
  if (infoEl)   infoEl.textContent   = `1 ${from} = ${rate.toFixed(6)} ${to}  ·  1 ${to} = ${(1/rate).toFixed(6)} ${from}`;
}

function swapCurrencies() {
  const from = document.getElementById('conv-from');
  const to   = document.getElementById('conv-to');
  const tmp  = from.value;
  from.value = to.value;
  to.value   = tmp;
  convert();
}
