import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CourseRegistrationCard from "./CourseRegistrationCard";
import { contactFallbackPayload, normaliseIndianMobile } from "@/site/api/courseRegistration";
import { catalogueCourses } from "@/site/data/courseCatalogue";
import { SELF_REGISTRATION_OPEN, SIGN_IN_URL, SIGN_UP_URL } from "@/site/data/contact";

const sendToSheet = vi.fn();
vi.mock("@/site/api/sheetForms", () => ({
  sendToSheet: (...args: unknown[]) => sendToSheet(...args),
}));

const course = {
  id: "CRS-028",
  title: "Block-Based Coding Applications",
  grades: [10, 11, 12],
  gradeFrom: 10,
  gradeTo: 12,
};

function fill() {
  fireEvent.change(screen.getByLabelText("Student Name"), { target: { value: " Asha " } });
  fireEvent.change(screen.getByLabelText("Grade"), { target: { value: "Grade 11" } });
  fireEvent.change(screen.getByLabelText("Parent Email"), {
    target: { value: "parent@example.com" },
  });
}

describe("course registration settings", () => {
  it("keeps self-registration closed and points to the Edubate portal", () => {
    expect(SELF_REGISTRATION_OPEN).toBe(false);
    expect(SIGN_IN_URL).toBe("https://aptcoder.edubate.in/");
    expect(SIGN_UP_URL).toBe("https://aptcoder.edubate.in/signup");
  });
});

describe("contactFallbackPayload", () => {
  it("tags the existing contact form with the course ID and title", () => {
    const payload = contactFallbackPayload(course, {
      studentName: " Asha ",
      grade: "Grade 11",
      parentEmail: " parent@example.com ",
      phone: "98765 43210",
    });
    expect(payload).toMatchObject({
      fullName: "Asha",
      email: "parent@example.com",
      phone: "+91 9876543210",
      role: "Parent / Guardian",
      topic: "Course registration: Block-Based Coding Applications (CRS-028)",
    });
    expect(payload.message).toContain("Course ID: CRS-028");
    expect(payload.message).toContain("Course: Block-Based Coding Applications");
    expect(payload.message).toContain("Grade: Grade 11");
  });

  it("accepts Indian mobile numbers with or without +91", () => {
    expect(normaliseIndianMobile("9876543210")).toBe("9876543210");
    expect(normaliseIndianMobile("+91 98765-43210")).toBe("9876543210");
    expect(normaliseIndianMobile("12345")).toBeNull();
    expect(normaliseIndianMobile("5876543210")).toBeNull();
  });
});

describe("CourseRegistrationCard", () => {
  beforeEach(() => sendToSheet.mockReset());

  it("offers only the course's own grades and a +91 phone field", () => {
    render(<CourseRegistrationCard course={course} />);
    const options = [...(screen.getByLabelText("Grade") as HTMLSelectElement).options].map(
      (option) => option.value,
    );
    expect(options).toEqual(["", "Grade 10", "Grade 11", "Grade 12"]);
    expect(screen.getByText("+91")).toBeInTheDocument();
    expect(screen.getByLabelText("Phone (+91)")).toHaveAttribute("type", "tel");
  });

  it("names the selected course with its grades, learning model and language", () => {
    const { unmount } = render(
      <CourseRegistrationCard
        course={{ ...course, learningModel: "Assisted Learning (AL)", language: "Hindi" }}
      />,
    );
    const selected = screen.getByRole("group", { name: "Selected course" });
    for (const text of [course.title, "Grade 10–12", "Assisted Learning", "Hindi"])
      expect(within(selected).getByText(text)).toBeInTheDocument();
    unmount();
    // Every course page has the box, and none shows a price per session.
    for (const record of catalogueCourses) {
      const view = render(<CourseRegistrationCard course={record} />);
      expect(screen.getByTestId("selected-course")).toHaveTextContent(record.title);
      expect(view.container.textContent).not.toMatch(/\/ session|Not specified/i);
      view.unmount();
    }
  });

  it("submits through the sheet forms handler and confirms", async () => {
    sendToSheet.mockResolvedValue({ ok: true });
    render(<CourseRegistrationCard course={course} />);
    fill();
    fireEvent.change(screen.getByLabelText("Phone (+91)"), { target: { value: "9876543210" } });
    fireEvent.click(screen.getByRole("button", { name: "Register for this Course" }));

    await screen.findByText("Thank you! Your registration was received.");
    expect(sendToSheet).toHaveBeenCalledTimes(1);
    expect(sendToSheet).toHaveBeenCalledWith(
      "course_registration",
      {
        courseTitle: "Block-Based Coding Applications",
        courseId: "CRS-028",
        studentName: "Asha",
        grade: "Grade 11",
        email: "parent@example.com",
        mobile: "+919876543210",
      },
      "",
    );
  });

  it("falls back to the Contact tab while the deployed script does not know the form", async () => {
    sendToSheet.mockResolvedValueOnce({ ok: false, reason: "invalid" });
    sendToSheet.mockResolvedValueOnce({ ok: true });
    render(<CourseRegistrationCard course={course} />);
    fill();
    fireEvent.change(screen.getByLabelText("Phone (+91)"), { target: { value: "9876543210" } });
    fireEvent.click(screen.getByRole("button", { name: "Register for this Course" }));
    await screen.findByText("Thank you! Your registration was received.");
    expect(sendToSheet).toHaveBeenCalledTimes(2);
    expect(sendToSheet).toHaveBeenLastCalledWith(
      "contact",
      expect.objectContaining({
        topic: "Course registration: Block-Based Coding Applications (CRS-028)",
      }),
      "",
    );
  });

  it("refuses a phone number that is not 10 digits", () => {
    render(<CourseRegistrationCard course={course} />);
    fill();
    fireEvent.change(screen.getByLabelText("Phone (+91)"), { target: { value: "12345" } });
    fireEvent.click(screen.getByRole("button", { name: "Register for this Course" }));
    expect(screen.getByText("Enter a 10-digit mobile number.")).toBeInTheDocument();
    expect(sendToSheet).not.toHaveBeenCalled();
  });

  it("says so when the sheet does not confirm the registration", async () => {
    sendToSheet.mockResolvedValue({ ok: false, reason: "failed" });
    render(<CourseRegistrationCard course={course} />);
    fill();
    fireEvent.change(screen.getByLabelText("Phone (+91)"), { target: { value: "9876543210" } });
    fireEvent.click(screen.getByRole("button", { name: "Register for this Course" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/could not be sent/));
    // It may have been saved, so it is not sent a second time by itself.
    expect(sendToSheet).toHaveBeenCalledTimes(1);
  });

  it("shows the course price next to the free trial and registration buttons", () => {
    render(
      <CourseRegistrationCard
        course={{
          ...course,
          lessons: 12,
          plannedSessions: 12,
          ratePerSession: 950,
          priceAmount: 11400,
          priceDisplay: "₹11,400",
          extraSessionsPolicy: "Included by APTCODER (₹0 extra to student)",
        }}
      />,
    );
    const price = screen.getByTestId("registration-price");
    expect(price).toHaveTextContent("₹11,400");
    expect(price).toHaveTextContent("12 sessions");
    expect(price).not.toHaveTextContent("/ session");
    expect(screen.getByRole("button", { name: "Book a Free Trial Class" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Register for this Course" })).toBeInTheDocument();
  });

  it("leaves the price out when the course has none", () => {
    render(<CourseRegistrationCard course={course} />);
    expect(screen.queryByTestId("registration-price")).toBeNull();
  });

  it("links to the student portal sign-in, and to sign-up only when self-registration is open", () => {
    const { unmount } = render(<CourseRegistrationCard course={course} />);
    expect(screen.getByRole("link", { name: "Sign In on Student Portal →" })).toHaveAttribute(
      "href",
      SIGN_IN_URL,
    );
    expect(screen.queryByRole("link", { name: /Register on Student Portal/ })).toBeNull();
    unmount();

    render(<CourseRegistrationCard course={course} selfRegistrationOpen />);
    expect(screen.getByRole("link", { name: "Register on Student Portal →" })).toHaveAttribute(
      "href",
      SIGN_UP_URL,
    );
  });
});
