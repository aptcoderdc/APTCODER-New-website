import { createFileRoute } from "@tanstack/react-router";
import { organizationJsonLd, pageHead, webPageJsonLd } from "@/site/seo";
import AboutPage from "@/site/pages/AboutPage";

import { useSiteNavigate } from "@/site/useSiteNavigate";

const TITLE = "APTCODER | About Us";
const DESCRIPTION =
  "Learn about APTCODER, an SNN Eduworld initiative helping children across India explore AI, robotics and coding in the language they understand best.";

export const Route = createFileRoute("/about")({
  head: () =>
    pageHead({
      path: "/about",
      title: TITLE,
      description: DESCRIPTION,
      jsonLd: webPageJsonLd({
        path: "/about",
        name: "About Us",
        description: DESCRIPTION,
        type: "AboutPage",
        extra: { mainEntity: organizationJsonLd() },
      }),
    }),
  component: AboutRoute,
});

function AboutRoute() {
  const navigate = useSiteNavigate();
  return (
    <>
      <AboutPage navigate={navigate} />
    </>
  );
}
