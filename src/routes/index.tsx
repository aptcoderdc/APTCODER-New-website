import { createFileRoute } from "@tanstack/react-router";
import { pageHead, organizationJsonLd, websiteJsonLd } from "@/site/seo";
import HomePage from "@/site/pages/HomePage";
import CredibilityStrip from "@/site/components/CredibilityStrip";
import { useSiteNavigate } from "@/site/useSiteNavigate";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead({
      path: "/",
      title: "APTCODER | AI, Robotics & Programming Classes for Kids",
      description:
        "AI, robotics, programming and app development classes for Grades 1–12, in English and Hindi. Learn by building real projects. Book a free APTCODER class.",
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
