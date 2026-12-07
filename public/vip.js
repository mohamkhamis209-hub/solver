/* ==========================================================================
   QUREO VIP — Private Portal Controller
   ========================================================================== */

(function () {
  "use strict";

  const themeBtn = document.getElementById("themeToggle");
  function syncThemeIcon() {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    themeBtn.textContent = isLight ? "☀" : "☾";
  }
  syncThemeIcon();

  themeBtn.addEventListener("click", () => {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    if (isLight) {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem("qureo_theme", "dark");
    } else {
      document.documentElement.setAttribute("data-theme", "light");
      localStorage.setItem("qureo_theme", "light");
    }
    syncThemeIcon();
  });

  const vipPassword = document.getElementById("vipPassword");
  const togglePassBtn = document.getElementById("togglePassBtn");
  togglePassBtn.addEventListener("click", () => {
    const isPass = vipPassword.type === "password";
    vipPassword.type = isPass ? "text" : "password";
    togglePassBtn.textContent = isPass ? "إخفاء" : "عرض";
  });

  const vipLoginCard = document.getElementById("vipLoginCard");
  const vipDashCard = document.getElementById("vipDashCard");
  const vipLoginError = document.getElementById("vipLoginError");
  const vipAccountInfo = document.getElementById("vipAccountInfo");
  const vipLogBox = document.getElementById("vipLogBox");

  function showDashboard(account) {
    vipLoginCard.hidden = true;
    vipDashCard.hidden = false;
    vipAccountInfo.textContent = `${account.label} · LIMIT: ${account.maxStudents} STUDENTS`;
  }

  const savedToken = sessionStorage.getItem("qureo_vip_token");
  if (savedToken) {
    showDashboard({ label: "VIP SESSION", maxStudents: 100 });
  }

  document.getElementById("vipLoginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    vipLoginError.style.display = "none";

    const res = await fetch("/api/vip/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: vipPassword.value.trim() })
    });
    const data = await res.json();

    if (!res.ok) {
      vipLoginError.textContent = data.error || "كلمة سر VIP غير صحيحة.";
      vipLoginError.style.display = "block";
      return;
    }

    sessionStorage.setItem("qureo_vip_token", data.token);
    showDashboard(data.account);
  });

  document.getElementById("vipLogoutBtn").addEventListener("click", () => {
    sessionStorage.removeItem("qureo_vip_token");
    vipDashCard.hidden = true;
    vipLoginCard.hidden = false;
    vipPassword.value = "";
  });

  document.getElementById("vipBulkForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const raw = document.getElementById("vipAccountsList").value.trim();
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;

    const res = await fetch("/api/vip/bulk-start", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-VIP-Token": sessionStorage.getItem("qureo_vip_token") || ""
      },
      body: JSON.stringify({
        school: document.getElementById("vipSchool").value,
        grade: document.getElementById("vipGrade").value,
        course: document.getElementById("vipCourse").value,
        accounts: lines
      })
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "تعذر تشغيل الدفعة.");
      return;
    }

    vipLogBox.innerHTML = data.logs
      .map((l) => `<div class="log-item ok"><span class="time">${l.time}</span><span>${l.msg}</span></div>`)
      .join("");
  });
})();
