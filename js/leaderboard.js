/* ==========================================================================
   DOSECHECK — leaderboard.js
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const ranked = DC.users; // already sorted by points, includes the logged-in user if any
  const top20 = ranked;
  const podiumColors = ["#FFD9A0", "#B9A2FF", "#FFB4C6"];
  const podiumEl = document.getElementById("podium");
  const order = [1, 0, 2]; // 2nd, 1st, 3rd visual order
  order.forEach((idx, pos) => {
    const u = top20[idx];
    if (!u) return;
    const heights = [140, 180, 120];
    const div = document.createElement("div");
    div.className = "card";
    div.style.textAlign = "center";
    div.style.paddingTop = "20px";
    div.style.background = pos === 1 ? "var(--lavender)" : "var(--white)";
    if (u.isMe) div.style.outline = "2px solid var(--purple-deep)";
    div.innerHTML = `
      <span class="badge ${idx===0?'badge-purple':idx===1?'badge-pink':'badge-blue'}">#${idx+1}</span>
      <div class="avatar" style="width:64px;height:64px;font-size:1.1rem;margin:12px auto;">${initials(u.name)}</div>
      <strong>${u.name}${u.isMe ? ' <span class="text-soft" style="font-size:.7rem;">(kamu)</span>' : ''}</strong>
      <p class="text-soft" style="font-size:.8rem;">${u.points.toLocaleString('id-ID')} poin</p>
      <div style="height:${heights[pos]/3}px;background:${podiumColors[idx]};border-radius:12px 12px 0 0;margin-top:14px;"></div>
    `;
    podiumEl.appendChild(div);
  });

  const rowsEl = document.getElementById("leaderRows");
  function renderRows(list, startRank) {
    rowsEl.innerHTML = "";
    list.forEach((u, i) => {
      const rank = startRank + i;
      const row = document.createElement("div");
      row.className = "leader-row";
      row.style.background = u.isMe ? "var(--lavender)" : (i % 2 === 0 ? "var(--grey-100)" : "transparent");
      row.innerHTML = `
        <span style="font-weight:700;color:var(--ink-soft);">${rank}</span>
        <span class="avatar" style="width:38px;height:38px;font-size:.7rem;">${initials(u.name)}</span>
        <div>
          <p style="font-weight:700;font-size:.9rem;">${u.name}${u.isMe ? ' <span class="text-soft" style="font-weight:400;">(kamu)</span>' : ''}</p>
          <p class="text-soft" style="font-size:.75rem;">🔥 ${u.streak} hari · ${u.badge}</p>
        </div>
        <strong style="color:var(--purple-deep);">${u.points.toLocaleString('id-ID')}</strong>`;
      rowsEl.appendChild(row);
    });
  }
  renderRows(top20.slice(3), 4);

  document.querySelectorAll("[data-tab]").forEach(btn => {
    btn.addEventListener("click", function () {
      document.querySelectorAll("[data-tab]").forEach(b => b.className = "btn btn-ghost btn-sm");
      this.className = "btn btn-primary btn-sm";
      const filtered = this.dataset.tab === "friends" ? top20.slice(3).filter((_, i) => i % 2 === 0) : top20.slice(3);
      renderRows(filtered, 4);
      showToast("Filter diperbarui", this.dataset.tab === "friends" ? "Menampilkan peringkat teman" : "Menampilkan peringkat global");
    });
  });

  // "Peringkatmu saat ini" card
  const me = DCSession.get();
  const rankCard = document.getElementById("myRankCard");
  if (me) {
    const myIndex = top20.findIndex(u => u.isMe);
    const myRank = myIndex + 1;
    if (me.points > 0) {
      rankCard.innerHTML = `<p style="font-size:.85rem;opacity:.9;">Peringkatmu saat ini</p><h2 style="color:#fff;margin-top:6px;">#${myRank} · ${me.points.toLocaleString('id-ID')} poin</h2>`;
    } else {
      rankCard.innerHTML = `<p style="font-size:.85rem;opacity:.9;">Peringkatmu saat ini</p><h2 style="color:#fff;margin-top:6px;">Belum memiliki ranking</h2><p style="font-size:.8rem;opacity:.85;margin-top:4px;">Selesaikan sesi fokus pertamamu untuk mulai naik peringkat.</p>`;
    }
  } else {
    rankCard.innerHTML = `<p style="font-size:.85rem;opacity:.9;">Ini leaderboard demo</p><h2 style="color:#fff;margin-top:6px;">Daftar untuk mulai bersaing!</h2>`;
  }
});
