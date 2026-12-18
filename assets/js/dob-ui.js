/* DOBCalculator Studio UI Controller (Zero-CDN Pure Vanilla JS) */
(function () {
  "use strict";

  var THEME_KEY = "dob_theme_v1";
  var TALLY_STORAGE_KEY = "dob_tally_v1";

  function getI18n() {
    if (window.__DOB_I18N && typeof window.__DOB_I18N === "object") {
      return window.__DOB_I18N;
    }
    var el = document.getElementById("i18n-data");
    if (el && el.textContent) {
      try {
        return JSON.parse(el.textContent);
      } catch (e) {
        return {};
      }
    }
    return {};
  }

  var I18N = getI18n();
  function tr(key, fallback) {
    return (I18N && typeof I18N[key] === "string" && I18N[key]) ? I18N[key] : fallback;
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function fmtNum(n) {
    return typeof n === "number" && isFinite(n) ? n.toLocaleString("en-US") : "0";
  }

  function setText(id, val) {
    var el = document.getElementById(id);
    if (el) el.textContent = String(val);
  }

  var toastTimer = null;
  function showToast(msg, isError) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("is-error", !!isError);
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 3200);
  }

  function copyTextToClipboard(text, okMsg) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(okMsg || tr("toast_copied", "Summary copied to clipboard."));
      }).catch(function () {
        showToast(tr("toast_copy_err", "Clipboard permission blocked."), true);
      });
    } else {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        showToast(okMsg || tr("toast_copied", "Summary copied to clipboard."));
      } catch (e) {
        showToast(tr("toast_copy_err", "Clipboard permission blocked."), true);
      }
      document.body.removeChild(ta);
    }
  }

  /* Shared Header: Theme, Mobile Nav, Start Spotlight, Language Switcher */
  function applyTheme(theme) {
    var root = document.documentElement;
    var isNight = theme === "night";
    root.setAttribute("data-theme", isNight ? "night" : "day");
    var sun = document.getElementById("icon-sun");
    var moon = document.getElementById("icon-moon");
    var btn = document.getElementById("theme-toggle");
    if (sun) sun.hidden = !isNight;
    if (moon) moon.hidden = isNight;
    if (btn) btn.setAttribute("aria-pressed", isNight ? "true" : "false");
  }

  function focusToolWorkspace() {
    var shell = document.getElementById("tool-shell");
    if (!shell) return false;
    var navToggle = document.getElementById("nav-toggle");
    var mainNav = document.getElementById("main-nav");
    if (mainNav && mainNav.classList.contains("is-open")) {
      mainNav.classList.remove("is-open");
      if (navToggle) navToggle.setAttribute("aria-expanded", "false");
    }
    try {
      shell.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) {
      shell.scrollIntoView();
    }
    shell.classList.remove("tool-spotlight");
    void shell.offsetWidth;
    shell.classList.add("tool-spotlight");
    setTimeout(function () {
      shell.classList.remove("tool-spotlight");
    }, 1100);

    var mainEl = document.getElementById("main-content");
    var mode = (mainEl && mainEl.getAttribute("data-page-mode")) || "studio";
    var targetId = "dob-text-input";
    if (mode === "difference") targetId = "diff-dob-a-text";
    else if (mode === "birthyear") targetId = "by-age-input";
    else if (mode === "ifborn") targetId = "ifb-year-input";
    else if (mode === "pet") targetId = "pet-years";
    else if (mode === "tally") targetId = "btn-tally-plus1";

    var target = document.getElementById(targetId);
    if (target) {
      try {
        target.focus({ preventScroll: true });
      } catch (e) {
        target.focus();
      }
    }
    return true;
  }

  function initHeader() {
    var saved = "day";
    try {
      if (localStorage.getItem(THEME_KEY) === "night") saved = "night";
    } catch (e) {}
    applyTheme(saved);

    var themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        var cur = document.documentElement.getAttribute("data-theme") === "night" ? "night" : "day";
        var next = cur === "night" ? "day" : "night";
        applyTheme(next);
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch (e) {}
      });
    }

    var navToggle = document.getElementById("nav-toggle");
    var mainNav = document.getElementById("main-nav");
    if (navToggle && mainNav) {
      navToggle.addEventListener("click", function () {
        var open = mainNav.classList.toggle("is-open");
        navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }

    var startBtn = document.getElementById("nav-start-btn");
    if (startBtn) {
      startBtn.addEventListener("click", function (e) {
        if (document.getElementById("tool-shell")) {
          e.preventDefault();
          focusToolWorkspace();
          if (window.history && window.history.replaceState) {
            try {
              window.history.replaceState(null, "", "#tool-shell");
            } catch (err) {}
          }
        }
      });
    }

    if (window.location.hash === "#tool-shell" && document.getElementById("tool-shell")) {
      setTimeout(focusToolWorkspace, 80);
    }

    var langSel = document.getElementById("lang-switcher");
    if (langSel) {
      langSel.addEventListener("change", function () {
        if (langSel.value) window.location.href = langSel.value;
      });
    }
  }

  /* Local Canvas PNG Shareable Age Card */
  function downloadAgeCardPng(res, Engine) {
    if (!res || !res.ok) {
      showToast(tr("msg_enter_dob", "Enter a valid date of birth first."), true);
      return;
    }
    var canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 540;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Warm Sandstone background
    ctx.fillStyle = "#fdfbf7";
    ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = "#c2410c";
    ctx.fillRect(0, 0, 960, 12);
    ctx.fillStyle = "#0d9488";
    ctx.fillRect(0, 12, 960, 6);

    // Card frame
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#e7dfd5";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(36, 42, 888, 462, 20);
    ctx.fill();
    ctx.stroke();

    // Header
    ctx.fillStyle = "#9a3412";
    ctx.font = "bold 24px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    ctx.fillText("DOBCalculator Age Card", 68, 92);
    ctx.fillStyle = "#625951";
    ctx.font = "18px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    ctx.fillText("Born: " + res.dob.iso + " (" + res.weekdayBorn + ")   |   As on: " + res.target.iso, 68, 124);

    // Big 3 KPIs
    var kpis = [
      { label: "YEARS", val: String(res.years), bg: "#ffedd5", fg: "#c2410c" },
      { label: "MONTHS", val: String(res.months), bg: "#ccfbf1", fg: "#0d9488" },
      { label: "DAYS", val: String(res.days), bg: "#f6f1ea", fg: "#1c1917" }
    ];
    for (var i = 0; i < kpis.length; i++) {
      var kx = 68 + i * 278;
      ctx.fillStyle = kpis[i].bg;
      ctx.beginPath();
      ctx.roundRect(kx, 152, 260, 118, 14);
      ctx.fill();
      ctx.fillStyle = "#625951";
      ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
      ctx.fillText(kpis[i].label, kx + 20, 184);
      ctx.fillStyle = kpis[i].fg;
      ctx.font = "bold 52px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
      ctx.fillText(kpis[i].val, kx + 20, 246);
    }

    // Details Grid
    ctx.fillStyle = "#f6f1ea";
    ctx.beginPath();
    ctx.roundRect(68, 294, 824, 134, 14);
    ctx.fill();

    ctx.fillStyle = "#1c1917";
    ctx.font = "bold 20px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    ctx.fillText("Total Days: " + fmtNum(res.totalDays) + "   |   Total Weeks: " + fmtNum(res.totalWeeks) + "w " + res.remainderWeekDays + "d", 94, 334);
    ctx.font = "19px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    ctx.fillText("Next Birthday: " + res.nextBirthday.iso + " (" + res.nextBirthday.weekday + ", turning " + res.nextBirthday.turningAge + ")", 94, 372);
    ctx.fillStyle = "#0d9488";
    ctx.fillText("Zodiac: " + res.westernZodiac.sign + " | " + res.chineseZodiac.label + " | " + res.generation.name, 94, 408);

    // Footer
    ctx.fillStyle = "#625951";
    ctx.font = "16px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    ctx.fillText("dobcalculator.maharashtraboardsolutions.net  |  Generated locally in browser", 68, 472);

    canvas.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "age-card-" + res.dob.iso + ".png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(tr("toast_card_saved", "Shareable PNG age card downloaded."));
    }, "image/png");
  }

  /* Studio / Chronological / Countdown / Exam Controller */
  function initDobStudio(Engine, pageMode) {
    var dobText = document.getElementById("dob-text-input");
    var dobDate = document.getElementById("dob-date-input");
    var dobError = document.getElementById("dob-error-box");
    var targetText = document.getElementById("target-text-input");
    var targetDate = document.getElementById("target-date-input");
    var birthTimeInput = document.getElementById("birth-time-input");

    var state = {
      dobRaw: "",
      targetIso: todayIso(),
      orderHint: "dmy",
      leapMode: "mar1",
      birthTime: "00:00",
      bentoTab: "timeline",
      lastRes: null,
      liveTimer: null
    };

    if (targetDate) targetDate.value = state.targetIso;
    if (targetText) targetText.value = state.targetIso;

    function syncOrderButtons() {
      var dmyBtn = document.getElementById("btn-order-dmy");
      var mdyBtn = document.getElementById("btn-order-mdy");
      if (dmyBtn) {
        dmyBtn.classList.toggle("is-active", state.orderHint === "dmy");
        dmyBtn.setAttribute("aria-pressed", state.orderHint === "dmy" ? "true" : "false");
      }
      if (mdyBtn) {
        mdyBtn.classList.toggle("is-active", state.orderHint === "mdy");
        mdyBtn.setAttribute("aria-pressed", state.orderHint === "mdy" ? "true" : "false");
      }
    }

    function syncLeapButtons() {
      var mBtn = document.getElementById("btn-leap-mar1");
      var fBtn = document.getElementById("btn-leap-feb28");
      if (mBtn) {
        mBtn.classList.toggle("is-active", state.leapMode === "mar1");
        mBtn.setAttribute("aria-pressed", state.leapMode === "mar1" ? "true" : "false");
      }
      if (fBtn) {
        fBtn.classList.toggle("is-active", state.leapMode === "feb28");
        fBtn.setAttribute("aria-pressed", state.leapMode === "feb28" ? "true" : "false");
      }
    }

    function clearOutputs() {
      state.lastRes = null;
      setText("res-years", "--");
      setText("res-months", "--");
      setText("res-days", "--");
      setText("live-tick-counter", tr("live_placeholder", "Enter your date of birth above or tap a quick preset."));
      setText("res-weekday", "-");
      setText("res-next-bday", "-");
      setText("res-turning", "-");
      setText("sticky-info", tr("sticky_prompt", "Enter DOB above to count age"));

      if (pageMode === "countdown") {
        setText("cd-days", "--");
        setText("cd-hours", "--");
        setText("cd-minutes", "--");
        setText("cd-seconds", "--");
        setText("cd-next-date", "-");
        setText("cd-turning-age", "-");
        setText("cd-half-bday", "-");
        setText("cd-10k-days", "-");
        setText("cd-1b-sec", "-");
        var cdBody = document.getElementById("cd-10yr-tbody");
        if (cdBody) cdBody.innerHTML = "";
      }

      if (pageMode === "chronological") {
        setText("chrono-ymd-line", "-");
        setText("chrono-decimal-age", "-");
        setText("chrono-months-line", "-");
        setText("chrono-weeks-line", "-");
      }

      if (pageMode === "exam") {
        var vc = document.getElementById("exam-verdict-card");
        if (vc) vc.classList.remove("is-eligible", "is-ineligible");
        setText("exam-verdict-badge", "Waiting for DOB");
        setText("exam-verdict-text", "Enter your date of birth and cutoff date to check exam eligibility.");
        setText("exam-window-text", "-");
      }
    }

    function getObservedBirthdayIso(dob, yr, leapMode) {
      if (dob.month === 2 && dob.day === 29 && !Engine.isLeapYear(yr)) {
        return yr + (leapMode === "feb28" ? "-02-28" : "-03-01");
      }
      return yr + "-" + pad2(dob.month) + "-" + pad2(dob.day);
    }

    function renderCountdownExtras(res) {
      var nb = res.nextBirthday;
      setText("cd-days", fmtNum(nb.daysUntil));
      setText("cd-hours", pad2(nb.hoursUntil));
      setText("cd-minutes", pad2(nb.minutesUntil));
      setText("cd-seconds", pad2(nb.secondsUntil));
      setText("cd-next-date", nb.isToday ? "Today (" + nb.iso + ")" : nb.iso + " (" + nb.weekday + ")");
      setText("cd-turning-age", Engine.formatUnit(nb.turningAge, "year", "years"));

      var mHalf = res.milestones[0];
      var m10k = res.milestones[1];
      var m1b = res.milestones[4];
      setText("cd-half-bday", mHalf ? mHalf.iso + " (" + mHalf.weekday + ")" : "-");
      setText("cd-10k-days", m10k ? m10k.iso + (m10k.reached ? " (Reached)" : " (" + fmtNum(m10k.daysRemaining) + " days)") : "-");
      setText("cd-1b-sec", m1b ? m1b.iso + (m1b.reached ? " (Reached)" : " (" + fmtNum(m1b.daysRemaining) + " days)") : "-");

      var tbody = document.getElementById("cd-10yr-tbody");
      if (tbody) {
        var baseYear = res.target.year;
        var rowsHtml = [];
        for (var i = 0; i < 10; i++) {
          var y = baseYear + i;
          var bIso = getObservedBirthdayIso(res.dob, y, state.leapMode);
          var parsedB = Engine.parseFlexibleDate(bIso, "dmy");
          var tmpAge = Engine.calculateAge(res.dob.iso, bIso, { leapMode: state.leapMode });
          var wd = tmpAge.ok ? tmpAge.target && parsedB.ok ? (new Date(Date.UTC(y, parsedB.month - 1, parsedB.day)).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })) : "" : "";
          var turnAge = y - res.dob.year;
          rowsHtml.push("<tr><td>" + y + "</td><td>" + bIso + "</td><td>" + wd + "</td><td>" + turnAge + "</td></tr>");
        }
        tbody.innerHTML = rowsHtml.join("");
      }
    }

    function renderExamExtras() {
      var cutoffDateEl = document.getElementById("exam-cutoff-input");
      var minEl = document.getElementById("exam-min-years");
      var maxEl = document.getElementById("exam-max-years");
      var vc = document.getElementById("exam-verdict-card");
      if (!cutoffDateEl || !vc) return;

      if (!state.dobRaw.trim()) {
        vc.classList.remove("is-eligible", "is-ineligible");
        setText("exam-verdict-badge", "Waiting for DOB");
        setText("exam-verdict-text", "Enter your date of birth and cutoff date to check exam eligibility.");
        setText("exam-window-text", "-");
        return;
      }

      var cutoffVal = cutoffDateEl.value || todayIso();
      var minVal = minEl && minEl.value !== "" ? minEl.value : null;
      var maxVal = maxEl && maxEl.value !== "" ? maxEl.value : null;
      var ex = Engine.checkExamEligibility(state.dobRaw, cutoffVal, minVal, maxVal, { orderHint: state.orderHint });
      if (!ex.ok) {
        vc.classList.remove("is-eligible");
        vc.classList.add("is-ineligible");
        setText("exam-verdict-badge", "Check Inputs");
        setText("exam-verdict-text", ex.error);
        setText("exam-window-text", "-");
        return;
      }

      vc.classList.toggle("is-eligible", ex.status === "eligible");
      vc.classList.toggle("is-ineligible", ex.status !== "eligible");
      if (ex.status === "eligible") {
        setText("exam-verdict-badge", "ELIGIBLE");
        setText("exam-verdict-text", "Age on " + ex.cutoffDate.iso + " is " + ex.formattedAge + " (within " + (ex.minYears !== null ? ex.minYears : "0") + " to " + (ex.maxYears !== null ? ex.maxYears : "No max") + " years).");
      } else if (ex.status === "under") {
        setText("exam-verdict-badge", "UNDERAGE");
        setText("exam-verdict-text", "Age on " + ex.cutoffDate.iso + " is " + ex.formattedAge + ". Short of minimum limit by " + Engine.formatUnit(ex.diffDays, "day", "days") + ".");
      } else {
        setText("exam-verdict-badge", "OVERAGE");
        setText("exam-verdict-text", "Age on " + ex.cutoffDate.iso + " is " + ex.formattedAge + ". Exceeds maximum limit by " + Engine.formatUnit(ex.diffDays, "day", "days") + ".");
      }

      var winParts = [];
      if (ex.eligibleWindow.earliestDob) winParts.push("Not earlier than " + ex.eligibleWindow.earliestDob);
      if (ex.eligibleWindow.latestDob) winParts.push("Not later than " + ex.eligibleWindow.latestDob);
      setText("exam-window-text", winParts.length ? winParts.join(" | ") : "No min/max age limits entered.");
    }

    function computeAndRender() {
      var raw = state.dobRaw.trim();
      if (!raw) {
        if (dobError) dobError.hidden = true;
        clearOutputs();
        return;
      }

      var tgt = state.targetIso || todayIso();
      var res = Engine.calculateAge(raw, tgt, {
        orderHint: state.orderHint,
        leapMode: state.leapMode,
        birthTime: state.birthTime,
        nowDate: new Date()
      });

      if (!res.ok) {
        if (dobError) {
          dobError.textContent = res.error;
          dobError.hidden = false;
        }
        clearOutputs();
        if (pageMode === "exam") renderExamExtras();
        return;
      }

      if (dobError) dobError.hidden = true;
      state.lastRes = res;

      if (dobDate && dobDate.value !== res.dob.iso) {
        dobDate.value = res.dob.iso;
      }

      setText("res-years", fmtNum(res.years));
      setText("res-months", fmtNum(res.months));
      setText("res-days", fmtNum(res.days));

      var isLiveToday = res.target.iso === todayIso();
      var liveStr = isLiveToday
        ? (pad2(res.liveYears) + "y " + pad2(res.liveMonths) + "m " + pad2(res.liveDays) + "d  |  " + pad2(res.liveHours) + "h " + pad2(res.liveMinutes) + "m " + pad2(res.liveSeconds) + "s")
        : (res.formattedAge + " (as on " + res.target.iso + ")");
      setText("live-tick-counter", liveStr);

      setText("res-weekday", res.weekdayBorn);
      var nbText = res.nextBirthday.isToday
        ? "Today!"
        : (res.nextBirthday.iso + " (" + Engine.formatUnit(res.nextBirthday.daysUntil, "day", "days") + ")");
      setText("res-next-bday", nbText);
      setText("res-turning", res.nextBirthday.turningAge + " (" + res.nextBirthday.weekday + ")");

      setText("sticky-info", res.years + "y " + res.months + "m " + res.days + "d | " + fmtNum(res.totalDays) + " days");

      // Bento Stats
      setText("stat-total-months", fmtNum(res.totalMonths) + "m " + res.remainderMonthDays + "d");
      setText("stat-total-weeks", fmtNum(res.totalWeeks) + "w " + res.remainderWeekDays + "d");
      setText("stat-total-days", fmtNum(res.totalDays));
      setText("stat-total-hours", fmtNum(res.totalHours));
      setText("stat-total-minutes", fmtNum(res.totalMinutes));
      setText("stat-total-seconds", fmtNum(res.totalSeconds));
      setText("stat-korean-age", Engine.formatUnit(res.koreanAge.traditional, "year", "years"));

      if (res.milestones && res.milestones.length >= 5) {
        setText("stat-half-bday", res.milestones[0].iso + " (" + res.milestones[0].weekday + ")");
        setText("stat-days-10k", res.milestones[1].iso);
        setText("stat-days-15k", res.milestones[2].iso);
        setText("stat-days-20k", res.milestones[3].iso);
        setText("stat-billion-sec", res.milestones[4].iso);
      }

      setText("stat-western-zodiac", res.westernZodiac.sign + " (" + res.westernZodiac.element + ")");
      setText("stat-chinese-zodiac", res.chineseZodiac.label);
      setText("stat-birthstone", res.birthstone.name + " (" + res.birthstone.color + ")");
      setText("stat-generation", res.generation.name);

      setText("stat-heartbeats", fmtNum(res.lifeStats.heartbeats));
      setText("stat-breaths", fmtNum(res.lifeStats.breaths));
      setText("stat-sleep-years", res.lifeStats.sleepYears + " yrs");

      if (res.planetAges) {
        for (var i = 0; i < res.planetAges.length; i++) {
          var p = res.planetAges[i];
          setText("stat-planet-" + p.planet.toLowerCase(), p.years + " yrs");
        }
      }

      if (pageMode === "chronological") {
        setText("chrono-ymd-line", res.formattedAge);
        setText("chrono-decimal-age", (res.totalDays / 365.2425).toFixed(2) + " years");
        setText("chrono-months-line", fmtNum(res.totalMonths) + " months, " + Engine.formatUnit(res.remainderMonthDays, "day", "days"));
        setText("chrono-weeks-line", fmtNum(res.totalWeeks) + " weeks, " + Engine.formatUnit(res.remainderWeekDays, "day", "days"));
      }

      if (pageMode === "countdown") {
        renderCountdownExtras(res);
      }

      if (pageMode === "exam") {
        renderExamExtras();
      }
    }

    function startTicker() {
      clearInterval(state.liveTimer);
      state.liveTimer = setInterval(function () {
        if (!state.dobRaw.trim()) return;
        computeAndRender();
      }, 1000);
    }

    if (dobText) {
      dobText.addEventListener("input", function () {
        state.dobRaw = dobText.value;
        computeAndRender();
      });
    }

    if (dobDate) {
      dobDate.addEventListener("change", function () {
        state.dobRaw = dobDate.value;
        if (dobText) dobText.value = dobDate.value;
        computeAndRender();
      });
    }

    if (targetText) {
      targetText.addEventListener("input", function () {
        var parsed = Engine.parseFlexibleDate(targetText.value, state.orderHint);
        if (parsed.ok) {
          state.targetIso = parsed.iso;
          if (targetDate) targetDate.value = parsed.iso;
          computeAndRender();
        }
      });
    }

    if (targetDate) {
      targetDate.addEventListener("change", function () {
        state.targetIso = targetDate.value || todayIso();
        if (targetText) targetText.value = state.targetIso;
        computeAndRender();
      });
    }

    var todayBtn = document.getElementById("btn-target-today");
    if (todayBtn) {
      todayBtn.addEventListener("click", function () {
        state.targetIso = todayIso();
        if (targetDate) targetDate.value = state.targetIso;
        if (targetText) targetText.value = state.targetIso;
        computeAndRender();
      });
    }

    if (birthTimeInput) {
      birthTimeInput.addEventListener("change", function () {
        state.birthTime = birthTimeInput.value || "00:00";
        computeAndRender();
      });
    }

    var orderDmy = document.getElementById("btn-order-dmy");
    var orderMdy = document.getElementById("btn-order-mdy");
    if (orderDmy) orderDmy.addEventListener("click", function () { state.orderHint = "dmy"; syncOrderButtons(); computeAndRender(); });
    if (orderMdy) orderMdy.addEventListener("click", function () { state.orderHint = "mdy"; syncOrderButtons(); computeAndRender(); });

    var leapMar1 = document.getElementById("btn-leap-mar1");
    var leapFeb28 = document.getElementById("btn-leap-feb28");
    if (leapMar1) leapMar1.addEventListener("click", function () { state.leapMode = "mar1"; syncLeapButtons(); computeAndRender(); });
    if (leapFeb28) leapFeb28.addEventListener("click", function () { state.leapMode = "feb28"; syncLeapButtons(); computeAndRender(); });

    var presetBtns = document.querySelectorAll("[data-dob-preset]");
    for (var i = 0; i < presetBtns.length; i++) {
      presetBtns[i].addEventListener("click", function (e) {
        var iso = e.currentTarget.getAttribute("data-dob-preset");
        if (!iso) return;
        state.dobRaw = iso;
        if (dobText) dobText.value = iso;
        if (dobDate) dobDate.value = iso;
        computeAndRender();
      });
    }

    var pasteBtn = document.getElementById("btn-paste-dob");
    if (pasteBtn) {
      pasteBtn.addEventListener("click", function () {
        if (navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then(function (txt) {
            if (txt && txt.trim()) {
              state.dobRaw = txt.trim();
              if (dobText) dobText.value = state.dobRaw;
              computeAndRender();
              showToast(tr("toast_pasted", "Date pasted from clipboard."));
            }
          }).catch(function () {
            showToast(tr("toast_paste_err", "Type or paste your DOB directly into the box."), true);
          });
        } else {
          showToast(tr("toast_paste_err", "Type or paste your DOB directly into the box."), true);
        }
      });
    }

    var copyBtn = document.getElementById("btn-copy-summary");
    var stickyCopy = document.getElementById("sticky-copy-btn");
    function handleCopySummary() {
      if (!state.lastRes) {
        showToast(tr("msg_enter_dob", "Enter a valid date of birth first."), true);
        return;
      }
      copyTextToClipboard(Engine.formatShareText(state.lastRes));
    }
    if (copyBtn) copyBtn.addEventListener("click", handleCopySummary);
    if (stickyCopy) stickyCopy.addEventListener("click", handleCopySummary);

    var dlBtn = document.getElementById("btn-download-card");
    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
        downloadAgeCardPng(state.lastRes, Engine);
      });
    }

    var resetBtn = document.getElementById("btn-reset-all");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        state.dobRaw = "";
        state.targetIso = todayIso();
        state.birthTime = "00:00";
        if (dobText) dobText.value = "";
        if (dobDate) dobDate.value = "";
        if (targetDate) targetDate.value = state.targetIso;
        if (targetText) targetText.value = state.targetIso;
        if (birthTimeInput) birthTimeInput.value = "";
        if (dobError) dobError.hidden = true;
        clearOutputs();
        showToast(tr("toast_reset", "Calculator cleared."));
      });
    }

    // Bento Tabs
    var bentoTabs = document.querySelectorAll("[data-bento-tab]");
    for (var t = 0; t < bentoTabs.length; t++) {
      bentoTabs[t].addEventListener("click", function (e) {
        var targetTab = e.currentTarget.getAttribute("data-bento-tab");
        if (!targetTab) return;
        for (var j = 0; j < bentoTabs.length; j++) {
          var isSel = bentoTabs[j].getAttribute("data-bento-tab") === targetTab;
          bentoTabs[j].classList.toggle("is-active", isSel);
          bentoTabs[j].setAttribute("aria-selected", isSel ? "true" : "false");
        }
        var panels = document.querySelectorAll("[data-bento-panel]");
        for (var p = 0; p < panels.length; p++) {
          panels[p].hidden = panels[p].getAttribute("data-bento-panel") !== targetTab;
        }
      });
    }

    // Exam mode listeners
    if (pageMode === "exam") {
      var cutoffInput = document.getElementById("exam-cutoff-input");
      var minInput = document.getElementById("exam-min-years");
      var maxInput = document.getElementById("exam-max-years");
      if (cutoffInput && !cutoffInput.value) {
        cutoffInput.value = new Date().getFullYear() + "-08-01";
      }
      if (cutoffInput) cutoffInput.addEventListener("change", renderExamExtras);
      if (minInput) minInput.addEventListener("input", renderExamExtras);
      if (maxInput) maxInput.addEventListener("input", renderExamExtras);

      var cutoffBtns = document.querySelectorAll("[data-cutoff-md]");
      for (var c = 0; c < cutoffBtns.length; c++) {
        cutoffBtns[c].addEventListener("click", function (e) {
          var md = e.currentTarget.getAttribute("data-cutoff-md");
          var y = new Date().getFullYear();
          if (cutoffInput && md) {
            cutoffInput.value = y + "-" + md;
            renderExamExtras();
          }
        });
      }

      var examPresets = document.querySelectorAll("[data-exam-preset]");
      for (var ep = 0; ep < examPresets.length; ep++) {
        examPresets[ep].addEventListener("click", function (e) {
          var btn = e.currentTarget;
          if (minInput) minInput.value = btn.getAttribute("data-min") || "";
          if (maxInput) maxInput.value = btn.getAttribute("data-max") || "";
          var md = btn.getAttribute("data-md");
          if (cutoffInput && md) cutoffInput.value = new Date().getFullYear() + "-" + md;
          renderExamExtras();
        });
      }
    }

    syncOrderButtons();
    syncLeapButtons();
    clearOutputs();
    startTicker();
  }

  /* Age Difference Mode */
  function initDifference(Engine) {
    var textA = document.getElementById("diff-dob-a-text");
    var dateA = document.getElementById("diff-dob-a-date");
    var textB = document.getElementById("diff-dob-b-text");
    var dateB = document.getElementById("diff-dob-b-date");
    var nameA = document.getElementById("diff-name-a");
    var nameB = document.getElementById("diff-name-b");
    var errEl = document.getElementById("diff-error-box");
    var lastDiff = null;

    function updateDiff() {
      var aVal = (textA && textA.value.trim()) || "";
      var bVal = (textB && textB.value.trim()) || "";
      if (!aVal || !bVal) {
        if (errEl) errEl.hidden = true;
        lastDiff = null;
        setText("diff-years", "--");
        setText("diff-months", "--");
        setText("diff-days", "--");
        setText("diff-older-label", "Enter both dates of birth above to compare age gap.");
        setText("diff-total-days", "-");
        setText("diff-total-weeks", "-");
        setText("diff-total-months", "-");
        setText("sticky-info", "Enter both DOBs to compare");
        return;
      }

      var res = Engine.calculateAgeDifference(aVal, bVal, { orderHint: "dmy" });
      if (!res.ok) {
        lastDiff = null;
        if (errEl) {
          errEl.textContent = res.error;
          errEl.hidden = false;
        }
        return;
      }
      if (errEl) errEl.hidden = true;
      lastDiff = res;

      if (dateA && dateA.value !== res.personA.iso) dateA.value = res.personA.iso;
      if (dateB && dateB.value !== res.personB.iso) dateB.value = res.personB.iso;

      setText("diff-years", fmtNum(res.years));
      setText("diff-months", fmtNum(res.months));
      setText("diff-days", fmtNum(res.days));

      var labelA = (nameA && nameA.value.trim()) || "Person A";
      var labelB = (nameB && nameB.value.trim()) || "Person B";
      var olderMsg = res.olderPerson === "equal"
        ? "Both birth dates are identical (0 days apart)."
        : ((res.olderPerson === "A" ? labelA : labelB) + " is older by " + res.formattedDifference + ".");
      setText("diff-older-label", olderMsg);
      setText("diff-total-days", fmtNum(res.totalDays));
      setText("diff-total-weeks", fmtNum(res.totalWeeks) + "w " + res.remainderWeekDays + "d");
      setText("diff-total-months", fmtNum(res.totalMonths) + "m " + res.remainderMonthDays + "d");
      setText("sticky-info", res.years + "y " + res.months + "m " + res.days + "d (" + fmtNum(res.totalDays) + "d)");
    }

    if (textA) textA.addEventListener("input", updateDiff);
    if (textB) textB.addEventListener("input", updateDiff);
    if (nameA) nameA.addEventListener("input", updateDiff);
    if (nameB) nameB.addEventListener("input", updateDiff);
    if (dateA) dateA.addEventListener("change", function () { if (textA) textA.value = dateA.value; updateDiff(); });
    if (dateB) dateB.addEventListener("change", function () { if (textB) textB.value = dateB.value; updateDiff(); });

    var swapBtn = document.getElementById("btn-swap-diff");
    if (swapBtn) {
      swapBtn.addEventListener("click", function () {
        var tmpT = textA ? textA.value : "";
        var tmpD = dateA ? dateA.value : "";
        var tmpN = nameA ? nameA.value : "";
        if (textA && textB) { textA.value = textB.value; textB.value = tmpT; }
        if (dateA && dateB) { dateA.value = dateB.value; dateB.value = tmpD; }
        if (nameA && nameB) { nameA.value = nameB.value; nameB.value = tmpN; }
        updateDiff();
      });
    }

    var presets = document.querySelectorAll("[data-diff-a]");
    for (var i = 0; i < presets.length; i++) {
      presets[i].addEventListener("click", function (e) {
        var a = e.currentTarget.getAttribute("data-diff-a");
        var b = e.currentTarget.getAttribute("data-diff-b");
        if (textA) textA.value = a;
        if (dateA) dateA.value = a;
        if (textB) textB.value = b;
        if (dateB) dateB.value = b;
        updateDiff();
      });
    }

    var copyBtn = document.getElementById("btn-copy-summary");
    var stickyCopy = document.getElementById("sticky-copy-btn");
    function copyDiff() {
      if (!lastDiff) {
        showToast("Enter both birth dates first.", true);
        return;
      }
      var lbl = document.getElementById("diff-older-label").textContent;
      copyTextToClipboard(lbl + " Total gap: " + fmtNum(lastDiff.totalDays) + " days (" + lastDiff.personA.iso + " vs " + lastDiff.personB.iso + ").");
    }
    if (copyBtn) copyBtn.addEventListener("click", copyDiff);
    if (stickyCopy) stickyCopy.addEventListener("click", copyDiff);

    var resetBtn = document.getElementById("btn-reset-all");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        if (textA) textA.value = "";
        if (dateA) dateA.value = "";
        if (textB) textB.value = "";
        if (dateB) dateB.value = "";
        if (nameA) nameA.value = "";
        if (nameB) nameB.value = "";
        updateDiff();
        showToast(tr("toast_reset", "Calculator cleared."));
      });
    }
    updateDiff();
  }

  /* Birth Year Reverse Mode */
  function initBirthYear(Engine) {
    var ageInput = document.getElementById("by-age-input");
    var refYearInput = document.getElementById("by-ref-year-input");
    var filterInput = document.getElementById("by-table-filter");
    var passedYes = document.getElementById("btn-passed-yes");
    var passedNo = document.getElementById("btn-passed-no");
    var tbody = document.getElementById("by-table-tbody");
    var birthdayPassed = true;
    var lastBy = null;

    if (refYearInput && !refYearInput.value) {
      refYearInput.value = String(new Date().getFullYear());
    }

    function renderTable() {
      if (!tbody) return;
      var refY = parseInt((refYearInput && refYearInput.value) || "", 10);
      if (!isFinite(refY) || refY < 1940) refY = new Date().getFullYear();
      var rows = Engine.buildBirthYearTable(refY, 1940).reverse();
      var q = ((filterInput && filterInput.value) || "").trim().toLowerCase();
      var htmlRows = [];
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (r.year > 2025) continue;
        var hay = (r.year + " " + r.ageLabel + " " + r.generation + " " + r.chineseZodiac).toLowerCase();
        if (q && hay.indexOf(q) === -1) continue;
        htmlRows.push(
          '<tr data-row-age="' + r.age + '" style="cursor:pointer;">' +
          "<td><strong>" + r.year + "</strong></td>" +
          "<td>" + r.ageLabel + "</td>" +
          "<td>" + r.generation + "</td>" +
          "<td>" + r.chineseZodiac + "</td>" +
          "</tr>"
        );
      }
      tbody.innerHTML = htmlRows.join("");
    }

    function updateBirthYear() {
      var ageVal = ageInput ? ageInput.value.trim() : "";
      var refY = parseInt((refYearInput && refYearInput.value) || "", 10) || new Date().getFullYear();
      var todayObj = new Date();
      var refIso = refY + "-" + pad2(todayObj.getMonth() + 1) + "-" + pad2(todayObj.getDate());

      if (!ageVal) {
        lastBy = null;
        setText("by-year-out", "--");
        setText("by-window-out", "Enter an age above to see your exact birth year window.");
        setText("by-generation-out", "-");
        setText("by-zodiac-out", "-");
        setText("sticky-info", "Enter age to find birth year");
        renderTable();
        return;
      }

      var res = Engine.calculateBirthYear(Number(ageVal), refIso, birthdayPassed);
      if (!res.ok) {
        lastBy = null;
        setText("by-year-out", "Err");
        setText("by-window-out", res.error);
        return;
      }
      lastBy = res;
      setText("by-year-out", String(res.estimatedYear));
      setText("by-window-out", "Born between " + res.window.startIso + " and " + res.window.endIso + " (possible years: " + res.possibleYears[0] + " or " + res.possibleYears[1] + ")");
      setText("by-generation-out", res.generation.name);
      setText("by-zodiac-out", res.chineseZodiac.label);
      setText("sticky-info", "Birth Year: " + res.estimatedYear + " (" + res.generation.name + ")");
      renderTable();
    }

    if (ageInput) ageInput.addEventListener("input", updateBirthYear);
    if (refYearInput) refYearInput.addEventListener("input", updateBirthYear);
    if (filterInput) filterInput.addEventListener("input", renderTable);

    if (passedYes) {
      passedYes.addEventListener("click", function () {
        birthdayPassed = true;
        passedYes.classList.add("is-active");
        if (passedNo) passedNo.classList.remove("is-active");
        updateBirthYear();
      });
    }
    if (passedNo) {
      passedNo.addEventListener("click", function () {
        birthdayPassed = false;
        passedNo.classList.add("is-active");
        if (passedYes) passedYes.classList.remove("is-active");
        updateBirthYear();
      });
    }

    if (tbody) {
      tbody.addEventListener("click", function (e) {
        var trEl = e.target.closest("tr[data-row-age]");
        if (trEl && ageInput) {
          ageInput.value = trEl.getAttribute("data-row-age");
          updateBirthYear();
        }
      });
    }

    var copyBtn = document.getElementById("btn-copy-summary");
    var stickyCopy = document.getElementById("sticky-copy-btn");
    function copyBy() {
      if (!lastBy) { showToast("Enter an age first.", true); return; }
      copyTextToClipboard("Age " + lastBy.ageYears + " in " + lastBy.refDate.year + " -> Birth Year: " + lastBy.estimatedYear + " (" + lastBy.window.startIso + " to " + lastBy.window.endIso + ", " + lastBy.generation.name + ")");
    }
    if (copyBtn) copyBtn.addEventListener("click", copyBy);
    if (stickyCopy) stickyCopy.addEventListener("click", copyBy);

    updateBirthYear();
  }

  /* If I Was Born Mode */
  function initIfBorn(Engine) {
    var yearInput = document.getElementById("ifb-year-input");
    var refYearInput = document.getElementById("ifb-ref-year-input");
    var monthSelect = document.getElementById("ifb-month-select");
    var filterInput = document.getElementById("ifb-table-filter");
    var monthTbody = document.getElementById("ifb-month-tbody");
    var yearTbody = document.getElementById("ifb-table-tbody");
    var lastIfb = null;

    if (refYearInput && !refYearInput.value) {
      refYearInput.value = String(new Date().getFullYear());
    }
    try {
      var params = new URLSearchParams(window.location.search || "");
      var qYr = params.get("year");
      if (qYr && /^\d{4}$/.test(qYr) && yearInput) {
        yearInput.value = qYr;
      }
    } catch (e) {}

    function renderPopularYearsTable(refY) {
      if (!yearTbody) return;
      var rows = Engine.buildBirthYearTable(refY, 1940).reverse();
      var q = ((filterInput && filterInput.value) || "").trim().toLowerCase();
      var htmlRows = [];
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (r.year > 2025) continue;
        var mInfo = Engine.calculateAgeIfBornIn(r.year, refY + "-" + pad2(new Date().getMonth() + 1) + "-" + pad2(new Date().getDate()));
        var rangeTxt = mInfo.ok ? mInfo.ageRangeLabel : r.ageLabel;
        var retireTxt = mInfo.ok ? (mInfo.milestones.fraLabel + " (" + mInfo.milestones.fraExactWindow + ")") : "-";
        var hay = (r.year + " " + rangeTxt + " " + r.generation + " " + r.chineseZodiac + " " + retireTxt).toLowerCase();
        if (q && hay.indexOf(q) === -1) continue;
        htmlRows.push(
          '<tr data-born-year="' + r.year + '" style="cursor:pointer;">' +
          "<td><strong>Born in " + r.year + "</strong></td>" +
          "<td>" + rangeTxt + "</td>" +
          "<td>" + r.generation + "</td>" +
          "<td>" + retireTxt + "</td>" +
          "</tr>"
        );
      }
      yearTbody.innerHTML = htmlRows.join("");
    }

    function updateIfBorn() {
      var rawYr = yearInput ? yearInput.value.trim() : "";
      var refY = parseInt((refYearInput && refYearInput.value) || "", 10) || new Date().getFullYear();
      var todayObj = new Date();
      var refIso = refY + "-" + pad2(todayObj.getMonth() + 1) + "-" + pad2(todayObj.getDate());
      var selMonth = monthSelect ? monthSelect.value : "all";

      renderPopularYearsTable(refY);

      if (!rawYr) {
        lastIfb = null;
        setText("ifb-age-out", "-");
        setText("ifb-gen-out", "-");
        setText("ifb-zodiac-out", "-");
        setText("ifb-milestones-out", "Enter any birth year above or tap a quick year button to see exact age & milestones.");
        setText("ifb-retire-18", "-");
        setText("ifb-retire-62", "-");
        setText("ifb-retire-fra", "-");
        setText("ifb-retire-rmd", "-");
        setText("sticky-info", "Enter birth year above");
        if (monthTbody) {
          monthTbody.innerHTML = '<tr><td colspan="3">Enter a birth year above to preview all 12 birth months.</td></tr>';
        }
        return;
      }

      var res = Engine.calculateAgeIfBornIn(Number(rawYr), refIso, selMonth === "all" ? "" : Number(selMonth));
      if (!res.ok) {
        lastIfb = null;
        setText("ifb-age-out", "Err");
        setText("ifb-milestones-out", res.error);
        return;
      }

      lastIfb = res;
      var displayAge = res.selectedMonthName
        ? res.selectedMonthAgeText
        : res.ageRangeLabel;
      setText("ifb-age-out", displayAge);
      setText("ifb-gen-out", res.generation.name);
      setText("ifb-zodiac-out", res.chineseZodiac.label + (res.isLeapYear ? " (Leap Yr)" : ""));

      var ms = res.milestones;
      var summaryLine = res.selectedMonthName
        ? ("Born in " + res.selectedMonthName + " " + res.birthYear + ": " + res.selectedMonthAgeText + " as of " + res.refDate.iso + " | Turning " + res.turningYearAge + " in " + res.refDate.year + ".")
        : ("Born in " + res.birthYear + ": " + res.ageRangeLabel + " on " + res.refDate.iso + " (" + res.youngerAge + " if birthday is still ahead, " + res.olderAge + " if already passed).");
      setText("ifb-milestones-out", summaryLine);

      setText("ifb-retire-18", String(ms.adult18Year) + " (Age 18)");
      setText("ifb-retire-62", String(ms.earlyRetire62Year) + " (Age 62)");
      setText("ifb-retire-fra", ms.fraLabel + " (" + ms.fraExactWindow + ")");
      setText("ifb-retire-rmd", "Age " + ms.rmdAge + " (" + ms.rmdYear + ")");
      setText("sticky-info", "Born " + res.birthYear + ": " + displayAge);

      if (monthTbody) {
        var mRows = [];
        for (var j = 0; j < res.monthlyBreakdown.length; j++) {
          var row = res.monthlyBreakdown[j];
          var badge = row.status === "passed"
            ? "Birthday passed"
            : (row.status === "birthday-month" ? "Birthday month" : "Birthday upcoming");
          var hl = res.selectedMonth === row.month ? ' style="background:var(--accent-soft);font-weight:700;"' : "";
          mRows.push(
            "<tr" + hl + ">" +
            "<td><strong>" + row.monthName + " " + res.birthYear + "</strong></td>" +
            "<td>" + row.ageText + "</td>" +
            "<td>" + badge + "</td>" +
            "</tr>"
          );
        }
        monthTbody.innerHTML = mRows.join("");
      }
    }

    if (yearInput) yearInput.addEventListener("input", updateIfBorn);
    if (refYearInput) refYearInput.addEventListener("input", updateIfBorn);
    if (monthSelect) monthSelect.addEventListener("change", updateIfBorn);
    if (filterInput) filterInput.addEventListener("input", function () {
      var refY = parseInt((refYearInput && refYearInput.value) || "", 10) || new Date().getFullYear();
      renderPopularYearsTable(refY);
    });

    var quickBtns = document.querySelectorAll("[data-ifb-preset]");
    for (var k = 0; k < quickBtns.length; k++) {
      quickBtns[k].addEventListener("click", function () {
        if (yearInput) {
          yearInput.value = this.getAttribute("data-ifb-preset");
          updateIfBorn();
        }
      });
    }

    if (yearTbody) {
      yearTbody.addEventListener("click", function (e) {
        var trEl = e.target.closest("tr[data-born-year]");
        if (trEl && yearInput) {
          yearInput.value = trEl.getAttribute("data-born-year");
          updateIfBorn();
          focusToolWorkspace();
        }
      });
    }

    var resetBtn = document.getElementById("btn-reset-all");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        if (yearInput) yearInput.value = "";
        if (monthSelect) monthSelect.value = "all";
        updateIfBorn();
        showToast("Birth year cleared.");
      });
    }

    var copyBtn = document.getElementById("btn-copy-summary");
    var stickyCopy = document.getElementById("sticky-copy-btn");
    function copyIfb() {
      if (!lastIfb) { showToast("Enter a birth year first.", true); return; }
      copyTextToClipboard(
        "Born in " + lastIfb.birthYear + " -> " + lastIfb.ageRangeLabel +
        " (as of " + lastIfb.refDate.iso + ", " + lastIfb.generation.name + ", " +
        lastIfb.chineseZodiac.label + ", Full Retirement Age: " + lastIfb.milestones.fraLabel + ")"
      );
    }
    if (copyBtn) copyBtn.addEventListener("click", copyIfb);
    if (stickyCopy) stickyCopy.addEventListener("click", copyIfb);

    updateIfBorn();
  }

  /* Pet Age Mode */
  function initPet(Engine) {
    var species = "dog";
    var btnDog = document.getElementById("btn-species-dog");
    var btnCat = document.getElementById("btn-species-cat");
    var sizeWrap = document.getElementById("pet-size-wrap");
    var sizeSelect = document.getElementById("pet-size-select");
    var yearsInput = document.getElementById("pet-years");
    var monthsInput = document.getElementById("pet-months");
    var lastPet = null;

    function updatePet() {
      if (sizeWrap) sizeWrap.hidden = species === "cat";
      var y = yearsInput && yearsInput.value !== "" ? yearsInput.value : 0;
      var m = monthsInput && monthsInput.value !== "" ? monthsInput.value : 0;
      var size = (sizeSelect && sizeSelect.value) || "medium";

      var res = Engine.calculatePetAge(species, y, m, size);
      if (!res.ok) {
        lastPet = null;
        setText("pet-human-years", "--");
        setText("pet-life-stage", "-");
        setText("pet-formula-note", res.error);
        return;
      }
      lastPet = res;
      setText("pet-human-years", res.humanYears + " human yrs");
      setText("pet-life-stage", res.lifeStage);
      var sizeLabel = species === "dog" ? (" (" + res.size + " dog)") : " (cat)";
      setText("pet-formula-note", Engine.formatUnit(res.petYears, "year", "years") + ", " + Engine.formatUnit(res.petMonths, "month", "months") + sizeLabel + " converts to about " + res.humanYears + " human years.");
      setText("sticky-info", res.humanYears + " human yrs | " + res.lifeStage);
    }

    if (btnDog) {
      btnDog.addEventListener("click", function () {
        species = "dog";
        btnDog.classList.add("is-active");
        if (btnCat) btnCat.classList.remove("is-active");
        updatePet();
      });
    }
    if (btnCat) {
      btnCat.addEventListener("click", function () {
        species = "cat";
        btnCat.classList.add("is-active");
        if (btnDog) btnDog.classList.remove("is-active");
        updatePet();
      });
    }
    if (sizeSelect) sizeSelect.addEventListener("change", updatePet);
    if (yearsInput) yearsInput.addEventListener("input", updatePet);
    if (monthsInput) monthsInput.addEventListener("input", updatePet);

    var petPresets = document.querySelectorAll("[data-pet-species]");
    for (var i = 0; i < petPresets.length; i++) {
      petPresets[i].addEventListener("click", function (e) {
        var b = e.currentTarget;
        species = b.getAttribute("data-pet-species") || "dog";
        if (btnDog) btnDog.classList.toggle("is-active", species === "dog");
        if (btnCat) btnCat.classList.toggle("is-active", species === "cat");
        if (yearsInput) yearsInput.value = b.getAttribute("data-pet-y") || "0";
        if (monthsInput) monthsInput.value = b.getAttribute("data-pet-m") || "0";
        if (sizeSelect && b.getAttribute("data-pet-size")) sizeSelect.value = b.getAttribute("data-pet-size");
        updatePet();
      });
    }

    var copyBtn = document.getElementById("btn-copy-summary");
    var stickyCopy = document.getElementById("sticky-copy-btn");
    function copyPet() {
      if (!lastPet) return;
      copyTextToClipboard(document.getElementById("pet-formula-note").textContent + " Stage: " + lastPet.lifeStage + ".");
    }
    if (copyBtn) copyBtn.addEventListener("click", copyPet);
    if (stickyCopy) stickyCopy.addEventListener("click", copyPet);

    updatePet();
  }

  /* Number Counter Multi-Tally Studio */
  function initTally(Engine) {
    var defaultStore = {
      activeId: "c1",
      soundOn: false,
      keysOn: true,
      counters: [
        { id: "c1", name: "Counter 1", value: 0, step: 1, goal: 100, history: [] }
      ]
    };

    var store = null;
    try {
      var raw = localStorage.getItem(TALLY_STORAGE_KEY);
      if (raw) store = JSON.parse(raw);
    } catch (e) {}
    if (!store || !Array.isArray(store.counters) || !store.counters.length) {
      store = defaultStore;
    }

    var audioCtx = null;
    function playClick() {
      if (!store.soundOn) return;
      try {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtx) audioCtx = new Ctx();
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.value = 660;
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.03);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.03);
      } catch (e) {}
    }

    function saveStore() {
      try {
        localStorage.setItem(TALLY_STORAGE_KEY, JSON.stringify(store));
      } catch (e) {}
    }

    function activeCounter() {
      for (var i = 0; i < store.counters.length; i++) {
        if (store.counters[i].id === store.activeId) return store.counters[i];
      }
      store.activeId = store.counters[0].id;
      return store.counters[0];
    }

    var tabsEl = document.getElementById("tally-tabs");
    var nameInput = document.getElementById("tally-name-input");
    var stepInput = document.getElementById("tally-step-input");
    var goalInput = document.getElementById("tally-goal-input");
    var goalFill = document.getElementById("tally-goal-fill");
    var chkSound = document.getElementById("chk-tally-sound");
    var chkKeys = document.getElementById("chk-tally-keys");

    if (chkSound) chkSound.checked = !!store.soundOn;
    if (chkKeys) chkKeys.checked = store.keysOn !== false;

    function renderTally() {
      var c = activeCounter();
      if (tabsEl) {
        var html = [];
        for (var i = 0; i < store.counters.length; i++) {
          var item = store.counters[i];
          var cls = item.id === c.id ? "pill-btn is-active" : "pill-btn";
          html.push('<button type="button" class="' + cls + '" data-tally-id="' + item.id + '">' + item.name.replace(/</g, "&lt;") + " (" + item.value + ")</button>");
        }
        tabsEl.innerHTML = html.join("");
      }

      if (nameInput && nameInput.value !== c.name) nameInput.value = c.name;
      if (stepInput && Number(stepInput.value) !== c.step) stepInput.value = String(c.step);
      if (goalInput && Number(goalInput.value) !== c.goal) goalInput.value = String(c.goal || "");

      setText("tally-value", fmtNum(c.value));
      setText("btn-tally-plus-step", "+" + c.step);
      setText("btn-tally-minus-step", "-" + c.step);

      var g = Number(c.goal) || 0;
      var pct = g > 0 ? Math.min(100, Math.max(0, Math.round((c.value / g) * 100))) : 0;
      if (goalFill) goalFill.style.width = pct + "%";
      setText("tally-goal-status", g > 0 ? (fmtNum(c.value) + " / " + fmtNum(g) + " (" + pct + "%)") : (fmtNum(c.value) + " total"));
      setText("sticky-info", c.name + ": " + fmtNum(c.value));

      var undoBtn = document.getElementById("btn-tally-undo");
      if (undoBtn) undoBtn.disabled = !c.history || c.history.length === 0;
      saveStore();
    }

    function applyDelta(delta) {
      var c = activeCounter();
      var res = Engine.stepTallyCounter(c.value, delta);
      if (!res.ok) return;
      c.history = c.history || [];
      c.history.push(c.value);
      if (c.history.length > 50) c.history.shift();
      c.value = res.value;
      playClick();
      renderTally();
    }

    function undoTally() {
      var c = activeCounter();
      if (!c.history || !c.history.length) return;
      c.value = c.history.pop();
      renderTally();
    }

    if (tabsEl) {
      tabsEl.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-tally-id]");
        if (!btn) return;
        store.activeId = btn.getAttribute("data-tally-id");
        renderTally();
      });
    }

    var addBtn = document.getElementById("btn-tally-add");
    if (addBtn) {
      addBtn.addEventListener("click", function () {
        var idx = store.counters.length + 1;
        var nid = "c" + Date.now();
        store.counters.push({ id: nid, name: "Counter " + idx, value: 0, step: 1, goal: 100, history: [] });
        store.activeId = nid;
        renderTally();
      });
    }

    var delBtn = document.getElementById("btn-tally-del");
    if (delBtn) {
      delBtn.addEventListener("click", function () {
        if (store.counters.length <= 1) {
          showToast("At least one counter stays active.", true);
          return;
        }
        store.counters = store.counters.filter(function (x) { return x.id !== store.activeId; });
        store.activeId = store.counters[0].id;
        renderTally();
      });
    }

    if (nameInput) {
      nameInput.addEventListener("input", function () {
        activeCounter().name = nameInput.value.trim() || "Counter";
        renderTally();
      });
    }
    if (stepInput) {
      stepInput.addEventListener("input", function () {
        var s = Number(stepInput.value);
        if (isFinite(s) && s !== 0) {
          activeCounter().step = s;
          renderTally();
        }
      });
    }
    if (goalInput) {
      goalInput.addEventListener("input", function () {
        activeCounter().goal = Number(goalInput.value) || 0;
        renderTally();
      });
    }

    var p1 = document.getElementById("btn-tally-plus1");
    var m1 = document.getElementById("btn-tally-minus1");
    var p5 = document.getElementById("btn-tally-plus5");
    var ps = document.getElementById("btn-tally-plus-step");
    var ms = document.getElementById("btn-tally-minus-step");
    var undoBtn = document.getElementById("btn-tally-undo");
    var resetBtn = document.getElementById("btn-tally-reset");

    if (p1) p1.addEventListener("click", function () { applyDelta(1); });
    if (m1) m1.addEventListener("click", function () { applyDelta(-1); });
    if (p5) p5.addEventListener("click", function () { applyDelta(5); });
    if (ps) ps.addEventListener("click", function () { applyDelta(activeCounter().step || 1); });
    if (ms) ms.addEventListener("click", function () { applyDelta(-(activeCounter().step || 1)); });
    if (undoBtn) undoBtn.addEventListener("click", undoTally);
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        var c = activeCounter();
        c.history = c.history || [];
        c.history.push(c.value);
        c.value = 0;
        renderTally();
        showToast("Active counter reset to 0.");
      });
    }

    if (chkSound) chkSound.addEventListener("change", function () { store.soundOn = chkSound.checked; saveStore(); });
    if (chkKeys) chkKeys.addEventListener("change", function () { store.keysOn = chkKeys.checked; saveStore(); });

    document.addEventListener("keydown", function (e) {
      if (!store.keysOn) return;
      var tag = (e.target && e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.code === "Space" || e.key === "+" || e.key === "=" || e.key === "ArrowUp") {
        e.preventDefault();
        applyDelta(activeCounter().step || 1);
      } else if (e.key === "-" || e.key === "ArrowDown") {
        e.preventDefault();
        applyDelta(-(activeCounter().step || 1));
      } else if (e.key === "z" || e.key === "Z") {
        e.preventDefault();
        undoTally();
      }
    });

    function downloadFile(filename, content, mime) {
      var blob = new Blob([content], { type: mime });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    var csvBtn = document.getElementById("btn-tally-csv");
    var txtBtn = document.getElementById("btn-tally-txt");
    if (csvBtn) {
      csvBtn.addEventListener("click", function () {
        var lines = ["Counter,Count,Step,Goal"];
        for (var i = 0; i < store.counters.length; i++) {
          var x = store.counters[i];
          lines.push('"' + x.name.replace(/"/g, '""') + '",' + x.value + "," + x.step + "," + (x.goal || 0));
        }
        downloadFile("tally-counters.csv", lines.join("\n"), "text/csv;charset=utf-8");
        showToast("Exported tally-counters.csv");
      });
    }
    if (txtBtn) {
      txtBtn.addEventListener("click", function () {
        var lines = ["DOBCalculator Number Counter Report"];
        for (var i = 0; i < store.counters.length; i++) {
          var x = store.counters[i];
          lines.push(x.name + ": " + x.value + (x.goal ? (" / " + x.goal) : ""));
        }
        downloadFile("tally-counters.txt", lines.join("\n"), "text/plain;charset=utf-8");
        showToast("Exported tally-counters.txt");
      });
    }

    var stickyCopy = document.getElementById("sticky-copy-btn");
    if (stickyCopy) {
      stickyCopy.addEventListener("click", function () {
        var c = activeCounter();
        copyTextToClipboard(c.name + ": " + c.value, "Copied counter total.");
      });
    }

    renderTally();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initHeader();
    var shell = document.getElementById("tool-shell");
    if (!shell) return;

    var Engine = window.DOBCalcEngine;
    if (!Engine) {
      showToast("DOBCalculator engine failed to load.", true);
      return;
    }

    var mainEl = document.getElementById("main-content");
    var pageMode = (mainEl && mainEl.getAttribute("data-page-mode")) || "studio";

    if (pageMode === "difference") initDifference(Engine);
    else if (pageMode === "birthyear") initBirthYear(Engine);
    else if (pageMode === "ifborn") initIfBorn(Engine);
    else if (pageMode === "pet") initPet(Engine);
    else if (pageMode === "tally") initTally(Engine);
    else initDobStudio(Engine, pageMode);
  });
})();
