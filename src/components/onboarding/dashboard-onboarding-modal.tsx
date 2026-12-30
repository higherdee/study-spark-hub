import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock3, Compass, GraduationCap, Loader2, Sparkles, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SearchSelect, type SearchOption } from "@/components/search-select";
import { SyllabossEmblem, SyllabossLogo } from "@/components/syllaboss-logo";
import { institutionOptions, courseOptions, LEVELS, REFERRAL_SOURCES } from "@/lib/constants";
import { checkUsernameAvailableServerFn } from "@/lib/community.functions";
import { upsertProfileServerFn } from "@/lib/profile.functions";
import type { Profile } from "@/integrations/turso/client";
import { cn } from "@/lib/utils";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  profile: Profile;
  onComplete: () => void;
  isMandatory?: boolean;
}

const focusOptions = ["Understand difficult topics", "Practise with quizzes", "Find course materials", "Build a study routine"];
const steps = ["Welcome", "About you", "Your studies", "Your goals"];

export function DashboardOnboardingModal({ isOpen, onClose, profile, onComplete, isMandatory = false }: Props) {
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(profile.full_name || "");
  const [username, setUsername] = useState(profile.username || "");
  const [institution, setInstitution] = useState<SearchOption | null>(profile.institution ? { label: profile.institution } : null);
  const [course, setCourse] = useState<SearchOption | null>(profile.course ? { label: profile.course } : null);
  const [level, setLevel] = useState(profile.level || "");
  const [referral, setReferral] = useState(profile.referral_source || "");
  const [focus, setFocus] = useState<string[]>(Array.isArray(profile.study_plan["setup_goals"]) ? profile.study_plan["setup_goals"] as string[] : []);
  const [hours, setHours] = useState(Number(profile.study_plan["hours_per_week"]) || 8);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    setError("");
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || step !== 1) return;
    const value = username.trim().toLowerCase();
    setAvailable(null);
    if (!/^[a-z0-9_]{3,25}$/.test(value)) {
      setChecking(false);
      return;
    }
    if (value === profile.username) {
      setAvailable(true);
      setChecking(false);
      return;
    }
    setChecking(true);
    let active = true;
    const timer = setTimeout(() => {
      checkUsernameAvailableServerFn({ data: { username: value, excludeUserId: profile.id } })
        .then((result) => { if (active) setAvailable(result.available); })
        .catch(() => { if (active) setError("Could not check that username. Try again."); })
        .finally(() => { if (active) setChecking(false); });
    }, 350);
    return () => { active = false; clearTimeout(timer); };
  }, [username, isOpen, step, profile.id, profile.username]);

  function toggleFocus(value: string) {
    setFocus((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (step === 0) { setStep(1); return; }
    if (step === 1) {
      if (!name.trim() || !/^[a-z0-9_]{3,25}$/.test(username) || available !== true) {
        setError("Add your name and choose an available username.");
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!institution?.label || !course?.label) {
        setError("Choose your institution and course to personalise your space.");
        return;
      }
      setStep(3);
      return;
    }
    if (!referral || focus.length === 0) {
      setError("Choose how you found Syllaboss and at least one study goal.");
      return;
    }
    setSaving(true);
    try {
      await upsertProfileServerFn({
        data: {
          id: profile.id,
          full_name: name.trim(),
          username: username.trim().toLowerCase(),
          institution: institution!.label,
          course: course!.label,
          department: course!.label,
          level: level || null,
          referral_source: referral,
          study_plan: { ...profile.study_plan, hours_per_week: hours, setup_goals: focus, goals: focus.join(", ") },
          onboarding_step: 3,
        },
      });
      await qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Your study space is ready.");
      onComplete();
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your profile could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !isMandatory && !saving) onClose(); }}>
      <DialogContent
        className="welcome-onboarding"
        showCloseButton={!isMandatory}
        onEscapeKeyDown={(event) => { if (isMandatory || saving) event.preventDefault(); }}
        onPointerDownOutside={(event) => { if (isMandatory || saving) event.preventDefault(); }}
      >
        <DialogTitle className="sr-only">Welcome to Syllaboss</DialogTitle>
        <DialogDescription className="sr-only">Set up your course, study goals and Syllaboss profile.</DialogDescription>
        <div className="welcome-onboarding-top"><SyllabossLogo asDiv /><span>YOUR STUDY SPACE</span></div>
        <div className="welcome-onboarding-meter"><span style={{ width: `${(step / (steps.length - 1)) * 100}%` }} /></div>
        <div className="welcome-onboarding-count">{String(step + 1).padStart(2, "0")} <span>/</span> {String(steps.length).padStart(2, "0")} <b>{steps[step]}</b></div>

        {step === 0 ? (
          <div className="welcome-onboarding-intro">
            <div className="welcome-onboarding-art" aria-hidden="true">
              <div className="welcome-art-orbit" />
              <div className="welcome-art-mark"><SyllabossEmblem className="size-12" /></div>
              <div className="welcome-art-note"><BookOpen /><span><small>YOUR COURSE</small><b>Always close by</b></span></div>
              <div className="welcome-art-ai"><Sparkles /><span><small>BOSS AI</small><b>Let’s figure it out.</b></span></div>
            </div>
            <div className="welcome-onboarding-copy">
              <p className="welcome-onboarding-eyebrow">A better place to begin</p>
              <h1>Welcome to<br /><em>Syllaboss.</em></h1>
              <p>Bring your course, your questions and your goals. We’ll set up a study space that feels like yours.</p>
              <div className="welcome-onboarding-points"><span><GraduationCap /> Built around your course</span><span><UsersRound /> Made for campus life</span><span><Compass /> Ready for your next step</span></div>
            </div>
          </div>
        ) : (
          <form className="welcome-onboarding-form" onSubmit={submit}>
            <div className="welcome-onboarding-copy">
              <p className="welcome-onboarding-eyebrow">{step === 1 ? "First, the basics" : step === 2 ? "Make it relevant" : "Make it work for you"}</p>
              <h1>{step === 1 ? <>A little about<br /><em>you.</em></> : step === 2 ? <>Your campus,<br /><em>your course.</em></> : <>What are you<br /><em>here to do?</em></>}</h1>
              <p>{step === 1 ? "Choose how classmates will see you around Syllaboss." : step === 2 ? "We’ll use this to bring the right materials and study spaces closer." : "A few quick answers help us make your first visit feel right."}</p>
            </div>
            {step === 1 && <div className="welcome-form-grid">
              <label className="welcome-field">Your name<input value={name} autoComplete="name" maxLength={100} onChange={(event) => setName(event.target.value)} placeholder="What should we call you?" /></label>
              <label className="welcome-field">Your public username<div className="welcome-username"><span>@</span><input value={username} autoComplete="username" maxLength={25} onChange={(event) => setUsername(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} placeholder="yourname" />{checking ? <Loader2 className="animate-spin" /> : available ? <Check /> : null}</div><small>3–25 letters, numbers or underscores.</small></label>
            </div>}
            {step === 2 && <div className="welcome-form-grid">
              <SearchSelect label="University or institution" options={institutionOptions} value={institution} onChange={setInstitution} placeholder="Search your school" />
              <SearchSelect label="Course or field of study" options={courseOptions} value={course} onChange={setCourse} placeholder="Search your course" />
              <label className="welcome-field">Current level<select value={level} onChange={(event) => setLevel(event.target.value)}><option value="">Choose your level</option>{LEVELS.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
            </div>}
            {step === 3 && <div className="welcome-goals">
              <label className="welcome-field">Where did you hear about Syllaboss?<select value={referral} onChange={(event) => setReferral(event.target.value)}><option value="">Choose one</option>{REFERRAL_SOURCES.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
              <fieldset><legend>What would you like help with?</legend><div className="welcome-choice-grid">{focusOptions.map((option) => <button key={option} type="button" aria-pressed={focus.includes(option)} className={cn("welcome-choice", focus.includes(option) && "is-selected")} onClick={() => toggleFocus(option)}>{option}{focus.includes(option) && <Check />}</button>)}</div></fieldset>
              <label className="welcome-hours"><span><Clock3 /> Weekly study time <b>{hours} hours</b></span><input type="range" min={2} max={30} step={1} value={hours} onChange={(event) => setHours(Number(event.target.value))} /></label>
            </div>}
            {error && <p role="alert" className="welcome-form-error">{error}</p>}
            <div className="welcome-onboarding-actions">
              <button type="button" className="welcome-back" onClick={() => setStep((current) => current - 1)} disabled={saving}><ArrowLeft /> Back</button>
              <button type="submit" className="welcome-continue" disabled={saving || (step === 1 && checking)}>{saving ? <Loader2 className="animate-spin" /> : null}{step === 3 ? "Finish setup" : "Continue"}<ArrowRight /></button>
            </div>
          </form>
        )}
        {step === 0 && <div className="welcome-onboarding-actions welcome-onboarding-actions-intro"><span>About 2 minutes. You can change this later.</span><button type="button" className="welcome-continue" onClick={() => setStep(1)}>Set up my space <ArrowRight /></button></div>}
      </DialogContent>
    </Dialog>
  );
}
