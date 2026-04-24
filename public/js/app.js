let activeBooking = null;
let selectedLotId = null;
let selectedLotPrice = 0;
let selectedVehicleType = 'Car';
let timerInterval = null;
let allLots = [];

async function init() {
  const res = await fetch('/session-user');
  if (!res.ok) { window.location.href = '/login'; return; }
  const { user } = await res.json();
  document.getElementById('welcome-name').textContent = `Welcome, ${user.name}`;
  await checkActiveBooking();
  await loadLots();
}

// ─── LOTS ───────────────────────────────────────────────
async function loadLots() {
  const lots = await fetch('/user/lots').then(r => r.json());
  allLots = lots;
  renderLots(lots);
}

function renderLots(lots) {
  const grid = document.getElementById('lots-grid');
  if (!lots.length) {
    grid.innerHTML = '<p style="color:#aaa;text-align:center;padding:40px">No parking lots found matching your search.</p>';
    return;
  }
  grid.innerHTML = lots.map(lot => {
    const availPct = lot.total_slots > 0 ? (lot.available / lot.total_slots) * 100 : 0;
    const availColor = availPct > 50 ? '#00BFA6' : availPct > 20 ? '#FFA500' : '#FF6B6B';
    const availLabel = availPct > 50 ? '🟢' : availPct > 20 ? '🟡' : '🔴';
    return `
      <div class="lot-card">
        <div class="lot-card-header">
          <div class="lot-icon">🅿</div>
          <div>
            <div class="lot-name">${lot.name}</div>
            <div class="lot-address">📍 ${lot.address}</div>
          </div>
        </div>
        <div class="lot-avail-bar">
          <div class="lot-avail-fill" style="width:${availPct}%;background:${availColor}"></div>
        </div>
        <div class="lot-stats">
          <div class="lot-stat">💰 <strong>$${parseFloat(lot.price_per_hour).toFixed(2)}/hr</strong></div>
          <div class="lot-stat">${availLabel} <strong>${lot.available}</strong> of ${lot.total_slots} free</div>
        </div>
        <button class="btn btn-teal btn-full" onclick="openBookModal(${lot.lot_id}, '${lot.name.replace(/'/g,"\\'")}', ${lot.price_per_hour})"
          ${lot.available === 0 ? 'disabled style="opacity:0.5;cursor:not-allowed"' : ''}>
          ${lot.available === 0 ? 'No Slots Available' : 'Book Now'}
        </button>
      </div>`;
  }).join('');
}

function filterType(type, el) {
  selectedVehicleType = type;
  document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
}

function filterLots() {
  const q = document.getElementById('dash-search').value.toLowerCase();
  const filtered = allLots.filter(l =>
    l.name.toLowerCase().includes(q) || l.address.toLowerCase().includes(q)
  );
  renderLots(filtered);
}

// ─── BOOKING ────────────────────────────────────────────
function openBookModal(lot_id, name, price) {
  if (activeBooking) { alert('You have an active booking. End it before booking another.'); return; }
  selectedLotId = lot_id;
  selectedLotPrice = parseFloat(price);
  document.getElementById('book-modal-title').textContent = `Book at ${name}`;
  document.getElementById('vehicle-input').value = '';
  document.getElementById('book-error').classList.add('hidden');
  document.getElementById('cost-rate').textContent = `$${selectedLotPrice.toFixed(2)}/hr`;
  updateCostCalc();
  document.getElementById('book-modal').classList.remove('hidden');
}

function updateCostCalc() {
  const dur = parseInt(document.getElementById('duration-input').value) || 2;
  const total = (selectedLotPrice * dur).toFixed(2);
  document.getElementById('cost-duration').textContent = `${dur} hour${dur > 1 ? 's' : ''}`;
  document.getElementById('cost-total').textContent = `$${total}`;
}

async function confirmBook() {
  const vehicle_number = document.getElementById('vehicle-input').value.trim();
  const duration = document.getElementById('duration-input').value;
  const errEl = document.getElementById('book-error');
  if (!vehicle_number) { errEl.textContent = 'Enter a vehicle number.'; errEl.classList.remove('hidden'); return; }
  const res = await fetch('/user/book', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lot_id: selectedLotId, vehicle_number, duration, slot_type: selectedVehicleType })
  });
  const data = await res.json();
  if (data.success) {
    closeModal('book-modal');
    await checkActiveBooking();
    await loadLots();
  } else {
    errEl.textContent = data.message || 'Booking failed.';
    errEl.classList.remove('hidden');
  }
}

// ─── ACTIVE BOOKING ─────────────────────────────────────
async function checkActiveBooking() {
  const res = await fetch('/user/active-booking');
  activeBooking = await res.json();
  const panel = document.getElementById('active-panel');
  if (activeBooking) {
    panel.classList.remove('hidden');
    document.getElementById('active-slot-num').textContent = activeBooking.slot_number;
    document.getElementById('active-lot-name').textContent = activeBooking.lot_name;
    document.getElementById('arrive-time').textContent = activeBooking.arrive_after;
    document.getElementById('exit-time').textContent = activeBooking.exit_before;
    document.getElementById('vehicle-num').textContent = activeBooking.vehicle_number;
    updateParkedAgo();
    startTimer(activeBooking.booked_at, activeBooking.duration_hours);
    document.getElementById('end-session-btn').onclick = () => endSession(activeBooking.booking_id, activeBooking.slot_id);
  } else {
    panel.classList.add('hidden');
    if (timerInterval) clearInterval(timerInterval);
  }
}

function updateParkedAgo() {
  const bookedAt = new Date(activeBooking.booked_at);
  const minsAgo = Math.floor((Date.now() - bookedAt.getTime()) / 60000);
  const text = minsAgo < 1 ? 'Just parked' : `Parked ${minsAgo} min${minsAgo !== 1 ? 's' : ''} ago`;
  const el = document.getElementById('parked-ago');
  if (el) el.textContent = text;
}

function startTimer(startTime, durationHours) {
  if (timerInterval) clearInterval(timerInterval);
  const endTime = new Date(startTime).getTime() + durationHours * 3600000;
  timerInterval = setInterval(() => {
    const dist = endTime - Date.now();
    updateParkedAgo();
    if (dist <= 0) {
      document.getElementById('timer-display').textContent = 'EXPIRED';
      document.getElementById('timer-display').style.color = '#FF6B6B';
      clearInterval(timerInterval);
      return;
    }
    const h = String(Math.floor(dist / 3600000)).padStart(2, '0');
    const m = String(Math.floor((dist % 3600000) / 60000)).padStart(2, '0');
    const s = String(Math.floor((dist % 60000) / 1000)).padStart(2, '0');
    document.getElementById('timer-display').textContent = `${h}:${m}:${s}`;
  }, 1000);
}

// ─── FIND MY CAR ────────────────────────────────────────
function showFindMyCar() {
  document.getElementById('find-slot-big').textContent = activeBooking.slot_number;
  document.getElementById('find-lot-info').textContent = `${activeBooking.lot_name} · ${activeBooking.address}`;
  const mins = Math.floor((Date.now() - new Date(activeBooking.booked_at).getTime()) / 60000);
  document.getElementById('find-parked-ago').textContent = mins < 1 ? 'Just parked' : `Parked ${mins} mins ago`;
  buildParkingGrid();
  document.getElementById('car-modal').classList.remove('hidden');
}

function buildParkingGrid() {
  const grid = document.getElementById('parking-grid');
  const mySlot = activeBooking.slot_number;
  const fakeSlots = [];
  for (let i = 1; i <= 15; i++) {
    const letter = i <= 5 ? 'A' : i <= 10 ? 'B' : 'C';
    const num = String(i <= 5 ? i : i <= 10 ? i - 5 : i - 10).padStart(2, '0');
    fakeSlots.push(`${letter}-${num}`);
  }
  if (!fakeSlots.includes(mySlot)) fakeSlots[7] = mySlot;
  grid.innerHTML = fakeSlots.map(s => `
    <div class="grid-slot ${s === mySlot ? 'mine' : ''}">
      ${s === mySlot ? '🚗' : ''}
      <span>${s}</span>
    </div>`).join('');
}

async function endSession(booking_id, slot_id) {
  if (!confirm('End your parking session?')) return;
  await fetch('/user/end-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ booking_id, slot_id })
  });
  activeBooking = null;
  if (timerInterval) clearInterval(timerInterval);
  document.getElementById('active-panel').classList.add('hidden');
  await loadLots();
}

// ─── ADD SPOT (Community) ────────────────────────────────
function openAddSpotModal() {
  document.getElementById('spot-name').value = '';
  document.getElementById('spot-address').value = '';
  document.getElementById('spot-slots').value = '';
  document.getElementById('spot-price').value = '';
  document.getElementById('spot-error').classList.add('hidden');
  document.getElementById('spot-success').classList.add('hidden');
  document.getElementById('add-spot-modal').classList.remove('hidden');
}

async function submitSpot() {
  const name = document.getElementById('spot-name').value.trim();
  const address = document.getElementById('spot-address').value.trim();
  const total_slots = document.getElementById('spot-slots').value;
  const price_per_hour = document.getElementById('spot-price').value;
  const errEl = document.getElementById('spot-error');
  const sucEl = document.getElementById('spot-success');
  errEl.classList.add('hidden'); sucEl.classList.add('hidden');
  if (!name || !address || !total_slots || !price_per_hour) {
    errEl.textContent = 'Please fill in all fields.'; errEl.classList.remove('hidden'); return;
  }
  const res = await fetch('/user/suggest-spot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, address, total_slots, price_per_hour })
  });
  const data = await res.json();
  if (data.success) {
    sucEl.textContent = '✅ Spot submitted! An admin will review it shortly.';
    sucEl.classList.remove('hidden');
    setTimeout(() => closeModal('add-spot-modal'), 2000);
    await loadLots();
  } else {
    errEl.textContent = data.message || 'Submission failed.';
    errEl.classList.remove('hidden');
  }
}

function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

window.onload = init;