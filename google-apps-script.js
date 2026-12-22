/**
 * UBLDA website forms. Bound to the private "UBLDA website forms" Google Sheet.
 *
 * The site (src/features/equator/SiteForm.tsx) posts JSON here. Each form gets
 * its own tab, and the person who deployed the script is emailed about
 * partner, contact and consulting entries. Membership sign-ups go to the Sheet
 * without an email. Setup and maintenance: docs/forms.md.
 *
 * Coffee chats also read the "Coffee chat times" tab, where each row is one
 * member's free window. The site shows the open times, and a request emails
 * that member and the student.
 *
 * Nothing in this file is secret. The web app adds rows and returns one thing,
 * the open coffee chat times: a member's name, the time and the place.
 *
 * @OnlyCurrentDoc
 */
var FORMS = {
  membership: {
    tab: "Membership",
    fields: ["name", "uniqname", "year", "school"],
    required: ["name", "uniqname", "year", "school"],
    notify: false
  },
  consulting: {
    tab: "Consulting",
    fields: ["name", "uniqname", "year", "major", "interest", "problem", "resume", "accommodations"],
    required: ["name", "uniqname", "year", "major"],
    notify: true
  },
  partner: {
    tab: "Partners",
    fields: ["name", "organization", "email", "role", "way", "message", "timing"],
    required: ["name", "organization", "email", "way", "message"],
    notify: true
  },
  contact: {
    tab: "Contact",
    fields: ["topic", "name", "email", "message"],
    required: ["topic", "name", "email", "message"],
    notify: true
  },
  coffee: {
    tab: "Coffee chats",
    fields: ["member", "slot", "place", "name", "uniqname", "topic"],
    required: ["member", "slot", "name", "uniqname"],
    notify: false
  }
};
var TIMES_TAB = "Coffee chat times";
var TIMES_HEADERS = ["Member", "Email", "Date", "From", "To", "Place"];
var CHAT_MINUTES = 20;
/** A member gets at least this much warning. */
var NOTICE_HOURS = 12;
/** Upcoming chats one student can hold. */
var CHATS_EACH = 2;
var LIMITS = { topic: 300, message: 4000, interest: 2000, problem: 2000, accommodations: 1500, resume: 400 };
var MAX_PER_TEN_MINUTES = 150;

/** Run once from the editor. Makes the tabs and asks for permission. */
function setup() {
  Object.keys(FORMS).forEach(function (id) { tab_(FORMS[id]); });
  timesTab_();
  Logger.log("Ready. Notifications go to " + Session.getEffectiveUser().getEmail());
}

function doGet(e) {
  if (e && e.parameter && e.parameter.coffee) {
    return reply_({
      ok: true,
      minutes: CHAT_MINUTES,
      times: openTimes_().map(function (t) { return { member: t.member, slot: t.slot, place: t.place }; })
    });
  }
  return reply_({ ok: true, service: "UBLDA forms" });
}

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var form = Object.prototype.hasOwnProperty.call(FORMS, data.form) ? FORMS[data.form] : null;
    if (!form) return reply_({ ok: false, error: "Unknown form." });

    // A hidden field people never see, and a form sent faster than anyone can
    // type. Both answer as if they worked so a bot learns nothing.
    if (clean_(data.website, 200) || Number(data.seconds) < 3) return reply_({ ok: true });

    var entry = {};
    form.fields.forEach(function (key) { entry[key] = clean_(data[key], LIMITS[key] || 200); });
    if (entry.uniqname) entry.uniqname = entry.uniqname.toLowerCase().replace(/@umich\.edu$/, "");

    var missing = form.required.filter(function (key) { return !entry[key]; });
    if (missing.length) return reply_({ ok: false, error: "Please fill in every required field.", fields: missing });
    if ("uniqname" in entry && !/^[a-z]{3,8}$/.test(entry.uniqname))
      return reply_({ ok: false, error: "Enter your uniqname, the part before @umich.edu.", fields: ["uniqname"] });
    if ("email" in entry && !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(entry.email))
      return reply_({ ok: false, error: "Enter a full email address.", fields: ["email"] });

    var lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      if (tooMany_()) return reply_({ ok: false, error: "The form is busy. Please try again in a few minutes." });
      if (data.form === "coffee") return reply_(book_(form, entry));
      save_(form, entry);
    } finally {
      lock.releaseLock();
    }
    if (form.notify) notify_(form, entry);
    return reply_({ ok: true });
  } catch (error) {
    console.error(error && error.stack ? error.stack : error);
    return reply_({ ok: false, error: "That didn't save. Please try again." });
  }
}

/** Always adds a row, so nobody can overwrite another person's entry. */
function save_(form, entry) {
  var sheet = tab_(form);
  var row = [new Date()].concat(form.fields.map(function (key) { return cell_(entry[key]); }));
  sheet.getRange(sheet.getLastRow() + 1, 1, 1, row.length).setValues([row]);
  SpreadsheetApp.flush();
}

/** Every open start time: the free windows, less what is booked or too soon.
    Slots are Ann Arbor time, written like 2027-01-25T14:00. */
function openTimes_() {
  var zone = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  var soonest = Date.now() + NOTICE_HOURS * 3600000;
  var taken = {};
  chats_(zone).forEach(function (chat) { taken[chat.member + "|" + chat.slot] = true; });
  var open = [];
  rows_(timesTab_(), TIMES_HEADERS.length).forEach(function (row) {
    var member = clean_(row[0], 80), email = clean_(row[1], 120), day = day_(row[2], zone);
    var from = minutes_(row[3], zone), to = minutes_(row[4], zone);
    if (!member || !/^[^\s@,;]+@[^\s@,;]+$/.test(email) || !day || from === null || to === null) return;
    for (var at = from; at + CHAT_MINUTES <= to; at += CHAT_MINUTES) {
      var slot = day + "T" + two_(Math.floor(at / 60)) + ":" + two_(at % 60);
      var key = member + "|" + slot;
      if (taken[key] || date_(slot, zone).getTime() < soonest) continue;
      taken[key] = true;
      open.push({ member: member, email: email, slot: slot, place: clean_(row[5], 120) });
    }
  });
  return open.sort(function (a, b) { return a.slot < b.slot ? -1 : a.slot > b.slot ? 1 : 0; });
}

/** Runs inside the lock, so two students cannot take the same time. */
function book_(form, entry) {
  var zone = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  var time = openTimes_().filter(function (t) { return t.member === entry.member && t.slot === entry.slot; })[0];
  if (!time) return { ok: false, error: "That time was just taken. Please pick another.", fields: ["slot"] };
  var upcoming = chats_(zone).filter(function (chat) {
    return chat.uniqname === entry.uniqname && date_(chat.slot, zone).getTime() > Date.now();
  });
  if (upcoming.length >= CHATS_EACH)
    return { ok: false, error: "You already have " + CHATS_EACH + " coffee chats coming up." };
  entry.place = time.place;
  // The request is the point, so nothing is booked unless it goes out.
  try {
    ask_(entry, time, zone);
  } catch (error) {
    console.error("Coffee chat request failed: " + error);
    return { ok: false, error: "That request didn't send." };
  }
  save_(form, entry);
  // The chat is already booked if this one fails.
  try {
    confirm_(entry, time, zone);
  } catch (error) {
    console.error("Booked, but the student's copy failed: " + error);
  }
  return { ok: true };
}

function ask_(entry, time, zone) {
  var student = entry.uniqname + "@umich.edu";
  MailApp.sendEmail({
    to: time.email,
    replyTo: student,
    name: "UBLDA",
    subject: line_("Coffee chat request: " + entry.name + ", " + when_(time.slot, zone)),
    body: [
      "Hi " + first_(time.member) + ",",
      entry.name + " would like a coffee chat with you.",
      details_(time, zone),
      entry.topic ? "They'd like to talk about: " + entry.topic : "",
      "Add it to your calendar and invite " + first_(entry.name) + ":\n" + calendar_("Coffee chat with " + entry.name, time, student, zone),
      "If the time no longer works, reply to this email to reach " + first_(entry.name) + " at " + student + "."
    ].filter(String).join("\n\n")
  });
}

function confirm_(entry, time, zone) {
  MailApp.sendEmail({
    to: entry.uniqname + "@umich.edu",
    replyTo: time.email,
    name: "UBLDA",
    subject: line_("Your coffee chat with " + time.member + ", " + when_(time.slot, zone)),
    body: [
      "Hi " + first_(entry.name) + ",",
      "We sent " + time.member + " your coffee chat request.",
      details_(time, zone),
      "Add it to your calendar:\n" + calendar_("Coffee chat with " + time.member, time, "", zone),
      "If you need to change it, reply to this email to reach " + first_(time.member) + "."
    ].join("\n\n")
  });
}

function details_(time, zone) {
  return when_(time.slot, zone) + " (" + CHAT_MINUTES + " minutes)" + (time.place ? "\n" + time.place : "");
}

function when_(slot, zone) {
  return Utilities.formatDate(date_(slot, zone), zone, "EEEE, MMMM d 'at' h:mm a");
}

function calendar_(title, time, guest, zone) {
  var start = date_(time.slot, zone);
  var stamp = function (date) { return Utilities.formatDate(date, "UTC", "yyyyMMdd'T'HHmmss'Z'"); };
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(title) +
    "&dates=" + stamp(start) + "/" + stamp(new Date(start.getTime() + CHAT_MINUTES * 60000)) +
    (time.place ? "&location=" + encodeURIComponent(time.place) : "") +
    (guest ? "&add=" + encodeURIComponent(guest) : "");
}

/** Booked chats. Deleting a row from the tab opens its time again. */
function chats_(zone) {
  return rows_(tab_(FORMS.coffee), 7).map(function (row) {
    // Sheets may have turned the stored text into a date.
    var slot = row[2] instanceof Date ? Utilities.formatDate(row[2], zone, "yyyy-MM-dd'T'HH:mm") : String(row[2]).slice(0, 16);
    return { member: String(row[1]), slot: slot, uniqname: String(row[5]) };
  }).filter(function (chat) { return /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(chat.slot); });
}

function rows_(sheet, columns) {
  var count = sheet.getLastRow() - 1;
  return count > 0 ? sheet.getRange(2, 1, count, columns).getValues() : [];
}

function timesTab_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TIMES_TAB) || newTab_(TIMES_TAB, TIMES_HEADERS);
}

function date_(slot, zone) {
  return Utilities.parseDate(slot, zone, "yyyy-MM-dd'T'HH:mm");
}

/** Reads a date cell. Text that is not a date is skipped. */
function day_(value, zone) {
  return value instanceof Date && !isNaN(value) ? Utilities.formatDate(value, zone, "yyyy-MM-dd") : "";
}

/** Reads a time cell, or typed text such as 2pm, as minutes after midnight. */
function minutes_(value, zone) {
  var text = value instanceof Date ? Utilities.formatDate(value, zone, "H:mm") : String(value).trim().toLowerCase();
  var m = /^(\d{1,2})(?::(\d\d))?\s*([ap])?\.?(?:m\.?)?$/.exec(text);
  if (!m || (!m[2] && !m[3])) return null;
  var hour = Number(m[1]);
  if (m[3]) hour = (hour % 12) + (m[3] === "p" ? 12 : 0);
  return hour < 24 ? hour * 60 + Number(m[2] || 0) : null;
}

function two_(n) { return (n < 10 ? "0" : "") + n; }
function first_(name) { return name.split(/\s+/)[0]; }
function line_(text) { return text.replace(/[\r\n]+/g, " "); }

/** An email failure never loses an entry: the row is already saved. */
function notify_(form, entry) {
  try {
    var lines = form.fields.filter(function (key) { return entry[key]; }).map(function (key) {
      return label_(key) + ": " + entry[key];
    });
    var message = {
      to: Session.getEffectiveUser().getEmail(),
      subject: "UBLDA website, " + form.tab + ": " + (entry.organization || entry.topic || entry.name).replace(/[\r\n]+/g, " "),
      body: lines.join("\n\n") + "\n\nAll entries: " + SpreadsheetApp.getActiveSpreadsheet().getUrl()
    };
    var from = entry.email || (entry.uniqname ? entry.uniqname + "@umich.edu" : "");
    if (from) message.replyTo = from;
    MailApp.sendEmail(message);
  } catch (error) {
    console.error("Saved, but the notification failed: " + error);
  }
}

function tab_(form) {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(form.tab);
  if (sheet) return sheet;
  return newTab_(form.tab, ["Received"].concat(form.fields.map(label_)));
}

function newTab_(name, headers) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet(name);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold").setBackground("#0A3658").setFontColor("#FFFFFF");
  sheet.setFrozenRows(1);
  sheet.setColumnWidths(1, headers.length, 180);
  return sheet;
}

function tooMany_() {
  var cache = CacheService.getScriptCache();
  var key = "count-" + Math.floor(Date.now() / 600000);
  var count = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(count), 1200);
  return count > MAX_PER_TEN_MINUTES;
}

/** Text that starts like a formula is stored as plain text. */
function cell_(value) {
  return /^[=+\-@\t]/.test(value) ? "'" + value : value;
}

function clean_(value, max) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

function label_(key) {
  return { way: "Interested in", interest: "Why UBLDA", problem: "Problem to solve", school: "School or college", slot: "Time" }[key] ||
    key.charAt(0).toUpperCase() + key.slice(1);
}

function reply_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}
