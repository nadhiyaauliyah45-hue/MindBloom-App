/* ==========================================================================
   MAINBLOOM — missions.js
   Daily missions: real localStorage-backed state, a real-time focus timer
   (wall-clock based — survives refresh), XP rewards, and auto level-up.
   ========================================================================== */

const DC_TARGET_MINUTES = { "30 Menit":30, "1 Jam":60, "2 Jam":120, "3 Jam":180, "4 Jam":240 };
const DC_NEXT_FOCUS_TIERS = [240, 300, 360, 420];
const DC_MANUAL_MISSION_POOL = [
  { text:"Tanpa Doomscroll selama 20 Menit", xp:100 },
  { text:"Tanpa Doomscroll selama 40 Menit", xp:150 },
  { text:"Selesaikan 1 Tantangan Intervensi", xp:50 },
  { text:"Selesaikan 2 Focus Room", xp:120 }
];

let dcMissions = [];
let dcTickHandle = null;

function minutesLabel(min){ return (min % 60 === 0) ? `${min/60} Jam` : `${min} Menit`; }

function defaultMissions(){
  const user = (typeof DCSession !== "undefined") ? DCSession.get() : null;
  const targetMin = (user && user.target && DC_TARGET_MINUTES[user.target]) || 240;
  return [
    { id:"focus-1", type:"focus",  text:`Fokus selama ${minutesLabel(targetMin)}`, targetMinutes: targetMin, status:"not_started", xp:200, bg:"var(--lavender)" },
    { id:"doom-1",  type:"manual", text:"Tanpa Doomscroll selama 20 Menit", status:"not_started", xp:100, bg:"var(--mint)" },
    { id:"intv-1",  type:"manual", text:"Selesaikan 1 Tantangan Intervensi", status:"not_started", xp:50,  bg:"var(--pink)" }
  ];
}

function loadMissions(){
  const raw = localStorage.getItem("dc-missions");
  if (!raw) { const m = defaultMissions(); saveMissions(m); return m; }
  try { return JSON.parse(raw); } catch(e){ const m = defaultMissions(); saveMissions(m); return m; }
}
function saveMissions(m){ localStorage.setItem("dc-missions", JSON.stringify(m)); }

function loadTimer(){ try { return JSON.parse(localStorage.getItem("dc-focusTimer")); } catch(e){ return null; } }
function saveTimer(t){ localStorage.setItem("dc-focusTimer", JSON.stringify(t)); }
function clearTimer(){ localStorage.removeItem("dc-focusTimer"); }

function elapsedMsFor(timer){
  if (!timer) return 0;
  return timer.accumulatedMs + (timer.running ? (Date.now() - timer.startedAt) : 0);
}
function formatHMS(ms){
  const s = Math.floor(ms/1000);
  return [Math.floor(s/3600), Math.floor((s%3600)/60), s%60].map(n=>String(n).padStart(2,"0")).join(":");
}

/* ---------- Public entry point (called once on Dashboard load) ---------- */
function initMissions(){
  dcMissions = loadMissions();
  renderMissions();
  const timer = loadTimer();
  if (timer && timer.running) startTicking();
}

/* Called after onboarding sets a daily target, so the seeded focus mission
   reflects the target the user actually picked instead of a fixed default. */
function applyOnboardingTarget(targetLabel){
  const targetMin = DC_TARGET_MINUTES[targetLabel];
  if (!targetMin) return;
  const m = dcMissions.find(x => x.type === "focus" && x.status === "not_started");
  if (!m) return;
  m.targetMinutes = targetMin;
  m.text = `Fokus selama ${minutesLabel(targetMin)}`;
  saveMissions(dcMissions);
  renderMissions();
}

function renderMissions(){
  const wrap = document.getElementById("missionsList");
  if (!wrap) return;
  const timer = loadTimer();
  wrap.innerHTML = dcMissions.map(m => renderMissionCard(m, timer)).join("");
  dcMissions.forEach(m => {
    const btn = document.getElementById(`btn-${m.id}`);
    if (btn) btn.addEventListener("click", () => handleMissionAction(m.id));
  });
}

function renderMissionCard(m, timer){
  if (m.status === "done") {
    return `<div class="card mt-16" style="background:${m.bg};box-shadow:none;opacity:.65;">
      <div class="flex justify-between items-center">
        <span style="font-size:.88rem;font-weight:700;text-decoration:line-through;">${m.text}</span>
        <i class="ri-checkbox-circle-fill" style="color:var(--mint-deep);font-size:1.2rem;"></i>
      </div>
      <span class="badge badge-mint mt-8">Selesai · +${m.xp} XP</span>
    </div>`;
  }

  if (m.type === "focus") {
    const active = timer && timer.missionId === m.id;
    const elapsed = elapsedMsFor(active ? timer : null);
    const elapsedMin = elapsed / 60000;
    const pct = Math.min(100, (elapsedMin / m.targetMinutes) * 100);
    const reached = elapsedMin >= m.targetMinutes;
    const running = active && timer.running;
    let btnLabel = "Mulai";
    if (reached) btnLabel = "Selesaikan";
    else if (running) btnLabel = "Pause";
    else if (active) btnLabel = "Lanjutkan";

    return `<div class="card mt-16" style="background:${m.bg};box-shadow:none;">
      <div class="flex justify-between">
        <span style="font-size:.88rem;font-weight:700;">${m.text}</span>
        <span class="text-soft" style="font-size:.78rem;" id="label-${m.id}">${elapsedMin.toFixed(1)} / ${minutesLabel(m.targetMinutes)}</span>
      </div>
      <div class="progress-track mt-8"><div class="progress-fill" id="fill-${m.id}" style="width:${pct}%;"></div></div>
      <div class="flex justify-between items-center mt-8">
        <span class="text-soft" style="font-size:.72rem;font-variant-numeric:tabular-nums;" id="timer-${m.id}">⏱ ${formatHMS(elapsed)}</span>
        <button class="btn ${reached||!running ? 'btn-primary':'btn-ghost'} btn-sm" id="btn-${m.id}">${btnLabel}</button>
      </div>
    </div>`;
  }

  // manual (checkbox-style) mission — no real tracking signal exists, so the
  // person self-reports completion.
  return `<div class="card mt-16" style="background:${m.bg};box-shadow:none;">
    <div class="flex justify-between items-center">
      <span style="font-size:.88rem;font-weight:700;">${m.text}</span>
      <button class="btn btn-ghost btn-sm" id="btn-${m.id}">Selesaikan</button>
    </div>
    <span class="badge mt-8" style="background:var(--grey-100);color:var(--ink-soft);">Belum Dimulai</span>
  </div>`;
}

function startTicking(){ if (!dcTickHandle) dcTickHandle = setInterval(tick, 1000); }
function stopTicking(){ clearInterval(dcTickHandle); dcTickHandle = null; }

function tick(){
  const timer = loadTimer();
  if (!timer || !timer.running) { stopTicking(); return; }
  const m = dcMissions.find(x => x.id === timer.missionId);
  if (!m || m.status === "done") { stopTicking(); return; }

  const elapsed = elapsedMsFor(timer);
  const elapsedMin = elapsed / 60000;
  const pct = Math.min(100, (elapsedMin / m.targetMinutes) * 100);

  const fill = document.getElementById(`fill-${m.id}`);
  const label = document.getElementById(`label-${m.id}`);
  const timerEl = document.getElementById(`timer-${m.id}`);
  if (fill) fill.style.width = pct + "%";
  if (label) label.textContent = `${elapsedMin.toFixed(1)} / ${minutesLabel(m.targetMinutes)}`;
  if (timerEl) timerEl.textContent = "⏱ " + formatHMS(elapsed);

  if (elapsedMin >= m.targetMinutes) {
    checkpointFocusMinutes(timer);
    timer.running = false;
    timer.accumulatedMs = elapsed;
    saveTimer(timer);
    stopTicking();
    renderMissions();
    showToast("Target waktu tercapai! 🎯", "Tekan Selesaikan untuk klaim XP.", "success");
  }
}

/* Logs the just-finished running segment's minutes into today's focus log
   (used by Analytics), so segments are only ever counted once. */
function checkpointFocusMinutes(timer){
  const segmentMs = Date.now() - timer.startedAt;
  addFocusMinutes(segmentMs / 60000);
}

function handleMissionAction(id){
  const m = dcMissions.find(x => x.id === id);
  if (!m || m.status === "done") return;

  if (m.type === "manual") { completeMission(id); return; }

  let timer = loadTimer();
  const active = timer && timer.missionId === id;
  const elapsedMin = elapsedMsFor(active ? timer : null) / 60000;

  if (elapsedMin >= m.targetMinutes) { completeMission(id); return; }

  if (!active) {
    timer = { missionId:id, startedAt: Date.now(), accumulatedMs:0, running:true };
  } else if (timer.running) {
    checkpointFocusMinutes(timer);
    timer.accumulatedMs = elapsedMsFor(timer);
    timer.running = false;
  } else {
    timer.startedAt = Date.now();
    timer.running = true;
  }
  saveTimer(timer);
  m.status = "in_progress";
  saveMissions(dcMissions);
  renderMissions();
  if (timer.running) startTicking(); else stopTicking();
}

function completeMission(id){
  const m = dcMissions.find(x => x.id === id);
  if (!m) return;

  const timer = loadTimer();
  if (timer && timer.missionId === id) {
    if (timer.running) checkpointFocusMinutes(timer);
    clearTimer();
  }
  stopTicking();

  m.status = "done";
  saveMissions(dcMissions);

  logActivity(`Menyelesaikan misi "${m.text}"`);
  showToast("🎉 Selamat! Misi berhasil diselesaikan.", `+${m.xp} XP`, "success");
  awardXP(m.xp);

  renderMissions();
  setTimeout(() => { replaceMission(m); renderMissions(); }, 900);
}

/* Item 32 — a finished mission is swapped for a fresh, slightly harder one
   so the mission list keeps evolving instead of just sitting "done". */
function replaceMission(old){
  const idx = dcMissions.findIndex(x => x.id === old.id);
  if (idx === -1) return;
  if (old.type === "focus") {
    const nextTier = DC_NEXT_FOCUS_TIERS.find(t => t > old.targetMinutes) || old.targetMinutes + 60;
    dcMissions[idx] = { id:`focus-${Date.now()}`, type:"focus", text:`Fokus selama ${minutesLabel(nextTier)}`, targetMinutes:nextTier, status:"not_started", xp: old.xp+50, bg: old.bg };
  } else {
    const pool = DC_MANUAL_MISSION_POOL.filter(p => p.text !== old.text);
    const next = pool[Math.floor(Math.random()*pool.length)];
    dcMissions[idx] = { id:`manual-${Date.now()}`, type:"manual", text: next.text, status:"not_started", xp: next.xp, bg: old.bg };
  }
  saveMissions(dcMissions);
}

/* ---------- XP + Level (item 33) ---------- */
function awardXP(amount){
  const user = DCSession.get();
  if (!user) return;
  user.xp = (user.xp||0) + amount;
  user.points = (user.points||0) + amount; // also feeds the Leaderboard
  let leveledUp = false;
  while (user.xp >= user.xpTarget) {
    user.xp -= user.xpTarget;
    user.level = (user.level||1) + 1;
    user.xpTarget = Math.round(user.xpTarget * 1.25);
    leveledUp = true;
  }
  DCSession.save(user);
  updateSidebarXP(user);
  if (leveledUp) {
    logActivity(`Mencapai Level ${user.level}`);
    showLevelUpPopup(user.level);
  }
}

function updateSidebarXP(user){
  const fillEl = document.getElementById("sideXpFill");
  const labelEl = document.getElementById("sideXpLabel");
  const levelEl = document.getElementById("sideLevel");
  if (fillEl) fillEl.style.width = Math.min(100, (user.xp/user.xpTarget)*100) + "%";
  if (labelEl) labelEl.textContent = `XP ${user.xp} / ${user.xpTarget}`;
  if (levelEl) levelEl.textContent = user.level;
}

function showLevelUpPopup(level){
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay active";
  overlay.innerHTML = `<div class="modal" style="text-align:center;">
    <span style="font-size:2.4rem;">🎉</span>
    <h3 class="mt-8">Selamat! Level kamu naik.</h3>
    <p class="text-soft mt-8">Kamu sekarang Level ${level}.</p>
    <button class="btn btn-primary btn-block mt-24" id="levelUpClose">Lanjutkan</button>
  </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector("#levelUpClose").addEventListener("click", () => overlay.remove());
  overlay.addEventListener("click", e => { if (e.target === overlay) overlay.remove(); });
}
