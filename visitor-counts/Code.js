/**
 * UBLDA visitor counts. Bound to the private "UBLDA website visitors" Sheet.
 *
 * The site (src/lib/visitCounts.ts) posts here and this adds one to the day's
 * totals. Nothing about a single visitor is saved. Dashboard.html shows the
 * totals to the people allowed to see them. Setup: docs/visitor-counts.md.
 *
 * It is deployed twice. "Collect" is open to anyone and only adds. "Dashboard"
 * needs a U-M sign-in. Google reports no address for a signed-out person, so
 * allowed_ turns them away at either address.
 *
 * @OnlyCurrentDoc
 */
var ZONE = "America/Detroit";
var MONTHS_KEPT = 25;
var MAX_PER_DAY = 20000;
/** More names than this in one day means someone is sending junk. */
var MAX_NAMES = 120;
var COUNTS = { tab: "Counts", headers: ["Day", "What", "Name", "Count"] };
var VIEWERS = { tab: "Who can view", headers: ["U-M email"] };
var SOURCES = ["Direct or unknown", "Google", "Other search", "Instagram", "LinkedIn", "Other social", "Email", "AI assistant", "University of Michigan", "Another website"];
var DEVICES = ["Phone", "Tablet", "Computer"];
var FORM_NAMES = { membership: "Membership or email list", consulting: "Consulting interest", partner: "Partner", contact: "Contact", coffee: "Coffee chat" };

/** Run once from the editor. Makes the tabs and asks for permission. */
function setup() {
  tab_(COUNTS);
  tab_(VIEWERS);
  Logger.log("Ready. Owner: " + Session.getEffectiveUser().getEmail());
}

function doPost(e) {
  try {
    var names = read_(JSON.parse((e && e.postData && e.postData.contents) || "{}"));
    if (names.length) {
      var lock = LockService.getScriptLock();
      lock.waitLock(10000);
      try { add_(names); } finally { lock.releaseLock(); }
    }
  } catch (error) {
    console.error(error && error.stack ? error.stack : error);
  }
  return ContentService.createTextOutput("ok");
}

function doGet() {
  if (!allowed_()) return HtmlService.createHtmlOutput("<p style='font:18px sans-serif;margin:3em'>Sign in with a U-M account that has access.</p>").setTitle("UBLDA");
  return HtmlService.createHtmlOutputFromFile("Dashboard").setTitle("UBLDA visitors")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

/** Called by Dashboard.html. */
function summary(days) {
  if (!allowed_()) throw new Error("Not allowed.");
  days = [7, 30, 90, 365].indexOf(Number(days)) >= 0 ? Number(days) : 30;
  var sheet = tab_(COUNTS);
  var count = sheet.getLastRow() - 1;
  return summarize_(count > 0 ? sheet.getRange(2, 1, count, 4).getValues() : [], days, today_());
}

function summarize_(rows, days, today) {
  var from = shift_(today, 1 - days);
  var before = shift_(from, -days);
  var first = rows.reduce(function (min, row) { return !min || row[0] < min ? String(row[0]) : min; }, "");
  var now = { views: 0, visits: 0, forms: 0 };
  var last = { views: 0, visits: 0, forms: 0 };
  var lists = { page: {}, source: {}, device: {}, form: {} };
  var total = { page: "views", source: "visits", form: "forms" };
  var daily = [];
  var index = {};
  for (var i = 0; i < days; i++) {
    var day = shift_(from, i);
    index[day] = i;
    daily.push({ day: day, visits: 0, views: 0 });
  }
  rows.forEach(function (row) {
    var day = String(row[0]), what = row[1], name = row[2], n = Number(row[3]) || 0;
    if (!lists[what] || day < before || day > today) return;
    if (day < from) { if (total[what]) last[total[what]] += n; return; }
    lists[what][name] = (lists[what][name] || 0) + n;
    if (total[what]) now[total[what]] += n;
    if (what === "page") daily[index[day]].views += n;
    if (what === "source") daily[index[day]].visits += n;
  });
  var sorted = function (list) {
    return Object.keys(list).map(function (name) { return { name: name, count: list[name] }; })
      .sort(function (a, b) { return b.count - a.count || (a.name < b.name ? -1 : 1); });
  };
  return {
    first: first,
    totals: now,
    // A comparison needs a full earlier period to compare with.
    previous: first && first <= before ? last : null,
    daily: daily.filter(function (d) { return first && d.day >= first; }),
    pages: sorted(lists.page), sources: sorted(lists.source), devices: sorted(lists.device), forms: sorted(lists.form)
  };
}

/** Turns a message into the totals it adds to. Anything unexpected is dropped. */
function read_(data) {
  if (Object.prototype.hasOwnProperty.call(FORM_NAMES, data.form)) return [["form", FORM_NAMES[data.form]]];
  if (typeof data.page !== "string" || !/^\/[a-z0-9\/-]{0,70}$/.test(data.page)) return [];
  var names = [["page", data.page]];
  if (SOURCES.indexOf(data.source) >= 0 && DEVICES.indexOf(data.device) >= 0) names.push(["source", data.source], ["device", data.device]);
  return names;
}

function add_(names) {
  var sheet = tab_(COUNTS);
  var today = today_();
  var end = sheet.getLastRow();
  // Rows are in day order, so today's are always the last ones.
  var start = Math.max(2, end - MAX_NAMES - 20);
  var rows = end >= 2 ? sheet.getRange(start, 1, end - start + 1, 4).getValues() : [];
  var isNew = !rows.length || String(rows[rows.length - 1][0]) !== today;
  var todays = rows.filter(function (row) { return String(row[0]) === today; });
  if (todays.reduce(function (sum, row) { return sum + (Number(row[3]) || 0); }, 0) >= MAX_PER_DAY) return;
  names.forEach(function (pair) {
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === today && rows[i][1] === pair[0] && rows[i][2] === pair[1]) {
        rows[i][3] = (Number(rows[i][3]) || 0) + 1;
        sheet.getRange(start + i, 4, 1, 1).setValues([[rows[i][3]]]);
        return;
      }
    }
    if (todays.length >= MAX_NAMES) return;
    var row = [today, pair[0], pair[1], 1];
    rows.push(row);
    todays.push(row);
    // A new tab has 1,000 rows. After that each one needs adding.
    if (start + rows.length - 1 > sheet.getMaxRows()) sheet.insertRowAfter(sheet.getMaxRows());
    sheet.getRange(start + rows.length - 1, 1, 1, 4).setNumberFormats([["@", "@", "@", "0"]]).setValues([row]);
  });
  if (isNew) prune_(sheet, today);
  SpreadsheetApp.flush();
}

/** Once a day, deletes totals older than MONTHS_KEPT. */
function prune_(sheet, today) {
  var limit = new Date(today + "T12:00:00Z");
  limit.setUTCMonth(limit.getUTCMonth() - MONTHS_KEPT);
  var oldest = limit.toISOString().slice(0, 10);
  var count = sheet.getLastRow() - 1;
  if (count < 1) return;
  var days = sheet.getRange(2, 1, count, 1).getValues();
  var old = 0;
  while (old < days.length && String(days[old][0]) < oldest) old++;
  if (old) sheet.deleteRows(2, old);
}

/** The owner, plus any U-M address in the "Who can view" tab. */
function allowed_() {
  var email = String(Session.getActiveUser().getEmail() || "").toLowerCase();
  if (!/@umich\.edu$/.test(email)) return false;
  if (email === String(Session.getEffectiveUser().getEmail()).toLowerCase()) return true;
  var sheet = tab_(VIEWERS);
  var count = sheet.getLastRow() - 1;
  return count > 0 && sheet.getRange(2, 1, count, 1).getValues().some(function (row) { return String(row[0]).trim().toLowerCase() === email; });
}

function today_() { return Utilities.formatDate(new Date(), ZONE, "yyyy-MM-dd"); }

function shift_(day, by) {
  var date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + by);
  return date.toISOString().slice(0, 10);
}

function tab_(spec) {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(spec.tab);
  if (sheet) return sheet;
  sheet = book.insertSheet(spec.tab);
  sheet.getRange(1, 1, 1, spec.headers.length).setValues([spec.headers]).setFontWeight("bold").setBackground("#0A3658").setFontColor("#FFFFFF");
  sheet.setFrozenRows(1);
  sheet.setColumnWidths(1, spec.headers.length, 200);
  return sheet;
}
