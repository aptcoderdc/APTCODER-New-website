import { createFileRoute } from "@tanstack/react-router";
import { pageHead, serviceJsonLd, webPageJsonLd } from "@/site/seo";
import SchoolPage from "@/site/pages/SchoolPage";

import { useSiteNavigate } from "@/site/useSiteNavigate";

const TITLE = "APTCODER | AI, Robotics & Coding Programs for Schools";
const DESCRIPTION =
  "Partner with APTCODER to bring hands-on coding, AI and robotics education to your school, with a custom plan, teacher training and progress tracking.";

export const Route = createFileRoute("/school")({
  head: () =>
    pageHead({
      path: "/school",
      title: TITLE,
      description: DESCRIPTION,
      jsonLd: [
        ...webPageJsonLd({ path: "/school", name: "For Schools", description: DESCRIPTION }),
        serviceJsonLd({
          path: "/school",
          name: "APTCODER School Partnership",
          description: DESCRIPTION,
          serviceType: "Coding, AI and robotics programme for schools",
        }),
      ],
    }),
  component: SchoolRoute,
});

function SchoolRoute() {
  const navigate = useSiteNavigate();
  return (
    <>
      <SchoolPage navigate={navigate} />
    </>
  );
}
