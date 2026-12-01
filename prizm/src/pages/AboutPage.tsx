import type { ReactNode } from 'react';
import {
  ArrowRight,
  Bot,
  Cloud,
  Code2,
  Compass,
  Database,
  Layers,
  Palette,
  PenTool,
  Server,
  Sparkles,
  Terminal,
  Users,
  Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { Reveal } from '../components/about/Reveal.tsx';
import {
  NameChain,
  PrismHero,
  RoadAhead,
  StackBeforeAfter,
  TabsBeforeAfter,
  ToolHub,
} from '../components/about/AboutIllustrations.tsx';

/** Section header: number, small label, title. */
function SectionHeading({
  sectionId,
  index,
  kicker,
  title,
}: {
  sectionId: string;
  index: string;
  kicker: string;
  title: string;
}) {
  return (
    <Reveal className="space-y-2">
      <div className="flex items-center gap-3 prizm-ui-noselect">
        <span className="font-mono text-xs font-bold text-[var(--accent-text)]">{index}</span>
        <span className="h-px w-10 bg-[var(--accent)]/50" />
        <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--text-secondary)]">{kicker}</span>
      </div>
      <h2 id={`${sectionId}-title`} className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text)]">
        {title}
      </h2>
    </Reveal>
  );
}

/** Body paragraph that fades up as it scrolls in. */
function P({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <Reveal as="p" delay={delay} className="text-[15px] leading-[1.8] text-[var(--text-secondary)] select-text">
      {children}
    </Reveal>
  );
}

function Section({ id, children }: { id: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 py-12 sm:py-16 border-t border-[var(--border)]/70">
      {children}
    </section>
  );
}

const STACK: { name: string; role: string; icon: LucideIcon; color: string }[] = [
  { name: 'React', role: 'for building the user interface and managing application components.', icon: Layers, color: '#61DAFB' },
  { name: 'TypeScript', role: 'for adding type safety and improving code organization.', icon: Code2, color: '#3178C6' },
  { name: 'Vite', role: 'for the development environment and build tooling.', icon: Zap, color: '#A855F7' },
  { name: 'SQLite', role: 'for database functionality.', icon: Database, color: '#0F80CC' },
  { name: 'Cloudflare Workers', role: 'for server-side functionality and application logic.', icon: Server, color: '#F38020' },
  { name: 'Cloudflare D1', role: 'for database infrastructure.', icon: Cloud, color: '#F38020' },
];

const BUILDING: { title: string; body: string; icon: LucideIcon; hue: string }[] = [
  { title: 'Creative Tools', body: 'Color exploration, palette creation, color analysis, and other design-oriented utilities.', icon: Palette, hue: '#8B75C9' },
  { title: 'Development Tools', body: 'Resources and environments intended to make web development and experimentation more accessible.', icon: Code2, hue: '#4F7FC9' },
  { title: 'Community', body: 'Features that allow users to share their work, discover other creators, communicate, and participate in the Prizm community.', icon: Users, hue: '#C9804F' },
  { title: 'Prizm AI', body: 'AI-assisted functionality integrated into the broader platform.', icon: Bot, hue: '#9B7BD6' },
  { title: 'Developer Portal', body: 'A dedicated environment for development-related resources, including a web/CSS IDE, sandbox, and marketplace.', icon: Terminal, hue: '#3FA88A' },
];

const TOC: [string, string][] = [
  ['what', 'What Is Prizm?'],
  ['started', 'How It Started'],
  ['technology', 'Development and Technology'],
  ['who', 'Who Builds Prizm?'],
  ['building', "What We're Building"],
  ['name', 'The Name'],
  ['ahead', "What's Ahead"],
];

export function AboutPage() {
  const { navigate } = usePrizm();

  const jump = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    // overflow-x-clip: slide-in reveals start 28px to the side; without this they made the page scroll
    // sideways on phones until they had animated in.
    <article className="prizm-page-enter pb-16 max-w-6xl mx-auto overflow-x-clip">
      {/* Hero */}
      <header className="relative overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] px-6 sm:px-10 py-10 sm:py-14">
        <div aria-hidden="true" className="prizm-about-aurora absolute -inset-1/2 pointer-events-none" />
        <div className="relative grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-8 items-center">
          <div className="space-y-5">
            <Reveal>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent-text)] prizm-ui-noselect">
                <Sparkles size={12} /> About Us
              </span>
            </Reveal>
            <Reveal delay={80}>
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-[var(--text)] leading-[1.05]">
                About <span className="prizm-about-wordmark">Prizm Studios</span>
              </h1>
            </Reveal>
            <Reveal delay={160}>
              <p className="text-base sm:text-lg leading-relaxed text-[var(--text-secondary)] max-w-xl select-text">
                An independently developed creative and development platform, bringing tools, resources, and
                community together in one place.
              </p>
            </Reveal>
            <Reveal delay={240}>
              <nav aria-label="On this page" className="flex flex-wrap gap-1.5 pt-1">
                {TOC.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => jump(id)}
                    className="px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--background)] text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] transition-colors cursor-pointer prizm-ui-noselect"
                  >
                    {label}
                  </button>
                ))}
              </nav>
            </Reveal>
          </div>
          <Reveal variant="zoom" delay={120}>
            <PrismHero />
          </Reveal>
        </div>
      </header>

      <div className="px-1 sm:px-4">
        {/* What Is Prizm? */}
        <Section id="what">
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-10 items-center">
            <div className="space-y-5">
              <SectionHeading sectionId="what" index="01" kicker="Overview" title="What Is Prizm?" />
              <P>
                Prizm Studios is an independently developed creative and development platform designed to bring a
                variety of tools, resources, and community features into one place.
              </P>
              <P delay={80}>
                The platform is primarily focused on designers, developers, and anyone interested in creating,
                experimenting, and working with digital tools. It combines features for color exploration, design,
                development, and community interaction, with the goal of providing a more centralized environment for
                creative and technical work.
              </P>
              <P delay={160}>
                Prizm is an ongoing project, independently conceived, designed, and primarily developed by me.
              </P>
            </div>
            <Reveal variant="right">
              <ToolHub />
            </Reveal>
          </div>
        </Section>

        {/* How It Started */}
        <Section id="started">
          <div className="space-y-8">
            <div className="max-w-3xl space-y-5">
              <SectionHeading sectionId="started" index="02" kicker="Origins" title="How It Started" />
              <P>Prizm originally started as a personal project while I was developing a website for another business.</P>
              <P delay={80}>
                During that process, I found myself constantly switching between different websites and applications
                for design, development, and other parts of my workflow. At one point, I had over ten browser tabs open
                just to access the tools I regularly used.
              </P>
            </div>

            <Reveal variant="zoom">
              <TabsBeforeAfter />
            </Reveal>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-10 items-start">
              <div className="space-y-5">
                <P>
                  I decided to build a solution for myself: a single website that brought together the 17 tools I
                  regularly used, rather than having to navigate between them individually.
                </P>
                <P delay={80}>
                  The initial version was relatively simple and was never intended to become a publicly available
                  platform. It was primarily a personal utility that I could use during development.
                </P>
                <P delay={160}>
                  After a few people from my school noticed the project, they suggested that I develop it into
                  something other people could use. I decided to take that suggestion and turn the original concept
                  into a much more complete platform.
                </P>
              </div>
              <Reveal variant="right">
                <ol className="relative space-y-4 pl-6 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-0.5 before:bg-[var(--border)]">
                  {[
                    ['A personal utility', '17 everyday tools, gathered into one website for my own development work.'],
                    ['Noticed at school', 'A few people suggested turning it into something others could use.'],
                    ['Prizm Studios', 'The original concept, rebuilt into a much more complete platform.'],
                  ].map(([title, body], i) => (
                    <li key={title} className="relative">
                      <span
                        className="absolute -left-6 top-1 w-4 h-4 rounded-full border-[3px] bg-[var(--surface)]"
                        style={{ borderColor: ['#FF8A3D', '#2EC5FF', '#9B5CFF'][i] }}
                      />
                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                        <div className="text-sm font-bold text-[var(--text)]">{title}</div>
                        <div className="text-[13px] text-[var(--text-secondary)] leading-relaxed">{body}</div>
                      </div>
                    </li>
                  ))}
                </ol>
              </Reveal>
            </div>

            <Reveal>
              <p className="text-center text-lg sm:text-xl font-bold text-[var(--text)]">
                That decision marked the beginning of <span className="prizm-about-wordmark">Prizm Studios</span>.
              </p>
            </Reveal>
          </div>
        </Section>

        {/* Development and Technology */}
        <Section id="technology">
          <div className="space-y-8">
            <div className="max-w-3xl space-y-5">
              <SectionHeading sectionId="technology" index="03" kicker="Building it" title="Development and Technology" />
              <P>Development took place over the summer, although the process took longer than initially anticipated.</P>
              <P delay={80}>
                One of the biggest challenges was transitioning from the technologies I was already familiar with. My
                earlier projects were primarily built using static HTML, CSS, and vanilla JavaScript. For Prizm, I
                needed to learn and implement a considerably different technology stack.
              </P>
            </div>

            <Reveal variant="zoom">
              <StackBeforeAfter />
            </Reveal>

            <div className="space-y-4">
              <Reveal as="p" className="text-[15px] font-semibold text-[var(--text)]">
                This meant learning and working with:
              </Reveal>
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {STACK.map((t, i) => {
                  const Icon = t.icon;
                  return (
                    <Reveal as="li" key={t.name} delay={i * 70} className="list-none">
                      <div className="h-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex gap-3 hover:-translate-y-0.5 transition-transform">
                        <span
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                          style={{ color: t.color, borderColor: `${t.color}55`, backgroundColor: `${t.color}14` }}
                        >
                          <Icon size={18} />
                        </span>
                        <div className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                          <span className="font-bold text-[var(--text)]">{t.name}</span> {t.role}
                        </div>
                      </div>
                    </Reveal>
                  );
                })}
              </ul>
            </div>

            <div className="max-w-3xl space-y-5">
              <P>
                Learning these technologies while simultaneously developing the platform added a considerable amount
                of time to the project. Rather than simply transferring my existing code into a new framework, I had to
                learn new development practices, restructure parts of the application, and work with infrastructure I
                hadn&apos;t previously used.
              </P>
              <Reveal>
                <blockquote className="relative rounded-2xl border-l-4 border-[var(--accent)] bg-[var(--accent-soft)] px-5 py-4 text-[15px] font-semibold leading-relaxed text-[var(--text)]">
                  The result was a platform built on a much more capable foundation than my original personal tool.
                </blockquote>
              </Reveal>
            </div>
          </div>
        </Section>

        {/* Who Builds Prizm? */}
        <Section id="who">
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-10 items-start">
            <div className="space-y-5">
              <SectionHeading sectionId="who" index="04" kicker="The people" title="Who Builds Prizm?" />
              <P>
                Prizm Studios is my project, and I am responsible for its overall direction, development, and
                implementation.
              </P>
              <P delay={80}>
                I handle the majority of the technical and design work, including planning features, developing the
                application, designing interfaces, maintaining the platform, and working through the technical
                challenges that come with building and operating it.
              </P>
              <P delay={160}>
                My sister has also contributed to the project through design input, feature ideas, and helping shape
                certain aspects of the platform. Her encouragement and support throughout development have also been
                important, particularly during the more difficult stages of the project.
              </P>
              <P delay={240}>
                I also owe a thank-you to Anthropic. Claude Code, through my Claude Pro plan, was a constant resource
                for troubleshooting problems and for learning the many new technologies behind Prizm.
              </P>
              <P delay={320}>
                Although I&apos;ve had help along the way, the original concept, overall direction, and majority of the
                development have been my own.
              </P>
            </div>
            <div className="space-y-4 lg:pt-14">
              {(
                [
                  {
                    role: 'Founder & Lead Developer',
                    sub: 'Ghost',
                    tags: ['Direction', 'Development', 'Interface design', 'Maintenance'],
                    icon: Code2,
                    hue: '#76769E',
                  },
                  {
                    role: 'Design Input',
                    sub: 'Maggie',
                    tags: ['Design input', 'Feature ideas'],
                    icon: PenTool,
                    hue: '#008996',
                  },
                  {
                    role: 'Learning & Troubleshooting',
                    sub: 'Claude Code by Anthropic · Claude Pro',
                    tags: ['Troubleshooting', 'Learning new tools'],
                    icon: Code2,
                    hue: '#D97757',
                    logo: '/about/claude-logo.webp',
                  },
                ] as { role: string; sub?: string; tags: string[]; icon: LucideIcon; hue: string; logo?: string }[]
              ).map((p, i) => {
                const Icon = p.icon;
                return (
                  <Reveal key={p.role} variant="right" delay={i * 140}>
                    <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 flex gap-4 items-start shadow-sm">
                      {p.logo ? (
                        <img
                          src={p.logo}
                          alt="Claude"
                          width={56}
                          height={56}
                          loading="lazy"
                          decoding="async"
                          className="w-14 h-14 rounded-[20%] shrink-0 object-cover prizm-about-float"
                          style={{ animationDelay: `${i * 0.8}s` }}
                        />
                      ) : (
                        <span
                          className="w-14 h-14 rounded-[20%] flex items-center justify-center shrink-0 prizm-about-float"
                          style={{
                            background: `linear-gradient(135deg, ${p.hue}, ${p.hue}99)`,
                            color: '#FFFFFF',
                            animationDelay: `${i * 0.8}s`,
                          }}
                          aria-hidden="true"
                        >
                          <Icon size={24} />
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="text-base font-bold text-[var(--text)]">{p.role}</div>
                        {p.sub ? <div className="text-xs text-[var(--text-secondary)]">{p.sub}</div> : null}
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {p.tags.map((t) => (
                            <span key={t} className="px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--background)] text-[11px] font-medium text-[var(--text)]">
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </Section>

        {/* What We're Building */}
        <Section id="building">
          <div className="space-y-8">
            <div className="max-w-3xl space-y-5">
              <SectionHeading sectionId="building" index="05" kicker="The platform" title="What We're Building" />
              <P>
                While the original idea was to consolidate frequently used tools, Prizm has since expanded into
                something considerably broader.
              </P>
              <P delay={80}>
                The current direction is centered around two things: providing a comprehensive set of creative and
                development tools, and building a community around the people who use them.
              </P>
              <Reveal as="p" delay={120} className="text-[15px] font-semibold text-[var(--text)]">
                The platform brings together several areas of functionality, including:
              </Reveal>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {BUILDING.map((b, i) => {
                const Icon = b.icon;
                return (
                  <Reveal as="li" key={b.title} delay={i * 90} className={`list-none ${i === 0 ? 'lg:row-span-1' : ''}`}>
                    <div className="group h-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 transition-all hover:-translate-y-1 hover:shadow-xl">
                      <span
                        className="w-11 h-11 rounded-2xl flex items-center justify-center border transition-transform group-hover:rotate-6 group-hover:scale-105"
                        style={{ color: b.hue, borderColor: `${b.hue}55`, backgroundColor: `${b.hue}16` }}
                      >
                        <Icon size={20} />
                      </span>
                      <div className="text-base font-bold text-[var(--text)]">{b.title}</div>
                      <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)] select-text">{b.body}</p>
                    </div>
                  </Reveal>
                );
              })}
              <Reveal as="li" delay={BUILDING.length * 90} className="list-none">
                <div className="h-full rounded-3xl border border-dashed border-[var(--accent)]/50 bg-[var(--accent-soft)] p-5 flex flex-col justify-center gap-2">
                  <div className="text-sm font-bold text-[var(--text)]">One connected platform</div>
                  <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)] select-text">
                    The intention is to make these features part of a connected platform rather than a collection of
                    unrelated applications.
                  </p>
                </div>
              </Reveal>
            </ul>
            <div className="max-w-3xl">
              <P>
                Prizm is being developed with designers and developers in mind, but its tools aren&apos;t intended to
                be limited to any particular experience level or profession.
              </P>
            </div>
          </div>
        </Section>

        {/* The Name */}
        <Section id="name">
          <div className="space-y-8">
            <div className="max-w-3xl space-y-5">
              <SectionHeading sectionId="name" index="06" kicker="Origin of the name" title="The Name" />
              <P>The name Prizm comes from the original focus of the project: color.</P>
            </div>
            <Reveal variant="zoom">
              <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-4 py-8">
                <NameChain />
              </div>
            </Reveal>
            <div className="max-w-3xl space-y-5">
              <P>
                Colors brought to mind rainbows, and rainbows brought to mind prisms. A prism separates light into its
                component colors, producing a spectrum from something that initially appears uniform.
              </P>
              <P delay={80}>
                I wanted a name that reflected that idea while being a little more distinctive, so I settled on Prizm.
              </P>
              <P delay={160}>
                It was a relatively simple naming decision, but it ended up fitting the broader direction of the
                project rather well.
              </P>
            </div>
          </div>
        </Section>

        {/* What's Ahead */}
        <Section id="ahead">
          <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-10 items-center">
            <div className="space-y-5">
              <SectionHeading sectionId="ahead" index="07" kicker="Looking forward" title="What's Ahead" />
              <P>Prizm is actively being developed, and its functionality will continue to expand over time.</P>
              <P delay={80}>
                There are additional features, improvements, and ideas planned for the platform, alongside ongoing
                maintenance and refinement of what&apos;s already available.
              </P>
              <P delay={160}>
                The longer-term goal is to establish Prizm as a useful creative and development ecosystem, with an
                active community and a collection of tools that people can rely on in their everyday work.
              </P>
              <P delay={240}>
                I&apos;m building it with the intention of making something that is genuinely useful, and feedback
                from the people who use it is an important part of that process.
              </P>
            </div>
            <Reveal variant="right">
              <RoadAhead />
            </Reveal>
          </div>
        </Section>

        {/* Closing */}
        <Reveal variant="zoom">
          <div className="relative overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] px-6 sm:px-12 py-12 text-center space-y-6">
            <div aria-hidden="true" className="prizm-about-aurora absolute -inset-1/2 pointer-events-none opacity-70" />
            <p className="relative text-[15px] sm:text-base leading-[1.8] text-[var(--text-secondary)] max-w-2xl mx-auto select-text">
              Whether you&apos;re here to explore the tools, work on a project, share something you&apos;ve created,
              or simply see what Prizm has to offer, you&apos;re welcome to take a look.
            </p>
            <p className="relative text-2xl sm:text-3xl font-black tracking-tight text-[var(--text)] max-w-3xl mx-auto leading-tight">
              Prizm Studios is an independently developed project, and{' '}
              <span className="prizm-about-wordmark">this is only the beginning.</span>
            </p>
            <div className="relative flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('explorer')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer bg-[var(--accent)] text-[var(--accent-contrast)] hover:opacity-95"
              >
                <Compass size={16} /> Explore the tools
              </button>
              <button
                type="button"
                onClick={() => navigate('feed')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer border border-[var(--border)] bg-[var(--background)] text-[var(--text)] hover:border-[var(--accent)]"
              >
                Visit the community <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </article>
  );
}
