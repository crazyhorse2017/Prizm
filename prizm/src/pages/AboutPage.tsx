import type { MouseEvent, ReactNode } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';

/*
 * About (/about), Hallmark "Grid" theme as a long document: a head on columns 1 to 4 that stays in
 * view while the owner's text runs on 5 to 11. Styles: .doc-* in src/styles/pages.css.
 * The words are the owner's own; lines changed in the redesign are listed in the CSS stamp.
 */

const SECTIONS: [string, string][] = [
  ['what', 'What is Prizm?'],
  ['started', 'How it started'],
  ['technology', 'Development and technology'],
  ['who', 'Who builds Prizm?'],
  ['building', 'What we’re building'],
  ['name', 'The name'],
  ['ahead', 'What’s ahead'],
];

const STACK: [string, string][] = [
  ['React', 'Building the user interface and managing application components'],
  ['TypeScript', 'Type safety and better code organization'],
  ['Vite', 'The development environment and build tooling'],
  ['SQLite', 'Database functionality'],
  ['Cloudflare Workers', 'Server-side functionality and application logic'],
  ['Cloudflare D1', 'Database infrastructure'],
];

const BUILDING: [string, string][] = [
  ['Creative tools', 'Color exploration, palette creation, color analysis and other design-oriented utilities.'],
  ['Development tools', 'Resources and environments that make web development and experimentation more accessible.'],
  ['Community', 'Ways to share your work, discover other creators, talk, and take part in the Prizm community.'],
  ['Prizm AI', 'AI-assisted functionality built into the wider platform.'],
  ['Developer Portal', 'A space for development resources, including a web and CSS IDE, a sandbox and a marketplace.'],
];

const TEAM: { name: string; role: string; does: string; logo?: string }[] = [
  { name: 'Ghost', role: 'Founder and lead developer', does: 'Direction, development, interface design, maintenance' },
  { name: 'Maggie', role: 'Design input', does: 'Design input, feature ideas' },
  {
    name: 'Claude Code',
    role: 'Learning and troubleshooting',
    does: 'Anthropic’s coding assistant, through a Claude Pro plan',
    logo: '/about/claude-logo.webp',
  },
];

function Section({ id, title, children, field = false }: { id: string; title: string; children: ReactNode; field?: boolean }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={field ? 'doc-sec doc-sec--field' : 'doc-sec'}>
      <div className="hm-container hm-cols">
        <h2 id={`${id}-title`} className="doc-sec__head">
          {title}
        </h2>
        <div className="doc-sec__body">{children}</div>
      </div>
    </section>
  );
}

export function AboutPage() {
  const { navigate } = usePrizm();

  const go = (page: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(page);
  };

  return (
    <article className="hm doc prizm-page-enter">
      <header className="doc-top">
        <div className="hm-container hm-cols">
          <h1 className="doc-top__title">About Prizm Studios</h1>
          <p className="doc-top__lede">
            An independently developed creative and development platform, bringing tools, resources and community
            together in one place.
          </p>
          <nav className="doc-toc" aria-label="On this page">
            <ol>
              {SECTIONS.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`}>{label}</a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>

      <Section id="what" title="What is Prizm?">
        <p>
          Prizm Studios is an independently developed creative and development platform designed to bring a variety
          of tools, resources and community features into one place.
        </p>
        <p>
          The platform is mainly for designers, developers and anyone interested in creating, experimenting and
          working with digital tools. It combines color exploration, design, development and community features, so
          creative and technical work can happen in one place.
        </p>
        <p>Prizm is an ongoing project, independently conceived, designed and mostly developed by me.</p>
      </Section>

      <Section id="started" title="How it started">
        <p>Prizm started as a personal project while I was developing a website for another business.</p>
        <p>
          During that process, I kept switching between different websites and applications for design, development
          and other parts of my workflow. At one point, I had over ten browser tabs open just to reach the tools I
          used regularly.
        </p>
        <dl className="doc-figures">
          <div>
            <dt>Browser tabs open at once</dt>
            <dd>10+</dd>
          </div>
          <div>
            <dt>Everyday tools gathered</dt>
            <dd>17</dd>
          </div>
          <div>
            <dt>Website to open instead</dt>
            <dd>1</dd>
          </div>
        </dl>
        <p>
          I decided to build a solution for myself: a single website that brought together the 17 tools I used
          regularly, so I didn’t have to move between them one by one.
        </p>
        <p>
          The first version was fairly simple and was never meant to become a public platform. It was a personal
          utility I could use during development.
        </p>
        <ol className="doc-steps">
          <li>
            <strong>A personal utility.</strong> 17 everyday tools, gathered into one website for my own development
            work.
          </li>
          <li>
            <strong>Noticed at school.</strong> A few people suggested turning it into something others could use.
          </li>
          <li>
            <strong>Prizm Studios.</strong> The original concept, rebuilt into a much more complete platform.
          </li>
        </ol>
        <p>
          After a few people from my school noticed the project, they suggested I develop it into something other
          people could use. I took that suggestion and turned the original concept into a much more complete
          platform. That was the start of Prizm Studios.
        </p>
      </Section>

      <Section id="technology" title="Development and technology">
        <p>Development took place over the summer, although it took longer than I first expected.</p>
        <p>
          One of the biggest challenges was moving away from the technologies I already knew. My earlier projects were
          mostly static HTML, CSS and vanilla JavaScript. For Prizm, I had to learn and use a very different stack:
        </p>
        <table className="doc-table">
          <caption className="sr-only">Technologies Prizm is built with</caption>
          <thead>
            <tr>
              <th scope="col">Technology</th>
              <th scope="col">Used for</th>
            </tr>
          </thead>
          <tbody>
            {STACK.map(([name, role]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{role}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Learning these technologies while building the platform added a lot of time. Instead of moving my existing
          code into a new framework, I had to learn new development practices, restructure parts of the application,
          and work with infrastructure I hadn’t used before.
        </p>
        <blockquote className="doc-quote">
          The result was a platform built on a much more capable foundation than my original personal tool.
        </blockquote>
      </Section>

      <Section id="who" title="Who builds Prizm?">
        <p>
          Prizm Studios is my project, and I am responsible for its overall direction, development and implementation.
        </p>
        <p>
          I handle most of the technical and design work: planning features, developing the application, designing
          interfaces, maintaining the platform, and working through the technical problems that come with building
          and running it.
        </p>
        <p>
          My sister has also contributed through design input, feature ideas and helping shape parts of the platform.
          Her encouragement and support mattered, especially during the harder stages of the project.
        </p>
        <p>
          I also owe a thank-you to Anthropic. Claude Code, through my Claude Pro plan, was a constant resource for
          troubleshooting problems and for learning the many new technologies behind Prizm.
        </p>
        <ul className="doc-team">
          {TEAM.map((p) => (
            <li key={p.name}>
              <span className="doc-team__name">
                {p.logo ? (
                  <img src={p.logo} alt="" aria-hidden="true" width={32} height={32} loading="lazy" decoding="async" className="doc-team__logo" />
                ) : null}
                {p.name}
              </span>
              <span className="doc-team__role">{p.role}</span>
              <span className="doc-team__does">{p.does}</span>
            </li>
          ))}
        </ul>
        <p>
          I’ve had help along the way, but the original concept, the overall direction and most of the development
          have been my own.
        </p>
      </Section>

      <Section id="building" title="What we’re building">
        <p>
          The original idea was to gather the tools I used often. Prizm has since grown into something much broader.
        </p>
        <p>
          The current direction is about two things: a complete set of creative and development tools, and a
          community around the people who use them. The platform covers these areas:
        </p>
        <dl className="doc-rows">
          {BUILDING.map(([title, body]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{body}</dd>
            </div>
          ))}
        </dl>
        <p>
          The goal is for these features to work as one connected platform. Prizm is built with designers and
          developers in mind, but its tools aren’t meant for any one experience level or profession.
        </p>
      </Section>

      <Section id="name" title="The name" field>
        <p>The name Prizm comes from the original focus of the project: color.</p>
        <ol className="doc-chain" aria-label="How the name came about">
          <li>Color</li>
          <li>Rainbow</li>
          <li>Prism</li>
          <li>Prizm</li>
        </ol>
        <p>
          Colors brought rainbows to mind, and rainbows brought prisms to mind. A prism separates light into its
          component colors, producing a spectrum from something that first looks uniform.
        </p>
        <p>
          I wanted a name that reflected that idea while being a little more distinctive, so I settled on Prizm. It
          was a fairly simple naming decision, but it ended up fitting the wider direction of the project well.
        </p>
      </Section>

      <Section id="ahead" title="What’s ahead">
        <p>Prizm is actively being developed, and its features will keep growing.</p>
        <p>
          More features, improvements and ideas are planned, along with ongoing maintenance and refinement of what’s
          already here.
        </p>
        <p>
          The longer-term goal is for Prizm to be a useful creative and development platform, with an active community
          and tools people can rely on in their everyday work.
        </p>
        <p>
          I’m building it to be useful, and feedback from the people who use it is an important part of that.
        </p>
      </Section>

      <section className="hm-close" aria-labelledby="doc-close-title">
        <div className="hm-container hm-cols">
          <h2 id="doc-close-title">You’re welcome to take a look</h2>
          <div className="hm-actions">
            <a className="hm-btn hm-btn--primary" href={STUDIO_PAGE_TO_PATH.explorer} onClick={go('explorer')}>
              Explore the tools
            </a>
            <a className="hm-link" href={STUDIO_PAGE_TO_PATH.feed} onClick={go('feed')}>
              Visit the community
            </a>
          </div>
        </div>
      </section>
    </article>
  );
}
