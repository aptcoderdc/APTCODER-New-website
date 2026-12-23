import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { catalogueCourses } from "@/site/data/courseCatalogue";
import { freeClassCourseLabel } from "@/site/data/freeClass";
import type { SheetForms } from "./sheetForms";

/** Runs the real Apps Script file (docs/google-sheets-forms/Code.gs) against a pretend Sheet. */
type Mail = { to: string; subject: string; htmlBody: string; bcc?: string; replyTo?: string };

function startScript(existingTabs: Record<string, unknown[][]> = {}) {
  const tabs = new Map<string, unknown[][]>(Object.entries(existingTabs));
  const mails: Mail[] = [];
  const sheetFor = (name: string) => {
    const rows = tabs.get(name)!;
    const sheet: Record<string, unknown> = {
      appendRow: (row: unknown[]) => rows.push([...row]),
      getLastRow: () => rows.length,
      getSheetId: () => 1,
      setFrozenRows: () => sheet,
      setColumnWidth: () => sheet,
      getRange: (row: number | string, column = 1, height = 1, width = 1) => {
        const range: Record<string, unknown> = {
          setValues: (values: unknown[][]) => {
            values.forEach((value, i) => (rows[(row as number) - 1 + i] = [...value]));
            return range;
          },
          setValue: (value: unknown) => (rows[(row as number) - 1]![column - 1] = value),
          getValue: () => rows[(row as number) - 1]?.[column - 1] ?? "",
          getValues: () =>
            Array.from({ length: height }, (_, r) =>
              Array.from({ length: width }, (_, c) => {
                return rows[(row as number) - 1 + r]?.[column - 1 + c] ?? "";
              }),
            ),
        };
        for (const style of ["setFontWeight", "setBackground", "setNumberFormat"])
          range[style] = () => range;
        return range;
      },
    };
    return sheet;
  };
  const spreadsheet = {
    getUrl: () => "https://sheet.example",
    getSheetByName: (name: string) => (tabs.has(name) ? sheetFor(name) : null),
    insertSheet: (name: string) => (tabs.set(name, []), sheetFor(name)),
    getSheets: () => [...tabs.keys()],
  };
  const script = runInNewContext(
    `${readFileSync(resolve(__dirname, "../../../docs/google-sheets-forms/Code.gs"), "utf8")}
     ;({ doGet, doPost, setUpTabs, FORMS })`,
    {
      console,
      SpreadsheetApp: { getActiveSpreadsheet: () => spreadsheet, getUi: () => ({ alert() {} }) },
      LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
      MailApp: { sendEmail: (mail: Mail) => mails.push(mail) },
      ContentService: {
        MimeType: { JSON: "json" },
        createTextOutput: (text: string) => ({ setMimeType: () => text }),
      },
    },
  ) as {
    doGet: () => string;
    doPost: (event: unknown) => string;
    setUpTabs: () => void;
    FORMS: Record<string, { tab: string; columns: [string, string][] }>;
  };
  const post = (form: string, data: object, lang = "en") =>
    JSON.parse(
      script.doPost({ postData: { contents: JSON.stringify({ form, data, lang, page: "/x" }) } }),
    ) as { ok: boolean; reason?: string };
  /** The last row of a tab, by column heading. */
  const lastRow = (tab: string) => {
    const rows = tabs.get(tab)!;
    return Object.fromEntries(rows[0]!.map((label, i) => [label, rows.at(-1)![i]]));
  };
  return { ...script, tabs, mails, post, lastRow };
}

/** One submission per form, exactly as the website sends it (checked by the SheetForms type). */
const samples: SheetForms = {
  free_class: {
    studentName: "Asha",
    grade: "Grade 6",
    parentName: "Ravi",
    mobile: "+919876512345",
    email: "p@example.com",
    city: "Delhi",
    interest: "Python",
    language: "Hindi",
    preferredTime: "Sat, 26 December 2026, 10:00 AM (IST)",
    message: "Hi",
  },
  course_registration: {
    courseTitle: "Coding Fundamentals",
    courseId: "CRS-001",
    studentName: "Asha",
    grade: "Grade 5",
    email: "p@example.com",
    mobile: "+919876512345",
  },
  kcc: {
    studentName: "Asha",
    parentName: "Ravi",
    grade: "Grade 6",
    school: "DPS",
    mobile: "+919876512345",
    email: "p@example.com",
    city: "Delhi",
  },
  contact: {
    fullName: "Ravi",
    email: "p@example.com",
    phone: "+919876512345",
    role: "Parent",
    topic: "General Inquiry",
    message: "Hi",
  },
  school_kit: { fullName: "Ravi", email: "p@example.com", school: "DPS", role: "Principal" },
  recorded_class: {
    parentName: "Ravi",
    email: "p@example.com",
    grade: "Grade 6",
    experience: "New",
    interest: "AI",
  },
};

describe("the Google Sheet script", () => {
  it.each(Object.entries(samples))("saves every field the website sends for %s", (form, data) => {
    const script = startScript();
    script.setUpTabs();
    expect(script.post(form, data)).toEqual({ ok: true });
    const { tab, columns } = script.FORMS[form]!;
    expect(columns.map(([, key]) => key).sort()).toEqual(Object.keys(data).sort());
    const row = script.lastRow(tab);
    for (const [label, key] of columns) {
      const value = (data as Record<string, string>)[key]!;
      // A leading + is stored with a quote so the Sheet does not read it as a formula.
      expect(row[label]).toBe(value.startsWith("+") ? `'${value}` : value);
    }
    expect(row["Team Email"]).toBe("Sent");
    expect(row["Confirmation Email"]).toBe("Sent (BCC: shubham.s@aptcoder.in)");
    expect(script.mails.map((mail) => mail.to)).toEqual(["hello@aptcoder.com", "p@example.com"]);
  });

  it("knows exactly the forms the website has, and lists them at its URL", () => {
    const script = startScript();
    expect(Object.keys(script.FORMS).sort()).toEqual(Object.keys(samples).sort());
    expect(JSON.parse(script.doGet()).forms).toContain("course_registration");
  });

  it("writes registration emails about the course, without greeting the parent by the student's name", () => {
    const script = startScript();
    script.setUpTabs();
    script.post("course_registration", samples.course_registration);
    script.post("course_registration", samples.course_registration, "hi");
    const [team, english, , hindi] = script.mails;
    expect(team!.subject).toBe("New Course registration: Asha");
    expect(team!.htmlBody).toContain("Coding Fundamentals");
    expect(english!.subject).toBe("We've received your course registration");
    expect(english!.htmlBody).toContain("<p>Hello,</p>");
    expect(english!.htmlBody).toContain(
      "registering Asha for Coding Fundamentals (Grade 5) at APTCODER",
    );
    expect(hindi!.htmlBody).toContain("<p>नमस्ते,</p>");
    expect(hindi!.htmlBody).toContain("Coding Fundamentals");
  });

  it("refuses a registration without a course or a valid email", () => {
    const script = startScript();
    for (const change of [{ courseTitle: "" }, { email: "nope" }])
      expect(
        script.post("course_registration", { ...samples.course_registration, ...change }),
      ).toEqual({ ok: false, reason: "invalid" });
    expect(script.tabs.size).toBe(0);
  });

  it("names the course in the free class confirmation, for every course", () => {
    const script = startScript();
    script.setUpTabs();
    const confirmation = (interest: string, lang?: string) => {
      script.post("free_class", { ...samples.free_class, interest }, lang);
      return script.mails.at(-1)!.htmlBody;
    };
    expect(confirmation("Python")).toContain("a free APTCODER class for Asha. Our team");
    expect(confirmation("Coding Fundamentals (CRS-001)")).toContain(
      "a free APTCODER class for Asha (Coding Fundamentals). Our team",
    );
    expect(confirmation("Coding Fundamentals (CRS-001)", "hi")).toContain(
      "मुफ़्त क्लास (Coding Fundamentals) का अनुरोध",
    );
    for (const course of catalogueCourses) {
      const html = confirmation(freeClassCourseLabel(course)).replaceAll("&amp;", "&");
      expect(html).toContain(`for Asha (${course.title}). Our team`);
    }
  });

  /** The details table of an email, as [label, value] pairs. */
  const details = (mail: Mail) =>
    [...mail.htmlBody.matchAll(/<tr><td[^>]*>(.*?)<\/td><td[^>]*><b>(.*?)<\/b><\/td><\/tr>/gs)].map(
      ([, label, value]) => [label, value],
    );

  it.each(Object.entries(samples))("puts every %s detail in both emails", (form, data) => {
    const script = startScript();
    script.post(form, data);
    script.post(form, data, "hi");
    const [team, english, , hindi] = script.mails;
    const all = script.FORMS[form]!.columns.map(([label, key]) => [
      label,
      (data as Record<string, string>)[key],
    ]);
    // Our own course ID is only useful to the team.
    const visitor = all.filter(([label]) => label !== "Course ID");
    expect(details(team!)).toEqual(all);
    expect(details(english!)).toEqual(visitor);
    expect(details(hindi!).map(([, value]) => value)).toEqual(visitor.map(([, value]) => value));
    for (const [label] of details(hindi!)) expect(label).toMatch(/^[\u0900-\u097F]/);
  });

  it("shows the team what was left empty, and the visitor only what they filled in", () => {
    const script = startScript();
    script.post("free_class", {
      ...samples.free_class,
      city: "",
      interest: "Coding Fundamentals (CRS-001)",
      message: "Line 1\nLine <2>",
    });
    const [team, visitor] = script.mails.map((mail) => Object.fromEntries(details(mail)));
    expect(team).toMatchObject({
      City: "Not given",
      "Interested In": "Coding Fundamentals (CRS-001)",
      Message: "Line 1\nLine &lt;2&gt;",
    });
    expect(visitor).not.toHaveProperty("City");
    expect(visitor!["Interested In"]).toBe("Coding Fundamentals");
  });

  it("does not send web links to the visitor's address, only to the team", () => {
    const script = startScript();
    script.post("contact", { ...samples.contact, message: "Win at https://spam.example" });
    const [team, visitor] = script.mails;
    expect(team!.htmlBody).toContain("spam.example");
    expect(visitor!.htmlBody).not.toContain("spam.example");
  });

  it("works right after publishing, without running “Set up tabs”", () => {
    const script = startScript({
      Settings: [
        ["Setting", "Value", "Notes"],
        ["Sender name", "APTCODER", ""],
        ["Send customer confirmations", "Yes", ""],
        ["Confirmation BCC", "", ""],
        ["Team emails: Contact", "", ""],
      ],
    });
    expect(script.post("course_registration", samples.course_registration)).toEqual({ ok: true });
    const row = script.lastRow("Course Registration");
    expect(row).toMatchObject({ Course: "Coding Fundamentals", Grade: "Grade 5" });
    expect(row["Team Email"]).toBe("Sent");
    expect(script.mails[0]!.to).toBe("hello@aptcoder.com");
    // Settings left empty on purpose stay off.
    expect(row["Confirmation Email"]).toBe("Sent");
    script.post("contact", samples.contact);
    expect(script.lastRow("Contact")["Team Email"]).toBe("Not set");
  });

  it("“Set up tabs” adds the new tab and setting to an existing Sheet and keeps the rest", () => {
    const contact = [
      ["Submitted At", "Full Name"],
      ["yesterday", "Ravi"],
    ];
    const freeClass = [["Submitted At", "Student's Name", "Class/Grade", "Parent/Guardian Name"]];
    const settings = [
      ["Setting", "Value", "Notes"],
      ["Sender name", "APTCODER", ""],
      ["Team emails: Contact", "sales@example.com", ""],
    ];
    const script = startScript({ Settings: settings, Contact: contact, "Free Class": freeClass });
    script.setUpTabs();
    const values = Object.fromEntries(script.tabs.get("Settings")!.map(([key, v]) => [key, v]));
    expect(values["Team emails: Contact"]).toBe("sales@example.com");
    expect(values["Team emails: Course Registration"]).toBe("hello@aptcoder.com");
    expect(script.tabs.get("Contact")).toHaveLength(2);
    expect(script.tabs.get("Free Class")![0]!.slice(1, 4)).toEqual([
      "Student's Name",
      "Grade",
      "Parent/Guardian Name",
    ]);
    expect(script.tabs.get("Course Registration")![0]!.slice(1, 7)).toEqual([
      "Course",
      "Course ID",
      "Student's Name",
      "Grade",
      "Parent Email",
      "Mobile",
    ]);
  });
});
