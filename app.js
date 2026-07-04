const STORAGE_KEY = 'kwaitek_data';
const API_KEY_KEY = 'kwaitek_api_key';
const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
const GEMINI_RETRIES = 2;

let state = { apiKey: '', plants: [], currentPhoto: null, currentPhotoMime: '', chatHistory: [], customEvents: [], aiPlanEvents: [] };

const el = {
  setupScreen: document.getElementById('setup-screen'),
  mainHeader: document.getElementById('main-header'),
  addScreen: document.getElementById('add-screen'),
  gardenScreen: document.getElementById('garden-screen'),
  profileScreen: document.getElementById('profile-screen'),
  chatScreen: document.getElementById('chat-screen'),
  apiKeyInput: document.getElementById('api-key'),
  saveKeyBtn: document.getElementById('save-key'),
  plantPhoto: document.getElementById('plant-photo'),
  uploadBox: document.getElementById('upload-box'),
  uploadPlaceholder: document.getElementById('upload-placeholder'),
  photoPreview: document.getElementById('photo-preview'),
  analyzeBtn: document.getElementById('analyze-btn'),
  plantName: document.getElementById('plant-name'),
  plantHealth: document.getElementById('plant-health'),
  plantCare: document.getElementById('plant-care'),
  plantDiagnosis: document.getElementById('plant-diagnosis'),
  savePlantBtn: document.getElementById('save-plant-btn'),
  gardenGrid: document.getElementById('garden-grid'),
  emptyGarden: document.getElementById('empty-garden'),
  profileContent: document.getElementById('profile-content'),
  backToGarden: document.getElementById('back-to-garden'),
  chatMessages: document.getElementById('chat-messages'),
  chatInput: document.getElementById('chat-input'),
  sendChat: document.getElementById('send-chat'),
  resetApp: document.getElementById('reset-app'),
  navBtns: document.querySelectorAll('.nav-btn'),
  setupError: document.getElementById('setup-error'),
  plannerScreen: document.getElementById('planner-screen'),
  generatePlan: document.getElementById('generate-plan'),
  addEvent: document.getElementById('add-event'),
  clearPlan: document.getElementById('clear-plan'),
  plannerForm: document.getElementById('planner-form'),
  eventDate: document.getElementById('event-date'),
  eventTitle: document.getElementById('event-title'),
  eventDesc: document.getElementById('event-desc'),
  eventPlant: document.getElementById('event-plant'),
  saveEvent: document.getElementById('save-event'),
  plannerTimeline: document.getElementById('planner-timeline'),
};

async function init() {
  loadData(); setupListeners(); renderGarden();
  const key = localStorage.getItem(API_KEY_KEY);
  if (key) {
    el.saveKeyBtn.disabled = true;
    el.saveKeyBtn.textContent = 'Weryfikuję klucz...';
    const result = await pingGemini(key);
    if (result.success) {
      state.apiKey = key;
      showMain();
    } else {
      showSetupError('Zapisany klucz API nie działa: ' + result.error + '. Wprowadź nowy klucz.');
      localStorage.removeItem(API_KEY_KEY);
    }
    el.saveKeyBtn.disabled = false;
    el.saveKeyBtn.textContent = 'Zapisz klucz i rozpocznij';
  }
}

function setupListeners() {
  el.saveKeyBtn.addEventListener('click', saveApiKey);
  el.plantPhoto.addEventListener('change', handlePhotoSelect);
  el.analyzeBtn.addEventListener('click', analyzePhoto);
  el.savePlantBtn.addEventListener('click', savePlant);
  el.backToGarden.addEventListener('click', () => switchTab('garden'));
  el.sendChat.addEventListener('click', sendChatMessage);
  el.chatInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChatMessage(); });
  el.resetApp.addEventListener('click', resetApp);
  el.navBtns.forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
  el.generatePlan.addEventListener('click', generateAIPlan);
  el.addEvent.addEventListener('click', toggleEventForm);
  el.saveEvent.addEventListener('click', saveEvent);
  el.clearPlan.addEventListener('click', clearAIPlan);
  el.uploadBox.addEventListener('dragover', (e) => { e.preventDefault(); el.uploadBox.style.borderColor = 'var(--olive)'; });
  el.uploadBox.addEventListener('dragleave', () => { el.uploadBox.style.borderColor = 'var(--sage)'; });
  el.uploadBox.addEventListener('drop', (e) => {
    e.preventDefault(); el.uploadBox.style.borderColor = 'var(--sage)';
    if (e.dataTransfer.files && e.dataTransfer.files[0]) processFile(e.dataTransfer.files[0]);
  });
}

async function saveApiKey() {
  hideSetupError();
  const key = el.apiKeyInput.value.trim();
  if (!key) { showSetupError('Wprowadź klucz API.'); return; }
  el.saveKeyBtn.disabled = true;
  el.saveKeyBtn.textContent = 'Weryfikuję klucz...';
  const result = await pingGemini(key);
  if (result.success) {
    state.apiKey = key;
    localStorage.setItem(API_KEY_KEY, key);
    showMain();
  } else {
    showSetupError('Klucz API nie działa: ' + result.error + '\nSprawdź klucz, billing lub limity w AI Studio.');
  }
  el.saveKeyBtn.disabled = false;
  el.saveKeyBtn.textContent = 'Zapisz klucz i rozpocznij';
}

function showSetupError(msg) {
  el.setupError.textContent = msg;
  el.setupError.classList.remove('hidden');
}

function hideSetupError() {
  el.setupError.textContent = '';
  el.setupError.classList.add('hidden');
}

function showMain() { el.setupScreen.classList.add('hidden'); el.mainHeader.classList.remove('hidden'); switchTab('add'); }

function switchTab(tab) {
  el.navBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.tab === tab));
  ['add', 'garden', 'planner', 'chat'].forEach(t => el[`${t}Screen`].classList.toggle('hidden', t !== tab));
  el.profileScreen.classList.add('hidden');
  if (tab === 'garden') renderGarden();
  if (tab === 'planner') renderPlanner();
  if (tab === 'chat') renderChat();
}

function handlePhotoSelect(e) { if (e.target.files && e.target.files[0]) processFile(e.target.files[0]); }

function processFile(file) {
  if (!file.type.startsWith('image/')) { alert('Wybierz plik graficzny.'); return; }
  const reader = new FileReader();
  reader.onload = (event) => {
    state.currentPhoto = event.target.result.split(',')[1];
    state.currentPhotoMime = file.type;
    el.photoPreview.src = event.target.result;
    el.photoPreview.classList.remove('hidden');
    el.uploadPlaceholder.classList.add('hidden');
    el.analyzeBtn.disabled = false;
    el.savePlantBtn.disabled = false;
  };
  reader.readAsDataURL(file);
}

async function callGeminiModel({ prompt, base64Image, mimeType, jsonMode = false, apiKey, model }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const parts = [{ text: prompt }];
  if (base64Image) parts.push({ inlineData: { mimeType: mimeType || 'image/jpeg', data: base64Image } });
  const body = { contents: [{ parts }] };
  if (jsonMode) body.generationConfig = { responseMimeType: 'application/json' };
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok || data.error) {
    const code = data.error?.code || response.status;
    const msg = data.error?.message || `Błąd HTTP ${response.status}`;
    throw { message: msg, code, status: response.status };
  }
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

async function pingGemini(apiKey) {
  try {
    await callGemini({ prompt: 'Reply with the single word ready.', apiKey });
    return { success: true, error: '' };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

async function callGemini({ prompt, base64Image, mimeType, jsonMode = false, apiKey = state.apiKey }) {
  let lastError = '';
  for (const model of GEMINI_MODELS) {
    for (let attempt = 0; attempt <= GEMINI_RETRIES; attempt++) {
      try {
        return await callGeminiModel({ prompt, base64Image, mimeType, jsonMode, apiKey, model });
      } catch (err) {
        lastError = err.message || String(err);
        const code = err.code || err.status;
        if (code === 429) {
          await new Promise(r => setTimeout(r, Math.min(60000, 5000 * Math.pow(2, attempt))));
          continue;
        }
        if (code === 503) {
          await new Promise(r => setTimeout(r, 1000 + attempt * 1000));
          continue;
        }
        break;
      }
    }
  }
  throw new Error(lastError);
}

async function analyzePhoto() {
  if (!state.currentPhoto) return;
  el.analyzeBtn.disabled = true; el.analyzeBtn.textContent = 'Analizuję...';
  try {
    const prompt = `Jesteś doświadczonym botanikiem. Przeanalizuj zdjęcie rośliny i zwróć wynik wyłącznie jako obiekt JSON z polami:
- "species": najbardziej prawdopodobny gatunek i nazwa polska (string)
- "health": ocena stanu zdrowia (string)
- "care": zalecenia dotyczące stanowiska, podlewania, światła, temperatury (string)
- "diagnosis": ewentualne problemy, choroby i sposoby leczenia, lub "Brak problemów" (string)
Odpowiedz tylko JSON, bez markdown, bez dodatkowego tekstu.`;
    const raw = await callGemini({ prompt, base64Image: state.currentPhoto, mimeType: state.currentPhotoMime, jsonMode: true });
    const result = JSON.parse(raw);
    el.plantName.value = result.species || '';
    el.plantHealth.value = result.health || '';
    el.plantCare.value = result.care || '';
    el.plantDiagnosis.value = result.diagnosis || '';
  } catch (err) {
    console.error(err);
    alert('Nie udało się przeanalizować zdjęcia. Sprawdź klucz API i spróbuj ponownie.');
  } finally {
    el.analyzeBtn.disabled = false; el.analyzeBtn.textContent = 'Analizuj zdjęcie AI';
  }
}

function savePlant() {
  const name = el.plantName.value.trim();
  if (!name) { alert('Podaj nazwę rośliny.'); return; }
  const now = new Date().toISOString();
  const plant = {
    id: Date.now().toString(),
    name,
    health: el.plantHealth.value.trim(),
    care: el.plantCare.value.trim(),
    diagnosis: el.plantDiagnosis.value.trim(),
    photo: state.currentPhoto,
    photoMime: state.currentPhotoMime,
    createdAt: now,
    history: [{ type: 'add', date: now, note: 'Dodano roślinę' }],
    waterings: [],
    fertilizations: [],
    analysisHistory: [{
      date: now,
      photo: state.currentPhoto,
      photoMime: state.currentPhotoMime,
      health: el.plantHealth.value.trim(),
      care: el.plantCare.value.trim(),
      diagnosis: el.plantDiagnosis.value.trim(),
    }]
  };
  state.plants.unshift(plant);
  saveData(); clearAddForm(); alert('Roślina zapisana!'); switchTab('garden');
}

function clearAddForm() {
  el.plantName.value = ''; el.plantHealth.value = ''; el.plantCare.value = ''; el.plantDiagnosis.value = '';
  el.photoPreview.classList.add('hidden'); el.uploadPlaceholder.classList.remove('hidden'); el.plantPhoto.value = '';
  state.currentPhoto = null; state.currentPhotoMime = '';
  el.analyzeBtn.disabled = true; el.savePlantBtn.disabled = true;
}

function renderGarden() {
  el.gardenGrid.innerHTML = '';
  if (state.plants.length === 0) { el.emptyGarden.classList.remove('hidden'); return; }
  el.emptyGarden.classList.add('hidden');
  state.plants.forEach(plant => {
    const lastWater = plant.waterings.length ? formatDate(plant.waterings[plant.waterings.length - 1]) : 'nigdy';
    const card = document.createElement('div');
    card.className = 'plant-card';
    card.innerHTML = `
      <img src="${plant.photo ? `data:${plant.photoMime};base64,${plant.photo}` : ''}" alt="${plant.name}">
      <div class="info">
        <h3>${escapeHtml(plant.name)}</h3>
        <div class="meta">Ostatnie podlanie: ${lastWater}</div>
        <div class="badge">${plant.waterings.length} podlewań</div>
      </div>`;
    card.addEventListener('click', () => showProfile(plant.id));
    el.gardenGrid.appendChild(card);
  });
}

function showProfile(id) {
  const plant = state.plants.find(p => p.id === id);
  if (!plant) return;
  ['add', 'garden', 'planner', 'chat'].forEach(t => el[`${t}Screen`].classList.add('hidden'));
  el.profileScreen.classList.remove('hidden');
  const lastWater = plant.waterings.length ? formatDate(plant.waterings[plant.waterings.length - 1]) : 'brak';
  const lastFert = plant.fertilizations.length ? formatDate(plant.fertilizations[plant.fertilizations.length - 1]) : 'brak';
  el.profileContent.innerHTML = `
    <div class="profile-image">
      <img src="${plant.photo ? `data:${plant.photoMime};base64,${plant.photo}` : ''}" alt="${plant.name}">
    </div>
    <div class="profile-details">
      <h2>${escapeHtml(plant.name)}</h2>
      <p><strong>Stan zdrowia:</strong> ${escapeHtml(plant.health || '—')}</p>
      <p><strong>Pielęgnacja:</strong> ${escapeHtml(plant.care || '—').replace(/\n/g, '<br>')}</p>
      <p><strong>Diagnostyka:</strong> ${escapeHtml(plant.diagnosis || '—').replace(/\n/g, '<br>')}</p>
      <div class="tracker">
        <button class="tracker-btn" id="water-btn">Podlej 💧</button>
        <button class="tracker-btn" id="fert-btn">Nawieź 🌱</button>
      </div>
      <p><strong>Ostatnie podlanie:</strong> ${lastWater}</p>
      <p><strong>Ostatnie nawożenie:</strong> ${lastFert}</p>
      <label class="tracker-btn" style="display:inline-block;cursor:pointer;">Nowe zdjęcie/analiza
        <input type="file" id="new-photo" accept="image/*" style="display:none;">
      </label>
      <h3>Historia analiz i zdjęć</h3>
      <div class="analysis-history">
        ${plant.analysisHistory.slice().reverse().map(a => `
          <div class="analysis-entry">
            <img src="${a.photo ? `data:${a.photoMime};base64,${a.photo}` : ''}" alt="zdjęcie">
            <time>${formatDate(a.date)}</time>
            <p><strong>Zdrowie:</strong> ${escapeHtml(a.health || '—')}</p>
            <p><strong>Pielęgnacja:</strong> ${escapeHtml(a.care || '—').replace(/\n/g, '<br>')}</p>
            <p><strong>Diagnoza:</strong> ${escapeHtml(a.diagnosis || '—').replace(/\n/g, '<br>')}</p>
          </div>
        `).join('')}
      </div>
      <h3>Historia zdarzeń</h3>
      <ul class="history-list">
        ${plant.history.slice().reverse().map(h => `<li><strong>${formatDate(h.date)}</strong> — ${escapeHtml(h.note)}</li>`).join('')}
      </ul>
      <button id="delete-plant" class="reset-btn" style="margin-top: 16px;">Usuń roślinę</button>
    </div>`;
  document.getElementById('water-btn').addEventListener('click', () => addTrackerEntry(plant.id, 'waterings', 'Podlano roślinę'));
  document.getElementById('fert-btn').addEventListener('click', () => addTrackerEntry(plant.id, 'fertilizations', 'Nawieziono roślinę'));
  document.getElementById('new-photo').addEventListener('change', (e) => addNewPhoto(plant.id, e.target.files[0]));
  document.getElementById('delete-plant').addEventListener('click', () => deletePlant(plant.id));
}

function addTrackerEntry(plantId, listName, note) {
  const plant = state.plants.find(p => p.id === plantId);
  if (!plant) return;
  const now = new Date().toISOString();
  plant[listName].push(now);
  plant.history.push({ type: listName, date: now, note });
  saveData(); showProfile(plantId);
}

async function addNewPhoto(plantId, file) {
  if (!file) return;
  const plant = state.plants.find(p => p.id === plantId);
  if (!plant) return;
  const reader = new FileReader();
  reader.onload = async (event) => {
    const base64 = event.target.result.split(',')[1];
    const mimeType = file.type;
    try {
      const prompt = `Jesteś botanikiem. Porównaj to nowe zdjęcie rośliny "${plant.name}" z poprzednim stanem. Zwróć JSON z polami:
- "health": ocena stanu zdrowia (string)
- "care": aktualne zalecenia pielęgnacyjne (string)
- "diagnosis": ewentualne problemy i sposoby leczenia (string)
Odpowiedz tylko JSON, bez markdown.`;
      const raw = await callGemini({ prompt, base64Image: base64, mimeType, jsonMode: true });
      const result = JSON.parse(raw);
      const now = new Date().toISOString();
      plant.analysisHistory.push({ date: now, photo: base64, photoMime: mimeType, health: result.health || '', care: result.care || '', diagnosis: result.diagnosis || '' });
      plant.history.push({ type: 'analysis', date: now, note: 'Wykonano nową analizę zdjęcia' });
      plant.health = result.health || plant.health;
      plant.care = result.care || plant.care;
      plant.diagnosis = result.diagnosis || plant.diagnosis;
      plant.photo = base64;
      plant.photoMime = mimeType;
      saveData(); showProfile(plantId);
    } catch (err) {
      console.error(err);
      alert('Nie udało się przeanalizować nowego zdjęcia.');
    }
  };
  reader.readAsDataURL(file);
}

function deletePlant(id) {
  if (!confirm('Czy na pewno chcesz usunąć tę roślinę?')) return;
  state.plants = state.plants.filter(p => p.id !== id);
  saveData(); switchTab('garden');
}

function buildAssistantContext() {
  const plantDetails = state.plants.map(p => {
    const lastWater = p.waterings.length ? formatDate(p.waterings[p.waterings.length - 1]) : 'brak';
    const lastFert = p.fertilizations.length ? formatDate(p.fertilizations[p.fertilizations.length - 1]) : 'brak';
    const history = p.history.slice(-10).map(h => `${formatDate(h.date)}: ${h.note}`).join('; ');
    return {
      name: p.name,
      health: p.health,
      care: p.care,
      diagnosis: p.diagnosis,
      ostatniePodlanie: lastWater,
      ostatnieNawozenie: lastFert,
      historia: history,
    };
  });
  return `Jesteś przyjaznym asystentem ogrodniczym KwAItkowym Asystentem. Oto rośliny użytkownika z pełną historią podlewań, nawożeń i zdarzeń:
${JSON.stringify(plantDetails, null, 2)}
Odpowiadaj po polsku, krótko i konkretnie. Jeśli użytkownik pyta o historię pielęgnacji (np. "kiedy ostatnio podlałem"), użyj podanych dat.`;
}

async function sendChatMessage() {
  const text = el.chatInput.value.trim();
  if (!text) return;
  state.chatHistory.push({ role: 'user', text });
  el.chatInput.value = ''; renderChat(); el.sendChat.disabled = true;
  try {
    const context = buildAssistantContext();
    const raw = await callGemini({ prompt: `${context}\n\nUżytkownik: ${text}` });
    state.chatHistory.push({ role: 'ai', text: raw });
  } catch (err) {
    console.error(err);
    state.chatHistory.push({ role: 'ai', text: 'Przepraszam, wystąpił błąd podczas komunikacji z Gemini. Sprawdź klucz API.' });
  }
  renderChat(); el.sendChat.disabled = false;
}

function renderChat() {
  el.chatMessages.innerHTML = '';
  state.chatHistory.forEach(msg => {
    const div = document.createElement('div');
    div.className = `message ${msg.role === 'user' ? 'user-message' : 'ai-message'}`;
    div.textContent = msg.text;
    el.chatMessages.appendChild(div);
  });
  el.chatMessages.scrollTop = el.chatMessages.scrollHeight;
}

function resetApp() {
  if (!confirm('To usunie WSZYSTKIE dane aplikacji (rośliny, historię, klucz API). Czy na pewno?')) return;
  localStorage.removeItem(API_KEY_KEY); localStorage.removeItem(STORAGE_KEY);
  state = { apiKey: '', plants: [], currentPhoto: null, currentPhotoMime: '', chatHistory: [], customEvents: [], aiPlanEvents: [] };
  location.reload();
}

function saveData() { localStorage.setItem(STORAGE_KEY, JSON.stringify({ plants: state.plants, chatHistory: state.chatHistory, customEvents: state.customEvents, aiPlanEvents: state.aiPlanEvents })); }

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const data = JSON.parse(raw);
      state.plants = data.plants || [];
      state.chatHistory = data.chatHistory || [];
      state.customEvents = data.customEvents || [];
      state.aiPlanEvents = data.aiPlanEvents || [];
    } catch (e) { console.error(e); }
  }
}

function formatDate(iso) { return new Date(iso).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }

function formatDateShort(iso) { return new Date(iso).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' }); }

function getEventTypeLabel(type) {
  const labels = { add: 'Dodanie', water: 'Podlewanie', fertilize: 'Nawożenie', analysis: 'Analiza', custom: 'Własne', ai: 'Plan AI', repot: 'Przesadzenie', prune: 'Przycięcie', other: 'Inne' };
  return labels[type] || type;
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function getEventsForPlanner() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(today.getFullYear(), today.getMonth() + 3, today.getDate(), 23, 59, 59);
  return getAllEvents().filter(e => {
    const d = new Date(e.date);
    return d >= today && d <= end;
  });
}

function getAllEvents() {
  const events = [];
  state.plants.forEach(plant => {
    events.push({ id: 'add-' + plant.id, date: plant.createdAt, type: 'add', title: `Dodano: ${plant.name}`, description: 'Roślina dodana do ogrodu', plantName: plant.name });
    plant.waterings.forEach(date => events.push({ id: 'water-' + plant.id + '-' + date, date, type: 'water', title: `Podlewanie: ${plant.name}`, description: 'Podlano roślinę', plantName: plant.name }));
    plant.fertilizations.forEach(date => events.push({ id: 'fertilize-' + plant.id + '-' + date, date, type: 'fertilize', title: `Nawożenie: ${plant.name}`, description: 'Nawieziono roślinę', plantName: plant.name }));
    plant.analysisHistory.forEach(a => events.push({ id: 'analysis-' + plant.id + '-' + a.date, date: a.date, type: 'analysis', title: `Analiza: ${plant.name}`, description: 'Wykonano analizę zdjęcia', plantName: plant.name }));
  });
  state.customEvents.forEach(e => events.push({ ...e, type: 'custom' }));
  state.aiPlanEvents.forEach(e => events.push({ ...e, type: 'ai' }));
  return events.sort((a, b) => new Date(a.date) - new Date(b.date));
}

function renderPlanner() {
  populateEventPlantSelect();
  const events = getEventsForPlanner();
  el.plannerTimeline.innerHTML = '';
  if (events.length === 0 && state.plants.length === 0) {
    el.plannerTimeline.innerHTML = '<div class="planner-empty">Brak wydarzeń. Dodaj rośliny, użyj trackera lub wygeneruj plan AI.</div>';
    return;
  }
  const today = new Date();
  const monthNames = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
  for (let i = 0; i < 3; i++) {
    const monthDate = new Date(today.getFullYear(), today.getMonth() + i, 1);
    renderMonth(monthDate, events, monthNames);
  }
}

function renderMonth(date, events, monthNames) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDayOfWeek = (firstDay.getDay() + 6) % 7;

  const monthDiv = document.createElement('div');
  monthDiv.className = 'month-grid';
  monthDiv.innerHTML = `
    <div class="month-header">${monthNames[month]} ${year}</div>
    <div class="weekdays"><div>Pn</div><div>Wt</div><div>Śr</div><div>Cz</div><div>Pt</div><div>So</div><div>Nd</div></div>
    <div class="days-grid"></div>
  `;

  const daysGrid = monthDiv.querySelector('.days-grid');
  for (let i = 0; i < startDayOfWeek; i++) {
    const cell = document.createElement('div');
    cell.className = 'day-cell other-month';
    daysGrid.appendChild(cell);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let d = 1; d <= lastDay.getDate(); d++) {
    const cell = document.createElement('div');
    cell.className = 'day-cell';
    const dayDate = new Date(year, month, d);
    if (isSameDay(dayDate, today)) cell.classList.add('today');
    cell.innerHTML = `<span class="day-number">${d}</span>`;

    const dotsDiv = document.createElement('div');
    dotsDiv.className = 'day-events';
    const dayEvents = events.filter(e => isSameDay(new Date(e.date), dayDate));
    dayEvents.forEach(event => {
      const dot = document.createElement('span');
      dot.className = `event-dot dot-${event.type}${event.done ? ' done' : ''}`;
      dot.addEventListener('mouseenter', (ev) => showTooltip(ev, event));
      dot.addEventListener('mouseleave', hideTooltip);
      dotsDiv.appendChild(dot);
    });
    cell.appendChild(dotsDiv);
    daysGrid.appendChild(cell);
  }

  el.plannerTimeline.appendChild(monthDiv);
}

function showTooltip(e, event) {
  clearTimeout(window._tooltipHideTimeout);
  let tooltip = document.getElementById('planner-tooltip');
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.id = 'planner-tooltip';
    tooltip.className = 'planner-tooltip';
    tooltip.addEventListener('mouseenter', () => clearTimeout(window._tooltipHideTimeout));
    tooltip.addEventListener('mouseleave', scheduleHideTooltip);
    document.body.appendChild(tooltip);
  }
  tooltip.innerHTML = `
    <strong>${escapeHtml(event.title)}</strong>
    <div class="tooltip-meta">${getEventTypeLabel(event.type)}${event.plantName ? ' — ' + escapeHtml(event.plantName) : ''}</div>
    ${event.description ? `<div class="tooltip-desc">${escapeHtml(event.description)}</div>` : ''}
    ${event.type === 'ai' ? `<label class="done-row"><input type="checkbox" ${event.done ? 'checked' : ''}> Zrobione</label>` : ''}
  `;
  tooltip.style.display = 'block';

  const rect = e.target.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();
  let left = rect.left + window.scrollX;
  let top = rect.bottom + window.scrollY + 8;
  if (left + tooltipRect.width > window.innerWidth) {
    left = window.innerWidth - tooltipRect.width - 16;
  }
  tooltip.style.left = left + 'px';
  tooltip.style.top = top + 'px';

  if (event.type === 'ai') {
    const checkbox = tooltip.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => {
      toggleDone(event.id);
      hideTooltip();
      renderPlanner();
    });
  }
}

function scheduleHideTooltip() {
  window._tooltipHideTimeout = setTimeout(() => {
    const tooltip = document.getElementById('planner-tooltip');
    if (tooltip) tooltip.style.display = 'none';
  }, 150);
}

function hideTooltip() {
  scheduleHideTooltip();
}

function toggleDone(eventId) {
  const event = state.aiPlanEvents.find(e => e.id === eventId);
  if (event) {
    event.done = !event.done;
    saveData();
  }
}

function populateEventPlantSelect() {
  el.eventPlant.innerHTML = '<option value="">— brak —</option>';
  state.plants.forEach(plant => {
    const option = document.createElement('option');
    option.value = plant.id;
    option.textContent = plant.name;
    el.eventPlant.appendChild(option);
  });
}

function toggleEventForm() {
  el.plannerForm.classList.toggle('hidden');
  if (!el.plannerForm.classList.contains('hidden')) {
    el.eventDate.value = new Date().toISOString().slice(0, 10);
  }
}

function saveEvent() {
  const date = el.eventDate.value;
  const title = el.eventTitle.value.trim();
  const desc = el.eventDesc.value.trim();
  const plantId = el.eventPlant.value;
  if (!date || !title) { alert('Podaj datę i tytuł wydarzenia.'); return; }
  const plant = state.plants.find(p => p.id === plantId);
  const event = { id: 'custom-' + Date.now(), date: new Date(date).toISOString(), title, description: desc, plantId: plantId || undefined, plantName: plant ? plant.name : undefined };
  state.customEvents.push(event);
  saveData();
  el.eventTitle.value = ''; el.eventDesc.value = ''; el.plannerForm.classList.add('hidden');
  renderPlanner();
}

async function generateAIPlan() {
  if (state.plants.length === 0) { alert('Najpierw dodaj rośliny do ogrodu.'); return; }
  el.generatePlan.disabled = true; el.generatePlan.textContent = 'Generuję plan...';
  try {
    const context = state.plants.map(p => ({ id: p.id, name: p.name, health: p.health, care: p.care, diagnosis: p.diagnosis, waterings: p.waterings, fertilizations: p.fertilizations, createdAt: p.createdAt }));
    const prompt = `Jesteś doświadczonym ogrodnikiem. Oto rośliny użytkownika z historią:
${JSON.stringify(context, null, 2)}
Dzisiaj jest ${new Date().toISOString().slice(0, 10)}. Zaproponuj plan pielęgnacji na najbliższe 3 miesiące: kolejne daty podlewania, nawożenia, przesadzania, przycinania i innych istotnych czynności dla każdej rośliny. Uwzględnij gatunek, aktualny stan zdrowia, porę roku i historię. Nie planuj wcześniej niż dzisiaj. Zwróć wyłącznie JSON w formacie:
{"events": [{"plantId": "id", "plantName": "nazwa", "date": "YYYY-MM-DD", "type": "water|fertilize|repot|prune|other", "title": "krótki tytuł", "description": "szczegóły"}]}
Odpowiedz tylko JSON, bez markdown, bez dodatkowego tekstu.`;
    const raw = await callGemini({ prompt, jsonMode: true });
    const result = JSON.parse(raw);
    if (result.events && Array.isArray(result.events)) {
      state.aiPlanEvents = result.events.map(e => ({ ...e, id: 'ai-' + Math.random().toString(36).slice(2), date: new Date(e.date).toISOString(), done: false }));
      saveData(); renderPlanner(); alert('Plan na 3 miesiące wygenerowany!');
    } else {
      throw new Error('Brak wydarzeń w odpowiedzi AI');
    }
  } catch (err) {
    console.error(err);
    alert('Nie udało się wygenerować planu: ' + err.message);
  } finally {
    el.generatePlan.disabled = false; el.generatePlan.textContent = 'Zaplanuj 3 miesiące z AI';
  }
}

function clearAIPlan() {
  if (!confirm('Czy wyczyścić wygenerowany plan AI?')) return;
  state.aiPlanEvents = [];
  saveData();
  renderPlanner();
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

init();
