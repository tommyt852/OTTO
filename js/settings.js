// OTTO settings — edit this file only for configuration.

// Page size on load, in percent (70–200).
var PAGE_ZOOM_DEFAULT = 150;
var PAGE_ZOOM_MIN = 70;
var PAGE_ZOOM_MAX = 200;
var PAGE_ZOOM_STEP = 10;

// Inclusive cap for "Apply for several days" (from date through to date).
var RANGE_MAX_DAYS = 366;

// Lunch slots offered on TO (plus Custom). Stored as { start, end } in JSON.
var LUNCH_PRESETS = [
  { start: "12:45", end: "14:00" },
  { start: "13:00", end: "14:00" },
];

// TO reason dropdown (pick one, or type a custom reason).
var TO_REASON_PRESETS = [
  "Annual leave",
  "Sick leave",
];
