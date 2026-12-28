import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AnimatedSearchText, useAnimatedSearch } from "@/components/animated-search-placeholder";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function MaterialSearchBar({
  initial = "",
  className,
}: {
  initial?: string;
  className?: string;
}) {
  const [q, setQ] = useState(initial);
  const navigate = useNavigate();
  const { animating, typed, inputProps } = useAnimatedSearch({
    value: q,
    placeholder: "Search notes, past questions, course codes…",
    suggestions: [
      "Search notes, past questions, course codes…",
      "Try “MTH 101 calculus notes”",
      "Find past questions by course code",
      "Search by school, course or topic",
    ],
  });
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    navigate({ to: "/materials", search: { q: q.trim() } });
  }
  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className={cn(
        "search-field-pill relative flex items-center gap-2 rounded-full border border-border bg-card p-1.5 shadow-soft",
        className,
      )}
    >
      <Search className="search-field-icon ml-3 size-5 shrink-0 text-muted-foreground" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        {...inputProps}
        aria-label="Search materials"
        className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none"
      />
      <AnimatedSearchText active={animating} text={typed} className="search-typewriter-overlay" />
      <Button type="submit" className="h-11 rounded-full px-6">
        Search
      </Button>
    </form>
  );
}
