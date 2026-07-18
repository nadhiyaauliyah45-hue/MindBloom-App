/* ==========================================================================
   MAINBLOOM — room.js
   Guided Focus Room chat: Oasis leads with quick-reply buttons instead of
   random free-text bot replies. Flow: greet -> pick topic -> pick duration
   -> confirm -> free chat (short supportive replies from Oasis).
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const me = DCSession.get();
  const myName = me ? me.name : "Kamu";

  const list = document.getElementById("roomList");
  let activeRoom = DC.rooms[0];

  DC.rooms.forEach((r, i) => {
    const item = document.createElement("div");
    item.className = "room-list-item";
    item.style.cursor = "pointer";
    item.style.background = i === 0 ? "var(--lavender)" : "transparent";
    item.innerHTML = `
      <span class="avatar" style="width:42px;height:42px;font-size:.75rem;">${initials(r.name)}</span>
      <div style="flex:1;">
        <p style="font-size:.86rem;font-weight:700;">${r.name}</p>
        <p class="text-soft" style="font-size:.74rem;">${OASIS.label} ${r.active ? "· Aktif" : ""}</p>
      </div>
      ${r.active ? '<span style="width:8px;height:8px;border-radius:50%;background:var(--mint-deep);"></span>' : ""}`;
    item.addEventListener("click", () => {
      document.querySelectorAll(".room-list-item").forEach(el => el.style.background = "transparent");
      item.style.background = "var(--lavender)";
      loadRoom(r);
    });
    list.appendChild(item);
  });

  const chatBox = document.getElementById("chatMessages");
  let sessionStage = "greet"; // greet -> topic -> duration -> active

  function fill(template, vars){
    return template.replace(/{name}/g, myName).replace(/{room}/g, vars.room || "")
      .replace(/{topic}/g, vars.topic || "").replace(/{duration}/g, vars.duration || "");
  }

  function addBubble(text, isMe) {
    const b = document.createElement("div");
    b.className = "chat-bubble" + (isMe ? " me" : "");
    b.innerHTML = isMe ? text : `<strong style="display:block;font-size:.72rem;opacity:.7;margin-bottom:2px;">${OASIS.label}</strong>${text}`;
    chatBox.appendChild(b);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  /* Renders a row of quick-reply pill buttons; removed once one is picked */
  function addQuickReplies(options, onPick) {
    const wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;";
    options.forEach(opt => {
      const btn = document.createElement("button");
      btn.className = "btn btn-ghost btn-sm";
      btn.textContent = opt;
      btn.addEventListener("click", () => {
        wrap.remove();
        addBubble(opt, true);
        onPick(opt);
      });
      wrap.appendChild(btn);
    });
    chatBox.appendChild(wrap);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function say(lines, delayStart, cb){
    lines.forEach((msg, i) => {
      setTimeout(() => {
        addBubble(fill(msg, { room: activeRoom.name }), false);
        if (i === lines.length - 1 && cb) cb();
      }, delayStart + i * 550);
    });
  }

  function topicListFor(room){
    return room.category ? OASIS.topicsByCategory[room.category] : OASIS.genericTopics;
  }

  /* Full guided flow, replayed whenever a room is opened */
  function loadRoom(room){
    activeRoom = room;
    sessionStage = "greet";
    document.getElementById("roomTitle").textContent = room.name;
    document.getElementById("roomSubtitle").textContent = `${OASIS.label} ${room.active ? "· Aktif" : ""}`;
    chatBox.innerHTML = "";

    say(OASIS.greeting, 200, () => {
      setTimeout(() => {
        addBubble(OASIS.askTopicPrompt, false);
        sessionStage = "topic";
        addQuickReplies(topicListFor(room), (topic) => onTopicPicked(room, topic));
      }, 300);
    });
  }
  loadRoom(activeRoom);

  function onTopicPicked(room, topic){
    sessionStage = "duration";
    say(OASIS.afterTopicPrompt, 300, () => {
      addQuickReplies(OASIS.durations, (duration) => onDurationPicked(room, topic, duration));
    });
  }

  function onDurationPicked(room, topic, duration){
    sessionStage = "active";
    say(OASIS.afterDuration, 300, () => {
      logActivity(`Memulai sesi "${topic}" (${duration}) di ${room.name}`);
      showToast("Target tersimpan", `${topic} · ${duration}`, "success");
    });
  }

  function sendMessage() {
    const inp = document.getElementById("chatInput");
    if (!inp.value.trim()) return;
    addBubble(inp.value.trim(), true);
    inp.value = "";
    setTimeout(() => addBubble(DC.pick(OASIS.activeReplies), false), 800);
  }
  document.getElementById("sendBtn").addEventListener("click", sendMessage);
  document.getElementById("chatInput").addEventListener("keydown", e => { if (e.key === "Enter") sendMessage(); });

  // Pomodoro-style room timer
  let seconds = 25 * 60, running = false, timerInterval;
  const timerEl = document.getElementById("roomTimer");
  const toggleBtn = document.getElementById("timerToggle");
  function render() {
    const m = String(Math.floor(seconds / 60)).padStart(2, "0");
    const s = String(seconds % 60).padStart(2, "0");
    timerEl.textContent = `${m}:${s}`;
  }
  toggleBtn.addEventListener("click", () => {
    running = !running;
    toggleBtn.innerHTML = running ? '<i class="ri-pause-fill"></i>' : '<i class="ri-play-fill"></i>';
    if (running) {
      timerInterval = setInterval(() => {
        if (seconds <= 0) { clearInterval(timerInterval); showToast("Waktu Fokus Selesai!", "Kerja bagus, istirahat sejenak yuk.", "success"); running = false; return; }
        seconds--; render();
      }, 1000);
    } else clearInterval(timerInterval);
  });
  render();

  // create room modal
  const modal = document.getElementById("createRoomModal");
  document.getElementById("createRoomBtn").addEventListener("click", () => modal.classList.add("active"));
  document.getElementById("closeModal").addEventListener("click", () => modal.classList.remove("active"));
  modal.addEventListener("click", e => { if (e.target === modal) modal.classList.remove("active"); });
  document.getElementById("confirmCreateRoom").addEventListener("click", () => {
    modal.classList.remove("active");
    showToast("Room dibuat!", "Focus room baru berhasil dibuat.", "success");
  });
});
