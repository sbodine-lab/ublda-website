/**
 * UBLDA website forms. Bound to the private "UBLDA website forms" Google Sheet.
 *
 * The site (src/features/equator/SiteForm.tsx) posts JSON here. Each form gets
 * its own tab, and the person who deployed the script is emailed about
 * partner, contact and consulting entries. Membership sign-ups go to the Sheet
 * without an email. Setup and maintenance: docs/forms.md.
 *
 * A coffee chat request also emails the member it is for. Their addresses are
 * in the "Coffee chat members" tab.
 *
 * Nothing in this file is secret. The web app adds rows and returns one thing,
 * the names of the members taking coffee chats.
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
    fields: ["member", "slot", "name", "uniqname", "topic"],
    required: ["member", "slot", "name", "uniqname"],
    notify: false
  }
};
var MEMBERS_TAB = "Coffee chat members";
var MEMBERS_HEADERS = ["Member", "Email"];
/** Requests one student can send, and one member can get, in 24 hours. */
var ASKS_A_DAY = 3;
var ASKED_A_DAY = 8;
var LIMITS = { topic: 300, message: 4000, interest: 2000, problem: 2000, accommodations: 1500, resume: 400 };
var MAX_PER_TEN_MINUTES = 150;

/** Run once from the editor. Makes the tabs and asks for permission. */
function setup() {
  Object.keys(FORMS).forEach(function (id) { tab_(FORMS[id]); });
  membersTab_();
  Logger.log("Ready. Notifications go to " + Session.getEffectiveUser().getEmail());
}

function doGet(e) {
  if (e && e.parameter && e.parameter.coffee) {
    return reply_({ ok: true, members: members_().map(function (m) { return m.name; }) });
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
      if (data.form === "coffee") return reply_(ask_(form, entry));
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

/** Everyone with a usable address. Clear an address to take someone off. */
function members_() {
  return rows_(membersTab_(), 2).map(function (row) {
    return { name: clean_(row[0], 80), email: clean_(row[1], 120) };
  }).filter(function (m) { return m.name && /^[^\s@,;]+@[^\s@,;]+$/.test(m.email); });
}

/** Emails one member a request for a day and time, then saves it. */
function ask_(form, entry) {
  var member = members_().filter(function (m) { return m.name === entry.member; })[0];
  if (!member) return { ok: false, error: "That member isn't taking coffee chats right now." };
  // The day and time are Ann Arbor time, written like 2027-01-25T14:00.
  var zone = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  var start = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(entry.slot) ? Utilities.parseDate(entry.slot, zone, "yyyy-MM-dd'T'HH:mm") : null;
  if (!start || start.getTime() < Date.now() || start.getTime() > Date.now() + 100 * 86400000)
    return { ok: false, error: "Pick another day.", fields: ["slot"] };

  var today = rows_(tab_(form), 5).filter(function (row) { return row[0] instanceof Date && Date.now() - row[0].getTime() < 86400000; });
  if (today.filter(function (row) { return row[4] === entry.uniqname; }).length >= ASKS_A_DAY)
    return { ok: false, error: "You can send " + ASKS_A_DAY + " requests a day." };
  if (today.filter(function (row) { return row[1] === entry.member; }).length >= ASKED_A_DAY)
    return { ok: false, error: first_(entry.member) + " has a lot of requests today." };

  var student = entry.uniqname + "@umich.edu";
  var when = Utilities.formatDate(start, zone, "EEEE, MMMM d 'at' h:mm a");
  var stamp = function (ms) { return Utilities.formatDate(new Date(ms), "UTC", "yyyyMMdd'T'HHmmss'Z'"); };
  // The request is the point, so nothing is saved unless it goes out.
  try {
    MailApp.sendEmail({
      to: member.email,
      replyTo: student,
      name: "UBLDA",
      subject: ("Coffee chat request from " + entry.name + " for " + when).replace(/[\r\n]+/g, " "),
      body: [
        "Hi " + first_(member.name) + ",",
        entry.name + " would like to get coffee with you and suggested " + when + ".",
        entry.topic ? "What they'd like to talk about: " + entry.topic : "",
        "Reply to this email to say yes or suggest another time. Your reply goes to " + first_(entry.name) + " at " + student + ".",
        "If the time works, this link adds it to your calendar and invites " + first_(entry.name) + ":\nhttps://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
          encodeURIComponent("Coffee chat: " + first_(member.name) + " and " + first_(entry.name)) +
          "&dates=" + stamp(start.getTime()) + "/" + stamp(start.getTime() + 30 * 60000) + "&add=" + encodeURIComponent(student)
      ].filter(String).join("\n\n")
    });
  } catch (error) {
    console.error("Coffee chat request failed: " + error);
    return { ok: false, error: "That request didn't send." };
  }
  save_(form, entry);
  return { ok: true };
}

function rows_(sheet, columns) {
  var count = sheet.getLastRow() - 1;
  return count > 0 ? sheet.getRange(2, 1, count, columns).getValues() : [];
}

function membersTab_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(MEMBERS_TAB) || newTab_(MEMBERS_TAB, MEMBERS_HEADERS);
}

function first_(name) { return name.split(/\s+/)[0]; }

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
  return { way: "Interested in", interest: "Why UBLDA", problem: "Problem to solve", school: "School or college", slot: "Suggested time" }[key] ||
    key.charAt(0).toUpperCase() + key.slice(1);
}

function reply_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}
