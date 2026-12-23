/** @OnlyCurrentDoc  (limits the script to THIS spreadsheet only; keep this line first) */

/**
 * APTCODER website forms → Google Sheet + email notifications.
 *
 * Account: hello@aptcoder.com owns the sheet, publishes this script and sends every email (team
 * notifications and customer confirmations).
 *
 * To update it:
 *   1. Anyone who can edit the sheet: Extensions → Apps Script, replace everything there with this
 *      file and save. Saving alone does not change the live forms.
 *   2. Signed in as hello@aptcoder.com: Deploy → Manage deployments → Edit (pencil) → Version: New
 *      version → Deploy. This keeps the web app URL. The live forms use the new script from then.
 *      ("New deployment" would make a new URL, which would have to go into SHEET_FORMS_URL.)
 * New tabs are created with their first submission, and a setting that is not in the Settings tab
 * uses the value in SETTINGS below, so nothing else has to be run.
 *
 * The "Website Forms" menu in the sheet (each item runs as the person who clicks it):
 *   - "Set up tabs"            – creates all tabs now and adds missing settings (safe to run again).
 *   - "Send test email"        – sends a sample team notification.
 *   - "Send test confirmation" – sends a sample customer confirmation (with the BCC).
 *
 * Every submission:
 *   - is added as a new row in its form's tab (with date/time),
 *   - emails the team addresses listed in Settings for that form,
 *   - emails the visitor a confirmation with the details they sent (in Hindi if they used the site in Hindi), when
 *     confirmations are switched on in Settings, with a hidden copy (BCC) to the addresses in
 *     "Confirmation BCC" (the sales team), so the customer does not see them. Free Class requests always include an email
 *     address (the website requires it, and so does this script); the other forms ask for one too.
 * The website shows "received" only when this script answers { ok: true }, i.e. after the row
 * was saved. A failed email never loses the row.
 */

/** The forms on the website: tab name, columns (label + field name sent by the website). */
const FORMS = {
  free_class: {
    tab: "Free Class",
    title: "Free class request",
    titleHi: "मुफ़्त क्लास का अनुरोध",
    nameField: "parentName",
    // A request without these is refused (the website requires them too), so every request can
    // be followed up and every parent gets the confirmation email.
    required: ["studentName", "grade", "parentName", "mobile", "email"],
    columns: [
      ["Student's Name", "studentName"],
      ["Grade", "grade"],
      ["Parent/Guardian Name", "parentName"],
      ["Mobile", "mobile"],
      ["Email", "email"],
      ["City", "city"],
      ["Interested In", "interest"],
      ["Class Language", "language"],
      ["Preferred Time", "preferredTime"], // e.g. "Sat, 26 December 2026, 10:00 AM (IST)"
      ["Message", "message"],
    ],
    thanks:
      "Thank you for requesting a free APTCODER class for {studentName}{courseNote}. Our team will contact you on {mobile} to schedule it.",
    thanksHi:
      "{studentName} के लिए APTCODER की मुफ़्त क्लास{courseNote} का अनुरोध करने के लिए धन्यवाद। हमारी टीम क्लास तय करने के लिए आपसे {mobile} पर संपर्क करेगी।",
  },
  course_registration: {
    tab: "Course Registration",
    title: "Course registration",
    titleHi: "कोर्स पंजीकरण",
    // The team email names the student. The form does not ask for the parent's name, so the
    // confirmation (sent to the parent) opens with a plain "Hello,".
    nameField: "studentName",
    greetByName: false,
    required: ["studentName", "grade", "courseTitle", "email", "mobile"],
    columns: [
      ["Course", "courseTitle"],
      ["Course ID", "courseId"],
      ["Student's Name", "studentName"],
      ["Grade", "grade"],
      ["Parent Email", "email"],
      ["Mobile", "mobile"],
    ],
    thanks:
      "Thank you for registering {studentName} for {courseTitle} ({grade}) at APTCODER. Our team will contact you on {mobile} to help you get started.",
    thanksHi:
      "APTCODER के {courseTitle} कोर्स के लिए {studentName} का पंजीकरण करने के लिए धन्यवाद। शुरुआत करने में मदद के लिए हमारी टीम आपसे {mobile} पर संपर्क करेगी।",
  },
  kcc: {
    tab: "KCC",
    title: "KCC registration",
    titleHi: "KCC पंजीकरण",
    nameField: "parentName",
    columns: [
      ["Student's Full Name", "studentName"],
      ["Parent/Guardian Name", "parentName"],
      ["Grade", "grade"],
      ["School", "school"],
      ["Mobile", "mobile"],
      ["Email", "email"],
      ["City", "city"],
    ],
    thanks:
      "Thank you for registering {studentName} for the Kids Coding Community (KCC). Our team will get in touch with you shortly.",
    thanksHi:
      "किड्स कोडिंग कम्युनिटी (KCC) के लिए {studentName} का पंजीकरण करने के लिए धन्यवाद। हमारी टीम जल्द ही आपसे संपर्क करेगी।",
  },
  contact: {
    tab: "Contact",
    title: "Contact message",
    titleHi: "संपर्क संदेश",
    nameField: "fullName",
    columns: [
      ["Full Name", "fullName"],
      ["Email", "email"],
      ["Phone", "phone"],
      ["I am a", "role"],
      ["Regarding", "topic"],
      ["Message", "message"],
    ],
    thanks: "Thank you for contacting APTCODER. We have received your message and will reply soon.",
    thanksHi: "APTCODER से संपर्क करने के लिए धन्यवाद। हमें आपका संदेश मिल गया है और हम जल्द जवाब देंगे।",
  },
  school_kit: {
    tab: "School Kit",
    title: "School Sales Kit request",
    titleHi: "स्कूल सेल्स किट का अनुरोध",
    nameField: "fullName",
    columns: [
      ["Full Name", "fullName"],
      ["Work Email", "email"],
      ["School / Institution", "school"],
      ["Role", "role"],
    ],
    thanks:
      "Thank you for your interest in APTCODER for {school}. Our team will send you the school information and get in touch.",
    thanksHi:
      "{school} के लिए APTCODER में रुचि दिखाने के लिए धन्यवाद। हमारी टीम आपको स्कूल की जानकारी भेजेगी और संपर्क करेगी।",
  },
  recorded_class: {
    tab: "Recorded Class",
    title: "Free recorded class lead",
    titleHi: "मुफ़्त रिकॉर्डेड क्लास",
    nameField: "parentName",
    columns: [
      ["Parent/Guardian Name", "parentName"],
      ["Email", "email"],
      ["Child's Grade", "grade"],
      ["Previous Experience", "experience"],
      ["Interests", "interest"],
    ],
    thanks: "Thank you for your interest in APTCODER. Our team will be in touch with a suitable class for your child.",
    thanksHi: "APTCODER में रुचि के लिए धन्यवाद। हमारी टीम आपके बच्चे के लिए उपयुक्त क्लास के साथ संपर्क करेगी।",
  },
};

/** The field names in the Hindi confirmation email. */
const LABELS_HI = {
  courseTitle: "कोर्स",
  studentName: "छात्र का नाम",
  grade: "ग्रेड",
  parentName: "माता-पिता/अभिभावक का नाम",
  fullName: "पूरा नाम",
  mobile: "मोबाइल",
  phone: "फ़ोन",
  email: "ईमेल",
  city: "शहर",
  school: "स्कूल / संस्थान",
  interest: "रुचि का विषय",
  language: "क्लास की भाषा",
  preferredTime: "पसंदीदा समय",
  experience: "पिछला अनुभव",
  role: "भूमिका",
  topic: "विषय",
  message: "संदेश",
};

/** Columns added to every tab, after the form's own columns. */
const EXTRA_COLUMNS = ["Site Language", "Page", "Team Email", "Confirmation Email"];

const SETTINGS_TAB = "Settings";
const SETTINGS = [
  ["Setting", "Value", "Notes"],
  ["Sender name", "APTCODER", "Name shown on all emails."],
  ["Reply-to address", "hello@aptcoder.com", "Where customers' replies to confirmation emails go."],
  ["Send customer confirmations", "Yes", "Yes or No."],
  [
    "Confirmation BCC",
    "shubham.s@aptcoder.in",
    "Hidden copy of every customer confirmation (sales). Comma-separated. Empty = no BCC.",
  ],
  ["Team emails: Free Class", "hello@aptcoder.com", "Comma-separated addresses. Empty = no team email."],
  ["Team emails: Course Registration", "hello@aptcoder.com", "Registrations from course pages."],
  ["Team emails: KCC", "hello@aptcoder.com", ""],
  ["Team emails: Contact", "hello@aptcoder.com", ""],
  ["Team emails: School Kit", "hello@aptcoder.com", ""],
  ["Team emails: Recorded Class", "hello@aptcoder.com", ""],
];

// ── Website endpoint ──────────────────────────────────────────────────────────────────────────

/**
 * Opening the web app URL in a browser shows this, which confirms the deployment works. The list
 * of forms shows which version is live: "course_registration" is in it since 22 Dec 2026.
 */
function doGet() {
  return json({ ok: true, service: "APTCODER website forms", forms: Object.keys(FORMS) });
}

/** The website posts { form, data, lang, page } as JSON (sent as text/plain). */
function doPost(e) {
  let body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return json({ ok: false, reason: "invalid" });
  }
  const form = FORMS[body.form];
  const data = body.data && typeof body.data === "object" ? body.data : null;
  if (!form || !data) return json({ ok: false, reason: "invalid" });

  // Spam trap: the website's hidden "website" field is only ever filled by bots.
  if (clean(data.website)) return json({ ok: true });

  const lang = body.lang === "hi" ? "hi" : "en";
  const values = form.columns.map(([, key]) => clean(data[key]).slice(0, 2000));
  const page = clean(body.page).slice(0, 300);
  if (!values.some(Boolean)) return json({ ok: false, reason: "invalid" });
  const required = form.required || [];
  if (required.some((key) => !clean(data[key]))) return json({ ok: false, reason: "invalid" });
  if (required.includes("email") && !isEmail(clean(data.email))) {
    return json({ ok: false, reason: "invalid" });
  }

  // 1. Save the row (the part that must succeed).
  let sheet, row;
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    sheet = ensureTab(form);
    sheet.appendRow([
      new Date(),
      ...values.map(forSheet),
      lang === "hi" ? "Hindi" : "English",
      forSheet(page),
      "",
      "",
    ]);
    row = sheet.getLastRow();
  } catch (err) {
    console.error("Could not save submission: " + err);
    return json({ ok: false, reason: "failed" });
  } finally {
    lock.releaseLock();
  }

  // 2. Emails (a failure here is recorded on the row, never loses the submission).
  const settings = readSettings();
  const fields = {};
  form.columns.forEach(([, key], i) => (fields[key] = values[i]));
  const statusCol = 1 + form.columns.length + EXTRA_COLUMNS.indexOf("Team Email") + 1;

  sheet.getRange(row, statusCol).setValue(sendTeamEmail(form, fields, lang, page, sheet, row, settings));
  sheet.getRange(row, statusCol + 1).setValue(sendConfirmation(form, fields, lang, settings));

  return json({ ok: true });
}

// ── Emails ────────────────────────────────────────────────────────────────────────────────────

function sendTeamEmail(form, fields, lang, page, sheet, row, settings) {
  const to = settings["Team emails: " + form.tab];
  if (!to) return "Not set";
  try {
    const name = fields[form.nameField] || "Website visitor";
    const details = form.columns.map(([label, key]) => [label, fields[key] || "Not given"]);
    const link = `${SpreadsheetApp.getActiveSpreadsheet().getUrl()}#gid=${sheet.getSheetId()}&range=A${row}`;
    MailApp.sendEmail({
      to,
      subject: `New ${form.title}: ${name}`,
      name: settings["Sender name"] || "APTCODER",
      ...(isEmail(fields.email) ? { replyTo: fields.email } : {}),
      htmlBody:
        `<p>A new <b>${esc(form.title)}</b> came in from the website${lang === "hi" ? " (Hindi)" : ""}.</p>` +
        detailsTable(details) +
        (page ? `<p style="color:#6b7280;font-size:12px">Page: ${esc(page)}</p>` : "") +
        `<p><a href="${link}">Open in the sheet</a></p>`,
    });
    return "Sent";
  } catch (err) {
    console.error("Team email failed: " + err);
    return "Failed: " + String(err).slice(0, 100);
  }
}

function sendConfirmation(form, fields, lang, settings) {
  if (String(settings["Send customer confirmations"] || "").toLowerCase() !== "yes") return "Off";
  if (!isEmail(fields.email)) return "No email given";
  try {
    const hi = lang === "hi";
    const name = form.greetByName === false ? "" : fields[form.nameField] || "";
    const greeting = hi ? (name ? `नमस्ते ${name},` : "नमस्ते,") : name ? `Hi ${name},` : "Hello,";
    const message = fill(hi ? form.thanksHi : form.thanks, {
      ...fields,
      courseNote: courseNote(fields.interest),
    });
    const signOff = hi ? "धन्यवाद,<br>टीम APTCODER" : "Warm regards,<br>Team APTCODER";
    const replyTo = settings["Reply-to address"];
    // Sales gets a hidden copy: the customer sees only their own address.
    const bcc = emailList(settings["Confirmation BCC"]);
    MailApp.sendEmail({
      to: fields.email,
      ...(bcc ? { bcc } : {}),
      subject: hi ? `हमें आपका ${form.titleHi} मिल गया है` : `We've received your ${form.title.toLowerCase()}`,
      name: settings["Sender name"] || "APTCODER",
      ...(isEmail(replyTo) ? { replyTo } : {}),
      htmlBody:
        `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111827">` +
        `<p>${esc(greeting)}</p><p>${esc(message)}</p>` +
        `<p style="margin-bottom:4px">${hi ? "आपने ये जानकारी भेजी है:" : "The details you sent us:"}</p>` +
        detailsTable(visitorDetails(form, fields, hi)) +
        `<p>${hi ? "कुछ गलत हो तो इसी ईमेल का जवाब दें।" : "If anything is wrong, just reply to this email."}</p>` +
        `<p>${signOff}</p></div>`,
    });
    return bcc ? "Sent (BCC: " + bcc + ")" : "Sent";
  } catch (err) {
    console.error("Confirmation email failed: " + err);
    return "Failed: " + String(err).slice(0, 100);
  }
}

// ── Sheet setup (menu) ───────────────────────────────────────────────────────────────────────

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Website Forms")
    .addItem("Set up tabs", "setUpTabs")
    .addItem("Send test email", "sendTestEmail")
    .addItem("Send test confirmation", "sendTestConfirmation")
    .addToUi();
}

/** Creates the Settings tab and one tab per form, with headers. Safe to run more than once. */
function setUpTabs() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let settings = ss.getSheetByName(SETTINGS_TAB);
  if (!settings) {
    settings = ss.insertSheet(SETTINGS_TAB, 0);
    settings.getRange(1, 1, SETTINGS.length, 3).setValues(SETTINGS);
    settings.getRange(1, 1, 1, 3).setFontWeight("bold").setBackground("#FFE8E0");
    settings.setColumnWidth(1, 240).setColumnWidth(2, 360).setColumnWidth(3, 380);
    settings.setFrozenRows(1);
  } else {
    // An existing Settings tab keeps its values; settings added in a newer version are appended.
    const existing = settings
      .getRange(1, 1, Math.max(settings.getLastRow(), 1), 1)
      .getValues()
      .map(([key]) => String(key).trim());
    SETTINGS.slice(1)
      .filter(([key]) => !existing.includes(key))
      .forEach((row) => settings.appendRow(row));
  }
  Object.keys(FORMS).forEach((key) => {
    const sheet = ensureTab(FORMS[key]);
    // Tabs made before the website said "Grade" have the older heading.
    FORMS[key].columns.forEach(([label], i) => {
      const heading = sheet.getRange(1, i + 2);
      if (label === "Grade" && heading.getValue() === "Class/Grade") heading.setValue(label);
    });
  });
  // Remove the empty default "Sheet1" if it is still there.
  const blank = ss.getSheetByName("Sheet1");
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
  SpreadsheetApp.getUi().alert("Tabs are ready. Now fill in the Settings tab.");
}

/** Sends a sample team email to the Free Class team addresses, to check delivery. */
function sendTestEmail() {
  const settings = readSettings();
  const to = settings["Team emails: Free Class"];
  if (!to) {
    SpreadsheetApp.getUi().alert('Add an address next to "Team emails: Free Class" in Settings first.');
    return;
  }
  MailApp.sendEmail({
    to,
    subject: "APTCODER website forms: test email",
    name: settings["Sender name"] || "APTCODER",
    htmlBody: "<p>This is a test. Website form notifications will arrive like this.</p>",
  });
  SpreadsheetApp.getUi().alert("Test email sent to: " + to);
}

/**
 * Sends a sample customer confirmation (Free Class, English) to the "Reply-to address", with the
 * "Confirmation BCC" copy, so both inboxes can check delivery.
 */
function sendTestConfirmation() {
  const settings = readSettings();
  const to = settings["Reply-to address"];
  if (!isEmail(to)) {
    SpreadsheetApp.getUi().alert('Add an address next to "Reply-to address" in Settings first.');
    return;
  }
  const result = sendConfirmation(
    FORMS.free_class,
    {
      studentName: "Test Student",
      grade: "Grade 5",
      parentName: "Test Parent",
      mobile: "+91 00000 00000",
      email: to,
      city: "Delhi",
      interest: "Coding Fundamentals (CRS-001)",
      language: "English",
      preferredTime: "Sat, 26 December 2026, 10:00 AM (IST)",
    },
    "en",
    { ...settings, "Send customer confirmations": "Yes" },
  );
  SpreadsheetApp.getUi().alert("Test confirmation to " + to + ": " + result);
}

function ensureTab(form) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(form.tab);
  if (!sheet) {
    sheet = ss.insertSheet(form.tab);
    const headers = ["Submitted At", ...form.columns.map(([label]) => label), ...EXTRA_COLUMNS];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold").setBackground("#FFE8E0");
    sheet.setFrozenRows(1);
    sheet.getRange("A:A").setNumberFormat("dd mmm yyyy, hh:mm");
  }
  return sheet;
}

function readSettings() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SETTINGS_TAB);
  // Settings that are not in the tab (added in a newer script) use their standard value. A setting
  // that is there but left empty stays empty.
  const result = {};
  SETTINGS.slice(1).forEach(([key, value]) => (result[key] = value));
  if (!sheet) return result;
  sheet
    .getRange(2, 1, Math.max(sheet.getLastRow() - 1, 1), 2)
    .getValues()
    .forEach(([key, value]) => {
      if (key) result[String(key).trim()] = String(value).trim();
    });
  return result;
}

// ── Helpers ───────────────────────────────────────────────────────────────────────────────────

function json(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

/** Text from the website, trimmed. */
function clean(value) {
  return value === undefined || value === null ? "" : String(value).trim();
}

/** Stored as plain text: a leading = + - @ (e.g. "+91…") is never treated as a formula. */
function forSheet(text) {
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ""));
}

/** "a@x.com, b@y.com" → the valid addresses, comma-separated ("" when there are none). */
function emailList(value) {
  return String(value || "")
    .split(/[,;\s]+/)
    .map((part) => part.trim())
    .filter(isEmail)
    .join(",");
}

function esc(value) {
  return String(value).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

/**
 * A free class booked from a course has "Course title (CRS-001)" as its interest: the parent's
 * email then names the course (without the ID). Empty for a general request.
 */
function courseNote(interest) {
  const course = String(interest || "").match(/^(.+) \([A-Z]+-\d+\)$/);
  if (!course) return "";
  return ` (${course[1]})`;
}

/**
 * The submitted details as a table for an email: [[label, value], …]. Line breaks in a message
 * are kept.
 */
function detailsTable(rows) {
  const cells = rows.map(
    ([label, value]) =>
      `<tr><td style="padding:4px 16px 4px 0;color:#6b7280;vertical-align:top">${esc(label)}</td>` +
      `<td style="padding:4px 0;white-space:pre-line"><b>${esc(value)}</b></td></tr>`,
  );
  return `<table style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">${cells.join("")}</table>`;
}

/**
 * What the visitor filled in, for their own email: in Hindi for the Hindi site, without our course
 * IDs. Text with a web link in it is left out, so nobody can use the form to send links to
 * strangers from our address (the team's email and the Sheet still have it).
 */
function visitorDetails(form, fields, hi) {
  return form.columns
    .filter(([, key]) => key !== "courseId" && fields[key] && !/https?:|www\./i.test(fields[key]))
    .map(([label, key]) => [
      (hi && LABELS_HI[key]) || label,
      key === "interest" ? fields[key].replace(/ \([A-Z]+-\d+\)$/, "") : fields[key],
    ]);
}

function fill(template, fields) {
  return template.replace(/\{(\w+)\}/g, (_, key) => fields[key] || "");
}
