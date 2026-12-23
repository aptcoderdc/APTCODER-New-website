import { catalogueCourses, type CourseRecord } from "@/site/data/courseCatalogue";
import { freeClassCourseLabel, freeClassGradesFor } from "@/site/data/freeClass";
import { toFreeClassCourse } from "@/site/data/freeClassCourse";
import { FreeClassProvider, useFreeClass } from "./FreeClassContext";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { freeClassRequestSchema } from "@/site/data/freeClass";
import {
  FREE_CLASS_TIMES,
  formatFreeClassDay,
  freeClassDayRange,
  isFreeClassDay,
  toDayText,
} from "@/site/data/freeClassSchedule";
import { deliverFreeClassRequest } from "@/site/api/freeClass";
import { SHEET_FORMS_URL } from "@/site/api/sheetForms";

const submit = vi.fn();
vi.mock("@/site/api/freeClass", async (original) => ({
  ...(await original<typeof import("@/site/api/freeClass")>()),
  submitFreeClassRequest: (args: unknown) => submit(args),
}));

const { default: FreeClassModal } = await import("./FreeClassModal");
// Loaded on demand on the site; loaded up front here so no test waits for it.
await import("./FreeClassCalendar");

/** The first day on offer, whatever day the tests run. */
const openDay = (() => {
  const { first } = freeClassDayRange();
  const days = [0, 1, 2].map((n) =>
    toDayText(new Date(first.getFullYear(), first.getMonth(), first.getDate() + n)),
  );
  return days.find((day) => isFreeClassDay(day))!;
})();

/** Chooses the first open day in the calendar, as a visitor would. */
async function pickFirstDay() {
  fireEvent.click(screen.getByRole("button", { name: /^Preferred Date/ }));
  const grid = await screen.findByRole("grid");
  const day = within(grid)
    .getAllByRole("button")
    .find((button) => !(button as HTMLButtonElement).disabled)!;
  fireEvent.click(day);
  await waitFor(() => expect(screen.queryByRole("grid")).toBeNull());
}

const valid = {
  studentName: "Asha Verma",
  grade: "Grade 6",
  parentName: "Ravi Verma",
  mobile: "+91 98765 12345",
  email: "ravi@example.com",
  city: "",
  interest: "Python",
  language: "Hindi",
  preferredDate: openDay,
  preferredTime: "10:00 AM",
  message: "",
  consent: true,
  website: "",
};

describe("free class validation rules", () => {
  it("needs the student, class, parent, mobile, email, language and consent; city is optional", () => {
    expect(freeClassRequestSchema.safeParse(valid).success).toBe(true);
    const result = freeClassRequestSchema.safeParse({
      ...valid,
      studentName: "",
      grade: "",
      parentName: " ",
      mobile: "12345",
      language: "",
      consent: false,
      email: "nope",
    });
    const fields = result.success ? [] : result.error.issues.map((i) => i.path[0]);
    expect(fields).toEqual(
      expect.arrayContaining([
        "studentName",
        "grade",
        "parentName",
        "mobile",
        "language",
        "consent",
        "email",
      ]),
    );
    expect(fields).not.toContain("city");
    // Email is required, so the confirmation email can always be sent.
    const noEmail = freeClassRequestSchema.safeParse({ ...valid, email: "" });
    expect(noEmail.success).toBe(false);
    expect(noEmail.success ? [] : noEmail.error.issues.map((i) => i.message)).toContain(
      "Please enter an email address.",
    );
  });
});

describe("free class days", () => {
  // Wednesday 23 December 2026, 11:30 AM in India.
  const now = new Date("2026-12-23T06:00:00Z");
  it("starts tomorrow, leaves out Sundays, and ends after 30 days", () => {
    const closed = ["2026-12-22", "2026-12-23", "2026-12-27", "2027-01-23", "2026-12-32", "soon"];
    for (const day of closed) expect(isFreeClassDay(day, now), day).toBe(false);
    for (const day of ["2026-12-24", "2026-12-26", "2026-12-28", "2027-01-22"])
      expect(isFreeClassDay(day, now), day).toBe(true);
    expect(formatFreeClassDay("2026-12-26")).toBe("Sat, 26 December 2026");
  });
  it("uses the day in India: after midnight there, that day is no longer offered", () => {
    expect(isFreeClassDay("2026-12-24", new Date("2026-12-23T18:29:00Z"))).toBe(true);
    expect(isFreeClassDay("2026-12-24", new Date("2026-12-23T18:31:00Z"))).toBe(false);
  });
  it("offers start times every half hour from 10:00 AM to 6:30 PM", () => {
    expect(FREE_CLASS_TIMES).toHaveLength(18);
    expect(FREE_CLASS_TIMES.slice(0, 5)).toEqual([
      "10:00 AM",
      "10:30 AM",
      "11:00 AM",
      "11:30 AM",
      "12:00 PM",
    ]);
    expect(FREE_CLASS_TIMES.at(-1)).toBe("6:30 PM");
  });
  it("is checked again when the form is sent", () => {
    const today = { ...valid, preferredDate: toDayText(new Date()) };
    expect(freeClassRequestSchema.safeParse(today).success).toBe(false);
  });
});

describe("free class delivery to the Google Sheet", () => {
  it("sends the request to the sheet's free_class tab and succeeds only when the row is saved", async () => {
    const send = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    expect(await deliverFreeClassRequest(valid, send)).toEqual({ ok: true });
    const [url, init] = send.mock.calls[0]!;
    expect(url).toBe(SHEET_FORMS_URL);
    expect(init.method).toBe("POST");
    // text/plain avoids a CORS preflight, which Apps Script cannot answer.
    expect(init.headers["content-type"]).toBe("text/plain;charset=utf-8");
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({ form: "free_class", lang: "en" });
    expect(body.data).toEqual({
      studentName: "Asha Verma",
      grade: "Grade 6",
      parentName: "Ravi Verma",
      mobile: "+919876512345",
      email: "ravi@example.com",
      city: "",
      interest: "Python",
      language: "Hindi",
      preferredTime: `${formatFreeClassDay(openDay)}, 10:00 AM (IST)`,
      message: "",
    });
  });

  it("never reports success when the sheet did not save the row", async () => {
    const send = vi.fn();
    for (const answer of [
      new Response(JSON.stringify({ ok: false, reason: "failed" }), { status: 200 }),
      new Response("<html>error</html>", { status: 200 }),
      new Response("nope", { status: 500 }),
    ]) {
      send.mockResolvedValueOnce(answer);
      expect(await deliverFreeClassRequest(valid, send)).toEqual({ ok: false, reason: "failed" });
    }
    send.mockRejectedValueOnce(new Error("offline"));
    expect(await deliverFreeClassRequest(valid, send)).toEqual({ ok: false, reason: "failed" });
  });

  it("rejects invalid data without sending it", async () => {
    const send = vi.fn();
    expect(await deliverFreeClassRequest({ ...valid, mobile: "123" }, send)).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(send).not.toHaveBeenCalled();
  });
});

describe("Book a Free Class popup", () => {
  afterEach(() => submit.mockReset());

  const fill = async () => {
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByLabelText(/Student’s Name/), {
      target: { value: valid.studentName },
    });
    fireEvent.change(dialog.getByLabelText(/Grade/), { target: { value: valid.grade } });
    fireEvent.change(dialog.getByLabelText(/Parent’s\/Guardian’s Name/), {
      target: { value: valid.parentName },
    });
    fireEvent.change(dialog.getByLabelText(/Mobile Number/), { target: { value: valid.mobile } });
    fireEvent.change(dialog.getByLabelText(/^Email/), { target: { value: valid.email } });
    fireEvent.change(dialog.getByLabelText(/Interested In/), { target: { value: valid.interest } });
    fireEvent.click(dialog.getByLabelText("Hindi"));
    fireEvent.change(dialog.getByLabelText(/Preferred Time/), {
      target: { value: valid.preferredTime },
    });
    await pickFirstDay();
    fireEvent.click(dialog.getByRole("checkbox"));
    return dialog;
  };
  const send = (dialog: ReturnType<typeof within>) =>
    act(async () => fireEvent.click(dialog.getByRole("button", { name: /Request My Free Class/ })));

  it("blocks submission and explains each problem when fields are missing or invalid", async () => {
    render(<FreeClassModal open onOpenChange={() => {}} />);
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByLabelText(/Mobile Number/), { target: { value: "12345" } });
    await send(dialog);
    expect(
      await dialog.findByText("Please enter a valid 10-digit Indian mobile number."),
    ).toBeInTheDocument();
    expect(dialog.getByText("Please choose the student’s grade.")).toBeInTheDocument();
    expect(dialog.getByText("Please choose a class language.")).toBeInTheDocument();
    expect(dialog.getByText("Please choose a date.")).toBeInTheDocument();
    expect(dialog.getByText("Please choose a time.")).toBeInTheDocument();
    expect(dialog.getByText("Please enter an email address.")).toBeInTheDocument();
    expect(dialog.getByText(/Please agree to be contacted/)).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });

  it("shows a loading state, sends once, and confirms only after delivery succeeded", async () => {
    let resolveSubmit!: (v: unknown) => void;
    submit.mockReturnValue(new Promise((r) => (resolveSubmit = r)));
    render(<FreeClassModal open onOpenChange={() => {}} />);
    const dialog = await fill();
    await send(dialog);
    const sending = await dialog.findByRole("button", { name: /Sending/ });
    expect(sending).toBeDisabled();
    fireEvent.click(sending);
    expect(submit).toHaveBeenCalledTimes(1);
    expect(submit.mock.calls[0]![0].data).toMatchObject({
      studentName: "Asha Verma",
      language: "Hindi",
      preferredDate: openDay,
      preferredTime: "10:00 AM",
      consent: true,
    });
    expect(screen.queryByText("Your Free Class Request Is In!")).toBeNull();
    await act(async () => resolveSubmit({ ok: true }));
    expect(await screen.findByText("Your Free Class Request Is In!")).toBeInTheDocument();
    expect(screen.getByText(/contact you on \+91 98765 12345/)).toBeInTheDocument();
  });

  it.each([
    [{ ok: false, reason: "not_configured" }, /isn’t switched on yet/],
    [{ ok: false, reason: "failed" }, /couldn’t send your request/],
  ])(
    "shows an error with a WhatsApp fallback, not a confirmation, for %o",
    async (result, message) => {
      submit.mockResolvedValue(result);
      render(<FreeClassModal open onOpenChange={() => {}} />);
      const dialog = await fill();
      await send(dialog);
      const alert = await dialog.findByRole("alert");
      expect(alert).toHaveTextContent(message);
      const whatsapp = within(alert).getByRole("link", { name: /Send these details on WhatsApp/ });
      expect(decodeURIComponent(whatsapp.getAttribute("href")!)).toContain("Student: Asha Verma");
      expect(screen.queryByText("Your Free Class Request Is In!")).toBeNull();
    },
  );

  it("shows the connection error when the request itself fails", async () => {
    submit.mockRejectedValue(new Error("network"));
    render(<FreeClassModal open onOpenChange={() => {}} />);
    const dialog = await fill();
    await send(dialog);
    await waitFor(() => expect(dialog.getByRole("alert")).toHaveTextContent(/couldn’t send/));
  });
});

describe("free trial for one course", () => {
  afterEach(() => submit.mockReset());

  const course = (overrides: Partial<CourseRecord>) =>
    toFreeClassCourse({ ...catalogueCourses[0]!, ...overrides });
  const python = course({
    id: "CRS-900",
    title: "Python Programming Concepts",
    grades: [7, 8, 9],
    language: "Hindi",
  });
  const single = course({ id: "CRS-901", title: "Coding", grades: [5], language: "English" });
  const popup = () => within(screen.getByRole("dialog"));
  const gradeSelect = () => popup().getByLabelText(/Grade/) as HTMLSelectElement;
  const grades = () =>
    [...gradeSelect().options].map((option) => option.textContent).filter((t) => /^Grade/.test(t!));

  function Buttons() {
    const open = useFreeClass();
    return (
      <>
        <button onClick={() => open(python)}>python</button>
        <button onClick={() => open(single)}>single</button>
        <button onClick={() => open()}>general</button>
      </>
    );
  }
  const openFrom = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name, hidden: true }));
  const close = () => fireEvent.click(popup().getByRole("button", { name: "Close" }));
  const renderButtons = () =>
    render(
      <FreeClassProvider>
        <Buttons />
      </FreeClassProvider>,
    );

  it("names the course, offers its classes only and pre-selects its language", () => {
    renderButtons();
    openFrom("python");
    expect(
      screen.getByRole("dialog", { name: /free trial class for\s+Python Programming Concepts/i }),
    ).toBeInTheDocument();
    expect(popup().getByText("Grade 7–9")).toBeInTheDocument();
    expect(popup().queryByLabelText(/Interested In/)).toBeNull();
    expect(grades()).toEqual(["Grade 7", "Grade 8", "Grade 9"]);
    expect(gradeSelect().value).toBe("");
    expect(popup().getByLabelText("Hindi")).toBeChecked();
  });

  it("fills in the class of a one-grade course, and starts afresh for the next course", () => {
    renderButtons();
    openFrom("single");
    expect(gradeSelect().value).toBe("Grade 5");
    expect(popup().getByLabelText("English")).toBeChecked();
    fireEvent.change(popup().getByLabelText(/^Email/), { target: { value: valid.email } });
    close();
    openFrom("python");
    expect(gradeSelect().value).toBe("");
    expect(popup().getByLabelText("Hindi")).toBeChecked();
    // Contact details already typed are kept.
    expect(popup().getByLabelText(/^Email/)).toHaveValue(valid.email);
    close();
    openFrom("general");
    expect(grades()).toHaveLength(12);
    expect(popup().getByLabelText("Hindi")).not.toBeChecked();
    expect(popup().getByLabelText(/Interested In/)).toBeInTheDocument();
  });

  it("“Choose something else” brings back the general form", () => {
    renderButtons();
    openFrom("single");
    fireEvent.click(popup().getByRole("button", { name: "Choose something else" }));
    expect(popup().getByLabelText(/Interested In/)).toHaveFocus();
    expect(grades()).toHaveLength(12);
    expect(gradeSelect().value).toBe("");
    close();
    // Opening the course again names it again.
    openFrom("single");
    expect(popup().queryByLabelText(/Interested In/)).toBeNull();
    expect(gradeSelect().value).toBe("Grade 5");
  });

  it("sends the course name and ID, also in the WhatsApp fallback", async () => {
    submit.mockResolvedValue({ ok: false, reason: "failed" });
    renderButtons();
    openFrom("python");
    const set = (label: RegExp, value: string) =>
      fireEvent.change(popup().getByLabelText(label), { target: { value } });
    set(/Student’s Name/, valid.studentName);
    set(/Grade/, "Grade 8");
    set(/Parent’s\/Guardian’s Name/, valid.parentName);
    set(/Mobile Number/, valid.mobile);
    set(/^Email/, valid.email);
    set(/Preferred Time/, "10:00 AM");
    await pickFirstDay();
    fireEvent.click(popup().getByRole("checkbox"));
    await act(async () =>
      fireEvent.click(popup().getByRole("button", { name: /Request My Free Class/ })),
    );
    expect(submit.mock.calls[0]![0].data).toMatchObject({
      course: "Python Programming Concepts (CRS-900)",
      grade: "Grade 8",
      language: "Hindi",
    });
    const whatsapp = await popup().findByRole("link", { name: /WhatsApp/ });
    expect(decodeURIComponent(whatsapp.getAttribute("href")!)).toContain(
      "Interested in: Python Programming Concepts (CRS-900)",
    );
  });

  it("saves the course in the Sheet's existing Interested In column", async () => {
    const send = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    await deliverFreeClassRequest({ ...valid, course: "Robo Star (VERN-001)" }, send);
    const { data } = JSON.parse(send.mock.calls[0]![1].body);
    expect(data.interest).toBe("Robo Star (VERN-001)");
    expect(data).not.toHaveProperty("course");
  });

  it("works for every course, including those without grades or a language", () => {
    for (const record of catalogueCourses) {
      const item = toFreeClassCourse(record);
      expect(freeClassGradesFor(item).length).toBeGreaterThan(0);
      expect(freeClassCourseLabel(item).length).toBeLessThanOrEqual(200);
    }
    const robo = toFreeClassCourse(catalogueCourses.find((c) => c.id === "VERN-001")!);
    expect(freeClassGradesFor(robo)).toHaveLength(12);
    expect(robo.language).toBeUndefined();
  });
});

describe("Book a Free Class buttons outside the homepage", () => {
  const read = (file: string) => readFileSync(resolve(__dirname, "../../", file), "utf8");
  it("open the popup, not the Contact or Courses page; course buttons pass their course", () => {
    const detail = read("pages/CourseDetailPage.tsx");
    expect(detail.match(/onClick=\{openForCourse\}/g)).toHaveLength(3);
    expect(read("components/CourseCard.tsx")).toContain("openFreeClass(toFreeClassCourse(course");
    expect(read("pages/CoursesPage.tsx").match(/openFreeClass\(\)/g)).toHaveLength(2);
    expect(read("pages/AboutPage.tsx").match(/openFreeClass\(\)/g)).toHaveLength(1);
  });
});

describe("homepage Book a Free Class buttons", () => {
  it("both open the popup instead of going to Courses", () => {
    const home = readFileSync(resolve(__dirname, "../../pages/HomePage.tsx"), "utf8");
    const opens = home.match(/onClick=\{\(\) => setFreeClassOpen\(true\)\}/g) ?? [];
    expect(opens).toHaveLength(2);
    expect(home).toContain(
      "<FreeClassModal open={freeClassOpen} onOpenChange={setFreeClassOpen} />",
    );
  });
});
