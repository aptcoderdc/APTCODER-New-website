import { createFileRoute } from "@tanstack/react-router";
import { pageHead, serviceJsonLd, webPageJsonLd } from "@/site/seo";
import CnatPage from "@/site/pages/CnatPage";

import { useSiteNavigate } from "@/site/useSiteNavigate";

const TITLE = "APTCODER | C-NAT Coding Olympiad for School Students";
const DESCRIPTION =
  "C-NAT is India’s Coding Olympiad by APTCODER: choose your track, take the challenge and earn recognition. Think. Code. Compete. Get Recognised.";

export const Route = createFileRoute("/c-nat")({
  head: () =>
    pageHead({
      path: "/c-nat",
      title: TITLE,
      description: DESCRIPTION,
      jsonLd: [
        ...webPageJsonLd({
          path: "/c-nat",
          name: "C-NAT Coding Olympiad",
          description: DESCRIPTION,
        }),
        serviceJsonLd({
          path: "/c-nat",
          name: "C-NAT Coding Olympiad",
          description: DESCRIPTION,
          serviceType: "Coding olympiad for school students",
        }),
      ],
    }),
  component: CnatRoute,
});

function CnatRoute() {
  const navigate = useSiteNavigate();
  return <CnatPage navigate={navigate} />;
}
