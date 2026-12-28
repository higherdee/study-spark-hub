import { createFileRoute } from "@tanstack/react-router";
import { PublicHome } from "@/components/public-home";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Syllaboss | Study Materials, Past Questions & AI Study Help" },
      {
        name: "description",
        content: "Find Nigerian university lecture notes and past questions. Study with Boss AI, learn with your peers and keep your progress in one place.",
      },
      { property: "og:title", content: "Syllaboss | Study Materials, Past Questions & AI Study Help" },
      { property: "og:description", content: "Find Nigerian university lecture notes and past questions. Study with Boss AI, learn with your peers and keep your progress in one place." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://syllaboss.org/" },
      { name: "twitter:title", content: "Syllaboss | Study Materials, Past Questions & AI Study Help" },
      { name: "twitter:description", content: "Find course materials, get study help and learn with your peers." },
    ],
    links: [{ rel: "canonical", href: "https://syllaboss.org/" }],
  }),
  component: PublicHome,
});
