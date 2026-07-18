/* ==========================================================================
   DOSECHECK — intervention.js
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("motivationLine").textContent = DC.pick(DC.motivations);

  // countdown
  let secs = 30;
  const disp = document.getElementById("countdownDisplay");
  const timer = setInterval(() => {
    secs--;
    disp.textContent = "00:" + String(Math.max(secs, 0)).padStart(2, "0");
    if (secs <= 0) clearInterval(timer);
  }, 1000);

  // tabs
  document.querySelectorAll(".challenge-tabs button").forEach(btn => {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".challenge-tabs button").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".challenge-panel").forEach(p => p.classList.remove("active"));
      this.classList.add("active");
      document.getElementById(this.dataset.target).classList.add("active");
    });
  });

  const successModal = document.getElementById("successModal");
  function openSuccess() { successModal.classList.add("active"); }
  successModal.addEventListener("click", e => { if (e.target === successModal) successModal.classList.remove("active"); });

  document.getElementById("unlockBtn1").addEventListener("click", () => {
    showToast("Latihan napas selesai", "Semoga kamu merasa lebih tenang.", "success");
    openSuccess();
  });

  document.getElementById("unlockBtn2").addEventListener("click", () => {
    const target = document.getElementById("typeTarget").textContent.trim();
    const val = document.getElementById("typeInput").value.trim();
    if (val === target) openSuccess();
    else showToast("Belum tepat", "Coba ketik ulang dengan teliti.", "warn");
  });

  document.querySelectorAll("#quizOptions button").forEach(btn => {
    btn.addEventListener("click", function () {
      document.querySelectorAll("#quizOptions button").forEach(b => b.disabled = true);
      if (this.dataset.correct === "true") { this.classList.add("correct"); setTimeout(openSuccess, 500); }
      else { this.classList.add("wrong"); setTimeout(() => { document.querySelectorAll("#quizOptions button").forEach(b => { b.disabled = false; b.classList.remove("wrong"); }); }, 900); }
    });
  });
});
