/* ==========================================================================
   DOSECHECK — dashboard.js
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {

  startLiveClock();

  const user = DCSession.get();
  if (user) { renderFirstRunDashboard(user); return; }

  renderDemoDashboard();
});

function startLiveClock(){
  const el = document.getElementById("todayDate");
  if (!el) return;
  function tick(){
    el.textContent = new Date().toLocaleString("id-ID", {
      day:"numeric", month:"long", year:"numeric", hour:"2-digit", minute:"2-digit", second:"2-digit"
    });
  }
  tick();
  setInterval(tick, 1000);
}

/* ==========================================================================
   FIRST-TIME USER DASHBOARD (via Register → Login)
   Everything starts at zero; the onboarding popup collects a daily target
   and a mood, both of which stay visible but the numbers stay honestly at 0.
   ========================================================================== */
function renderFirstRunDashboard(user){
  // greeting
  document.getElementById("greetName").textContent = `👋 Halo, ${user.name}!`;
  document.getElementById("greetSub").textContent = "Selamat datang di MainBloom. Yuk mulai perjalanan fokus pertamamu.";

  // sidebar mini card
  document.getElementById("sideAvatar").textContent = initials(user.name);
  document.getElementById("sideName").textContent = user.name;
  document.getElementById("sideLevel").textContent = user.level;
  document.getElementById("sideXpFill").style.width = "0%";
  document.getElementById("sideXpLabel").textContent = `XP ${user.xp} / ${user.xpTarget}`;

  // stat grid — zero state
  document.getElementById("statFocusScore").textContent = "0";
  document.getElementById("statFocusScore").removeAttribute("data-count");
  document.getElementById("statFocusScoreBadge").outerHTML = `<span class="badge" style="background:var(--grey-100);color:var(--ink-soft);" id="statFocusScoreBadge">Belum ada data</span>`;

  document.getElementById("statScreenTime").textContent = "0 menit";
  document.getElementById("statScreenTimeBadge").outerHTML = `<span class="badge" style="background:var(--grey-100);color:var(--ink-soft);" id="statScreenTimeBadge">Belum dimulai</span>`;

  document.getElementById("statDoomTime").textContent = "0 menit";
  document.getElementById("statDoomTimeBadge").outerHTML = `<span class="badge" style="background:var(--grey-100);color:var(--ink-soft);" id="statDoomTimeBadge">Belum dimulai</span>`;

  document.getElementById("statStreak").textContent = "0";
  document.getElementById("statStreakBadge").outerHTML = `<span class="badge" style="background:var(--grey-100);color:var(--ink-soft);" id="statStreakBadge">Mulai hari ini</span>`;

  // charts → empty state illustration instead of seeded canvases
  const emptyChart = (label) => `
    <div class="empty-state on-scroll in-view">
      <img src="assets/illustration/empty-state.png" alt="Belum ada data">
      <p><strong style="color:var(--ink);">Belum ada aktivitas.</strong><br>${label}</p>
    </div>`;
  document.getElementById("weeklyChartCard").innerHTML =
    `<strong>Ringkasan Mingguan</strong>` + emptyChart("Statistik mingguanmu akan muncul di sini setelah sesi fokus pertamamu.");
  document.getElementById("donutChartCard").innerHTML =
    `<strong>Distribusi Aplikasi</strong>` + emptyChart("Distribusi penggunaan aplikasi akan muncul setelah kamu mulai tracking.");

  // activity feed — shows real log once activities exist, empty-state until then
  renderActivityFeed();

  // missions — interactive, real-time (missions.js)
  initMissions();

  document.getElementById("notifBtn").addEventListener("click", ()=>{
    showToast("Belum ada notifikasi", "Selesaikan sesi fokus pertamamu untuk mulai meraih badge.", "info");
  });

  initOnboarding(user);
}

/* Onboarding popup: welcome → daily target → mood */
function initOnboarding(user){
  if (user.onboarded) return;
  const modal = document.getElementById("onboardModal");
  const step1 = document.getElementById("onboardStep1");
  const step2 = document.getElementById("onboardStep2");
  const step3 = document.getElementById("onboardStep3");
  let chosenTarget = null;

  modal.classList.add("active");

  document.getElementById("onboardStart").addEventListener("click", ()=>{
    step1.style.display = "none";
    step2.style.display = "block";
  });

  document.querySelectorAll(".target-opt").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      document.querySelectorAll(".target-opt").forEach(b=>b.classList.remove("active"));
      btn.classList.add("active");
      chosenTarget = btn.dataset.target;
      setTimeout(()=>{ step2.style.display = "none"; step3.style.display = "block"; }, 250);
    });
  });

  document.querySelectorAll(".mood-opt").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      document.querySelectorAll(".mood-opt").forEach(b=>b.classList.remove("active"));
      btn.classList.add("active");
      const saved = DCSession.completeOnboarding({ target: chosenTarget, mood: btn.dataset.mood });
      applyOnboardingTarget(saved.target);
      setTimeout(()=>{
        modal.classList.remove("active");
        showToast("Target tersimpan", `Target hari ini: ${saved.target} · Mood: ${saved.mood}`, "success");
      }, 250);
    });
  });
}

/* ==========================================================================
   DEMO DASHBOARD (unchanged) — shown for the "Lihat Demo" link on the
   landing page, which bypasses Register/Login on purpose.
   ========================================================================== */
function renderDemoDashboard(){
  // Weekly bar chart
  DCCharts.barChart("weeklyChart", {
    labels:["Sen","Sel","Rab","Kam","Jum","Sab","Min"],
    series:[
      { name:"Fokus", color:"#8B6CF0", color2:"#B9A2FF", values:[4,3.5,5,4.2,6,7,5.5] },
      { name:"Doomscroll", color:"#FFB4C6", color2:"#FFD9E1", values:[1.5,2,1,1.8,1,0.8,1.4] }
    ]
  });

  // Donut chart — app distribution
  const donutData = [
    { label:"Instagram", value:80, color:"#8B6CF0" },
    { label:"TikTok", value:58, color:"#FF8FB1" },
    { label:"YouTube", value:42, color:"#7FB3FF" },
    { label:"WhatsApp", value:25, color:"#6FDBA8" },
    { label:"Lainnya", value:20, color:"#FFC15E" }
  ];
  DCCharts.donutChart("appDonut", donutData, { value:"3j 45m", label:"Total" });
  const legend = document.getElementById("donutLegend");
  donutData.forEach(d=>{
    const row = document.createElement("div");
    row.className = "flex justify-between items-center";
    row.innerHTML = `<span class="flex items-center gap-8"><span style="width:9px;height:9px;border-radius:50%;background:${d.color};display:inline-block;"></span>${d.label}</span><span class="text-soft">${d.value}m</span>`;
    legend.appendChild(row);
  });

  // Activity feed from dummy store
  const feed = document.getElementById("activityFeed");
  DC.activities.slice(0,4).forEach(a=>{
    const row = document.createElement("div");
    row.className = "flex gap-12 items-center";
    row.innerHTML = `
      <span class="avatar" style="width:38px;height:38px;font-size:.7rem;flex-shrink:0;">${initials(a.user)}</span>
      <div><p style="font-size:.86rem;"><strong>${a.user}</strong> berhasil ${a.text}</p><span class="text-soft" style="font-size:.75rem;">${a.time}</span></div>`;
    feed.appendChild(row);
  });

  document.getElementById("notifBtn").addEventListener("click", ()=>{
    showToast("Notifikasi", "Kamu mendapat badge baru: Fokus Warrior 🏅", "success");
  });
}
