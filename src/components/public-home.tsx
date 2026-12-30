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
import { InstallButton } from "@/components/install-button";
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
            <InstallButton variant="ghost" size="sm" label="Install app" className="landing-install" />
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
            <p className="landing-eyebrow"><span /> Made for the work of learning</p>
            <h1 id="landing-title">Your study life,<br /><em>finally in sync.</em></h1>
            <p className="landing-lede">Course materials, clear explanations and a study rhythm that works for you, all in one calm space.</p>
            <div className="landing-actions">
              <Link to="/auth" search={{ mode: "signup" }} className="landing-primary">Make your study space <ArrowRight /></Link>
              <Link to="/materials" className="landing-secondary">Explore the library <ArrowUpRight /></Link>
            </div>
            <form className="landing-search" action="/materials" method="get" role="search">
              <Search aria-hidden="true" />
              <label htmlFor="landing-search" className="sr-only">Search materials by course or topic</label>
              <input id="landing-search" type="search" name="q" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Try “MTH 101” or “organic chemistry”" />
              <button type="submit" aria-label="Search study materials"><ArrowRight /></button>
            </form>
            <div className="landing-trust"><span><Check /> Built around your course</span><span><Check /> Free to get started</span></div>
          </div>

          <div className="landing-visual" aria-label="A preview of the Syllaboss student workspace">
            <div className="landing-orbit landing-orbit-a" aria-hidden="true" /><div className="landing-orbit landing-orbit-b" aria-hidden="true" />
            <div className="landing-dashboard">
              <div className="landing-dash-top"><span className="landing-dash-brand"><span /> SYLLABOSS</span><span className="landing-dash-date">YOUR STUDY SPACE</span></div>
              <div className="landing-dash-greeting"><div><span>MONDAY · WEEK 04</span><h2>Good work<br />starts small.</h2></div><span className="landing-dash-avatar">S</span></div>
              <div className="landing-dash-focus">
                <div className="landing-dash-focus-head"><span className="landing-dash-icon"><Sparkles /></span><span><small>YOUR NEXT STEP</small><strong>Keep the momentum</strong></span><ArrowUpRight /></div>
                <div className="landing-dash-progress"><span /></div><div className="landing-dash-focus-foot"><span>3 of 5 study sessions</span><b>60%</b></div>
              </div>
              <div className="landing-dash-row">
                <div className="landing-dash-library"><div className="landing-dash-row-title"><BookOpen /><span>Pick up where you left off</span><ChevronRight /></div><span className="landing-dash-course-code">MTH 101 <i>·</i> CALCULUS</span><strong>Limits &amp; continuity</strong><small>Lecture notes · 12 pages</small></div>
                <div className="landing-dash-week"><span>THIS WEEK</span><div>{week.flatMap((row, ri) => row.map((level, ci) => <i key={`${ri}-${ci}`} data-level={level} />))}</div><small>Little by little.</small></div>
              </div>
              <div className="landing-dash-ai"><span><Bot /></span><div><small>BOSS AI</small><strong>Need a hand with a topic?</strong><p>Let’s work through it together.</p></div><ArrowRight /></div>
            </div>
            <div className="landing-float landing-float-study"><span><GraduationCap /></span><div><strong>Your course</strong><small>Always close by</small></div></div>
            <div className="landing-float landing-float-peers"><span><UsersRound /></span><div><strong>Better together</strong><small>Made for campus life</small></div></div>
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
          <div className="landing-section-heading"><div><p className="landing-eyebrow"><span /> Your campus toolkit</p><h2 id="landing-features-title">Everything you need<br /><em>to keep moving.</em></h2></div><p>Start with the thing you need today. Build a study routine that fits around the rest of your life.</p></div>
          <div className="landing-feature-grid">{features.map(({ number, icon: Icon, title, copy, tone }) => <article className={`landing-feature landing-feature-${tone}`} key={number}><div className="landing-feature-top"><span>{number}</span><Icon /></div><div><h3>{title}</h3><p>{copy}</p></div><span className="landing-feature-rule" /></article>)}</div>
        </section>

        <section id="how-it-works" className="landing-flow" aria-labelledby="landing-flow-title">
          <div className="landing-flow-heading"><p className="landing-eyebrow"><span /> No perfect plan required</p><h2 id="landing-flow-title">Just take<br /><em>the next step.</em></h2><p>Whether it’s finding a past question or getting unstuck, you can start exactly where you are.</p><Link to="/materials" className="landing-flow-link">Find your first resource <ArrowRight /></Link></div>
          <div className="landing-flow-steps"><article><span>01</span><div><BookOpen /><h3>Find what you need</h3><p>Search course materials, class notes and past questions.</p></div><ArrowRight /></article><article><span>02</span><div><Bot /><h3>Make it make sense</h3><p>Ask Boss AI to explain a tricky idea or build a practice set.</p></div><ArrowRight /></article><article><span>03</span><div><Swords /><h3>Keep showing up</h3><p>Focus, track your progress and learn with your people.</p></div><ArrowRight /></article></div>
        </section>

        <section className="landing-join" aria-labelledby="landing-join-title"><div className="landing-join-orbit" aria-hidden="true" /><div className="landing-join-icon"><WalletCards /></div><p className="landing-eyebrow"><span /> Make space for your next win</p><h2 id="landing-join-title">You don’t have to<br /><em>figure it all out alone.</em></h2><p>Bring your course, your questions and your own kind of focus. We’ll help you find a good next step.</p><Link to="/auth" search={{ mode: "signup" }} className="landing-primary">Get started for free <ArrowRight /></Link><span className="landing-join-note">YOUR STUDY SPACE IS WAITING.</span></section>
      </main>

      <footer className="landing-footer"><div className="landing-footer-main"><div><SyllabossLogo className="landing-logo" /><p>Made for the work of learning.</p></div><nav aria-label="Footer navigation"><Link to="/materials">Library</Link><Link to="/curriculum">Curriculum</Link><Link to="/about">About</Link><Link to="/contact">Contact</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></nav><span className="landing-footer-note">© {new Date().getFullYear()} Syllaboss Technologies</span></div></footer>
    </div>
  );
}
