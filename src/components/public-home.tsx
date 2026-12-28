import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bot,
  Check,
  GraduationCap,
  Search,
  Sparkles,
  UsersRound,
  WalletCards,
} from "lucide-react";
import { SyllabossLogo } from "@/components/syllaboss-logo";
import { InstallButton } from "@/components/install-button";
import { AnimatedSearchText, useAnimatedSearch } from "@/components/animated-search-placeholder";
import { useAuth } from "@/hooks/use-auth";

const learningTools = [
  {
    number: "01",
    icon: BookOpen,
    title: "Course materials",
    description:
      "Find lecture notes, past questions and other study resources shared for university courses.",
    href: "/materials" as const,
    link: "Browse the library",
  },
  {
    number: "02",
    icon: Bot,
    title: "Boss AI study help",
    description: "Ask questions, unpack a difficult idea and work through practice as you revise.",
    href: "/auth" as const,
    link: "Meet your study copilot",
  },
  {
    number: "03",
    icon: UsersRound,
    title: "Learn with your peers",
    description:
      "Keep your learning connected with coursemates, shared resources and community study.",
    href: "/about" as const,
    link: "How Syllaboss works",
  },
  {
    number: "04",
    icon: WalletCards,
    title: "Progress that adds up",
    description:
      "Build a steady study habit and see eligible rewards and withdrawal options in your wallet.",
    href: "/auth" as const,
    link: "Get started",
  },
];

const sitelinks = [
  {
    title: "Study materials and past questions",
    description: "Search the student library",
    href: "/materials" as const,
  },
  {
    title: "University curriculum guide",
    description: "Explore course topics and reading",
    href: "/curriculum" as const,
  },
  {
    title: "About Syllaboss",
    description: "Our approach to student learning",
    href: "/about" as const,
  },
  {
    title: "Contact student support",
    description: "Get help or ask a question",
    href: "/contact" as const,
  },
];

export function PublicHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [homeSearch, setHomeSearch] = useState("");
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
      },
    ],
  };

  return (
    <div className="home-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationData) }}
      />
      <a className="home-skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="home-header">
        <div className="home-header-inner">
          <SyllabossLogo className="home-wordmark" />
          <nav className="home-nav" aria-label="Main navigation">
            <Link to="/materials">Study library</Link>
            <Link to="/curriculum">Curriculum</Link>
            <Link to="/about">About</Link>
          </nav>
          <div className="home-header-actions">
            <InstallButton variant="ghost" size="sm" className="home-install" label="Get the app" />
            <Link className="home-login" to="/auth" search={{ mode: "signin" }}>
              Sign in
            </Link>
            <Link className="home-signup" to="/auth" search={{ mode: "signup" }}>
              Join Syllaboss <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
        <nav className="home-mobile-nav" aria-label="Explore Syllaboss">
          <Link to="/materials">
            <BookOpen aria-hidden="true" /> Library
          </Link>
          <Link to="/curriculum">
            <GraduationCap aria-hidden="true" /> Curriculum
          </Link>
          <Link to="/about">
            <Sparkles aria-hidden="true" /> About
          </Link>
        </nav>
      </header>

      <main id="main-content">
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-hero-copy">
            <p className="home-kicker">
              <span className="home-kicker-mark" /> A calmer way to study together
            </p>
            <h1 id="home-title">
              Make room for <em>what clicks.</em>
            </h1>
            <div className="home-hero-bottom">
              <p>
                Find Nigerian university course materials, get help with the hard parts and keep
                your learning moving with your peers.
              </p>
              <div className="home-hero-actions">
                <Link to="/materials" className="home-primary-action">
                  Explore study materials <ArrowRight aria-hidden="true" />
                </Link>
                <Link to="/auth" search={{ mode: "signup" }} className="home-text-link">
                  Create a free account <ArrowUpRight aria-hidden="true" />
                </Link>
              </div>
            </div>
            <form className="home-search" action="/materials" method="get" role="search">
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
          </div>
          <div className="home-hero-art" aria-label="A preview of the Syllaboss study space">
            <div className="home-orbit home-orbit-one" />
            <div className="home-orbit home-orbit-two" />
            <article className="study-preview">
              <div className="study-preview-top">
                <span className="study-preview-brand">
                  <span className="study-preview-dot" /> YOUR STUDY SPACE
                </span>
                <span className="study-preview-menu" aria-hidden="true">
                  •••
                </span>
              </div>
              <div className="study-preview-greeting">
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
            <p className="hero-side-note">
              <span>STUDY, SHARED.</span>
              <span>Made for the learning in between.</span>
            </p>
          </div>
        </section>

        <section className="home-intro-strip" aria-label="What you can do with Syllaboss">
          <p>Good tools for the whole study day.</p>
          <div>
            <span>
              <Check aria-hidden="true" /> Find course resources
            </span>
            <i />
            <span>
              <Check aria-hidden="true" /> Learn with AI and peers
            </span>
            <i />
            <span>
              <Check aria-hidden="true" /> Keep your progress
            </span>
          </div>
        </section>

        <section className="home-tools-section" id="study-tools" aria-labelledby="tools-title">
          <div className="home-section-heading">
            <div>
              <p className="home-kicker">
                <span className="home-kicker-mark" /> Everything in one place
              </p>
              <h2 id="tools-title">
                Your next step,
                <br />
                <em>made easier.</em>
              </h2>
            </div>
            <p className="home-section-aside">
              A useful study space brings the right resources, a little guidance and your learning
              community closer together.
            </p>
          </div>
          <div className="home-tools-list">
            {learningTools.map(({ number, icon: Icon, title, description, href, link }) => (
              <article className="home-tool-row" key={number}>
                <span className="home-tool-number">{number}</span>
                <span className="home-tool-icon">
                  <Icon aria-hidden="true" />
                </span>
                <div className="home-tool-copy">
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
                <Link className="home-tool-link" to={href}>
                  {link}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="home-workflow" aria-labelledby="workflow-title">
          <div className="home-workflow-heading">
            <p className="home-kicker">
              <span className="home-kicker-mark" /> Start where you are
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
            <Link to="/materials" className="home-light-action">
              Visit the study library <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <div className="home-workflow-steps">
            <article>
              <span>01</span>
              <div>
                <h3>Look up a course</h3>
                <p>Search by course code, topic or school to find a useful place to begin.</p>
              </div>
              <Search aria-hidden="true" />
            </article>
            <article>
              <span>02</span>
              <div>
                <h3>Choose a resource</h3>
                <p>Explore the materials students have shared and save what you want to revisit.</p>
              </div>
              <BookOpen aria-hidden="true" />
            </article>
            <article>
              <span>03</span>
              <div>
                <h3>Study with support</h3>
                <p>Bring your questions to Boss AI and keep learning alongside your peers.</p>
              </div>
              <Bot aria-hidden="true" />
            </article>
          </div>
          <span className="home-workflow-caption">SMALL STEPS COUNT</span>
        </section>

        <section className="home-points-section" aria-labelledby="points-title">
          <span className="points-symbol">
            <GraduationCap aria-hidden="true" />
          </span>
          <div className="points-copy">
            <p className="home-kicker">A community that learns together</p>
            <h2 id="points-title">Share what helped you.</h2>
            <p>
              Upload resources you have the right to share, contribute to your community and check
              eligible SyllaPoints in your account.
            </p>
          </div>
          <Link to="/auth" search={{ mode: "signup" }} className="points-link">
            Join the community <ArrowRight aria-hidden="true" />
          </Link>
        </section>

        <section className="home-sitelinks" aria-labelledby="explore-title">
          <div className="home-sitelinks-heading">
            <p className="home-kicker">
              <span className="home-kicker-mark" /> Explore Syllaboss
            </p>
            <h2 id="explore-title">A good place to start.</h2>
            <p>Go straight to the part you need.</p>
          </div>
          <div className="home-sitelink-list">
            {sitelinks.map((item) => (
              <Link to={item.href} key={item.href}>
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.description}</small>
                </span>
                <ArrowRight aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        <section className="home-final-cta" aria-labelledby="final-title">
          <p className="home-kicker">
            <span className="home-kicker-mark" /> Your study space is ready
          </p>
          <h2 id="final-title">
            Let’s make
            <br />
            <em>it make sense.</em>
          </h2>
          <p>Find the resources, guidance and people that help you keep going.</p>
          <Link to="/auth" search={{ mode: "signup" }} className="home-primary-action">
            Get started with Syllaboss <ArrowRight aria-hidden="true" />
          </Link>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-footer-main">
          <SyllabossLogo />
          <p>Your learning, all together. A study space for university life.</p>
          <nav className="home-footer-links" aria-label="Footer navigation">
            <Link to="/materials">Study library</Link>
            <Link to="/curriculum">Curriculum</Link>
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
          </nav>
        </div>
        <div className="home-footer-bottom">
          <span>© {new Date().getFullYear()} Syllaboss Technologies.</span>
          <span>Made for the work of learning.</span>
        </div>
      </footer>
    </div>
  );
}
