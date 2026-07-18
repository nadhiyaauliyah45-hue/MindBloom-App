/* ==========================================================================
   DOSECHECK — app.js
   Shared utilities loaded on every page: navbar, dark mode, toasts,
   ripple buttons, scroll reveal, dummy data store.
   ========================================================================== */

/* ---------- Focus log (per day, localStorage) — powers real Analytics ---------- */
function addFocusMinutes(minutes){
  if (!minutes || minutes <= 0) return;
  const key = new Date().toISOString().slice(0,10);
  const log = JSON.parse(localStorage.getItem("dc-focusLog") || "{}");
  log[key] = +(((log[key]||0) + minutes).toFixed(2));
  localStorage.setItem("dc-focusLog", JSON.stringify(log));
}
function getFocusLog(days){
  const log = JSON.parse(localStorage.getItem("dc-focusLog") || "{}");
  const out = [];
  for (let i=days-1; i>=0; i--){
    const d = new Date(); d.setDate(d.getDate()-i);
    const key = d.toISOString().slice(0,10);
    out.push({ date:key, label: d.toLocaleDateString("id-ID",{weekday:"short"}), minutes: log[key]||0 });
  }
  return out;
}

/* ---------- Activity feed (shared by dashboard.js & missions.js) ---------- */
function renderActivityFeed(){
  const el = document.getElementById("activityFeed");
  if (!el) return;
  const log = JSON.parse(localStorage.getItem("dc-activityLog") || "[]");
  if (log.length === 0) {
    el.innerHTML = `<div class="empty-state">
      <img src="assets/illustration/empty-state.png" alt="Belum ada aktivitas">
      <p><strong style="color:var(--ink);">Belum ada aktivitas.</strong><br>Mulailah sesi fokus pertamamu.</p>
    </div>`;
    return;
  }
  el.innerHTML = log.slice(0,8).map(item => `
    <div class="flex items-center gap-12">
      <span class="avatar" style="width:34px;height:34px;font-size:.7rem;"><i class="ri-flashlight-fill"></i></span>
      <div><p style="font-size:.85rem;">${item.text}</p><p class="text-soft" style="font-size:.72rem;">${timeAgo(item.time)}</p></div>
    </div>`).join("");
}

/* ---------- Activity log (localStorage) ---------- */
function logActivity(text){
  try {
    const log = JSON.parse(localStorage.getItem("dc-activityLog") || "[]");
    log.unshift({ text, time: Date.now() });
    localStorage.setItem("dc-activityLog", JSON.stringify(log.slice(0, 50)));
    renderActivityFeed();
  } catch(e){ /* localStorage unavailable — fail silently, not critical */ }
}
function timeAgo(ts){
  const mins = Math.max(1, Math.round((Date.now()-ts)/60000));
  if (mins < 60) return `${mins} menit yang lalu`;
  const hrs = Math.round(mins/60);
  if (hrs < 24) return `${hrs} jam yang lalu`;
  return `${Math.round(hrs/24)} hari yang lalu`;
}

/* ---------- helpers ---------- */
function initials(name){ return name.split(" ").map(w=>w[0]).slice(0,2).join("").toUpperCase(); }

/* ==========================================================================
   FIRST-TIME USER SESSION
   Lightweight localStorage-based "auth" so Register → Login → Dashboard
   feels like a real product flow instead of always showing seeded demo data.
   ========================================================================== */
const DCSession = (function () {
  const KEY = "dc-currentUser";

  function get(){
    try { return JSON.parse(localStorage.getItem(KEY)); } catch(e){ return null; }
  }
  function save(user){
    localStorage.setItem(KEY, JSON.stringify(user));
    return user;
  }
  /** Called on register submit */
  function register({ name, username }){
    return save({
      name: name || "Pengguna Baru",
      username: username || "user",
      isNew: true,        // dashboard should render the empty first-run state
      onboarded: false,   // onboarding popup hasn't been completed yet
      target: null,       // daily focus target chosen during onboarding
      mood: null,         // mood chosen during onboarding
      level: 1, xp: 0, xpTarget: 500,
      focusScore: 0, focusMinutesToday: 0, focusHours: 0,
      streak: 0, badge: null, points: 0,
      joinDate: new Date().toISOString()
    });
  }
  /** Called on login submit. Reuses the registered profile if present,
      otherwise creates a fresh zero-state guest so login never breaks the flow. */
  function login(){
    const existing = get();
    if(existing) return existing;
    return register({ name: "Pengguna", username: "user" });
  }
  function completeOnboarding({ target, mood }){
    const u = get();
    if(!u) return null;
    u.target = target; u.mood = mood; u.onboarded = true;
    return save(u);
  }
  function logout(){ localStorage.removeItem(KEY); }

  return { get, save, register, login, completeOnboarding, logout };
})();

/* ---------- Dummy Data Store (backed by seed.js) ---------- */
const DC = (function () {
  function rand(min, max){ return Math.floor(Math.random()*(max-min+1))+min; }
  function pick(arr){ return arr[rand(0, arr.length-1)]; }
  function seededUsers(){
    // Fixed leaderboard cast from seed.js, plus the logged-in user (if any)
    // inserted with their real (starting-at-zero) points.
    const base = DC_LEADERBOARD_SEED.map((u,i)=>({ id:i+1, ...u, level: rand(3,20) }));
    const me = (typeof DCSession !== "undefined") ? DCSession.get() : null;
    if (me) {
      base.push({
        id: base.length+1, name: me.name, points: me.points||0,
        streak: me.streak||0, badge: me.badge||"Belum ada", level: me.level||1, isMe:true
      });
    }
    return base.sort((a,b)=>b.points-a.points);
  }
  function seededRooms(){
    return DC_ROOMS_SEED.map((r,i)=>({ id:i+1, ...r }));
  }
  function seededActivities(){
    const acts = ["menyelesaikan tantangan Tarik Napas 30 Detik","bergabung ke Focus Room","mendapatkan Badge baru",
      "menyelesaikan misi harian","naik ke Level baru","menyelesaikan sesi Pomodoro","menulis Journal harian",
      "memperbarui Mood Tracker","memenangkan tantangan Room","meraih Streak 7 hari"];
    const out = [];
    for(let i=0;i<50;i++){
      out.push({ user: pick(DC_ACTIVITY_NAMES), text: pick(acts), time: `${rand(1,58)} menit yang lalu` });
    }
    return out;
  }
  return {
    users: seededUsers(),
    rooms: seededRooms(),
    activities: seededActivities(),
    rand, pick,
    motivations: [
      "Fokus 25 menit hari ini lebih berarti dari scroll 2 jam tanpa arah.",
      "Kamu tidak butuh waktu lebih banyak, kamu butuh distraksi lebih sedikit.",
      "Setiap sesi fokus adalah investasi kecil untuk versi terbaikmu.",
      "Progres kecil yang konsisten mengalahkan usaha besar yang jarang.",
      "Tutup satu tab, buka satu tujuan.",
      "Dopamin instan itu menipu — kepuasan nyata datang dari menyelesaikan sesuatu."
    ]
  };
})();

/* ---------- Init on every page ---------- */
document.addEventListener("DOMContentLoaded", () => {
  initDarkMode();
  initColorTheme();
  initModals();
  initNavToggle();
  initRipple();
  initScrollReveal();
  initActiveLinks();
  initCounters();
  injectToastRoot();
  renderSidebarMiniCard();
});

/* ---------- Generic modal open/close (works for every .modal-overlay) ---------- */
function openModal(id){ const m = document.getElementById(id); if(m) m.classList.add("active"); }
function closeModal(id){ const m = document.getElementById(id); if(m) m.classList.remove("active"); }
function initModals(){
  document.querySelectorAll("[data-close]").forEach(el=>{
    el.addEventListener("click", ()=> closeModal(el.dataset.close));
  });
  document.querySelectorAll(".modal-overlay").forEach(overlay=>{
    overlay.addEventListener("click", e=>{ if(e.target === overlay) overlay.classList.remove("active"); });
  });
}

/* ---------- Optional accent color theme (Pastel Purple / Blue / Green) ---------- */
function initColorTheme(){
  const saved = localStorage.getItem("dc-theme-color") || "purple";
  applyColorTheme(saved, false);
}
function applyColorTheme(name, persist){
  document.body.classList.remove("theme-blue", "theme-green");
  if (name === "blue") document.body.classList.add("theme-blue");
  if (name === "green") document.body.classList.add("theme-green");
  if (persist) localStorage.setItem("dc-theme-color", name);
}

/* ---------- Sidebar mini-card (shown on Room/Dashboard) ---------- */
function renderSidebarMiniCard(){
  const nameEl = document.getElementById("sideName");
  if(!nameEl) return; // page has no sidebar mini-card
  const user = DCSession.get();
  if(!user) return; // demo/guest view keeps its static placeholder
  document.getElementById("sideAvatar").textContent = initials(user.name);
  nameEl.textContent = user.name;
  const lvl = document.getElementById("sideLevel");
  if(lvl) lvl.textContent = user.level;
}

/* ---------- Dark mode ---------- */
function initDarkMode(){
  const isDark = localStorage.getItem("dc-theme") === "dark";
  document.body.classList.toggle("dark", isDark);
  document.querySelectorAll("[data-dark-toggle]").forEach(btn=>{
    syncDarkIcon(btn);
    if (btn.type === "checkbox") { btn.checked = isDark; syncDarkSwitch(btn); }
    btn.addEventListener("click", ()=>{
      document.body.classList.toggle("dark");
      const nowDark = document.body.classList.contains("dark");
      localStorage.setItem("dc-theme", nowDark ? "dark":"light");
      document.querySelectorAll("[data-dark-toggle]").forEach(b=>{
        syncDarkIcon(b);
        if (b.type === "checkbox") { b.checked = nowDark; syncDarkSwitch(b); }
      });
      showToast("Tampilan diperbarui", nowDark ? "Dark mode aktif" : "Light mode aktif", "success");
    });
  });
}
function syncDarkSwitch(checkbox){
  const track = checkbox.nextElementSibling;
  if(track) track.style.background = checkbox.checked ? "var(--purple-deep)" : "var(--grey-300)";
}
function syncDarkIcon(btn){
  const icon = btn.querySelector("i");
  if(!icon) return;
  icon.className = document.body.classList.contains("dark") ? "ri-sun-line" : "ri-moon-line";
}

/* ---------- Mobile nav ---------- */
function initNavToggle(){
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if(!toggle || !links) return;
  toggle.addEventListener("click", ()=> links.classList.toggle("open"));
}

/* ---------- Ripple ---------- */
function initRipple(){
  document.querySelectorAll(".btn").forEach(btn=>{
    btn.addEventListener("click", function(e){
      const rect = this.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.left = (e.clientX-rect.left)+"px";
      ripple.style.top = (e.clientY-rect.top)+"px";
      this.appendChild(ripple);
      setTimeout(()=>ripple.remove(), 650);
    });
  });
}

/* ---------- Scroll reveal ---------- */
function initScrollReveal(){
  const els = document.querySelectorAll(".on-scroll");
  if(!els.length) return;
  const io = new IntersectionObserver((entries)=>{
    entries.forEach(en=>{ if(en.isIntersecting){ en.target.classList.add("in-view"); io.unobserve(en.target); } });
  }, { threshold:.15 });
  els.forEach(el=>io.observe(el));
}

/* ---------- Active nav link ---------- */
function initActiveLinks(){
  const page = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a, .sidebar-link").forEach(a=>{
    const href = a.getAttribute("href");
    if(href === page) a.classList.add("active");
  });
}

/* ---------- Counter animation ---------- */
function initCounters(){
  document.querySelectorAll("[data-count]").forEach(el=>{
    const target = parseFloat(el.dataset.count);
    const decimals = el.dataset.decimals ? parseInt(el.dataset.decimals) : 0;
    let cur = 0;
    const step = target / 40;
    const tick = ()=>{
      cur += step;
      if(cur >= target){ el.textContent = target.toFixed(decimals); return; }
      el.textContent = cur.toFixed(decimals);
      requestAnimationFrame(tick);
    };
    tick();
  });
}

/* ---------- Toast system ---------- */
function injectToastRoot(){
  if(document.querySelector(".toast-wrap")) return;
  const wrap = document.createElement("div");
  wrap.className = "toast-wrap";
  document.body.appendChild(wrap);
}
function showToast(title, desc, type="info"){
  const wrap = document.querySelector(".toast-wrap");
  if(!wrap) return;
  const icons = { success:"ri-checkbox-circle-fill", info:"ri-notification-3-fill", warn:"ri-alarm-warning-fill" };
  const el = document.createElement("div");
  el.className = "toast " + (type === "success" ? "success" : "");
  el.innerHTML = `<i class="${icons[type]||icons.info}"></i><div><strong>${title}</strong><small>${desc||""}</small></div>`;
  wrap.appendChild(el);
  setTimeout(()=>{ el.style.transition="opacity .4s, transform .4s"; el.style.opacity="0"; el.style.transform="translateX(40px)"; setTimeout(()=>el.remove(), 420); }, 3400);
}

