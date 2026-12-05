(function () {
  "use strict";

  const state = {
    applications: [],
    staff: [],
  };

  let writeOffDraft = [];
  let rangeExcluded = {};

  let calendarMonth = (function () {
    const now = new Date();
    const m = now.getMonth() + 1;
    return now.getFullYear() + "-" + (m < 10 ? "0" : "") + m;
  })();
  let calendarSelectedDay = null;

  const el = {
    banner: document.getElementById("banner"),
    views: document.querySelectorAll(".view"),
    navButtons: document.querySelectorAll("nav [data-view]"),
    recordForm: document.getElementById("record-form"),
    recordId: document.getElementById("record-id"),
    recordType: document.getElementById("record-type"),
    recordStaff: document.getElementById("record-staff"),
    recordStartDate: document.getElementById("record-start-date"),
    recordStartPicker: document.getElementById("record-start-picker"),
    recordStartTime: document.getElementById("record-start-time"),
    recordEndDate: document.getElementById("record-end-date"),
    recordEndPicker: document.getElementById("record-end-picker"),
    recordEndTime: document.getElementById("record-end-time"),
    recordReason: document.getElementById("record-reason"),
    recordHours: document.getElementById("record-hours"),
    recordHoursLabel: document.getElementById("record-hours-label"),
    recordStartDateLabel: document.getElementById("record-start-date-label"),
    recordEndDateLabel: document.getElementById("record-end-date-label"),
    recordMultiDay: document.getElementById("record-multi-day"),
    recordSkipWeekends: document.getElementById("record-skip-weekends"),
    rangeModeWrap: document.getElementById("range-mode-wrap"),
    rangeOptions: document.getElementById("range-options"),
    rangeDayHint: document.getElementById("range-day-hint"),
    rangeDayList: document.getElementById("range-day-list"),
    rangeSummary: document.getElementById("range-summary"),
    recordSave: document.getElementById("record-save"),
    recordNewRange: document.getElementById("record-new-range"),
    lunchWrap: document.getElementById("lunch-wrap"),
    recordLunchPreset: document.getElementById("record-lunch-preset"),
    recordLunchStart: document.getElementById("record-lunch-start"),
    recordLunchEnd: document.getElementById("record-lunch-end"),
    colleaguesHint: document.getElementById("colleagues-hint"),
    colleaguesBlock: document.getElementById("colleagues-block"),
    colleagueRows: document.getElementById("colleague-rows"),
    colleagueTemplate: document.getElementById("colleague-row-template"),
    addColleague: document.getElementById("add-colleague"),
    recordNew: document.getElementById("record-new"),
    recordCancel: document.getElementById("record-cancel"),
    recordFormTitle: document.getElementById("record-form-title"),
    recordList: document.getElementById("record-list"),
    recordFilters: document.getElementById("record-filters"),
    filterType: document.getElementById("filter-type"),
    filterStaff: document.getElementById("filter-staff"),
    filterMonth: document.getElementById("filter-month"),
    filterSort: document.getElementById("filter-sort"),
    filterClear: document.getElementById("filter-clear"),
    recordFilterCount: document.getElementById("record-filter-count"),
    staffForm: document.getElementById("staff-form"),
    staffNew: document.getElementById("staff-new"),
    staffFormTitle: document.getElementById("staff-form-title"),
    staffOriginalName: document.getElementById("staff-original-name"),
    staffName: document.getElementById("staff-name"),
    staffOpening: document.getElementById("staff-opening"),
    staffActive: document.getElementById("staff-active"),
    writeoffList: document.getElementById("writeoff-list"),
    writeoffMonth: document.getElementById("writeoff-month"),
    addWriteoff: document.getElementById("add-writeoff"),
    staffCancel: document.getElementById("staff-cancel"),
    staffList: document.getElementById("staff-list"),
    reportForm: document.getElementById("report-form"),
    reportStaff: document.getElementById("report-staff"),
    reportMonth: document.getElementById("report-month"),
    reportResult: document.getElementById("report-result"),
    exportData: document.getElementById("export-data"),
    importData: document.getElementById("import-data"),
    importDataBtn: document.getElementById("import-data-btn"),
    staffNameOptions: document.getElementById("staff-name-options"),
    toReasonOptions: document.getElementById("to-reason-options"),
    pageZoomOut: document.getElementById("page-zoom-out"),
    pageZoomIn: document.getElementById("page-zoom-in"),
    pageZoomReset: document.getElementById("page-zoom-reset"),
    page: document.getElementById("page"),
    calPrev: document.getElementById("cal-prev"),
    calNext: document.getElementById("cal-next"),
    calMonthLabel: document.getElementById("cal-month-label"),
    calGrid: document.getElementById("cal-grid"),
    calList: document.getElementById("cal-list"),
    calDetail: document.getElementById("cal-detail"),
  };

  function round2(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }

  function formatHours(n) {
    return round2(n).toFixed(2);
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function uid() {
    return "a-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function rangeMaxDays() {
    return typeof RANGE_MAX_DAYS === "number" && RANGE_MAX_DAYS > 0 ? RANGE_MAX_DAYS : 366;
  }

  function showBanner(message, kind) {
    el.banner.hidden = false;
    el.banner.className = kind === "err" ? "err" : "ok";
    el.banner.textContent = message;
  }

  function clearBanner() {
    el.banner.hidden = true;
    el.banner.textContent = "";
    el.banner.className = "";
  }

  function normalizeDate(s) {
    if (typeof s !== "string") return s;
    const match = s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!match) return s.trim();
    return pad2(Number(match[1])) + "/" + pad2(Number(match[2])) + "/" + match[3];
  }

  function isValidDate(s) {
    s = normalizeDate(s);
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return false;
    const d = Number(s.slice(0, 2));
    const m = Number(s.slice(3, 5));
    const y = Number(s.slice(6, 10));
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }

  function normalizeTime(s) {
    if (typeof s !== "string") return s;
    s = s.trim();
    if (/^\d{2}:\d{2}:\d{2}$/.test(s)) return s.slice(0, 5);
    const match = s.match(/^(\d{1,2}):(\d{2})$/);
    if (match) return pad2(Number(match[1])) + ":" + pad2(Number(match[2]));
    const digits = s.replace(/\D/g, "");
    if (digits.length === 4) return digits.slice(0, 2) + ":" + digits.slice(2);
    if (digits.length === 3) return pad2(Number(digits.slice(0, 1))) + ":" + digits.slice(1);
    return s;
  }

  function timeDigits(s) {
    return String(s || "").replace(/\D/g, "").slice(0, 4);
  }

  function formatTimeTyping(digits) {
    if (digits.length <= 2) return digits;
    return digits.slice(0, 2) + ":" + digits.slice(2);
  }

  function bindTimeInput(input) {
    if (!input || input.dataset.timeBound === "1") return;
    input.dataset.timeBound = "1";
    input.setAttribute("placeholder", "09:30");
    input.setAttribute("inputmode", "numeric");
    input.setAttribute("autocomplete", "off");
    input.setAttribute("maxlength", "5");
    let err = input.nextElementSibling;
    if (!err || !err.classList || !err.classList.contains("field-error")) {
      err = document.createElement("span");
      err.className = "field-error";
      err.hidden = true;
      input.insertAdjacentElement("afterend", err);
    }
    function setTimeError(show) {
      if (show) {
        err.textContent = "用 24 小時，例如 09:30";
        err.hidden = false;
      } else {
        err.textContent = "";
        err.hidden = true;
      }
    }
    input.addEventListener("input", function () {
      const digits = timeDigits(input.value);
      const next = formatTimeTyping(digits);
      const caretDigits = timeDigits(input.value.slice(0, input.selectionStart || 0)).length;
      if (input.value !== next) {
        input.value = next;
        let pos = caretDigits;
        if (pos > 2) pos += 1;
        input.setSelectionRange(pos, pos);
      }
      if (!digits) {
        setTimeError(false);
        return;
      }
      if (digits.length < 3) {
        setTimeError(false);
        return;
      }
      setTimeError(!isValidTime(normalizeTime(input.value)));
    });
    input.addEventListener("blur", function () {
      const n = normalizeTime(input.value);
      if (isValidTime(n)) {
        input.value = n;
        setTimeError(false);
      } else if (input.value.trim()) {
        setTimeError(true);
      }
    });
  }

  function isValidTime(s) {
    s = normalizeTime(s);
    if (!/^\d{2}:\d{2}$/.test(s)) return false;
    const h = Number(s.slice(0, 2));
    const min = Number(s.slice(3, 5));
    return h >= 0 && h <= 23 && min >= 0 && min <= 59;
  }

  function isValidMonth(s) {
    if (!/^\d{4}-\d{2}$/.test(s)) return false;
    const m = Number(s.slice(5, 7));
    return m >= 1 && m <= 12;
  }

  function parseDateTime(date, time) {
    date = normalizeDate(date);
    time = normalizeTime(time);
    const d = Number(date.slice(0, 2));
    const m = Number(date.slice(3, 5));
    const y = Number(date.slice(6, 10));
    const h = Number(time.slice(0, 2));
    const min = Number(time.slice(3, 5));
    return new Date(y, m - 1, d, h, min, 0, 0);
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatDate(dt) {
    return pad2(dt.getDate()) + "/" + pad2(dt.getMonth() + 1) + "/" + dt.getFullYear();
  }

  function formatTime(dt) {
    return pad2(dt.getHours()) + ":" + pad2(dt.getMinutes());
  }

  function monthStart(yyyyMm) {
    const y = Number(yyyyMm.slice(0, 4));
    const m = Number(yyyyMm.slice(5, 7));
    return new Date(y, m - 1, 1, 0, 0, 0, 0);
  }

  function nextMonthStart(yyyyMm) {
    const y = Number(yyyyMm.slice(0, 4));
    const m = Number(yyyyMm.slice(5, 7));
    return new Date(y, m, 1, 0, 0, 0, 0);
  }

  function toMonthKey(dt) {
    return dt.getFullYear() + "-" + pad2(dt.getMonth() + 1);
  }

  function hoursBetween(start, end) {
    return round2((end.getTime() - start.getTime()) / 3600000);
  }

  function lunchKey(start, end) {
    return normalizeTime(start) + "-" + normalizeTime(end);
  }

  function lunchPresetValue(slot) {
    if (!slot) return "";
    for (let i = 0; i < LUNCH_PRESETS.length; i += 1) {
      if (lunchKey(LUNCH_PRESETS[i].start, LUNCH_PRESETS[i].end) === lunchKey(slot.start, slot.end)) {
        return lunchKey(LUNCH_PRESETS[i].start, LUNCH_PRESETS[i].end);
      }
    }
    return "custom";
  }

  function fillLunchPresetSelect(select) {
    const current = select.value;
    let html = "<option value=\"\">None</option>";
    LUNCH_PRESETS.forEach(function (p) {
      const value = lunchKey(p.start, p.end);
      html +=
        "<option value=\"" +
        escapeHtml(value) +
        "\">" +
        escapeHtml(p.start + "–" + p.end) +
        "</option>";
    });
    html += "<option value=\"custom\">Custom</option>";
    select.innerHTML = html;
    if (current) select.value = current;
  }

  function parseLunchSlot(raw) {
    if (!raw || typeof raw !== "object") return null;
    const start = normalizeTime(raw.start);
    const end = normalizeTime(raw.end);
    if (!isValidTime(start) || !isValidTime(end)) return null;
    const s = parseDateTime("01/01/2000", start);
    const e = parseDateTime("01/01/2000", end);
    if (e <= s) return null;
    return { start: start, end: end };
  }

  function lunchSelectionError(select, startInput, endInput, label) {
    if (!select || !select.value) return null;
    if (select.value === "custom" && (!startInput.value || !endInput.value)) {
      return label + ": enter custom lunch start and end.";
    }
    if (!lunchFromControls(select, startInput, endInput)) {
      return label + ": lunch end must be after start.";
    }
    return null;
  }

  function lunchFromControls(select, startInput, endInput) {
    const value = select.value;
    if (!value) return null;
    if (value === "custom") {
      return parseLunchSlot({
        start: startInput.value,
        end: endInput.value,
      });
    }
    const parts = value.split("-");
    if (parts.length !== 2) return null;
    return parseLunchSlot({ start: parts[0], end: parts[1] });
  }

  function setLunchControls(select, startInput, endInput, wrapCustom, slot) {
    fillLunchPresetSelect(select);
    const value = lunchPresetValue(slot);
    select.value = value;
    if (value === "custom" && slot) {
      startInput.value = slot.start;
      endInput.value = slot.end;
    } else if (value && value !== "custom") {
      const parts = value.split("-");
      startInput.value = parts[0];
      endInput.value = parts[1];
    } else {
      startInput.value = "";
      endInput.value = "";
    }
    const showCustom = value === "custom";
    if (wrapCustom && wrapCustom.length) {
      wrapCustom.forEach(function (node) {
        node.hidden = !showCustom;
      });
    } else if (startInput && startInput.closest) {
      const row = startInput.closest(".lunch-fields");
      if (row) {
        row.querySelectorAll(".lunch-custom").forEach(function (node) {
          node.hidden = !showCustom;
        });
      }
    }
  }

  function lunchOverlapHours(start, end, lunch) {
    const slot = parseLunchSlot(lunch);
    if (!slot) return 0;
    const lsH = Number(slot.start.slice(0, 2));
    const lsM = Number(slot.start.slice(3, 5));
    const leH = Number(slot.end.slice(0, 2));
    const leM = Number(slot.end.slice(3, 5));
    let total = 0;
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    while (day <= last) {
      const ls = new Date(day.getFullYear(), day.getMonth(), day.getDate(), lsH, lsM, 0, 0);
      const le = new Date(day.getFullYear(), day.getMonth(), day.getDate(), leH, leM, 0, 0);
      if (le > ls) {
        const from = start > ls ? start : ls;
        const to = end < le ? end : le;
        if (to > from) total = round2(total + hoursBetween(from, to));
      }
      day.setDate(day.getDate() + 1);
    }
    return total;
  }

  function netHours(start, end, lunch) {
    let hours = hoursBetween(start, end);
    const slot = parseLunchSlot(lunch);
    if (slot) {
      hours = round2(hours - lunchOverlapHours(start, end, slot));
      if (hours < 0) hours = 0;
    }
    return hours;
  }

  function intervalHours(date1, time1, date2, time2, lunch) {
    if (!isValidDate(date1) || !isValidTime(time1) || !isValidDate(date2) || !isValidTime(time2)) {
      return null;
    }
    const start = parseDateTime(date1, time1);
    const end = parseDateTime(date2, time2);
    if (end <= start) return null;
    return netHours(start, end, lunch);
  }

  function clipIntervalToRange(date1, time1, date2, time2, fromBound, toBound, lunch) {
    const start = parseDateTime(date1, time1);
    const end = parseDateTime(date2, time2);
    const from = start > fromBound ? start : fromBound;
    const to = end < toBound ? end : toBound;
    if (to <= from) return null;
    const hours = netHours(from, to, lunch);
    if (hours === 0) return null;
    return {
      start: from,
      end: to,
      hours: hours,
    };
  }

  function clipIntervalToMonth(date1, time1, date2, time2, yyyyMm, lunch) {
    return clipIntervalToRange(
      date1,
      time1,
      date2,
      time2,
      monthStart(yyyyMm),
      nextMonthStart(yyyyMm),
      lunch
    );
  }

  function findStaff(name) {
    const key = name.trim();
    return state.staff.find(function (s) {
      return s.name === key;
    });
  }

  function ensureStaff(name) {
    const key = name.trim();
    let person = findStaff(key);
    if (person) return person;
    person = {
      name: key,
      openingBalance: 0,
      writeOffMonths: [],
      active: true,
    };
    state.staff.push(person);
    sortStaff();
    return person;
  }

  function sortStaff() {
    state.staff.sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
  }

  function nameAllowed(name, previousName, isNewRecord) {
    const key = name.trim();
    const person = findStaff(key);
    if (!person || person.active) return true;
    if (isNewRecord) return false;
    return previousName != null && previousName.trim() === key;
  }

  function applicationNames(app) {
    const names = [app.staffName];
    (app.colleagues || []).forEach(function (c) {
      names.push(c.staffName);
    });
    return names;
  }

  function collectColleagueRows() {
    const rows = [];
    el.colleagueRows.querySelectorAll(".colleague-row").forEach(function (row) {
      rows.push({
        staffName: row.querySelector(".col-name").value.trim(),
        startDate: normalizeDate(row.querySelector(".col-start-date").value),
        startTime: normalizeTime(row.querySelector(".col-start-time").value),
        endDate: normalizeDate(row.querySelector(".col-end-date").value),
        endTime: normalizeTime(row.querySelector(".col-end-time").value),
        lunch: lunchFromControls(
          row.querySelector(".col-lunch-preset"),
          row.querySelector(".col-lunch-start"),
          row.querySelector(".col-lunch-end")
        ),
      });
    });
    return rows;
  }

  function validateInterval(label, date1, time1, date2, time2) {
    if (!date1 || !time1 || !date2 || !time2) {
      return label + ": start and end date/time are required.";
    }
    if (!isValidDate(date1) || !isValidTime(time1) || !isValidDate(date2) || !isValidTime(time2)) {
      return label + ": date or time is not valid.";
    }
    if (parseDateTime(date1, time1) >= parseDateTime(date2, time2)) {
      return label + ": end must be after start.";
    }
    return null;
  }

  function validateApplicationInput(input, isNew, previous) {
    if (input.type !== "OT" && input.type !== "TO") {
      return "Type must be OT or TO.";
    }
    if (!input.staffName) {
      return "Staff name is required.";
    }
    if (!input.reason) {
      return "Reason is required.";
    }
    const mainErr = validateInterval(
      "Main person",
      input.startDate,
      input.startTime,
      input.endDate,
      input.endTime
    );
    if (mainErr) return mainErr;

    const previousMain = previous ? previous.staffName : "";
    if (!nameAllowed(input.staffName, previousMain, isNew)) {
      return "That staff member is deactivated and cannot be used here.";
    }

    const seen = {};
    seen[input.staffName] = true;
    for (let i = 0; i < input.colleagues.length; i += 1) {
      const col = input.colleagues[i];
      const label = "Colleague " + (i + 1);
      if (!col.staffName) {
        return label + ": name is required.";
      }
      if (seen[col.staffName]) {
        return "The main person cannot also be a colleague, and colleague names must be unique.";
      }
      seen[col.staffName] = true;
      const colErr = validateInterval(label, col.startDate, col.startTime, col.endDate, col.endTime);
      if (colErr) return colErr;
      const prevCol = previous
        ? (previous.colleagues || []).find(function (c) {
            return c.staffName === col.staffName;
          })
        : null;
      const prevName = prevCol ? prevCol.staffName : "";
      if (!nameAllowed(col.staffName, prevName, isNew)) {
        return "That staff member is deactivated and cannot be used here.";
      }
    }
    return findOtToOverlapError(input, previous ? previous.id : null);
  }

  function validateStaffInput(input, originalName) {
    if (!input.name) {
      return "Staff name is required.";
    }
    if (!Number.isFinite(input.openingBalance)) {
      return "Opening balance must be a number.";
    }
    const clash = state.staff.find(function (s) {
      return s.name === input.name && s.name !== originalName;
    });
    if (clash) {
      return "Staff names must be unique.";
    }
    const months = input.writeOffMonths;
    const uniq = {};
    for (let i = 0; i < months.length; i += 1) {
      if (!isValidMonth(months[i])) {
        return "Write-off months must be YYYY-MM.";
      }
      if (uniq[months[i]]) {
        return "Write-off months cannot be duplicated.";
      }
      uniq[months[i]] = true;
    }
    return null;
  }

  function renameStaff(oldName, newName) {
    if (oldName === newName) return;
    state.applications.forEach(function (app) {
      if (app.staffName === oldName) app.staffName = newName;
      (app.colleagues || []).forEach(function (c) {
        if (c.staffName === oldName) c.staffName = newName;
      });
    });
  }

  function rangesOverlap(aStart, aEnd, bStart, bEnd) {
    return aStart < bEnd && bStart < aEnd;
  }

  function isOtToPair(typeA, typeB) {
    return (typeA === "OT" && typeB === "TO") || (typeA === "TO" && typeB === "OT");
  }

  function slotLabel(slot) {
    return (
      slot.type +
      " " +
      formatDate(slot.start) +
      " " +
      formatTime(slot.start) +
      " – " +
      formatDate(slot.end) +
      " " +
      formatTime(slot.end)
    );
  }

  function forEachPersonSlot(app, fn) {
    fn(app.staffName, {
      type: app.type,
      start: parseDateTime(app.startDate, app.startTime),
      end: parseDateTime(app.endDate, app.endTime),
      reason: app.reason,
    });
    (app.colleagues || []).forEach(function (c) {
      fn(c.staffName, {
        type: app.type,
        start: parseDateTime(c.startDate, c.startTime),
        end: parseDateTime(c.endDate, c.endTime),
        reason: app.reason,
      });
    });
  }

  function collectSlotsByPerson(applications, skipId) {
    const byPerson = {};
    applications.forEach(function (app) {
      if (skipId && app.id === skipId) return;
      forEachPersonSlot(app, function (name, slot) {
        if (!byPerson[name]) byPerson[name] = [];
        byPerson[name].push(slot);
      });
    });
    return byPerson;
  }

  function overlapMessage(name, a, b) {
    return (
      name +
      " has overlapping OT and TO (" +
      slotLabel(a) +
      " and " +
      slotLabel(b) +
      ")."
    );
  }

  function findOverlapInSlotMap(byPerson) {
    const names = Object.keys(byPerson);
    for (let n = 0; n < names.length; n += 1) {
      const slots = byPerson[names[n]];
      for (let i = 0; i < slots.length; i += 1) {
        for (let j = i + 1; j < slots.length; j += 1) {
          if (
            isOtToPair(slots[i].type, slots[j].type) &&
            rangesOverlap(slots[i].start, slots[i].end, slots[j].start, slots[j].end)
          ) {
            return overlapMessage(names[n], slots[i], slots[j]);
          }
        }
      }
    }
    return null;
  }

  function findBatchOverlapError(records) {
    const byPerson = collectSlotsByPerson(state.applications, null);
    records.forEach(function (record) {
      forEachPersonSlot(record, function (name, slot) {
        if (!byPerson[name]) byPerson[name] = [];
        byPerson[name].push(slot);
      });
    });
    return findOverlapInSlotMap(byPerson);
  }

  function findOtToOverlapError(record, skipId) {
    const byPerson = collectSlotsByPerson(state.applications, skipId);
    forEachPersonSlot(record, function (name, slot) {
      if (!byPerson[name]) byPerson[name] = [];
      byPerson[name].push(slot);
    });
    return findOverlapInSlotMap(byPerson);
  }

  function findOtToOverlapInList(applications) {
    return findOverlapInSlotMap(collectSlotsByPerson(applications, null));
  }

  function personIntervals(app, personName) {
    const out = [];
    const toLunch = app.type === "TO";
    if (app.staffName === personName) {
      out.push({
        type: app.type,
        startDate: app.startDate,
        startTime: app.startTime,
        endDate: app.endDate,
        endTime: app.endTime,
        reason: app.reason,
        applicationId: app.id,
        lunch: toLunch ? app.lunch : null,
      });
    }
    (app.colleagues || []).forEach(function (c) {
      if (c.staffName === personName) {
        out.push({
          type: app.type,
          startDate: c.startDate,
          startTime: c.startTime,
          endDate: c.endDate,
          endTime: c.endTime,
          reason: app.reason,
          applicationId: app.id,
          lunch: toLunch ? c.lunch : null,
        });
      }
    });
    return out;
  }

  function personMonthHours(personName, yyyyMm) {
    let ot = 0;
    let to = 0;
    const lines = [];
    state.applications.forEach(function (app) {
      personIntervals(app, personName).forEach(function (iv) {
        const clip = clipIntervalToMonth(
          iv.startDate,
          iv.startTime,
          iv.endDate,
          iv.endTime,
          yyyyMm,
          iv.lunch
        );
        if (!clip || clip.hours === 0) return;
        if (iv.type === "OT") ot = round2(ot + clip.hours);
        else to = round2(to + clip.hours);
        lines.push({
          type: iv.type,
          start: clip.start,
          end: clip.end,
          hours: clip.hours,
          reason: iv.reason,
          applicationId: iv.applicationId,
        });
      });
    });
    lines.sort(function (a, b) {
      return a.start.getTime() - b.start.getTime();
    });
    return { ot: ot, to: to, lines: lines };
  }

  function dayStartOf(dt) {
    return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), 0, 0, 0, 0);
  }

  function nextDayStartOf(dt) {
    return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + 1, 0, 0, 0, 0);
  }

  function toDayKey(dt) {
    return dt.getFullYear() + "-" + pad2(dt.getMonth() + 1) + "-" + pad2(dt.getDate());
  }

  function shiftMonth(yyyyMm, delta) {
    const y = Number(yyyyMm.slice(0, 4));
    const m = Number(yyyyMm.slice(5, 7));
    return toMonthKey(new Date(y, m - 1 + delta, 1));
  }

  function formatMonthLabel(yyyyMm) {
    const dt = monthStart(yyyyMm);
    return dt.toLocaleString("en-GB", { month: "long", year: "numeric" });
  }

  function formatHoursShort(n) {
    return formatHours(n).replace(/\.?0+$/, "") + "h";
  }

  function daySegmentsForMonth(yyyyMm) {
    const monthFrom = monthStart(yyyyMm);
    const monthTo = nextMonthStart(yyyyMm);
    const byDay = {};
    state.applications.forEach(function (app) {
      applicationNames(app).forEach(function (personName) {
        personIntervals(app, personName).forEach(function (iv) {
          const start = parseDateTime(iv.startDate, iv.startTime);
          const end = parseDateTime(iv.endDate, iv.endTime);
          let cursor = dayStartOf(start);
          if (cursor < monthFrom) cursor = new Date(monthFrom.getTime());
          while (cursor < monthTo && cursor < end) {
            const boundEnd = nextDayStartOf(cursor);
            const clip = clipIntervalToRange(
              iv.startDate,
              iv.startTime,
              iv.endDate,
              iv.endTime,
              cursor,
              boundEnd,
              iv.lunch
            );
            if (clip && clip.hours > 0) {
              const key = toDayKey(cursor);
              if (!byDay[key]) byDay[key] = [];
              byDay[key].push({
                person: personName,
                type: iv.type,
                start: clip.start,
                end: clip.end,
                hours: clip.hours,
                reason: iv.reason,
                applicationId: iv.applicationId,
              });
            }
            cursor = boundEnd;
          }
        });
      });
    });
    Object.keys(byDay).forEach(function (key) {
      byDay[key].sort(function (a, b) {
        const t = a.start.getTime() - b.start.getTime();
        if (t !== 0) return t;
        return a.person.localeCompare(b.person);
      });
    });
    return byDay;
  }

  function monthsTouched(personName, writeOffMonths) {
    const set = {};
    (writeOffMonths || []).forEach(function (m) {
      set[m] = true;
    });
    state.applications.forEach(function (app) {
      personIntervals(app, personName).forEach(function (iv) {
        const start = parseDateTime(iv.startDate, iv.startTime);
        const end = parseDateTime(iv.endDate, iv.endTime);
        let cursor = new Date(start.getFullYear(), start.getMonth(), 1);
        const last = new Date(end.getFullYear(), end.getMonth(), 1);
        while (cursor <= last) {
          set[toMonthKey(cursor)] = true;
          cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
        }
      });
    });
    return Object.keys(set).sort();
  }

  function openingForMonth(person, yyyyMm) {
    let bal = round2(person.openingBalance);
    const months = monthsTouched(person.name, person.writeOffMonths);
    for (let i = 0; i < months.length; i += 1) {
      const m = months[i];
      if (m >= yyyyMm) break;
      const slice = personMonthHours(person.name, m);
      bal = round2(bal + slice.ot - slice.to);
      if (person.writeOffMonths.indexOf(m) !== -1) bal = 0;
    }
    return bal;
  }

  function personHoursInRange(personName, fromBound, toBound) {
    let ot = 0;
    let to = 0;
    state.applications.forEach(function (app) {
      personIntervals(app, personName).forEach(function (iv) {
        const clip = clipIntervalToRange(
          iv.startDate,
          iv.startTime,
          iv.endDate,
          iv.endTime,
          fromBound,
          toBound,
          iv.lunch
        );
        if (!clip || clip.hours === 0) return;
        if (iv.type === "OT") ot = round2(ot + clip.hours);
        else to = round2(to + clip.hours);
      });
    });
    return { ot: ot, to: to };
  }

  /** Balance as at end of today (inclusive through 23:59:59.999). No current-month write-off. */
  function balanceAsAtToday(person) {
    const now = new Date();
    const yyyyMm = toMonthKey(now);
    const opening = openingForMonth(person, yyyyMm);
    const fromBound = monthStart(yyyyMm);
    // Exclusive upper bound = start of tomorrow (= after end of today 23:59:59.999)
    const toBound = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    const slice = personHoursInRange(person.name, fromBound, toBound);
    return round2(opening + slice.ot - slice.to);
  }

  /** Balance as at end of current month (includes future days already entered). Write-off → 0. */
  function balanceAsAtMonthEnd(person) {
    const now = new Date();
    const yyyyMm = toMonthKey(now);
    if (person.writeOffMonths.indexOf(yyyyMm) !== -1) return 0;
    const opening = openingForMonth(person, yyyyMm);
    const slice = personMonthHours(person.name, yyyyMm);
    return round2(opening + slice.ot - slice.to);
  }

  function buildReport(personName, yyyyMm) {
    const person = findStaff(personName);
    if (!person || !person.active) return null;
    const opening = openingForMonth(person, yyyyMm);
    const slice = personMonthHours(personName, yyyyMm);
    let running = opening;
    const lines = slice.lines.map(function (line) {
      running = round2(line.type === "OT" ? running + line.hours : running - line.hours);
      return {
        type: line.type,
        start: line.start,
        end: line.end,
        hours: line.hours,
        reason: line.reason,
        applicationId: line.applicationId,
        subBalance: running,
      };
    });
    let closing = round2(opening + slice.ot - slice.to);
    const writeOff = person.writeOffMonths.indexOf(yyyyMm) !== -1;
    const beforeWriteOff = closing;
    if (writeOff) closing = 0;
    return {
      person: person,
      month: yyyyMm,
      opening: opening,
      lines: lines,
      ot: slice.ot,
      to: slice.to,
      writeOff: writeOff,
      writeOffAmount: writeOff ? beforeWriteOff : 0,
      closing: closing,
    };
  }

  function buildAllStaffReport(yyyyMm) {
    const rows = state.staff
      .filter(function (s) {
        return s.active;
      })
      .map(function (person) {
        return buildReport(person.name, yyyyMm);
      })
      .filter(Boolean);
    let ot = 0;
    let to = 0;
    rows.forEach(function (r) {
      ot = round2(ot + r.ot);
      to = round2(to + r.to);
    });
    return { month: yyyyMm, rows: rows, ot: ot, to: to };
  }

  function allStaffReportCsv(report) {
    const lines = [
      ["Staff", "Type", "Start", "End", "Reason", "Hours", "Sub-balance"].map(csvEscape).join(","),
    ];
    report.rows.forEach(function (r, index) {
      if (index > 0) lines.push("");
      const name = r.person.name;
      lines.push(
        [name, "Opening", "", "", "", "", formatHours(r.opening)].map(csvEscape).join(",")
      );
      r.lines.forEach(function (line) {
        const sign = line.type === "OT" ? "+" : "-";
        lines.push(
          [
            name,
            line.type,
            formatDate(line.start) + " " + formatTime(line.start),
            formatDate(line.end) + " " + formatTime(line.end),
            line.reason,
            sign + formatHours(line.hours),
            formatHours(line.subBalance),
          ]
            .map(csvEscape)
            .join(",")
        );
      });
      if (r.writeOff) {
        lines.push(
          [name, "Write-off", "", "", "balance cleared", "", formatHours(r.closing)].map(csvEscape).join(",")
        );
      }
      lines.push(
        [name, "Closing", "", "", "", "", formatHours(r.closing)].map(csvEscape).join(",")
      );
    });
    return lines.join("\n") + "\n";
  }

  function isApplicationShape(app, ids) {
    if (!app || typeof app !== "object") return "Each application must be an object.";
    if (typeof app.id !== "string" || !app.id.trim()) return "Each application needs an id.";
    if (ids[app.id]) return "Application ids must be unique.";
    ids[app.id] = true;
    if (app.type !== "OT" && app.type !== "TO") return "Application type must be OT or TO.";
    if (typeof app.staffName !== "string" || !app.staffName.trim()) {
      return "Application staff name is required.";
    }
    if (typeof app.reason !== "string" || !app.reason.trim()) {
      return "Application reason is required.";
    }
    const mainErr = validateInterval(
      "Application " + app.id,
      app.startDate,
      app.startTime,
      app.endDate,
      app.endTime
    );
    if (mainErr) return mainErr;
    let colleagues = app.colleagues;
    if (colleagues == null) colleagues = [];
    if (!Array.isArray(colleagues)) return "colleagues must be an array.";
    const seen = {};
    seen[app.staffName.trim()] = true;
    for (let i = 0; i < colleagues.length; i += 1) {
      const c = colleagues[i];
      if (!c || typeof c !== "object") return "Each colleague must be an object.";
      if (typeof c.staffName !== "string" || !c.staffName.trim()) {
        return "Colleague name is required.";
      }
      if (seen[c.staffName.trim()]) {
        return "Colleague names must be unique and cannot repeat the main person.";
      }
      seen[c.staffName.trim()] = true;
      const colErr = validateInterval(
        "Application " + app.id + " colleague",
        c.startDate,
        c.startTime,
        c.endDate,
        c.endTime
      );
      if (colErr) return colErr;
    }
    return null;
  }

  function parseRecordsPayload(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { error: "Records file must be an object." };
    }
    if (!Array.isArray(data.applications)) {
      return { error: "Records file must have an applications array." };
    }
    const ids = {};
    const applications = [];
    for (let i = 0; i < data.applications.length; i += 1) {
      const raw = data.applications[i];
      const err = isApplicationShape(raw, ids);
      if (err) return { error: err };
      applications.push({
        id: raw.id.trim(),
        type: raw.type,
        startDate: normalizeDate(raw.startDate),
        startTime: normalizeTime(raw.startTime),
        endDate: normalizeDate(raw.endDate),
        endTime: normalizeTime(raw.endTime),
        staffName: raw.staffName.trim(),
        reason: raw.reason.trim(),
        lunch: raw.type === "TO" ? parseLunchSlot(raw.lunch) : null,
        colleagues: (raw.colleagues || []).map(function (c) {
          return {
            staffName: c.staffName.trim(),
            startDate: normalizeDate(c.startDate),
            startTime: normalizeTime(c.startTime),
            endDate: normalizeDate(c.endDate),
            endTime: normalizeTime(c.endTime),
            lunch: raw.type === "TO" ? parseLunchSlot(c.lunch) : null,
          };
        }),
      });
    }
    const overlap = findOtToOverlapInList(applications);
    if (overlap) return { error: overlap };
    return { applications: applications };
  }

  function parseStaffPayload(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { error: "Staff file must be an object." };
    }
    if (!Array.isArray(data.staff)) {
      return { error: "Staff file must have a staff array." };
    }
    const names = {};
    const staff = [];
    for (let i = 0; i < data.staff.length; i += 1) {
      const raw = data.staff[i];
      if (!raw || typeof raw !== "object") return { error: "Each staff entry must be an object." };
      if (typeof raw.name !== "string" || !raw.name.trim()) {
        return { error: "Each staff entry needs a name." };
      }
      const name = raw.name.trim();
      if (names[name]) return { error: "Staff names must be unique." };
      names[name] = true;
      if (typeof raw.openingBalance !== "number" || !Number.isFinite(raw.openingBalance)) {
        return { error: "Opening balance must be a number." };
      }
      if (typeof raw.active !== "boolean") return { error: "active must be true or false." };
      if (!Array.isArray(raw.writeOffMonths)) {
        return { error: "writeOffMonths must be an array." };
      }
      const months = [];
      const uniq = {};
      for (let j = 0; j < raw.writeOffMonths.length; j += 1) {
        const m = raw.writeOffMonths[j];
        if (typeof m !== "string" || !isValidMonth(m)) {
          return { error: "Write-off months must be YYYY-MM." };
        }
        if (uniq[m]) return { error: "Write-off months cannot be duplicated." };
        uniq[m] = true;
        months.push(m);
      }
      months.sort();
      staff.push({
        name: name,
        openingBalance: round2(raw.openingBalance),
        writeOffMonths: months,
        active: raw.active,
      });
    }
    staff.sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
    return { staff: staff };
  }

  function parseDataPayload(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { error: "Data file must be an object." };
    }
    const records = parseRecordsPayload(data);
    if (records.error) return records;
    const staff = parseStaffPayload(data);
    if (staff.error) return staff;
    return { applications: records.applications, staff: staff.staff };
  }

  function downloadJson(filename, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function downloadText(filename, text, mime) {
    const blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function csvEscape(value) {
    const s = value == null ? "" : String(value);
    if (/[",\n\r]/.test(s)) return "\"" + s.replace(/"/g, "\"\"") + "\"";
    return s;
  }

  const REPORT_ALL_STAFF = "__all__";
  let lastAllStaffReport = null;

  function readJsonFile(file, callback) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        callback(JSON.parse(String(reader.result)));
      } catch (err) {
        showBanner("Import failed: file is not valid JSON.", "err");
      }
    };
    reader.onerror = function () {
      showBanner("Import failed: could not read the file.", "err");
    };
    reader.readAsText(file);
  }

  function showView(name) {
    el.views.forEach(function (view) {
      view.hidden = view.dataset.view !== name;
    });
    el.navButtons.forEach(function (btn) {
      if (btn.dataset.view === name) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
  }

  function isToType() {
    return el.recordType.value === "TO";
  }

  function isMultiDayMode() {
    return !el.recordId.value && el.recordMultiDay.checked;
  }

  function mainLunchFromForm() {
    return isToType()
      ? lunchFromControls(el.recordLunchPreset, el.recordLunchStart, el.recordLunchEnd)
      : null;
  }

  function mainHourSpan() {
    const lunch = mainLunchFromForm();
    if (isMultiDayMode()) {
      const day = el.recordStartDate.value;
      return {
        startDate: day,
        startTime: el.recordStartTime.value,
        endDate: day,
        endTime: el.recordEndTime.value,
        lunch: lunch,
      };
    }
    return {
      startDate: el.recordStartDate.value,
      startTime: el.recordStartTime.value,
      endDate: el.recordEndDate.value,
      endTime: el.recordEndTime.value,
      lunch: lunch,
    };
  }

  function repeatHoursTotal(hours, count) {
    let total = 0;
    for (let i = 0; i < count; i += 1) total = round2(total + hours);
    return total;
  }

  function formatDayLabel(dt) {
    const weekday = dt.toLocaleString("en-GB", { weekday: "short" });
    return weekday + " " + formatDate(dt);
  }

  function readRangePlan() {
    const startRaw = el.recordStartDate.value.trim();
    const endRaw = el.recordEndDate.value.trim();
    if (!startRaw || !endRaw) return { status: "incomplete" };
    const start = normalizeDate(startRaw);
    const end = normalizeDate(endRaw);
    if (!isValidDate(start) || !isValidDate(end)) {
      return {
        status: "invalid",
        partial: !/^\d{2}\/\d{2}\/\d{4}$/.test(start) || !/^\d{2}\/\d{2}\/\d{4}$/.test(end),
      };
    }
    const startDt = parseDateTime(start, "00:00");
    const endDt = parseDateTime(end, "00:00");
    if (endDt < startDt) return { status: "order" };
    const skip = el.recordSkipWeekends.checked;
    const maxDays = rangeMaxDays();
    const days = [];
    for (
      let cursor = new Date(startDt.getFullYear(), startDt.getMonth(), startDt.getDate());
      cursor <= endDt;
      cursor.setDate(cursor.getDate() + 1)
    ) {
      if (days.length >= maxDays) return { status: "long" };
      const dt = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
      const iso = toDayKey(dt);
      const weekend = dt.getDay() === 0 || dt.getDay() === 6;
      const skippedWeekend = skip && weekend;
      const excluded = !skippedWeekend && !!rangeExcluded[iso];
      days.push({
        dt: dt,
        iso: iso,
        dmy: formatDate(dt),
        label: formatDayLabel(dt),
        weekend: weekend,
        skippedWeekend: skippedWeekend,
        excluded: excluded,
        included: !skippedWeekend && !excluded,
      });
    }
    return {
      status: "ok",
      days: days,
      included: days.filter(function (day) { return day.included; }),
      skipped: days.filter(function (day) { return day.skippedWeekend; }),
      excluded: days.filter(function (day) { return day.excluded; }),
    };
  }

  function rangeProblem(plan) {
    if (!plan || plan.status === "incomplete") return "Enter a from date and a to date.";
    if (plan.status === "invalid") return "Enter valid from and to dates (DD/MM/YYYY).";
    if (plan.status === "order") return "The to date must be on or after the from date.";
    if (plan.status === "long") {
      return "This range is longer than " + rangeMaxDays() + " days. Shorten it and try again.";
    }
    if (!plan.included.length) {
      if (plan.skipped.length && plan.excluded.length) {
        return "No days left to save. Saturday and Sunday are skipped, and every other day in the range is excluded.";
      }
      if (plan.skipped.length) {
        return "No days left to save. Saturday and Sunday in this range are skipped.";
      }
      return "No days left to save. Every day in this range is excluded.";
    }
    return "";
  }

  function joinDayLabels(days) {
    if (days.length <= 6) {
      return days.map(function (day) { return day.label; }).join(", ");
    }
    return String(days.length) + " days";
  }

  function rangeSuccessText(plan, saved) {
    const n = plan.included.length;
    let text =
      (saved ? "Saved " : "Will save ") +
      n +
      " separate " +
      (n === 1 ? "application" : "applications") +
      ", one per day.";
    if (plan.skipped.length) {
      text += " Weekends skipped: " + joinDayLabels(plan.skipped) + ".";
    }
    if (plan.excluded.length) {
      text += " Excluded: " + joinDayLabels(plan.excluded) + ".";
    }
    if (!saved) {
      const span = mainHourSpan();
      const hours = intervalHours(span.startDate, span.startTime, span.endDate, span.endTime, span.lunch);
      if (hours != null) {
        text +=
          " Main person: " +
          formatHours(hours) +
          " hours each day (" +
          formatHours(repeatHoursTotal(hours, n)) +
          " hours in total).";
      }
    }
    return text;
  }

  function rangeDayRow(day) {
    if (day.skippedWeekend) {
      return (
        "<div class=\"range-day-skipped\"><span>" +
        escapeHtml(day.label) +
        "</span><span>Weekend, skipped</span></div>"
      );
    }
    return (
      "<label class=\"check range-day" +
      (day.excluded ? " is-excluded" : "") +
      "\">" +
      "<input type=\"checkbox\" data-range-day=\"" +
      escapeHtml(day.iso) +
      "\"" +
      (day.included ? " checked" : "") +
      "> <span>" +
      escapeHtml(day.label) +
      "</span></label>"
    );
  }

  function updateRangeSummary() {
    if (!isMultiDayMode()) return;
    const plan = readRangePlan();
    const problem = rangeProblem(plan);
    let text = "";
    let isError = false;
    if (plan.status === "incomplete") {
      text = "Enter a from date and a to date. Each ticked day is saved as its own application.";
    } else if (plan.status === "invalid" && plan.partial) {
      text = "Dates use DD/MM/YYYY.";
    } else if (problem) {
      text = problem;
      isError = true;
    } else {
      text = rangeSuccessText(plan, false);
    }
    el.rangeSummary.textContent = text;
    el.rangeSummary.classList.toggle("is-error", isError);
    const count = plan.status === "ok" ? plan.included.length : 0;
    el.recordSave.textContent = count === 1 ? "Save 1 day" : count > 1 ? "Save " + count + " days" : "Save";
  }

  function renderRangeDays() {
    if (!isMultiDayMode()) {
      el.rangeDayList.innerHTML = "";
      el.rangeDayList.hidden = true;
      el.rangeDayHint.hidden = true;
      el.rangeSummary.textContent = "";
      el.rangeSummary.classList.remove("is-error");
      el.recordSave.textContent = "Save";
      return;
    }
    const plan = readRangePlan();
    if (plan.status !== "ok") {
      el.rangeDayList.innerHTML = "";
      el.rangeDayList.hidden = true;
      el.rangeDayHint.hidden = true;
    } else {
      el.rangeDayHint.hidden = false;
      el.rangeDayList.hidden = false;
      el.rangeDayList.innerHTML = plan.days.map(rangeDayRow).join("");
    }
    updateRangeSummary();
  }

  function syncColleagueHourLabels() {
    const text = isMultiDayMode() ? "Hours each day" : "Hours";
    el.colleagueRows.querySelectorAll(".col-hours-label").forEach(function (node) {
      node.textContent = text;
    });
  }

  function syncRangeMode() {
    const editing = !!el.recordId.value;
    el.rangeModeWrap.hidden = editing;
    if (editing) el.recordMultiDay.checked = false;
    const multi = isMultiDayMode();
    el.recordForm.classList.toggle("is-multi-day", multi);
    el.rangeOptions.hidden = !multi;
    el.recordStartDateLabel.textContent = multi ? "From date" : "Start date";
    el.recordEndDateLabel.textContent = multi ? "To date" : "End date";
    el.recordHoursLabel.textContent = multi ? "Hours each day (main)" : "Hours (main)";
    if (!editing) {
      el.recordFormTitle.textContent = multi ? "New applications" : "New application";
    }
    syncColleagueHourLabels();
    toggleColleagueBlock();
    renderRangeDays();
  }

  function omitEmptyLunch(record) {
    if (!record.lunch) delete record.lunch;
    record.colleagues.forEach(function (colleague) {
      if (!colleague.lunch) delete colleague.lunch;
    });
    return record;
  }

  function buildDailyRecord(day, input, index) {
    return {
      id: uid() + "-" + index,
      type: input.type,
      startDate: day.dmy,
      startTime: input.startTime,
      endDate: day.dmy,
      endTime: input.endTime,
      staffName: input.staffName,
      reason: input.reason,
      lunch: input.type === "TO" ? input.lunch : null,
      colleagues: input.colleagues.map(function (colleague) {
        return {
          staffName: colleague.staffName,
          startDate: day.dmy,
          startTime: colleague.startTime,
          endDate: day.dmy,
          endTime: colleague.endTime,
          lunch: input.type === "TO" ? colleague.lunch || null : null,
        };
      }),
    };
  }

  function updateMainHours() {
    const span = mainHourSpan();
    const hours = intervalHours(span.startDate, span.startTime, span.endDate, span.endTime, span.lunch);
    el.recordHours.textContent = hours == null ? "—" : formatHours(hours);
    if (isMultiDayMode()) {
      el.colleagueRows.querySelectorAll(".colleague-row").forEach(updateColleagueHours);
      updateRangeSummary();
    }
  }

  function updateColleagueHours(row) {
    const lunch = isToType()
      ? lunchFromControls(
          row.querySelector(".col-lunch-preset"),
          row.querySelector(".col-lunch-start"),
          row.querySelector(".col-lunch-end")
        )
      : null;
    let date1 = row.querySelector(".col-start-date").value;
    let date2 = row.querySelector(".col-end-date").value;
    if (isMultiDayMode()) {
      date1 = el.recordStartDate.value;
      date2 = el.recordStartDate.value;
    }
    const hours = intervalHours(
      date1,
      row.querySelector(".col-start-time").value,
      date2,
      row.querySelector(".col-end-time").value,
      lunch
    );
    row.querySelector(".col-hours").textContent = hours == null ? "—" : formatHours(hours);
  }

  function dmyToIso(s) {
    const n = normalizeDate(s);
    if (!isValidDate(n)) return "";
    return n.slice(6, 10) + "-" + n.slice(3, 5) + "-" + n.slice(0, 2);
  }

  function isoToDmy(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
    const y = Number(s.slice(0, 4));
    const m = Number(s.slice(5, 7));
    const d = Number(s.slice(8, 10));
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return "";
    return pad2(d) + "/" + pad2(m) + "/" + y;
  }

  function syncPickerFromText(textInput, pickerInput) {
    const n = normalizeDate(textInput.value.trim());
    pickerInput.value = isValidDate(n) ? dmyToIso(n) : "";
  }

  function setDateCombo(textInput, pickerInput, dmy) {
    const n = dmy ? normalizeDate(dmy) : "";
    textInput.value = isValidDate(n) ? n : dmy || "";
    syncPickerFromText(textInput, pickerInput);
  }

  function bindDateCombo(textInput, pickerInput) {
    pickerInput.addEventListener("change", function () {
      if (!pickerInput.value) return;
      const dmy = isoToDmy(pickerInput.value);
      if (!dmy) return;
      textInput.value = dmy;
      textInput.dispatchEvent(new Event("input", { bubbles: true }));
    });
    textInput.addEventListener("blur", function () {
      const n = normalizeDate(textInput.value.trim());
      if (isValidDate(n)) textInput.value = n;
      syncPickerFromText(textInput, pickerInput);
    });
    textInput.addEventListener("input", function () {
      syncPickerFromText(textInput, pickerInput);
    });
  }

  function defaultEndDate(startInput, endInput, endPicker) {
    const start = startInput.value.trim();
    const end = endInput.value.trim();
    if (start && (!end || end === startInput.dataset.lastStart)) {
      endInput.value = start;
      if (endPicker) syncPickerFromText(endInput, endPicker);
    }
    startInput.dataset.lastStart = start;
  }

  function bindColleagueRow(row) {
    const startInput = row.querySelector(".col-start-date");
    const endInput = row.querySelector(".col-end-date");
    const startPicker = row.querySelector(".col-start-picker");
    const endPicker = row.querySelector(".col-end-picker");
    startInput.dataset.lastStart = startInput.value;
    bindDateCombo(startInput, startPicker);
    bindDateCombo(endInput, endPicker);
    syncPickerFromText(startInput, startPicker);
    syncPickerFromText(endInput, endPicker);
    row.querySelectorAll(".time-input").forEach(bindTimeInput);
    row.querySelectorAll("input").forEach(function (input) {
      input.addEventListener("input", function () {
        if (input === startInput) defaultEndDate(startInput, endInput, endPicker);
        updateColleagueHours(row);
      });
      input.addEventListener("change", function () {
        updateColleagueHours(row);
      });
    });
    row.querySelector(".remove-colleague").addEventListener("click", function () {
      row.remove();
    });
    updateColleagueHours(row);
  }

  function addColleagueRow(data) {
    const node = el.colleagueTemplate.content.firstElementChild.cloneNode(true);
    const values = data || {
      staffName: "",
      startDate: el.recordStartDate.value,
      startTime: el.recordStartTime.value,
      endDate: isMultiDayMode() ? el.recordStartDate.value : el.recordEndDate.value,
      endTime: el.recordEndTime.value,
      lunch: isMultiDayMode() && isToType() ? mainLunchFromForm() : null,
    };
    node.querySelector(".col-name").value = values.staffName || "";
    node.querySelector(".col-start-date").value = values.startDate || "";
    node.querySelector(".col-start-time").value = values.startTime || "";
    node.querySelector(".col-end-date").value = values.endDate || "";
    node.querySelector(".col-end-time").value = values.endTime || "";
    fillLunchPresetSelect(node.querySelector(".col-lunch-preset"));
    setLunchControls(
      node.querySelector(".col-lunch-preset"),
      node.querySelector(".col-lunch-start"),
      node.querySelector(".col-lunch-end"),
      node.querySelectorAll(".lunch-custom"),
      values.lunch || null
    );
    bindColleagueRow(node);
    bindLunchFields(
      node.querySelector(".col-lunch-preset"),
      node.querySelector(".col-lunch-start"),
      node.querySelector(".col-lunch-end"),
      function () {
        updateColleagueHours(node);
      }
    );
    el.colleagueRows.appendChild(node);
    syncColleagueHourLabels();
    toggleColleagueBlock();
  }

  function bindLunchFields(select, startInput, endInput, onChange) {
    function syncCustom() {
      const show = select.value === "custom";
      const row = select.closest(".lunch-fields");
      if (row) {
        row.querySelectorAll(".lunch-custom").forEach(function (node) {
          node.hidden = !show;
        });
      }
      if (onChange) onChange();
    }
    select.addEventListener("change", syncCustom);
    startInput.addEventListener("input", onChange);
    endInput.addEventListener("input", onChange);
  }

  function renderToReasonOptions() {
    el.toReasonOptions.innerHTML = TO_REASON_PRESETS.map(function (text) {
      return "<option value=\"" + escapeHtml(text) + "\"></option>";
    }).join("");
  }

  function toggleReasonList() {
    if (isToType()) el.recordReason.setAttribute("list", "to-reason-options");
    else el.recordReason.removeAttribute("list");
  }

  function toggleColleagueBlock() {
    const to = isToType();
    el.lunchWrap.hidden = !to;
    toggleReasonList();
    if (isMultiDayMode()) {
      el.colleaguesHint.textContent = to
        ? "Each person uses these times and lunch on every included day."
        : "Each person uses these times on every included day.";
    } else {
      el.colleaguesHint.textContent = to
        ? "New rows copy the main start and end. Each person can set a lunch slot to exclude."
        : "New rows copy the main start and end.";
    }
    el.colleagueRows.querySelectorAll(".col-lunch-wrap").forEach(function (wrap) {
      wrap.hidden = !to;
    });
    updateMainHours();
    el.colleagueRows.querySelectorAll(".colleague-row").forEach(updateColleagueHours);
  }

  function showRecordEditor(title) {
    el.recordFormTitle.textContent = title;
    el.recordForm.hidden = false;
    el.recordForm.scrollIntoView({ block: "nearest" });
  }

  function hideRecordEditor() {
    el.recordForm.hidden = true;
  }

  function resetRecordForm() {
    rangeExcluded = {};
    el.recordForm.reset();
    el.recordId.value = "";
    el.colleagueRows.innerHTML = "";
    el.recordType.value = "OT";
    el.recordStartDate.dataset.lastStart = "";
    setDateCombo(el.recordStartDate, el.recordStartPicker, "");
    setDateCombo(el.recordEndDate, el.recordEndPicker, "");
    setLunchControls(
      el.recordLunchPreset,
      el.recordLunchStart,
      el.recordLunchEnd,
      el.lunchWrap.querySelectorAll(".lunch-custom"),
      null
    );
    syncRangeMode();
  }

  function fillRecordForm(app) {
    rangeExcluded = {};
    el.recordId.value = app.id;
    el.recordType.value = app.type;
    el.recordStaff.value = app.staffName;
    setDateCombo(el.recordStartDate, el.recordStartPicker, app.startDate);
    el.recordStartTime.value = app.startTime;
    setDateCombo(el.recordEndDate, el.recordEndPicker, app.endDate);
    el.recordEndTime.value = app.endTime;
    el.recordStartDate.dataset.lastStart = app.startDate;
    el.recordReason.value = app.reason;
    setLunchControls(
      el.recordLunchPreset,
      el.recordLunchStart,
      el.recordLunchEnd,
      el.lunchWrap.querySelectorAll(".lunch-custom"),
      app.type === "TO" ? app.lunch : null
    );
    el.colleagueRows.innerHTML = "";
    (app.colleagues || []).forEach(function (c) {
      addColleagueRow(c);
    });
    syncRangeMode();
    showRecordEditor("Edit application");
  }

  function renderWriteOffList() {
    if (!writeOffDraft.length) {
      el.writeoffList.innerHTML = "<p class=\"muted\">None</p>";
      return;
    }
    el.writeoffList.innerHTML =
      "<div class=\"chip-row\">" +
      writeOffDraft
        .map(function (m, i) {
          return (
            "<span class=\"chip\">" +
            escapeHtml(m) +
            "<button type=\"button\" data-remove-writeoff=\"" +
            i +
            "\" aria-label=\"Remove " +
            escapeHtml(m) +
            "\">×</button></span>"
          );
        })
        .join("") +
      "</div>";
  }

  function showStaffEditor(title) {
    el.staffFormTitle.textContent = title;
    el.staffForm.hidden = false;
    el.staffForm.scrollIntoView({ block: "nearest" });
  }

  function hideStaffEditor() {
    el.staffForm.hidden = true;
  }

  function resetStaffForm() {
    el.staffForm.reset();
    el.staffOriginalName.value = "";
    el.staffOpening.value = "0.00";
    el.staffActive.checked = true;
    writeOffDraft = [];
    el.staffFormTitle.textContent = "Add staff";
    renderWriteOffList();
  }

  function fillStaffForm(person) {
    el.staffOriginalName.value = person.name;
    el.staffName.value = person.name;
    el.staffOpening.value = formatHours(person.openingBalance);
    el.staffActive.checked = person.active;
    writeOffDraft = person.writeOffMonths.slice();
    renderWriteOffList();
    showStaffEditor("Edit staff");
  }

  function appIncludesStaff(app, name) {
    if (app.staffName === name) return true;
    return (app.colleagues || []).some(function (c) {
      return c.staffName === name;
    });
  }

  function appTouchesMonth(app, yyyyMm) {
    if (clipIntervalToMonth(app.startDate, app.startTime, app.endDate, app.endTime, yyyyMm)) {
      return true;
    }
    if (app.type !== "OT") return false;
    return (app.colleagues || []).some(function (c) {
      return !!clipIntervalToMonth(c.startDate, c.startTime, c.endDate, c.endTime, yyyyMm);
    });
  }

  function filteredApplications() {
    const type = el.filterType.value;
    const staff = el.filterStaff.value;
    const month = el.filterMonth.value;
    const sort = el.filterSort.value;
    const list = state.applications.filter(function (app) {
      if (type && app.type !== type) return false;
      if (staff && !appIncludesStaff(app, staff)) return false;
      if (month && isValidMonth(month) && !appTouchesMonth(app, month)) return false;
      return true;
    });
    list.sort(function (a, b) {
      const diff =
        parseDateTime(a.startDate, a.startTime) - parseDateTime(b.startDate, b.startTime);
      return sort === "asc" ? diff : -diff;
    });
    return list;
  }

  function renderRecordFilterStaff() {
    const current = el.filterStaff.value;
    const names = {};
    state.staff.forEach(function (s) {
      names[s.name] = true;
    });
    state.applications.forEach(function (app) {
      names[app.staffName] = true;
      (app.colleagues || []).forEach(function (c) {
        if (c.staffName) names[c.staffName] = true;
      });
    });
    const sorted = Object.keys(names).sort(function (a, b) {
      return a.localeCompare(b);
    });
    el.filterStaff.innerHTML =
      "<option value=\"\">All</option>" +
      sorted
        .map(function (name) {
          return "<option value=\"" + escapeHtml(name) + "\">" + escapeHtml(name) + "</option>";
        })
        .join("");
    if (names[current]) el.filterStaff.value = current;
  }

  function renderRecords() {
    renderRecordFilterStaff();
    if (!state.applications.length) {
      el.recordFilterCount.textContent = "";
      el.recordList.innerHTML = "<p class=\"empty\">No applications yet.</p>";
      return;
    }
    const list = filteredApplications();
    const total = state.applications.length;
    if (list.length === total) {
      el.recordFilterCount.textContent = total + " application" + (total === 1 ? "" : "s");
    } else {
      el.recordFilterCount.textContent =
        list.length + " of " + total + " applications";
    }
    if (!list.length) {
      el.recordList.innerHTML = "<p class=\"empty\">No applications match these filters.</p>";
      return;
    }
    const rows = list
      .map(function (app) {
        const hours = intervalHours(
          app.startDate,
          app.startTime,
          app.endDate,
          app.endTime,
          app.type === "TO" ? app.lunch : null
        );
        const colNames = (app.colleagues || [])
          .map(function (c) {
            return c.staffName;
          })
          .filter(Boolean);
        const withCell = colNames.length
          ? escapeHtml(colNames.join(", "))
          : "<span class=\"muted\">—</span>";
        const badgeClass = app.type === "OT" ? "badge-ot" : "badge-to";
        return (
          "<tr>" +
          "<td><span class=\"badge " +
          badgeClass +
          "\">" +
          escapeHtml(app.type) +
          "</span></td>" +
          "<td>" +
          escapeHtml(app.staffName) +
          "</td>" +
          "<td>" +
          withCell +
          "</td>" +
          "<td class=\"period\">" +
          escapeHtml(app.startDate + " " + app.startTime) +
          "<div class=\"muted\">" +
          escapeHtml(app.endDate + " " + app.endTime) +
          "</div></td>" +
          "<td class=\"num\">" +
          formatHours(hours) +
          "</td>" +
          "<td>" +
          escapeHtml(app.reason) +
          "</td>" +
          "<td class=\"row-actions\">" +
          "<button type=\"button\" data-edit-record=\"" +
          escapeHtml(app.id) +
          "\">Edit</button>" +
          "<button type=\"button\" class=\"btn-danger\" data-delete-record=\"" +
          escapeHtml(app.id) +
          "\">Delete</button>" +
          "</td>" +
          "</tr>"
        );
      })
      .join("");
    el.recordList.innerHTML =
      "<div class=\"table-wrap\"><table><thead><tr>" +
      "<th>Type</th><th>Staff</th><th>With</th><th>Period</th><th class=\"num\">Hours</th><th>Reason</th><th></th>" +
      "</tr></thead><tbody>" +
      rows +
      "</tbody></table></div>";
  }

  function renderStaffOptions() {
    const names = state.staff
      .filter(function (s) {
        return s.active;
      })
      .map(function (s) {
        return s.name;
      });
    el.staffNameOptions.innerHTML = names
      .map(function (name) {
        return "<option value=\"" + escapeHtml(name) + "\"></option>";
      })
      .join("");
  }

  function renderStaff() {
    if (!state.staff.length) {
      el.staffList.innerHTML = "<p class=\"empty\">No staff yet. Add someone here or type a new name on a record.</p>";
      return;
    }
    const rows = state.staff
      .map(function (s) {
        const months = s.writeOffMonths.length ? s.writeOffMonths.join(", ") : "—";
        const status = s.active ? "Active" : "Deactivated";
        const asToday = balanceAsAtToday(s);
        const asMonthEnd = balanceAsAtMonthEnd(s);
        return (
          "<tr>" +
          "<td>" +
          escapeHtml(s.name) +
          "</td>" +
          "<td class=\"num\">" +
          formatHours(s.openingBalance) +
          "</td>" +
          "<td class=\"num\">" +
          formatHours(asToday) +
          "</td>" +
          "<td class=\"num\">" +
          formatHours(asMonthEnd) +
          "</td>" +
          "<td>" +
          escapeHtml(months) +
          "</td>" +
          "<td>" +
          (s.active ? status : "<span class=\"inactive-tag\">" + status + "</span>") +
          "</td>" +
          "<td class=\"row-actions\">" +
          "<button type=\"button\" data-edit-staff=\"" +
          escapeHtml(s.name) +
          "\">Edit</button>" +
          "</td>" +
          "</tr>"
        );
      })
      .join("");
    el.staffList.innerHTML =
      "<div class=\"table-wrap\"><table><thead><tr>" +
      "<th>Name</th><th class=\"num\">Opening</th>" +
      "<th class=\"num\">As at today</th><th class=\"num\">As at month end</th>" +
      "<th>Write-off months</th><th>Status</th><th></th>" +
      "</tr></thead><tbody>" +
      rows +
      "</tbody></table></div>";
  }

  function renderReportStaffOptions() {
    const current = el.reportStaff.value;
    const active = state.staff.filter(function (s) {
      return s.active;
    });
    if (!active.length) {
      el.reportStaff.innerHTML = "<option value=\"\">No active staff</option>";
      return;
    }
    el.reportStaff.innerHTML =
      "<option value=\"" +
      REPORT_ALL_STAFF +
      "\">All staff</option>" +
      active
        .map(function (s) {
          return "<option value=\"" + escapeHtml(s.name) + "\">" + escapeHtml(s.name) + "</option>";
        })
        .join("");
    if (current === REPORT_ALL_STAFF || active.some(function (s) { return s.name === current; })) {
      el.reportStaff.value = current || REPORT_ALL_STAFF;
    } else {
      el.reportStaff.value = REPORT_ALL_STAFF;
    }
  }

  function reportLedgerHtml(report) {
    const lineRows = report.lines.length
      ? report.lines
          .map(function (line) {
            const sign = line.type === "OT" ? "+" : "−";
            const badgeClass = line.type === "OT" ? "badge-ot" : "badge-to";
            return (
              "<tr>" +
              "<td><span class=\"badge " +
              badgeClass +
              "\">" +
              escapeHtml(line.type) +
              "</span></td>" +
              "<td class=\"period\">" +
              escapeHtml(formatDate(line.start) + " " + formatTime(line.start)) +
              "</td>" +
              "<td class=\"period\">" +
              escapeHtml(formatDate(line.end) + " " + formatTime(line.end)) +
              "</td>" +
              "<td>" +
              escapeHtml(line.reason) +
              "</td>" +
              "<td class=\"num\">" +
              sign +
              formatHours(line.hours) +
              "</td>" +
              "<td class=\"num\">" +
              formatHours(line.subBalance) +
              "</td>" +
              "</tr>"
            );
          })
          .join("")
      : "<tr><td colspan=\"6\" class=\"muted\">No OT or TO in this month.</td></tr>";

    const writeOffRow = report.writeOff
      ? "<tr class=\"ledger-writeoff\"><td colspan=\"4\">Write-off (balance cleared)</td><td></td><td class=\"num\">" +
        formatHours(report.closing) +
        "</td></tr>"
      : "";

    return (
      "<section class=\"report-person\">" +
      "<div class=\"report-head\">" +
      "<p><strong>" +
      escapeHtml(report.person.name) +
      "</strong></p>" +
      "<p class=\"muted\">" +
      escapeHtml(report.month) +
      " · OT +" +
      formatHours(report.ot) +
      " · TO −" +
      formatHours(report.to) +
      "</p>" +
      "</div>" +
      "<div class=\"table-wrap\"><table class=\"ledger\"><thead><tr>" +
      "<th>Type</th><th>Start</th><th>End</th><th>Reason</th><th class=\"num\">Hours</th><th class=\"num\">Sub-balance</th>" +
      "</tr></thead><tbody>" +
      "<tr class=\"ledger-open\"><td colspan=\"4\">Opening balance</td><td></td><td class=\"num\">" +
      formatHours(report.opening) +
      "</td></tr>" +
      lineRows +
      writeOffRow +
      "</tbody><tfoot><tr class=\"ledger-close\"><td colspan=\"4\">Closing balance</td><td></td><td class=\"num\">" +
      formatHours(report.closing) +
      "</td></tr></tfoot></table></div>" +
      "</section>"
    );
  }

  function renderReport(report) {
    if (!report) {
      el.reportResult.innerHTML = "<p class=\"empty\">Choose All staff or one person, and a month.</p>";
      return;
    }
    el.reportResult.innerHTML = reportLedgerHtml(report);
    lastAllStaffReport = null;
  }

  function renderAllStaffReport(report) {
    lastAllStaffReport = report;
    if (!report || !report.rows.length) {
      el.reportResult.innerHTML = "<p class=\"empty\">No active staff for this month.</p>";
      return;
    }
    el.reportResult.innerHTML =
      "<div class=\"report-head\">" +
      "<p><strong>All staff</strong></p>" +
      "<p class=\"muted\">" +
      escapeHtml(report.month) +
      " · OT +" +
      formatHours(report.ot) +
      " · TO −" +
      formatHours(report.to) +
      "</p>" +
      "<p><button type=\"button\" id=\"export-all-staff-csv\">Export CSV</button></p>" +
      "</div>" +
      "<div class=\"report-stack\">" +
      report.rows.map(reportLedgerHtml).join("") +
      "</div>";
  }

  function calChipHtml(seg) {
    const badgeClass = seg.type === "OT" ? "badge-ot" : "badge-to";
    return (
      "<span class=\"cal-chip " +
      badgeClass +
      "\" title=\"" +
      escapeHtml(seg.person) +
      "\">" +
      escapeHtml(seg.type) +
      " " +
      escapeHtml(formatHoursShort(seg.hours)) +
      "</span>"
    );
  }

  function renderCalDetail(dayKey, segments) {
    if (!dayKey) {
      el.calDetail.innerHTML = "<p class=\"empty\">Select a day.</p>";
      return;
    }
    const parts = dayKey.split("-");
    const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    const heading =
      dt.toLocaleString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    const list = segments || [];
    if (!list.length) {
      el.calDetail.innerHTML =
        "<h3 class=\"cal-detail-title\">" +
        escapeHtml(heading) +
        "</h3><p class=\"empty\">No OT or TO on this day.</p>";
      return;
    }
    const rows = list
      .map(function (seg) {
        const badgeClass = seg.type === "OT" ? "badge-ot" : "badge-to";
        const timeLabel = formatTime(seg.start) + " – " + formatTime(seg.end);
        return (
          "<tr>" +
          "<td>" +
          escapeHtml(seg.person) +
          "</td>" +
          "<td><span class=\"badge " +
          badgeClass +
          "\">" +
          escapeHtml(seg.type) +
          "</span></td>" +
          "<td class=\"period\">" +
          escapeHtml(timeLabel) +
          "</td>" +
          "<td class=\"num\">" +
          formatHours(seg.hours) +
          "</td>" +
          "<td>" +
          escapeHtml(seg.reason) +
          "</td>" +
          "</tr>"
        );
      })
      .join("");
    el.calDetail.innerHTML =
      "<h3 class=\"cal-detail-title\">" +
      escapeHtml(heading) +
      "</h3>" +
      "<div class=\"table-wrap\"><table><thead><tr>" +
      "<th>Person</th><th>Type</th><th>Time</th><th class=\"num\">Hours</th><th>Reason</th>" +
      "</tr></thead><tbody>" +
      rows +
      "</tbody></table></div>";
  }

  function renderCalendar() {
    if (!isValidMonth(calendarMonth)) {
      calendarMonth = toMonthKey(new Date());
    }
    if (calendarSelectedDay && calendarSelectedDay.slice(0, 7) !== calendarMonth) {
      calendarSelectedDay = null;
    }
    el.calMonthLabel.textContent = formatMonthLabel(calendarMonth);
    const byDay = daySegmentsForMonth(calendarMonth);
    const monthFrom = monthStart(calendarMonth);
    const monthTo = nextMonthStart(calendarMonth);
    const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    let gridHtml = "<div class=\"cal-weekdays\">";
    weekdayLabels.forEach(function (label) {
      gridHtml += "<div class=\"cal-weekday\">" + label + "</div>";
    });
    gridHtml += "</div><div class=\"cal-days\">";

    const lead = monthFrom.getDay();
    for (let i = 0; i < lead; i += 1) {
      gridHtml += "<div class=\"cal-day cal-day-empty\" aria-hidden=\"true\"></div>";
    }

    let listHtml = "";
    for (let d = new Date(monthFrom.getTime()); d < monthTo; d.setDate(d.getDate() + 1)) {
      const key = toDayKey(d);
      const segs = byDay[key] || [];
      const selected = calendarSelectedDay === key;
      const chips = segs.map(calChipHtml).join("");
      const dayNum = d.getDate();
      gridHtml +=
        "<button type=\"button\" class=\"cal-day" +
        (selected ? " is-selected" : "") +
        (segs.length ? " has-entries" : "") +
        "\" data-cal-day=\"" +
        escapeHtml(key) +
        "\">" +
        "<span class=\"cal-day-num\">" +
        dayNum +
        "</span>" +
        "<span class=\"cal-day-chips\">" +
        chips +
        "</span>" +
        "</button>";

      const weekday = weekdayLabels[d.getDay()];
      listHtml +=
        "<button type=\"button\" class=\"cal-list-day" +
        (selected ? " is-selected" : "") +
        "\" data-cal-day=\"" +
        escapeHtml(key) +
        "\">" +
        "<div class=\"cal-list-head\">" +
        "<strong>" +
        dayNum +
        "</strong>" +
        "<span class=\"muted\">" +
        weekday +
        "</span>" +
        "</div>" +
        "<div class=\"cal-day-chips\">" +
        (chips || "<span class=\"muted\">—</span>") +
        "</div>" +
        "</button>";
      if (selected) {
        listHtml += "<div class=\"cal-list-detail\" id=\"cal-list-detail-slot\"></div>";
      }
    }
    gridHtml += "</div>";
    el.calGrid.innerHTML = gridHtml;
    el.calList.innerHTML = listHtml || "<p class=\"empty\">No days in this month.</p>";

    const selectedSegs = calendarSelectedDay ? byDay[calendarSelectedDay] || [] : null;
    renderCalDetail(calendarSelectedDay, selectedSegs);

    const listDetail = document.getElementById("cal-list-detail-slot");
    if (listDetail && calendarSelectedDay) {
      listDetail.innerHTML = el.calDetail.innerHTML;
    }
  }

  function selectCalendarDay(dayKey) {
    if (calendarSelectedDay === dayKey) {
      calendarSelectedDay = null;
    } else {
      calendarSelectedDay = dayKey;
    }
    renderCalendar();
  }

  function refresh() {
    renderRecords();
    renderStaff();
    renderStaffOptions();
    renderReportStaffOptions();
    renderCalendar();
  }

  function saveRecord(event) {
    event.preventDefault();
    clearBanner();
    const isNew = !el.recordId.value;
    const previous = isNew
      ? null
      : state.applications.find(function (a) {
          return a.id === el.recordId.value;
        });
    const input = {
      type: el.recordType.value,
      staffName: el.recordStaff.value.trim(),
      startDate: normalizeDate(el.recordStartDate.value),
      startTime: normalizeTime(el.recordStartTime.value),
      endDate: normalizeDate(el.recordEndDate.value),
      endTime: normalizeTime(el.recordEndTime.value),
      reason: el.recordReason.value.trim(),
      lunch: isToType()
        ? lunchFromControls(el.recordLunchPreset, el.recordLunchStart, el.recordLunchEnd)
        : null,
      colleagues: collectColleagueRows(),
    };
    if (isToType()) {
      const lunchErr = lunchSelectionError(
        el.recordLunchPreset,
        el.recordLunchStart,
        el.recordLunchEnd,
        "Main person"
      );
      if (lunchErr) {
        showBanner(lunchErr, "err");
        return;
      }
      const colRows = el.colleagueRows.querySelectorAll(".colleague-row");
      for (let i = 0; i < colRows.length; i += 1) {
        const colErr = lunchSelectionError(
          colRows[i].querySelector(".col-lunch-preset"),
          colRows[i].querySelector(".col-lunch-start"),
          colRows[i].querySelector(".col-lunch-end"),
          "Colleague " + (i + 1)
        );
        if (colErr) {
          showBanner(colErr, "err");
          return;
        }
      }
    }
    if (isMultiDayMode()) {
      saveDailyRange(input);
      return;
    }
    const err = validateApplicationInput(input, isNew, previous);
    if (err) {
      showBanner(err, "err");
      return;
    }
    const record = {
      id: isNew ? uid() : previous.id,
      type: input.type,
      startDate: input.startDate,
      startTime: input.startTime,
      endDate: input.endDate,
      endTime: input.endTime,
      staffName: input.staffName,
      reason: input.reason,
      lunch: input.type === "TO" ? input.lunch : null,
      colleagues: input.colleagues.map(function (c) {
        return {
          staffName: c.staffName,
          startDate: c.startDate,
          startTime: c.startTime,
          endDate: c.endDate,
          endTime: c.endTime,
          lunch: input.type === "TO" ? c.lunch || null : null,
        };
      }),
    };
    omitEmptyLunch(record);
    applicationNames(record).forEach(ensureStaff);
    if (isNew) state.applications.push(record);
    else {
      const idx = state.applications.findIndex(function (a) {
        return a.id === record.id;
      });
      state.applications[idx] = record;
    }
    resetRecordForm();
    hideRecordEditor();
    refresh();
    showBanner(isNew ? "Application saved." : "Application updated.", "ok");
  }

  function saveDailyRange(input) {
    const plan = readRangePlan();
    const problem = rangeProblem(plan);
    if (plan.status !== "ok" || problem) {
      showBanner(problem || "Enter a from date and a to date.", "err");
      el.rangeSummary.scrollIntoView({ block: "nearest" });
      return;
    }
    const pending = [];
    for (let i = 0; i < plan.included.length; i += 1) {
      const day = plan.included[i];
      const record = buildDailyRecord(day, input, i);
      const err = validateApplicationInput(record, true, null);
      if (err) {
        const daySpecific = /overlap|end must be after|date or time/i.test(err);
        showBanner(daySpecific ? day.label + ": " + err : err, "err");
        return;
      }
      pending.push(record);
    }
    const overlap = findBatchOverlapError(pending);
    if (overlap) {
      showBanner(overlap, "err");
      return;
    }
    pending.forEach(function (record) {
      omitEmptyLunch(record);
      applicationNames(record).forEach(ensureStaff);
      state.applications.push(record);
    });
    resetRecordForm();
    hideRecordEditor();
    refresh();
    showBanner(rangeSuccessText(plan, true), "ok");
  }

  function saveStaff(event) {
    event.preventDefault();
    clearBanner();
    const originalName = el.staffOriginalName.value.trim();
    const input = {
      name: el.staffName.value.trim(),
      openingBalance: round2(Number(el.staffOpening.value)),
      writeOffMonths: writeOffDraft.slice().sort(),
      active: el.staffActive.checked,
    };
    const err = validateStaffInput(input, originalName);
    if (err) {
      showBanner(err, "err");
      return;
    }
    if (originalName) {
      const person = findStaff(originalName);
      if (!person) {
        showBanner("Staff member not found.", "err");
        return;
      }
      renameStaff(originalName, input.name);
      person.name = input.name;
      person.openingBalance = input.openingBalance;
      person.writeOffMonths = input.writeOffMonths;
      person.active = input.active;
    } else {
      state.staff.push({
        name: input.name,
        openingBalance: input.openingBalance,
        writeOffMonths: input.writeOffMonths,
        active: input.active,
      });
    }
    sortStaff();
    resetStaffForm();
    hideStaffEditor();
    refresh();
    el.reportResult.innerHTML = "";
    showBanner("Staff saved.", "ok");
  }

  el.navButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      showView(btn.dataset.view);
      if (btn.dataset.view === "calendar") renderCalendar();
    });
  });

  el.calPrev.addEventListener("click", function () {
    calendarMonth = shiftMonth(calendarMonth, -1);
    calendarSelectedDay = null;
    renderCalendar();
  });
  el.calNext.addEventListener("click", function () {
    calendarMonth = shiftMonth(calendarMonth, 1);
    calendarSelectedDay = null;
    renderCalendar();
  });
  function onCalDayClick(event) {
    const btn = event.target.closest("[data-cal-day]");
    if (!btn) return;
    selectCalendarDay(btn.getAttribute("data-cal-day"));
  }
  el.calGrid.addEventListener("click", onCalDayClick);
  el.calList.addEventListener("click", onCalDayClick);

  bindDateCombo(el.recordStartDate, el.recordStartPicker);
  bindDateCombo(el.recordEndDate, el.recordEndPicker);
  [
    el.recordStartTime,
    el.recordEndTime,
    el.recordLunchStart,
    el.recordLunchEnd
  ].forEach(bindTimeInput);
  el.recordStartDate.addEventListener("input", function () {
    defaultEndDate(el.recordStartDate, el.recordEndDate, el.recordEndPicker);
    updateMainHours();
    renderRangeDays();
  });
  el.recordEndDate.addEventListener("input", function () {
    updateMainHours();
    renderRangeDays();
  });
  [el.recordStartTime, el.recordEndTime].forEach(function (input) {
    input.addEventListener("input", updateMainHours);
  });

  el.recordType.addEventListener("change", toggleColleagueBlock);
  el.recordMultiDay.addEventListener("change", function () {
    const endValue = el.recordMultiDay.checked ? el.recordStartDate.value : el.recordEndDate.value;
    el.colleagueRows.querySelectorAll(".colleague-row").forEach(function (row) {
      setDateCombo(
        row.querySelector(".col-start-date"),
        row.querySelector(".col-start-picker"),
        el.recordStartDate.value
      );
      setDateCombo(row.querySelector(".col-end-date"), row.querySelector(".col-end-picker"), endValue);
      updateColleagueHours(row);
    });
    syncRangeMode();
  });
  el.recordSkipWeekends.addEventListener("change", renderRangeDays);
  el.rangeDayList.addEventListener("change", function (event) {
    const input = event.target;
    if (!input || !input.getAttribute) return;
    const iso = input.getAttribute("data-range-day");
    if (!iso) return;
    if (input.checked) delete rangeExcluded[iso];
    else rangeExcluded[iso] = true;
    const row = input.closest(".range-day");
    if (row) row.classList.toggle("is-excluded", !input.checked);
    updateRangeSummary();
  });

  el.addColleague.addEventListener("click", function () {
    addColleagueRow();
  });

  el.recordFilters.addEventListener("submit", function (event) {
    event.preventDefault();
  });
  el.recordFilters.addEventListener("change", function () {
    renderRecords();
  });
  el.filterClear.addEventListener("click", function () {
    el.filterType.value = "";
    el.filterStaff.value = "";
    el.filterMonth.value = "";
    el.filterSort.value = "desc";
    renderRecords();
  });

  function openRecordForm(asRange) {
    clearBanner();
    resetRecordForm();
    if (asRange) {
      el.recordMultiDay.checked = true;
      syncRangeMode();
    }
    showRecordEditor(asRange ? "New applications" : "New application");
    el.recordStaff.focus();
  }

  el.recordNew.addEventListener("click", function () {
    openRecordForm(false);
  });
  el.recordNewRange.addEventListener("click", function () {
    openRecordForm(true);
  });

  el.recordForm.addEventListener("submit", saveRecord);
  el.recordCancel.addEventListener("click", function () {
    clearBanner();
    resetRecordForm();
    hideRecordEditor();
  });

  el.recordList.addEventListener("click", function (event) {
    const editId = event.target.getAttribute("data-edit-record");
    const deleteId = event.target.getAttribute("data-delete-record");
    if (editId) {
      const app = state.applications.find(function (a) {
        return a.id === editId;
      });
      if (!app) return;
      fillRecordForm(app);
      clearBanner();
      el.recordForm.scrollIntoView({ block: "start" });
    }
    if (deleteId) {
      const app = state.applications.find(function (a) {
        return a.id === deleteId;
      });
      if (!app) return;
      if (!window.confirm("Delete this application? This cannot be undone in this tab.")) return;
      state.applications = state.applications.filter(function (a) {
        return a.id !== deleteId;
      });
      if (el.recordId.value === deleteId) {
        resetRecordForm();
        hideRecordEditor();
      }
      refresh();
      showBanner("Application deleted.", "ok");
    }
  });

  el.addWriteoff.addEventListener("click", function () {
    const month = el.writeoffMonth.value;
    if (!isValidMonth(month)) {
      showBanner("Choose a valid write-off month.", "err");
      return;
    }
    if (writeOffDraft.indexOf(month) !== -1) {
      showBanner("That write-off month is already listed.", "err");
      return;
    }
    writeOffDraft.push(month);
    writeOffDraft.sort();
    el.writeoffMonth.value = "";
    renderWriteOffList();
    clearBanner();
  });

  el.writeoffList.addEventListener("click", function (event) {
    const idx = event.target.getAttribute("data-remove-writeoff");
    if (idx == null) return;
    writeOffDraft.splice(Number(idx), 1);
    renderWriteOffList();
  });

  el.staffNew.addEventListener("click", function () {
    clearBanner();
    resetStaffForm();
    showStaffEditor("Add staff");
    el.staffName.focus();
  });

  el.staffForm.addEventListener("submit", saveStaff);
  el.staffCancel.addEventListener("click", function () {
    clearBanner();
    resetStaffForm();
    hideStaffEditor();
  });

  el.staffList.addEventListener("click", function (event) {
    const name = event.target.getAttribute("data-edit-staff");
    if (!name) return;
    const person = findStaff(name);
    if (!person) return;
    fillStaffForm(person);
    clearBanner();
    el.staffForm.scrollIntoView({ block: "start" });
  });

  el.reportForm.addEventListener("submit", function (event) {
    event.preventDefault();
    clearBanner();
    const name = el.reportStaff.value;
    const month = el.reportMonth.value;
    if (!name) {
      showBanner("No active staff to report on.", "err");
      return;
    }
    if (!isValidMonth(month)) {
      showBanner("Choose a month.", "err");
      return;
    }
    if (name === REPORT_ALL_STAFF) {
      renderAllStaffReport(buildAllStaffReport(month));
      return;
    }
    const report = buildReport(name, month);
    if (!report) {
      showBanner("Monthly report is only for active staff.", "err");
      el.reportResult.innerHTML = "";
      return;
    }
    renderReport(report);
  });

  el.reportResult.addEventListener("click", function (event) {
    if (event.target.id !== "export-all-staff-csv") return;
    if (!lastAllStaffReport) return;
    downloadText(
      "otto-report-" + lastAllStaffReport.month + "-all-staff.csv",
      allStaffReportCsv(lastAllStaffReport),
      "text/csv;charset=utf-8"
    );
    showBanner("CSV downloaded.", "ok");
  });

  el.importDataBtn.addEventListener("click", function () {
    el.importData.click();
  });

  el.exportData.addEventListener("click", function () {
    downloadJson("data.json", {
      applications: state.applications,
      staff: state.staff,
    });
    showBanner("Data file downloaded.", "ok");
  });

  el.importData.addEventListener("change", function () {
    const file = el.importData.files[0];
    el.importData.value = "";
    readJsonFile(file, function (data) {
      const parsed = parseDataPayload(data);
      if (parsed.error) {
        showBanner("Import failed: " + parsed.error, "err");
        return;
      }
      state.applications = parsed.applications;
      state.staff = parsed.staff;
      parsed.applications.forEach(function (app) {
        applicationNames(app).forEach(function (name) {
          if (!findStaff(name)) ensureStaff(name);
        });
      });
      resetRecordForm();
      hideRecordEditor();
      resetStaffForm();
      hideStaffEditor();
      refresh();
      el.reportResult.innerHTML = "<p class=\"empty\">Choose All staff or one person, and a month.</p>";
      showBanner("Data imported.", "ok");
    });
  });

  var pageZoom = PAGE_ZOOM_DEFAULT;

  function applyPageZoom() {
    document.documentElement.style.zoom = "";
    el.page.style.zoom = pageZoom + "%";
    el.pageZoomReset.textContent = pageZoom + "%";
    el.pageZoomOut.disabled = pageZoom <= PAGE_ZOOM_MIN;
    el.pageZoomIn.disabled = pageZoom >= PAGE_ZOOM_MAX;
  }

  el.pageZoomOut.addEventListener("click", function () {
    pageZoom = Math.max(PAGE_ZOOM_MIN, pageZoom - PAGE_ZOOM_STEP);
    applyPageZoom();
  });
  el.pageZoomIn.addEventListener("click", function () {
    pageZoom = Math.min(PAGE_ZOOM_MAX, pageZoom + PAGE_ZOOM_STEP);
    applyPageZoom();
  });
  el.pageZoomReset.addEventListener("click", function () {
    pageZoom = PAGE_ZOOM_DEFAULT;
    applyPageZoom();
  });

  fillLunchPresetSelect(el.recordLunchPreset);
  fillLunchPresetSelect(el.colleagueTemplate.content.querySelector(".col-lunch-preset"));
  renderToReasonOptions();
  bindLunchFields(el.recordLunchPreset, el.recordLunchStart, el.recordLunchEnd, updateMainHours);

  showView("records");
  syncRangeMode();
  resetStaffForm();
  el.recordStartDate.dataset.lastStart = "";
  refresh();
  applyPageZoom();
})();
