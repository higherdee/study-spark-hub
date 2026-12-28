import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { NativeLibrary } from "@/components/native-web/screens";
import { NativeWebShell } from "@/components/native-web/shell";
import { useAuth } from "@/hooks/use-auth";
export const Route = createFileRoute("/materials")({
  validateSearch: z.object({
    q: z.string().catch("").default(""),
    type: z.string().catch("").default(""),
    level: z.string().catch("").default(""),
  }),
  head: () => ({
    meta: [
      { title: "University Study Materials & Past Questions | Syllaboss" },
      { name: "description", content: "Search the Syllaboss student library for Nigerian university lecture notes, past questions and course resources by school, course code or topic." },
      { property: "og:title", content: "University Study Materials & Past Questions | Syllaboss" },
      { property: "og:description", content: "Find lecture notes, past questions and course resources shared for Nigerian university students." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://syllaboss.org/materials" },
    ],
    links: [{ rel: "canonical", href: "https://syllaboss.org/materials" }],
  }),
  component: MaterialsPage,
});
function MaterialsPage() {
  const { q } = Route.useSearch();
  const { user } = useAuth();
  return (
    <NativeWebShell guest={!user}>
      <NativeLibrary guest={!user} initialQuery={q} />
    </NativeWebShell>
  );
}
