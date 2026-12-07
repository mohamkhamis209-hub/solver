/* ==========================================================================
   QUREO SOLVER — Frontend Controller
   ========================================================================== */

(function () {
  "use strict";

  const WALLET_NUMBER = "01033459821";

  const COURSES_BY_GRADE = {
    "1": [
      { id: "js", name: "جافاسكربت", meta: "42 فصل", chapters: 42 }
    ],
    "2": [
      { id: "js", name: "جافاسكربت", meta: "54 فصل", chapters: 54 },
      { id: "python", name: "بايثون", meta: "الكورس كامل", chapters: 36 },
      { id: "finance", name: "ثقافة مالية", meta: "130 عنصر (فصول + مراجعات + اختبارات)", chapters: 130 }
    ]
  };

  const state = {
    school: localStorage.getItem("qureo_school") || "gov",
    grade: localStorage.getItem("qureo_grade") || "2",
    course: "js",
    step: 1,
    activeJobId: localStorage.getItem("qureo_active_job") || null,
    pollTimer: null,
    selectedPkg: null
  };

  // --- Theme Toggle ---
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

  // --- Modal Helpers ---
  function openModal(id) {
    document.getElementById(id).classList.add("open");
  }
  function closeModal(id) {
    document.getElementById(id).classList.remove("open");
  }

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.classList.remove("open");
    });
  });

  // --- First-Visit Telegram Gate & Onboarding ---
  if (!localStorage.getItem("qureo_tg_done")) {
    openModal("telegramModal");
  } else if (!localStorage.getItem("qureo_onboarded")) {
    openModal("onboardingModal");
  }

  document.getElementById("telegramJoinedBtn").addEventListener("click", () => {
    localStorage.setItem("qureo_tg_done", "1");
    closeModal("telegramModal");
    if (!localStorage.getItem("qureo_onboarded")) {
      openModal("onboardingModal");
    }
  });

  // --- Onboarding Selector ---
  const schoolBtns = document.querySelectorAll("#schoolChoices .choice-btn");
  const gradeBtns = document.querySelectorAll("#gradeChoices .choice-btn");

  function syncOnboardingUI() {
    schoolBtns.forEach((b) => b.classList.toggle("active", b.dataset.school === state.school));
    gradeBtns.forEach((b) => b.classList.toggle("active", b.dataset.grade === state.grade));
  }
  syncOnboardingUI();

  schoolBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.school = btn.dataset.school;
      syncOnboardingUI();
    });
  });

  gradeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.grade = btn.dataset.grade;
      syncOnboardingUI();
    });
  });

  document.getElementById("saveOnboardingBtn").addEventListener("click", () => {
    localStorage.setItem("qureo_school", state.school);
    localStorage.setItem("qureo_grade", state.grade);
    localStorage.setItem("qureo_onboarded", "1");
    closeModal("onboardingModal");
    renderTrackAndCourses();
  });

  document.getElementById("trackSelectorBtn").addEventListener("click", () => {
    syncOnboardingUI();
    openModal("onboardingModal");
  });

  // --- Solver Wizard ---
  const courseGrid = document.getElementById("courseGrid");
  const selectedTrackLabel = document.getElementById("selectedTrackLabel");
  const confirmSummary = document.getElementById("confirmSummary");

  function getTrackNames() {
    return {
      schoolName: state.school === "gov" ? "حكومي" : "لغات",
      gradeName: state.grade === "1" ? "أولى" : "تانية"
    };
  }

  function renderTrackAndCourses() {
    const { schoolName, gradeName } = getTrackNames();
    selectedTrackLabel.textContent = `${schoolName} · ${gradeName}`;

    const list = COURSES_BY_GRADE[state.grade] || COURSES_BY_GRADE["2"];
    if (!list.some((c) => c.id === state.course)) {
      state.course = list[0].id;
    }

    courseGrid.innerHTML = list
      .map(
        (c) => `
      <button type="button" class="course-opt ${c.id === state.course ? "selected" : ""}" data-course="${c.id}">
        <div>
          <strong>${c.name}</strong>
          <span>${c.meta}</span>
        </div>
        <span class="ltr" style="color: var(--brand-2); font-weight: 700;">${c.id.toUpperCase()}</span>
      </button>
    `
      )
      .join("");

    courseGrid.querySelectorAll(".course-opt").forEach((opt) => {
      opt.addEventListener("click", () => {
        state.course = opt.dataset.course;
        renderTrackAndCourses();
      });
    });

    const selectedCourseObj = list.find((c) => c.id === state.course) || list[0];
    confirmSummary.textContent = `تأكيد أخير — هتحل: ${selectedCourseObj.name} · ${schoolName} · ${gradeName}`;
  }
  renderTrackAndCourses();

  function setStep(step) {
    state.step = step;
    [1, 2, 3, 4].forEach((n) => {
      document.getElementById(`step${n}`).hidden = n !== step;
      const bar = document.querySelector(`.w-step[data-step="${n}"]`);
      bar.classList.toggle("active", n <= step);
    });
  }

  document.getElementById("toStep2Btn").addEventListener("click", () => setStep(2));
  document.getElementById("backTo1Btn").addEventListener("click", () => setStep(1));
  document.getElementById("toStep3Btn").addEventListener("click", () => {
    const phone = document.getElementById("solverPhone").value.trim();
    if (!/^01[0-2,5]\d{8}$/.test(phone)) {
      alert("من فضلك أدخل رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01).");
      return;
    }
    setStep(3);
  });
  document.getElementById("backTo2Btn").addEventListener("click", () => setStep(2));

  // --- Live Progress & Solver API ---
  const liveStatusPill = document.getElementById("liveStatusPill");
  const doneCountEl = document.getElementById("doneCount");
  const lastChapterEl = document.getElementById("lastChapter");
  const jobStateTextEl = document.getElementById("jobStateText");
  const progressBarFill = document.getElementById("progressBarFill");
  const eventsCountEl = document.getElementById("eventsCount");
  const logBox = document.getElementById("logBox");

  function renderJobStatus(job) {
    if (!job) return;
    const statusMap = {
      queued: { label: "في الطابور", cls: "queued" },
      running: { label: "جاري الحل", cls: "running" },
      completed: { label: "مكتمل ✓", cls: "running" },
      stopped: { label: "متوقف", cls: "" }
    };
    const meta = statusMap[job.status] || statusMap.stopped;
    liveStatusPill.className = `progress-status ${meta.cls}`;
    liveStatusPill.textContent = meta.label;
    jobStateTextEl.textContent = meta.label;

    doneCountEl.textContent = job.completedItems;
    lastChapterEl.textContent = job.lastChapter || "—";
    const pct = job.totalItems ? Math.min(100, Math.round((job.completedItems / job.totalItems) * 100)) : 0;
    progressBarFill.style.width = `${pct}%`;

    eventsCountEl.textContent = `${job.logs.length} أحداث`;
    logBox.innerHTML = job.logs
      .map((l) => `<div class="log-item ${l.type || ""}"><span class="time">${l.time}</span><span>${l.msg}</span></div>`)
      .join("");
    logBox.scrollTop = logBox.scrollHeight;

    if (job.status === "completed" || job.status === "stopped") {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
  }

  async function pollJob(jobId) {
    try {
      const res = await fetch(`/api/solver/status/${encodeURIComponent(jobId)}`);
      if (!res.ok) return;
      const job = await res.json();
      renderJobStatus(job);
    } catch (_) {
      /* ignore transient poll error */
    }
  }

  document.getElementById("startSolveBtn").addEventListener("click", async () => {
    const phone = document.getElementById("solverPhone").value.trim();
    const studentCode = document.getElementById("studentCode").value.trim();
    const studentPass = document.getElementById("studentPass").value.trim();

    if (!studentCode || !studentPass) {
      alert("من فضلك أدخل كود الطالب وكلمة المرور.");
      return;
    }

    const res = await fetch("/api/solver/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        school: state.school,
        grade: state.grade,
        course: state.course,
        phone,
        studentCode
      })
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "حدث خطأ أثناء بدء الجلسة.");
      return;
    }

    state.activeJobId = data.job.id;
    localStorage.setItem("qureo_active_job", data.job.id);
    document.getElementById("activeJobInfo").textContent = `جلسة نشطة (#${data.job.id}) — كود الطالب: ${studentCode}`;
    setStep(4);
    renderJobStatus(data.job);

    if (state.pollTimer) clearInterval(state.pollTimer);
    state.pollTimer = setInterval(() => pollJob(state.activeJobId), 1200);
  });

  document.getElementById("stopSolveBtn").addEventListener("click", async () => {
    if (!state.activeJobId) return;
    const res = await fetch(`/api/solver/stop/${encodeURIComponent(state.activeJobId)}`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      renderJobStatus(data.job);
    }
  });

  document.getElementById("newSolveBtn").addEventListener("click", () => {
    localStorage.removeItem("qureo_active_job");
    state.activeJobId = null;
    if (state.pollTimer) clearInterval(state.pollTimer);
    setStep(1);
  });

  if (state.activeJobId) {
    pollJob(state.activeJobId);
    state.pollTimer = setInterval(() => pollJob(state.activeJobId), 1500);
  }

  // --- Fast Solving / Vodafone Cash Checkout ---
  const checkoutTitle = document.getElementById("checkoutTitle");
  const checkoutSubtitle = document.getElementById("checkoutSubtitle");
  const checkoutFeedback = document.getElementById("checkoutFeedback");

  document.querySelectorAll("[data-buy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedPkg = {
        id: btn.dataset.buy,
        title: btn.dataset.title,
        price: Number(btn.dataset.price)
      };
      checkoutTitle.textContent = state.selectedPkg.title;
      checkoutSubtitle.textContent = `حوّل ${state.selectedPkg.price} جنيه على رقم فودافون كاش ثم أدخل رقمك لإنشاء الطلب.`;
      checkoutFeedback.style.display = "none";
      openModal("checkoutModal");
    });
  });

  document.getElementById("copyWalletBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(WALLET_NUMBER);
      const btn = document.getElementById("copyWalletBtn");
      btn.textContent = "تم النسخ ✓";
      setTimeout(() => (btn.textContent = "نسخ 📋"), 1800);
    } catch (_) {}
  });

  document.getElementById("checkoutForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const senderPhone = document.getElementById("senderPhone").value.trim();
    if (!/^01[0-2,5]\d{8}$/.test(senderPhone)) {
      alert("أدخل رقم فودافون صحيح (11 رقم).");
      return;
    }

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        packageId: state.selectedPkg.id,
        packageTitle: state.selectedPkg.title,
        price: state.selectedPkg.price,
        senderPhone
      })
    });
    const data = await res.json();
    checkoutFeedback.style.display = "block";
    if (!res.ok) {
      checkoutFeedback.style.color = "var(--bad)";
      checkoutFeedback.textContent = data.error || "تعذر إنشاء الطلب.";
      return;
    }

    checkoutFeedback.style.color = "var(--ok)";
    checkoutFeedback.innerHTML = `تم إنشاء الطلب بنجاح! كود المتابعة الخاص بك: <strong class="ltr">${data.order.code}</strong> — احتفظ به للمتابعة.`;
  });

  // --- Order Tracking ---
  const trackToggle = document.getElementById("trackToggle");
  const trackForm = document.getElementById("trackForm");
  const trackResult = document.getElementById("trackResult");

  trackToggle.addEventListener("click", () => {
    trackForm.classList.toggle("open");
  });

  trackForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = document.getElementById("trackCodeInput").value.trim().toUpperCase();
    const res = await fetch(`/api/orders/${encodeURIComponent(code)}`);
    trackResult.classList.add("show");
    if (!res.ok) {
      trackResult.innerHTML = `<span style="color: var(--bad);">لم يتم العثور على طلب بالكود <strong class="ltr">${code}</strong>.</span>`;
      return;
    }
    const order = await res.json();
    trackResult.innerHTML = `
      <div><strong>الطلب <span class="ltr">${order.code}</span>:</strong> ${order.packageTitle} (${order.price} جنيه)</div>
      <div style="color: var(--ok); margin-top: 4px;">الحالة: ${order.statusLabel}</div>
    `;
  });

  // --- FAQ Accordion ---
  document.querySelectorAll(".faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      btn.parentElement.classList.toggle("open");
    });
  });

  // --- Live Active Stats ---
  fetch("/api/stats")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (d && typeof d.activeCount === "number") {
        document.getElementById("activeCountText").textContent = `${d.activeCount} حل نشط`;
      }
    })
    .catch(() => {});
})();
