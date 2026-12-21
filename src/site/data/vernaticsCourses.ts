import { assetUrl } from "@/site/assetUrl";
import type { CourseRecord } from "./courseCatalogue";

/**
 * Robo Star, Robo Orbit and Robo Galaxy, added by hand. They are NOT in
 * docs/Course_Catalogue_Website.xlsx (the workbook's own Vernatics courses come from
 * Course Master (2)), so they live here and are appended to the workbook courses in courseCatalogue.ts,
 * under the workbook's "Vernatics (Robotics)" subject. When they are added to the workbook,
 * delete this file.
 *
 * Only the title, subject and level were provided; the short descriptions and overviews below
 * were written for the site. Everything else is left unset or
 * "Not specified" (hidden on cards and never offered as a filter option). All three use the
 * Vernatics robot photo, the only Vernatics course imagery in the repository.
 */
/** The workbook's Vernatics subject (Course Master › Subject). */
export const VERNATICS_SUBJECT = "Vernatics (Robotics)";

const vernaticsImage = assetUrl("/videos/vernatics-poster.jpg");

/** Shared closing for the Vernatics overviews (each overview stays within 80–120 words). */
const VERNATICS_CLOSING =
  "Every session is hands-on: students build, program and test their robots, then improve them based on what they observe. Vernatics is APTCODER's robotics programme, and each level prepares students for the next.";

const levels = [
  {
    id: "VERN-001",
    title: "Robo Star",
    slug: "robo-star",
    levelLabel: "Simple Level",
    shortDescription:
      "A first robotics course: build simple robots and program them to move, light up and react.",
    overview: `Robo Star is the first level of Vernatics and a friendly introduction to robotics. Students learn what a robot is, how motors make it move and how sensors let it notice the world around it. They connect simple parts, program their robots to move, turn, light up and react, and complete short challenges that build confidence with both building and coding. ${VERNATICS_CLOSING}`,
  },
  {
    id: "VERN-002",
    title: "Robo Orbit",
    slug: "robo-orbit",
    levelLabel: "Moderate Level",
    shortDescription:
      "Level up in robotics: combine sensors and motors and program robots that make decisions.",
    overview: `Robo Orbit is the second level of Vernatics, for students who have mastered the basics of robotics. Students combine several sensors and motors, use loops and conditions to control their robots, and program them to follow lines, avoid obstacles and respond to light and sound. Challenges become more open-ended, so students learn to plan a solution, test it and fix what does not work. ${VERNATICS_CLOSING}`,
  },
  {
    id: "VERN-003",
    title: "Robo Galaxy",
    slug: "robo-galaxy",
    levelLabel: "Tough Level",
    shortDescription:
      "Advanced robotics: design, program and refine robots that solve multi-step challenges.",
    overview: `Robo Galaxy is the most challenging level of Vernatics, for confident young roboticists. Students design their own robots for a task, write more complex control programs that combine many inputs, and work through multi-step challenges that need careful planning and teamwork. They learn to measure how well a robot performs, find the cause of problems and make improvements, just as real engineers do. ${VERNATICS_CLOSING}`,
  },
];

export const vernaticsCourses: CourseRecord[] = levels.map(
  ({ id, title, slug, levelLabel, shortDescription, overview }, i) => ({
    id,
    title,
    slug,
    routeSlug: slug,
    catalogueInclusion: "intended",
    offeringApproved: false,
    subject: VERNATICS_SUBJECT,
    programType: "Course",
    learningModel: "Not specified",
    level: "Not specified",
    levelLabel,
    liveLevel: null,
    language: "Not specified",
    lessons: null,
    gradeFrom: null,
    gradeTo: null,
    duration: null,
    shortDescription,
    overview,
    learningOutcomes: [],
    thumbnailReady: true,
    thumbnailUrl: vernaticsImage,
    // Listed after the workbook courses, from the simplest level to the toughest.
    displayOrder: 1000 + i,
  }),
);
