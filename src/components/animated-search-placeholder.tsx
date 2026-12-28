import { useEffect, useMemo, useState } from "react";

/**
 * Types and deletes placeholder phrases in a loop.
 * The animation pauses whenever `active` is false (for example, when the
 * field has focus or already contains a value).
 */
export function useTypewriterPhrase(phrases: string[], active = true) {
  const phraseKey = phrases
    .map((phrase) => phrase.trim())
    .filter(Boolean)
    .join("\u0000");
  const list = useMemo(() => (phraseKey ? phraseKey.split("\u0000") : [""]), [phraseKey]);

  const [state, setState] = useState({ index: 0, text: "", deleting: false });

  useEffect(() => {
    if (!active) return;

    const current = list[state.index % list.length] ?? "";

    if (!state.deleting && state.text === current) {
      const hold = window.setTimeout(() => setState((prev) => ({ ...prev, deleting: true })), 1500);
      return () => window.clearTimeout(hold);
    }

    if (state.deleting && state.text === "") {
      setState((prev) => ({
        index: (prev.index + 1) % list.length,
        text: "",
        deleting: false,
      }));
      return;
    }

    const delay = state.deleting ? 24 : 58;
    const timer = window.setTimeout(() => {
      setState((prev) => {
        const currentPhrase = list[prev.index % list.length] ?? "";
        const nextLength = prev.deleting
          ? Math.max(0, prev.text.length - 1)
          : Math.min(currentPhrase.length, prev.text.length + 1);
        return { ...prev, text: currentPhrase.slice(0, nextLength) };
      });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [active, list, state]);

  return active ? state.text : "";
}

type AnimatedSearchOptions = {
  value: string;
  placeholder: string;
  suggestions?: string[];
};

/**
 * Returns props for a search input plus the text currently being typed.
 * The native placeholder is kept empty while the animated text is visible
 * so the two never overlap.
 */
export function useAnimatedSearch({ value, placeholder, suggestions }: AnimatedSearchOptions) {
  const [focused, setFocused] = useState(false);
  const suggestionKey = suggestions?.length ? suggestions.join("\u0000") : placeholder;
  const suggestionsList = useMemo(
    () => (suggestionKey === placeholder ? [placeholder] : suggestionKey.split("\u0000")),
    [placeholder, suggestionKey],
  );
  const animating = !focused && value.length === 0;
  const typed = useTypewriterPhrase(suggestionsList, animating);

  return {
    animating,
    typed,
    inputProps: {
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
      placeholder: animating ? "" : placeholder,
    },
  };
}

export function AnimatedSearchText({
  active,
  text,
  className,
}: {
  active: boolean;
  text: string;
  className?: string;
}) {
  if (!active) return null;
  return (
    <span className={className || "search-typewriter-overlay"} aria-hidden="true">
      <span className="search-typewriter-text">{text}</span>
      <span className="search-typewriter-caret" />
    </span>
  );
}
