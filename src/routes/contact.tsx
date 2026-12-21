import { createFileRoute } from "@tanstack/react-router";
import { organizationJsonLd, pageHead, webPageJsonLd } from "@/site/seo";
import { CONTACT_EMAIL, CONTACT_PHONE } from "@/site/data/contact";
import ContactPage from "@/site/pages/ContactPage";

import { useSiteNavigate } from "@/site/useSiteNavigate";

const TITLE = "APTCODER | Contact Us";
const DESCRIPTION =
  "Contact APTCODER to book a free trial class, ask about our courses or partner with us. Call +91-9318497057, email hello@aptcoder.com or visit in Noida.";

export const Route = createFileRoute("/contact")({
  head: () =>
    pageHead({
      path: "/contact",
      title: TITLE,
      description: DESCRIPTION,
      jsonLd: webPageJsonLd({
        path: "/contact",
        name: "Contact Us",
        description: DESCRIPTION,
        type: "ContactPage",
        extra: {
          mainEntity: {
            ...organizationJsonLd(),
            contactPoint: {
              "@type": "ContactPoint",
              contactType: "customer support",
              telephone: CONTACT_PHONE,
              email: CONTACT_EMAIL,
              areaServed: "IN",
              availableLanguage: ["English", "Hindi"],
            },
          },
        },
      }),
    }),
  component: ContactRoute,
});

function ContactRoute() {
  const navigate = useSiteNavigate();
  return (
    <>
      <ContactPage navigate={navigate} />
    </>
  );
}
