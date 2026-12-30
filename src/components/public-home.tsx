import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bot,
  Check,
  ChevronRight,
  Clock3,
  GraduationCap,
  LibraryBig,
  Menu,
  Search,
  Sparkles,
  Swords,
  UsersRound,
  WalletCards,
  X,
} from "lucide-react";
import { SyllabossLogo } from "@/components/syllaboss-logo";
import { useAuth } from "@/hooks/use-auth";

const features = [
  {
    number: "01",
    icon: LibraryBig,
    title: "Find material for your course",
    copy: "Search lecture notes and past questions by school, course code or topic.",
    tone: "sage",
  },
  {
    number: "02",
    icon: Bot,
    title: "Work through the hard parts",
    copy: "Ask Boss AI for a clear explanation, a worked solution or practice questions.",
    tone: "blue",
  },
  {
    number: "03",
    icon: Clock3,
    title: "Build a study rhythm",
    copy: "Set a focus session, keep your streak and see your effort add up over time.",
    tone: "amber",
  },
  {
    number: "04",
    icon: UsersRound,
    title: "Make campus less solo",
    copy: "Share useful resources and take on study challenges with your coursemates.",
    tone: "pink",
  },
];

  const week = [
  [0, 1, 2, 1, 3, 1, 0],
  [1, 2, 1, 3, 2, 0, 1],
  [2, 3, 2, 1, 3, 2, 1],
  [1, 2, 3, 2, 1, 2, 3],
];

export function PublicHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [searchPlaceholder, setSearchPlaceholder] = useState("");

  useEffect(() => {
    const prompts = ["Search MTH 101 past questions", "Find chemistry lecture notes", "Explore your course materials"];
    let promptIndex = 0;
    let characterIndex = 0;
    let deleting = false;
    let pauseUntil = Date.now() + 500;
    const timer = window.setInterval(() => {
      if (Date.now() < pauseUntil) return;
      const prompt = prompts[promptIndex]!;
      if (!deleting) {
        characterIndex += 1;
        setSearchPlaceholder(prompt.slice(0, characterIndex));
        if (characterIndex >= prompt.length) { deleting = true; pauseUntil = Date.now() + 1350; }
      } else {
        characterIndex -= 1;
        setSearchPlaceholder(prompt.slice(0, characterIndex));
        if (characterIndex <= 0) { deleting = false; promptIndex = (promptIndex + 1) % prompts.length; pauseUntil = Date.now() + 280; }
      }
    }, 72);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (user) void navigate({ to: "/dashboard", replace: true });
  }, [user, navigate]);

  const organizationData = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", name: "Syllaboss", url: "https://syllaboss.org/", email: "support@syllaboss.org" },
      { "@type": "WebSite", name: "Syllaboss", url: "https://syllaboss.org/", description: "A study space for Nigerian university students to find course materials, get study help and learn with peers." },
    ],
  };

  return (
    <div className="landing-root">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationData) }} />
      <a className="landing-skip" href="#landing-main">Skip to content</a>

      <header className="landing-header">
        <div className="landing-header-inner">
          <SyllabossLogo className="landing-logo" />
          <nav className="landing-nav" aria-label="Main navigation">
            <Link to="/materials">Library</Link>
            <a href="#how-it-works">How it works</a>
            <Link to="/about">Our story</Link>
          </nav>
          <div className="landing-header-actions">
            <Link className="landing-signin" to="/auth" search={{ mode: "signin" }}>Sign in</Link>
            <Link className="landing-join" to="/auth" search={{ mode: "signup" }}>Get started <ArrowRight aria-hidden="true" /></Link>
            <button className="landing-menu-button" type="button" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {menuOpen && <nav className="landing-mobile-menu" aria-label="Mobile navigation">
          <Link to="/materials" onClick={() => setMenuOpen(false)}>Study library <ChevronRight /></Link>
          <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works <ChevronRight /></a>
          <Link to="/about" onClick={() => setMenuOpen(false)}>Our story <ChevronRight /></Link>
          <Link to="/auth" search={{ mode: "signin" }} onClick={() => setMenuOpen(false)}>Sign in <ChevronRight /></Link>
          <Link to="/auth" search={{ mode: "signup" }} className="landing-mobile-cta" onClick={() => setMenuOpen(false)}>Create your free space <ArrowRight /></Link>
        </nav>}
      </header>

      <main id="landing-main">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-hero-copy">
            <p className="landing-eyebrow"><span /> A more focused way to study</p>
            <h1 id="landing-title">Your study life,<br /><em>finally in sync.</em></h1>
            <p className="landing-lede">Course materials, clear explanations and a study rhythm that works for you, all in one calm space.</p>
            <div className="landing-actions">
              <Link to="/auth" search={{ mode: "signup" }} className="landing-primary">Make your study space <ArrowRight /></Link>
              <Link to="/materials" className="landing-secondary">Explore the library <ArrowUpRight /></Link>
            </div>
            <form className="landing-search" action="/materials" method="get" role="search">
              <Search aria-hidden="true" />
              <label htmlFor="landing-search" className="sr-only">Search materials by course or topic</label>
              <input id="landing-search" type="search" name="q" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={searchPlaceholder || "Search MTH 101 past questions"} />
              <button type="submit" aria-label="Search study materials"><ArrowRight /></button>
            </form>
            <div className="landing-trust"><span><Check /> Built around your course</span><span><Check /> Free to get started</span></div>
          </div>

          <div className="landing-visual" aria-label="Looping preview of Syllaboss study tools">
            <div className="phone-stage-glow" aria-hidden="true" />
            <div className="phone-orbit-label phone-orbit-library"><BookOpen /><span>Course library</span></div>
            <div className="phone-orbit-label phone-orbit-ai"><Sparkles /><span>Boss AI</span></div>
            <div className="phone-device" aria-hidden="true">
              <div className="phone-side-button phone-side-left" /><div className="phone-side-button phone-side-right" />
              <div className="phone-glass"><div className="phone-screen">
                <div className="phone-status"><span>9:41</span><span>••• ▮</span></div><div className="phone-island" />
                <div className="phone-safari"><span>‹</span><span>syllaboss.org</span><span>↻</span></div>
                <div className="phone-scenes">
                  <article className="phone-scene"><div className="phone-scene-kicker">YOUR STUDY SPACE</div><h3>Find your<br /><em>next step.</em></h3><p>Everything for the way you learn.</p><div className="phone-home-search"><Search /> <span>Search your course</span></div><div className="phone-home-shortcuts"><span><BookOpen /> Library</span><span><Bot /> Boss AI</span></div><div className="phone-mini-card"><span>THIS WEEK</span><b>One good session at a time.</b><div className="phone-mini-bars">{week[0]?.map((n, i) => <i key={i} data-level={n} />)}</div></div></article>
                  <article className="phone-scene"><div className="phone-scene-kicker">STUDY LIBRARY</div><h3>Your course,<br /><em>in reach.</em></h3><div className="phone-course-pill">MTH 101 <span>Calculus</span></div><div className="phone-material-row"><span><BookOpen /></span><div><b>Limits &amp; continuity</b><small>Lecture notes · 12 pages</small></div><ChevronRight /></div><div className="phone-material-row"><span><GraduationCap /></span><div><b>Past questions</b><small>Practice for your next test</small></div><ChevronRight /></div><div className="phone-material-row"><span><LibraryBig /></span><div><b>Course materials</b><small>Picked for your programme</small></div><ChevronRight /></div></article>
                  <article className="phone-scene"><div className="phone-scene-kicker">BOSS AI · STUDY CHAT</div><h3>Let’s work<br />it <em>through.</em></h3><div className="phone-chat-bubble">Can you explain this limit step by step?</div><div className="phone-ai-bubble"><span><Sparkles /></span><p>Let’s start with what happens as x gets close to the value. We’ll take it one step at a time.</p><small>Clear steps · LaTeX ready</small></div><div className="phone-chat-input">Ask a follow-up… <ArrowRight /></div></article>
                  <article className="phone-scene"><div className="phone-scene-kicker">PRACTISE · QUICK CHECK</div><h3>Make it<br /><em>stick.</em></h3><div className="phone-quiz-progress"><span /> <small>QUESTION 2 OF 5</small></div><div className="phone-question">What is the derivative of x²?</div>{["2x", "x", "x²"].map((answer, i) => <div className={`phone-answer ${i === 0 ? "phone-answer-picked" : ""}`} key={answer}><i>{String.fromCharCode(65 + i)}</i>{answer}{i === 0 && <Check />}</div>)}</article>
                  <article className="phone-scene"><div className="phone-scene-kicker">YOUR STUDY RHYTHM</div><h3>Small steps.<br /><em>Real progress.</em></h3><div className="phone-focus-card"><span><Clock3 /></span><div><small>FOCUS SESSION</small><b>25 minutes</b></div><ArrowRight /></div><div className="phone-week-card"><div><b>This week</b><small>A rhythm that fits you</small></div><div className="phone-mini-bars">{week[2]?.map((n, i) => <i key={i} data-level={n} />)}</div><span>3 sessions completed</span></div><div className="phone-peer-card"><UsersRound /><span>Study with your people</span><ChevronRight /></div></article>
                </div>
                <div className="phone-home-indicator" />
              </div></div>
            </div>
            <div className="phone-loop-caption"><span className="phone-loop-dot" /> Built for your next study session</div>
          </div>
          <div className="landing-hero-foot"><span>ONE SPACE FOR THE WAY YOU ACTUALLY STUDY</span><span>01 — 04</span></div>
        </section>

        <section className="landing-intro" aria-label="The Syllaboss approach">
          <span className="landing-intro-mark"><Sparkles /></span>
          <p>University life moves fast. <strong>Your learning tools should move with you.</strong></p>
          <span className="landing-intro-line" />
          <span className="landing-intro-caption">LESS TAB-HOPPING. MORE “OH, I GET IT.”</span>
        </section>

        <section className="landing-features" aria-labelledby="landing-features-title">
          <div className="landing-section-heading"><div><p className="landing-eyebrow"><span /> The essentials, together</p><h2 id="landing-features-title">Study with<br /><em>more intention.</em></h2></div><p>Find the resources for your course, get help with the difficult parts, then make time to practise what you’ve learned.</p></div>
          <div className="landing-feature-grid">{features.slice(0, 3).map(({ number, icon: Icon, title, copy }) => <article className="landing-feature" key={number}><div className="landing-feature-top"><span>{number}</span><Icon /></div><div><h3>{title}</h3><p>{copy}</p></div><span className="landing-feature-rule" /></article>)}</div>
        </section>

        <section id="how-it-works" className="landing-flow" aria-labelledby="landing-flow-title">
          <div className="landing-flow-heading"><p className="landing-eyebrow"><span /> No perfect plan required</p><h2 id="landing-flow-title">Just take<br /><em>the next step.</em></h2><p>Whether it’s finding a past question or getting unstuck, you can start exactly where you are.</p><Link to="/materials" className="landing-flow-link">Find your first resource <ArrowRight /></Link></div>
          <div className="landing-flow-steps"><article><span>01</span><div><BookOpen /><h3>Find what you need</h3><p>Search course materials, class notes and past questions.</p></div><ArrowRight /></article><article><span>02</span><div><Bot /><h3>Make it make sense</h3><p>Ask Boss AI to explain a tricky idea or build a practice set.</p></div><ArrowRight /></article><article><span>03</span><div><Swords /><h3>Keep showing up</h3><p>Focus, track your progress and learn with your people.</p></div><ArrowRight /></article></div>
        </section>

        <section className="landing-join" aria-labelledby="landing-join-title"><div className="landing-join-orbit" aria-hidden="true" /><div className="landing-join-icon"><WalletCards /></div><p className="landing-eyebrow"><span /> Make space for your next win</p><h2 id="landing-join-title">You don’t have to<br /><em>figure it all out alone.</em></h2><p>Bring your course, your questions and your own kind of focus. We’ll help you find a good next step.</p><Link to="/auth" search={{ mode: "signup" }} className="landing-primary">Get started for free <ArrowRight /></Link><span className="landing-join-note">YOUR STUDY SPACE IS WAITING.</span></section>
      </main>

      <footer className="landing-footer"><div className="landing-footer-main"><div><SyllabossLogo className="landing-logo" /><p>Study tools for university life.</p></div><nav aria-label="Footer navigation"><Link to="/materials">Library</Link><Link to="/curriculum">Curriculum</Link><Link to="/about">About</Link><Link to="/contact">Contact</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></nav><span className="landing-footer-note">© {new Date().getFullYear()} Syllaboss Technologies</span></div></footer>
    </div>
  );
}
