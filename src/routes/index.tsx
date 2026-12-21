import { createFileRoute } from "@tanstack/react-router";
import { pageHead, organizationJsonLd, websiteJsonLd } from "@/site/seo";
import HomePage from "@/site/pages/HomePage";
import CredibilityStrip from "@/site/components/CredibilityStrip";
import { useSiteNavigate } from "@/site/useSiteNavigate";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead({
      path: "/",
      title: "APTCODER | Home",
      description:
        "Live coding, AI, robotics and app development classes for school students, taught in English and Hindi. Book a free trial class with APTCODER today.",
      jsonLd: [organizationJsonLd(), websiteJsonLd()],
    }),
  component: HomeRoute,
});

function HomeRoute() {
  const navigate = useSiteNavigate();
  return (
    <>
      <CredibilityStrip />
      <HomePage navigate={navigate} />
    </>
  );
}
