import { createFileRoute } from "@tanstack/react-router";
import { pageHead, serviceJsonLd, webPageJsonLd } from "@/site/seo";
import VernaticsPage from "@/site/pages/VernaticsPage";

import { useSiteNavigate } from "@/site/useSiteNavigate";

const TITLE = "APTCODER | Vernatics Robotics Classes for Kids";
const DESCRIPTION =
  "Vernatics by APTCODER teaches children coding with a real robot: make it move, explore sensors and light up its LED matrix as their code comes to life.";

export const Route = createFileRoute("/vernatics")({
  head: () =>
    pageHead({
      path: "/vernatics",
      title: TITLE,
      description: DESCRIPTION,
      image: {
        url: "/videos/vernatics-poster.jpg",
        width: 960,
        height: 540,
        alt: "The Vernatics coding robot",
      },
      jsonLd: [
        ...webPageJsonLd({
          path: "/vernatics",
          name: "Vernatics Robotics",
          description: DESCRIPTION,
        }),
        serviceJsonLd({
          path: "/vernatics",
          name: "Vernatics Robotics by APTCODER",
          description: DESCRIPTION,
          serviceType: "Robotics and coding classes for children",
        }),
      ],
    }),
  component: VernaticsRoute,
});

function VernaticsRoute() {
  const navigate = useSiteNavigate();
  return <VernaticsPage navigate={navigate} />;
}
