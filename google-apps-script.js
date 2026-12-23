/**
 * UBLDA website forms. Bound to the private "UBLDA website forms" Google Sheet.
 *
 * The site (src/features/equator/SiteForm.tsx) posts JSON here. Each form gets
 * its own tab, and the person who deployed the script is emailed about
 * partner, contact and consulting entries. Membership sign-ups go to the Sheet
 * without an email. Setup and maintenance: docs/forms.md.
 *
 * Nothing in this file is secret. The web app only adds rows and never returns
 * anything from the Sheet.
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
  }
};
/** The most characters an answer can have. The rest are capped at 200. */
var LIMITS = { message: 4000, interest: 2000, problem: 2000, accommodations: 1500, resume: 400 };
/** Counted for each form, so junk sent to one leaves the others open. */
var MAX_PER_TEN_MINUTES = 150;
/** Later entries in the same hour are saved without an email of their own. */
var MAX_EMAILS_PER_HOUR = 20;
/** An identical entry within this many seconds is a second try, not a second person. */
var REPEAT_SECONDS = 21600;

/** Run once from the editor. Makes the tabs and asks for permission. */
function setup() {
  Object.keys(FORMS).forEach(function (id) { tab_(FORMS[id]); });
  Logger.log("Ready. Notifications go to " + Session.getEffectiveUser().getEmail());
}

/** Never says ok, so nothing can take a visit for a saved entry. */
function doGet() {
  return reply_({ service: "UBLDA forms" });
}

function doPost(e) {
  try {
    var data = read_(e);
    var form = Object.prototype.hasOwnProperty.call(FORMS, data.form) ? FORMS[data.form] : null;
    if (!form) return reply_({ ok: false, error: "Unknown form." });

    // A hidden field people never see, and a form sent faster than anyone can
    // type. Both answer as if they worked so a bot learns nothing.
    if (clean_(data.website) || Number(data.seconds) < 3) return reply_({ ok: true });

    var entry = {};
    form.fields.forEach(function (key) { entry[key] = clean_(data[key]); });
    if (entry.uniqname) entry.uniqname = entry.uniqname.toLowerCase().replace(/@umich\.edu$/, "");

    var missing = form.required.filter(function (key) { return !entry[key]; });
    if (missing.length) return reply_({ ok: false, error: "Please fill in every required field.", fields: missing });
    var tooLong = form.fields.filter(function (key) { return entry[key].length > (LIMITS[key] || 200); });
    if (tooLong.length) return reply_({ ok: false, error: "Keep this to " + (LIMITS[tooLong[0]] || 200) + " characters.", fields: tooLong.slice(0, 1) });
    if ("uniqname" in entry && !/^[a-z]{3,8}$/.test(entry.uniqname))
      return reply_({ ok: false, error: "Enter your uniqname, the part before @umich.edu.", fields: ["uniqname"] });
    if ("email" in entry && !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(entry.email))
      return reply_({ ok: false, error: "Enter a full email address.", fields: ["email"] });

    // One at a time. The site gives up after a minute, so waiting much longer
    // would save an entry after the visitor was told it didn't send.
    var busy = { ok: false, error: "The form is busy. Please try again in a few minutes." };
    var repeat = repeatKey_(form, entry);
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(30000)) return reply_(busy);
    try {
      if (CacheService.getScriptCache().get(repeat)) return reply_({ ok: true });
      if (count_("count-" + form.tab, 600) > MAX_PER_TEN_MINUTES) return reply_(busy);
      save_(form, entry);
      remember_(repeat);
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

/** Anything that isn't an entry is dropped before it can reach the log. */
function read_(e) {
  try {
    return JSON.parse(e.postData.contents) || {};
  } catch (error) {
    return {};
  }
}

/** Always adds a row, so nobody can overwrite another person's entry. */
function save_(form, entry) {
  var sheet = tab_(form);
  var row = [new Date()].concat(form.fields.map(function (key) { return cell_(entry[key]); }));
  var last = sheet.getLastRow();
  // A new tab has 1,000 rows. After that each entry needs one added.
  if (last >= sheet.getMaxRows()) sheet.insertRowAfter(last);
  sheet.getRange(last + 1, 1, 1, row.length).setValues([row]);
  SpreadsheetApp.flush();
}

/** An email failure never loses an entry: the row is already saved. */
function notify_(form, entry) {
  try {
    var number = count_("emails", 3600);
    if (number > MAX_EMAILS_PER_HOUR + 1) return;
    if (number > MAX_EMAILS_PER_HOUR) return email_("many entries this hour", "The forms got more than " + MAX_EMAILS_PER_HOUR + " entries in an hour. The rest of this hour's are saved without an email. Check the Sheet for spam.");

    var body = form.fields.filter(function (key) { return entry[key]; }).map(function (key) {
      return label_(key) + ": " + entry[key];
    }).join("\n\n");
    var subject = form.tab + ": " + (entry.organization || entry.topic || entry.name).replace(/[\r\n]+/g, " ");
    try {
      email_(subject, body, entry.email || entry.uniqname + "@umich.edu");
    } catch (error) {
      // Google can refuse a reply address. The entry still deserves its email.
      email_(subject, body);
    }
  } catch (error) {
    // The message can quote the sender's address, so only its kind is logged.
    console.error("Saved, but the notification failed: " + (error && error.name));
  }
}

function email_(subject, body, replyTo) {
  var message = {
    to: Session.getEffectiveUser().getEmail(),
    subject: "UBLDA website, " + subject,
    body: body + "\n\nAll entries: " + SpreadsheetApp.getActiveSpreadsheet().getUrl()
  };
  if (replyTo) message.replyTo = replyTo;
  MailApp.sendEmail(message);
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

/** Lets a second try at the same entry answer ok without a second row. */
function remember_(repeat) {
  try {
    CacheService.getScriptCache().put(repeat, "1", REPEAT_SECONDS);
  } catch (error) {
    console.error("Saved, but a second try would add another row: " + (error && error.name));
  }
}

/** Adds one to a running count that starts again every `seconds`. */
function count_(name, seconds) {
  var cache = CacheService.getScriptCache();
  var key = name + "-" + Math.floor(Date.now() / 1000 / seconds);
  var count = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(count), seconds * 2);
  return count;
}

/** A short code for an entry. The answers can't be read back from it. */
function repeatKey_(form, entry) {
  var text = JSON.stringify([form.tab, entry]);
  return "sent-" + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8));
}

/** The apostrophe keeps an answer as the text someone typed. Without it Sheets
    runs one that starts like a formula and turns "Jan 5" or "1/2" into a date. */
function cell_(value) {
  return /^[^a-z]|\d|^(true|false)$/i.test(value) ? "'" + value : value;
}

function clean_(value) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
}

function label_(key) {
  return { way: "Interested in", interest: "Why UBLDA", problem: "Problem to solve", school: "School or college" }[key] ||
    key.charAt(0).toUpperCase() + key.slice(1);
}

function reply_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}
