import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { NativePageTitle } from "@/components/native-web/screens";
import { SearchSelect, type SearchOption } from "@/components/search-select";
import { useProfile, upsertProfileServerFn } from "@/lib/profile";
import { courseOptions, institutionOptions, LEVELS } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/dashboard/profile")({
  head: () => ({ meta: [{ title: "Your student profile — Syllaboss" }] }),
  component: StudentProfilePage,
});

function StudentProfilePage() {
  const { data: profile, isFetched } = useProfile();
  const cache = useQueryClient();
  const [fullName, setFullName] = useState("");
  const [course, setCourse] = useState<SearchOption | null>(null);
  const [institution, setInstitution] = useState<SearchOption | null>(null);
  const [level, setLevel] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || "");
    setCourse(profile.course ? { label: profile.course } : null);
    setInstitution(profile.institution ? { label: profile.institution } : null);
    setLevel(profile.level || "");
  }, [profile?.id, profile?.full_name, profile?.course, profile?.institution, profile?.level]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !course?.label || !institution?.label || !fullName.trim()) {
      setError("Add your name, course and institution before saving.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await upsertProfileServerFn({
        data: {
          id: profile.id,
          full_name: fullName.trim(),
          username: profile.username,
          course: course.label,
          department: course.label,
          institution: institution.label,
          level: level || null,
          onboarding_step: Math.max(profile.onboarding_step || 0, 3),
        },
      });
      await cache.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Your profile is saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your profile could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="native-page native-student-profile-page">
      <NativePageTitle
        eyebrow="Your student profile"
        title="A little about you."
        description="Use the same profile across Syllaboss on your phone and on the web."
      />
      <form className="native-student-profile-form" onSubmit={saveProfile}>
        <label>
          Full name
          <input
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            maxLength={100}
            required
          />
        </label>
        <label>
          Course
          <SearchSelect
            options={courseOptions}
            value={course}
            onChange={setCourse}
            placeholder="Choose your course"
          />
        </label>
        <label>
          Institution
          <SearchSelect
            options={institutionOptions}
            value={institution}
            onChange={setInstitution}
            placeholder="Choose your institution"
          />
        </label>
        <label>
          Level, e.g. 200
          <select value={level} onChange={(event) => setLevel(event.target.value)}>
            <option value="">Choose your level</option>
            {LEVELS.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        {error && <p className="native-form-error" role="alert">{error}</p>}
        <button className="native-primary-button native-student-profile-save" disabled={!isFetched || saving}>
          {saving ? <Loader2 className="size-5 animate-spin" /> : <Save className="size-5" />}
          {saving ? "Saving…" : "Save profile"}
        </button>
        <Link to="/dashboard/space" className="native-student-profile-back">Back to Your space</Link>
      </form>
    </section>
  );
}

