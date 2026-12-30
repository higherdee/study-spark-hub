import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bot,
  Check,
  Flame,
  GraduationCap,
  LibraryBig,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Swords,
  UsersRound,
  WalletCards,
  X,
  Zap,
} from "lucide-react";
import { SyllabossLogo } from "@/components/syllaboss-logo";
import { InstallButton } from "@/components/install-button";
import { AnimatedSearchText, useAnimatedSearch } from "@/components/animated-search-placeholder";
import { Reveal } from "@/components/motion/reveal";
import { useAuth } from "@/hooks/use-auth";

const marqueeItems = [
  "Past questions",
  "Lecture notes",
  "Boss AI explanations",
  "Peer battles",
  "SyllaPoints",
  "Study streaks",
  "Course library",
  "Campus leaderboards",
];

const sitelinks = [
  {
    title: "Study materials and past questions",
    description: "Search the student library",
    href: "/materials" as const,
    icon: LibraryBig,
  },
  {
    title: "University curriculum guide",
    description: "Explore course topics and reading",
    href: "/curriculum" as const,
    icon: GraduationCap,
  },
  {
    title: "About Syllaboss",
    description: "Our approach to student learning",
    href: "/about" as const,
    icon: Sparkles,
  },
  {
    title: "Contact student support",
    description: "Get help or ask a question",
    href: "/contact" as const,
    icon: ShieldCheck,
  },
];

const steps = [
  {
    number: "01",
    icon: Search,
    title: "Find it",
    description: "Search by course code, topic or school for the material you need.",
  },
  {
    number: "02",
    icon: Sparkles,
    title: "Figure it out",
    description: "Bring the hard parts to Boss AI and work through them step by step.",
  },
  {
    number: "03",
    icon: Swords,
    title: "Keep going",
    description: "Study with your peers, build streaks and watch your progress add up.",
  },
];

export function PublicHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [homeSearch, setHomeSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const homeSearchState = useAnimatedSearch({
    value: homeSearch,
    placeholder: "Try a course code, school or topic",
    suggestions: [
      "Try a course code, school or topic",
      "Search “CHM 102” or “Organic chemistry”",
      "Find “MTH 101 calculus notes”",
      "Search by course code, school or topic",
    ],
  });

  useEffect(() => {
    if (user) void navigate({ to: "/dashboard", replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    window.addEventListener("resize", close);
    return () => window.removeEventListener("resize", close);
  }, [menuOpen]);

  const organizationData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://syllaboss.org/#organization",
        name: "Syllaboss",
        url: "https://syllaboss.org/",
        logo: "https://syllaboss.org/icon-512.png",
        email: "support@syllaboss.org",
      },
      {
        "@type": "WebSite",
        "@id": "https://syllaboss.org/#website",
        name: "Syllaboss",
        url: "https://syllaboss.org/",
        description:
          "A study space for Nigerian university students to find course materials, get study help and learn with peers.",
        publisher: { "@id": "https://syllaboss.org/#organization" },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: "https://syllaboss.org/materials?q={search_term_string}",
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <div className="home-page lp-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationData) }}
      />
      <a className="home-skip-link" href="#main-content">
        Skip to content
      </a>

      <header className="lp-header">
        <div className="lp-header-inner">
          <SyllabossLogo className="home-wordmark" />
          <nav className="lp-nav" aria-label="Main navigation">
            <Link to="/materials">Study library</Link>
            <Link to="/curriculum">Curriculum</Link>
            <Link to="/about">About</Link>
          </nav>
          <div className="lp-header-actions">
            <InstallButton variant="ghost" size="sm" className="home-install" label="Get the app" />
            <Link className="home-login" to="/auth" search={{ mode: "signin" }}>
              Sign in
            </Link>
            <Link className="home-signup" to="/auth" search={{ mode: "signup" }}>
              Join Syllaboss <ArrowRight aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="lp-menu-toggle"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav className="lp-mobile-menu" aria-label="Mobile navigation">
            <Link to="/materials" onClick={() => setMenuOpen(false)}>
              <BookOpen aria-hidden="true" /> Study library
            </Link>
            <Link to="/curriculum" onClick={() => setMenuOpen(false)}>
              <GraduationCap aria-hidden="true" /> Curriculum
            </Link>
            <Link to="/about" onClick={() => setMenuOpen(false)}>
              <Sparkles aria-hidden="true" /> About
            </Link>
            <Link to="/auth" search={{ mode: "signin" }} onClick={() => setMenuOpen(false)}>
              Sign in
            </Link>
            <Link
              to="/auth"
              search={{ mode: "signup" }}
              className="lp-mobile-join"
              onClick={() => setMenuOpen(false)}
            >
              Join Syllaboss <ArrowRight aria-hidden="true" />
            </Link>
          </nav>
        )}
      </header>

      <main id="main-content">
        <section className="lp-hero" aria-labelledby="home-title">
          <div className="lp-hero-glow" aria-hidden="true" />
          <span className="lp-orbit lp-orbit-one" aria-hidden="true" />
          <span className="lp-orbit lp-orbit-two" aria-hidden="true" />

          <div className="lp-hero-copy">
            <p className="lp-kicker">
              <span className="lp-kicker-dot" aria-hidden="true" />A calmer way to study together
            </p>
            <h1 id="home-title">
              Make room for
              <br />
              <em>what clicks.</em>
            </h1>
            <p className="lp-hero-description">
              Find Nigerian university course materials, get help with the hard parts and keep your
              learning moving with your peers.
            </p>
            <div className="lp-hero-actions">
              <Link to="/materials" className="home-primary-action lp-primary-cta">
                Explore study materials <ArrowRight aria-hidden="true" />
              </Link>
              <Link
                to="/auth"
                search={{ mode: "signup" }}
                className="home-text-link lp-secondary-cta"
              >
                Create a free account <ArrowUpRight aria-hidden="true" />
              </Link>
            </div>

            <form className="lp-search" action="/materials" method="get" role="search">
              <Search aria-hidden="true" />
              <label className="sr-only" htmlFor="home-course-search">
                Search study materials by course or topic
              </label>
              <input
                id="home-course-search"
                name="q"
                type="search"
                value={homeSearch}
                onChange={(event) => setHomeSearch(event.target.value)}
                {...homeSearchState.inputProps}
              />
              <AnimatedSearchText active={homeSearchState.animating} text={homeSearchState.typed} />
              <button type="submit">
                Search <ArrowRight aria-hidden="true" />
              </button>
            </form>

            <div className="lp-hero-trust" aria-label="What Syllaboss offers">
              <span>
                <Check aria-hidden="true" /> Study materials
              </span>
              <span>
                <Check aria-hidden="true" /> Boss AI help
              </span>
              <span>
                <Check aria-hidden="true" /> Peer learning
              </span>
            </div>
          </div>

          <div className="lp-hero-art" aria-label="A preview of the Syllaboss study space">
            <div className="lp-hero-glow" aria-hidden="true" />
            <article className="lp-preview-card">
              <div className="lp-preview-top">
                <span className="study-preview-brand">
                  <span className="study-preview-dot" /> YOUR STUDY SPACE
                </span>
                <span className="study-preview-menu" aria-hidden="true">
                  •••
                </span>
              </div>
              <div className="lp-preview-greeting">
                <span className="study-preview-date">A LITTLE MORE CLARITY</span>
                <h2>
                  One good step
                  <br />
                  at a time.
                </h2>
              </div>
              <div className="study-preview-course">
                <span className="course-mark">
                  <BookOpen aria-hidden="true" />
                </span>
                <span className="course-copy">
                  <span>IN YOUR LIBRARY</span>
                  <strong>Notes, questions, ideas.</strong>
                </span>
                <ArrowRight aria-hidden="true" />
              </div>
              <div className="study-preview-assistant">
                <span>
                  <Sparkles aria-hidden="true" />
                </span>
                <div>
                  <b>Boss AI is ready</b>
                  <small>Let’s work through it together.</small>
                </div>
              </div>
              <div className="study-preview-footer">
                <div className="preview-stack" aria-hidden="true">
                  <span>S</span>
                  <span>+</span>
                  <span>•</span>
                </div>
                <p>Your learning, all together.</p>
                <span className="preview-live">
                  <i /> READY WHEN YOU ARE
                </span>
              </div>
            </article>

            <div className="lp-float-card lp-float-ai" aria-hidden="true">
              <span className="lp-float-icon">
                <Bot />
              </span>
              <div>
                <strong>Boss AI</strong>
                <small>Step-by-step help</small>
              </div>
            </div>
            <div className="lp-float-card lp-float-streak" aria-hidden="true">
              <span className="lp-float-icon">
                <Flame />
              </span>
              <div>
                <strong>Study streak</strong>
                <small>Keep going</small>
              </div>
            </div>
            <div className="lp-float-card lp-float-lib" aria-hidden="true">
              <span className="lp-float-icon">
                <LibraryBig />
              </span>
              <div>
                <strong>Library</strong>
                <small>Past questions & notes</small>
              </div>
            </div>
          </div>
        </section>

        <div className="lp-marquee" aria-hidden="true">
          <div className="lp-marquee-track">
            {[0, 1].map((copy) => (
              <div className="lp-marquee-group" key={copy}>
                {marqueeItems.map((item) => (
                  <span key={`${copy}-${item}`}>
                    {item}
                    <i />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <section className="lp-section lp-features" id="study-tools" aria-labelledby="tools-title">
          <Reveal className="lp-section-heading">
            <div>
              <p className="lp-kicker">
                <span className="lp-kicker-dot" aria-hidden="true" /> Everything in one place
              </p>
              <h2 id="tools-title">
                Less searching.
                <br />
                <em>More learning.</em>
              </h2>
            </div>
            <p className="lp-section-aside">
              A useful study space brings the right resources, a little guidance and your learning
              community closer together.
            </p>
          </Reveal>

          <div className="lp-bento">
            <Reveal as="article" className="lp-bento-card lp-bento-library" delay={0}>
              <div className="lp-bento-icon">
                <LibraryBig aria-hidden="true" />
              </div>
              <div className="lp-bento-copy">
                <p className="lp-card-kicker">Course library</p>
                <h3>The library that actually gets your course.</h3>
                <p>
                  Search verified lecture notes, past questions and revision guides by course code,
                  school or topic.
                </p>
              </div>
              <div className="lp-material-preview" aria-hidden="true">
                <div className="lp-material-line">
                  <span className="lp-code">CHM 102</span>
                  <span>
                    <strong>Organic chemistry notes</strong>
                    <small>Lecture notes · verified</small>
                  </span>
                  <ArrowRight />
                </div>
                <div className="lp-material-line">
                  <span className="lp-code">MTH 101</span>
                  <span>
                    <strong>Calculus past questions</strong>
                    <small>Past questions · verified</small>
                  </span>
                  <ArrowRight />
                </div>
                <div className="lp-material-line">
                  <span className="lp-code">PHY 105</span>
                  <span>
                    <strong>Mechanics revision guide</strong>
                    <small>Notes · verified</small>
                  </span>
                  <ArrowRight />
                </div>
              </div>
              <Link to="/materials" className="lp-card-link">
                Browse the library <ArrowRight aria-hidden="true" />
              </Link>
            </Reveal>

            <Reveal as="article" className="lp-bento-card lp-bento-ai" delay={90}>
              <div className="lp-bento-icon">
                <Bot aria-hidden="true" />
              </div>
              <div className="lp-bento-copy">
                <p className="lp-card-kicker">Boss AI</p>
                <h3>Help that shows its working.</h3>
                <p>
                  Ask questions, unpack difficult topics and revise with answers that break the
                  problem down step by step.
                </p>
              </div>
              <div className="lp-ai-chat" aria-hidden="true">
                <p className="lp-ai-bubble lp-ai-user">Explain thermodynamics in simple steps.</p>
                <p className="lp-ai-bubble lp-ai-reply">
                  <Sparkles /> Let’s start with energy and heat…
                </p>
              </div>
              <Link to="/auth" search={{ mode: "signup" }} className="lp-card-link">
                Meet Boss AI <ArrowRight aria-hidden="true" />
              </Link>
            </Reveal>

            <Reveal as="article" className="lp-bento-card lp-bento-peers" delay={0}>
              <div className="lp-bento-icon">
                <UsersRound aria-hidden="true" />
              </div>
              <div className="lp-bento-copy">
                <p className="lp-card-kicker">Your people</p>
                <h3>Learn better, together.</h3>
                <p>
                  Share resources, ask questions and challenge coursemates to live quiz battles.
                </p>
              </div>
              <div className="lp-peer-stack" aria-hidden="true">
                <span>AK</span>
                <span>TM</span>
                <span>JD</span>
                <span>+</span>
              </div>
              <Link to="/about" className="lp-card-link">
                How Syllaboss works <ArrowRight aria-hidden="true" />
              </Link>
            </Reveal>

            <Reveal as="article" className="lp-bento-card lp-bento-rewards" delay={90}>
              <div className="lp-bento-icon">
                <WalletCards aria-hidden="true" />
              </div>
              <div className="lp-bento-copy">
                <p className="lp-card-kicker">Progress</p>
                <h3>Study time that gives back.</h3>
                <p>
                  Build a steady habit, earn SyllaPoints for eligible activity and track your
                  progress in one place.
                </p>
              </div>
              <div className="lp-reward-row" aria-hidden="true">
                <span>
                  <Zap /> Focus session
                </span>
                <strong>+5 pts</strong>
                <i />
              </div>
              <Link to="/auth" search={{ mode: "signup" }} className="lp-card-link">
                Get started <ArrowRight aria-hidden="true" />
              </Link>
            </Reveal>
          </div>
        </section>

        <Reveal as="section" className="lp-workflow" aria-labelledby="workflow-title">
          <div className="lp-workflow-heading">
            <p className="lp-kicker lp-kicker-light">
              <span className="lp-kicker-dot" aria-hidden="true" /> Start where you are
            </p>
            <h2 id="workflow-title">
              Find it.
              <br />
              <em>Figure it out.</em>
              <br />
              Keep going.
            </h2>
            <p>
              Whether you’re looking for a past question or trying to understand a new topic,
              Syllaboss gives you room to take the next step.
            </p>
            <Link to="/materials" className="lp-light-action">
              Visit the study library <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <div className="lp-steps">
            {steps.map(({ number, icon: Icon, title, description }) => (
              <article key={number}>
                <span>{number}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
                <Icon aria-hidden="true" />
              </article>
            ))}
          </div>
          <span className="lp-workflow-caption" aria-hidden="true">
            SMALL STEPS COUNT
          </span>
        </Reveal>

        <section className="lp-section lp-sitelinks" aria-labelledby="explore-title">
          <Reveal className="lp-section-heading">
            <div>
              <p className="lp-kicker">
                <span className="lp-kicker-dot" aria-hidden="true" /> Explore Syllaboss
              </p>
              <h2 id="explore-title">
                A good place <em>to start.</em>
              </h2>
            </div>
            <p className="lp-section-aside">Go straight to the part you need.</p>
          </Reveal>
          <div className="lp-sitelink-grid">
            {sitelinks.map(({ title, description, href, icon: Icon }, index) => (
              <Reveal as="div" key={href} delay={index * 70}>
                <Link to={href} className="lp-sitelink-card">
                  <span className="lp-sitelink-icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <span className="lp-sitelink-copy">
                    <strong>{title}</strong>
                    <small>{description}</small>
                  </span>
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="lp-final-cta" aria-labelledby="final-title">
          <div className="lp-final-glow" aria-hidden="true" />
          <Reveal>
            <p className="lp-kicker lp-kicker-light">
              <span className="lp-kicker-dot" aria-hidden="true" /> Your study space is ready
            </p>
            <h2 id="final-title">
              Let’s make
              <br />
              <em>it make sense.</em>
            </h2>
            <p>Find the resources, guidance and people that help you keep going.</p>
            <div className="lp-final-actions">
              <Link to="/auth" search={{ mode: "signup" }} className="lp-light-action">
                Get started with Syllaboss <ArrowRight aria-hidden="true" />
              </Link>
              <Link to="/materials" className="lp-final-link">
                Browse materials <ArrowUpRight aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-footer-main">
          <SyllabossLogo />
          <p>Your learning, all together. A study space for university life.</p>
          <nav className="lp-footer-links" aria-label="Footer navigation">
            <Link to="/materials">Study library</Link>
            <Link to="/curriculum">Curriculum</Link>
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
          </nav>
        </div>
        <div className="lp-footer-bottom">
          <span>© {new Date().getFullYear()} Syllaboss Technologies.</span>
          <span>Made for the work of learning.</span>
        </div>
      </footer>
    </div>
  );
}
