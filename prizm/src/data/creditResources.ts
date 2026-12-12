/**
 * The documentation, references and tools Prizm was learned from and built with (Credits page,
 * "Learning resources" and "Claude skills"). [label, url]; groups keep the owner's order.
 */

export type CreditLink = readonly [string, string];

export interface CreditGroup {
  title: string;
  links: readonly CreditLink[];
}

export const LEARNING_GROUPS: readonly CreditGroup[] = [
  {
    title: 'React',
    links: [['React documentation', 'https://react.dev/learn']],
  },
  {
    title: 'Build tools and styling',
    links: [
      ['Vite guide', 'https://vite.dev/guide/'],
      ['Vite production build', 'https://vite.dev/guide/build'],
      ['Vite env and mode', 'https://vite.dev/guide/env-and-mode'],
      ['Vite dependency pre-bundling', 'https://vite.dev/guide/dep-pre-bundling'],
      ['Tailwind CSS with Vite', 'https://tailwindcss.com/docs/installation/using-vite'],
      ['Tailwind documentation', 'https://tailwindcss.com/docs'],
      ['Tailwind theme variables', 'https://tailwindcss.com/docs/theme'],
      ['Tailwind dark mode', 'https://tailwindcss.com/docs/dark-mode'],
      ['Tailwind custom styles', 'https://tailwindcss.com/docs/adding-custom-styles'],
      ['Tailwind reusing styles', 'https://tailwindcss.com/docs/reusing-styles'],
    ],
  },
  {
    title: 'Web standards and fundamentals',
    links: [
      ['MDN Learn web development', 'https://developer.mozilla.org/en-US/docs/Learn_web_development'],
      ['MDN Web Docs', 'https://developer.mozilla.org/'],
      ['MDN How the web works', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works'],
      ['MDN Color values', 'https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value'],
      ['MDN What is a URL?', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_URL'],
      ['MDN What is a domain name?', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_domain_name'],
      ['MDN Overview of HTTP', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview'],
      ['MDN HTTP response status codes', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status'],
      ['MDN HTTP headers', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers'],
      ['MDN Critical rendering path', 'https://developer.mozilla.org/en-US/docs/Web/Performance/Critical_rendering_path'],
      ['MDN Script loading strategies', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/What_is_JavaScript'],
      ['MDN What is a web server?', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_web_server'],
      ['web.dev Learn', 'https://web.dev/learn'],
      ['web.dev Why speed matters', 'https://web.dev/learn/performance/why-speed-matters'],
      ['web.dev Rendering performance', 'https://web.dev/articles/rendering-performance'],
      ['Cloudflare Learning: What is DNS?', 'https://www.cloudflare.com/learning/dns/what-is-dns/'],
    ],
  },
  {
    title: 'JavaScript and TypeScript',
    links: [
      ['JavaScript.info', 'https://javascript.info/'],
      ['TypeScript Handbook', 'https://www.typescriptlang.org/docs/handbook/intro.html'],
      ['TypeScript everyday types', 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html'],
      ['TypeScript narrowing', 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html'],
      ['TypeScript generics', 'https://www.typescriptlang.org/docs/handbook/2/generics.html'],
      ['TypeScript and JSX', 'https://www.typescriptlang.org/docs/handbook/jsx.html'],
    ],
  },
  {
    title: 'Cloudflare, databases and backend',
    links: [
      ['Cloudflare Workers documentation', 'https://developers.cloudflare.com/workers/'],
      ['Cloudflare Workers get started', 'https://developers.cloudflare.com/workers/get-started/guide/'],
      ['Cloudflare D1 documentation', 'https://developers.cloudflare.com/d1/'],
      ['Cloudflare R2 documentation', 'https://developers.cloudflare.com/r2/'],
      ['SQLite documentation', 'https://www.sqlite.org/docs.html'],
      ['Next.js documentation', 'https://nextjs.org/docs'],
      ['Node.js documentation', 'https://nodejs.org/docs/latest/api/'],
    ],
  },
  {
    title: 'Electron',
    links: [
      ['Electron', 'https://www.electronjs.org/'],
      ['Electron documentation', 'https://www.electronjs.org/docs/latest/'],
    ],
  },
  {
    title: 'Accessibility, design and UX',
    links: [
      ['W3C WCAG 2.2', 'https://www.w3.org/TR/WCAG22/'],
      ['WAI-ARIA Authoring Practices', 'https://www.w3.org/WAI/ARIA/apg/'],
      ['Penpot Help Centre', 'https://help.penpot.app/'],
      ['Pajamas Design System', 'https://design.gitlab.com/'],
      ['Web Awesome design tokens', 'https://webawesome.com/docs/tokens/'],
      ['USWDS design tokens', 'https://designsystem.digital.gov/design-tokens/'],
      ['Laws of UX', 'https://lawsofux.com/'],
      ['Into Design Systems directory', 'https://www.intodesignsystems.com/'],
      ['Design Systems Gallery', 'https://www.designsystems.one/'],
      ['The Component Gallery', 'https://component.gallery/'],
      ['Design System Cookbooks', 'https://designsystemcookbooks.com/'],
      ['Design Tokens Community Group', 'https://github.com/design-tokens/community-group'],
      ['Awesome Design Tokens', 'https://github.com/sturobson/Awesome-Design-Tokens'],
      ['Material Design 3 design tokens', 'https://m3.material.io/foundations/design-tokens'],
      ['IBM Carbon Design System', 'https://github.com/carbon-design-system/carbon'],
      ['GitHub Primer Primitives on GitHub', 'https://github.com/primer/primitives'],
      ['GitHub Primer Primitives docs', 'https://primer.style/product/primitives/'],
      ['Shopify Polaris tokens', 'https://github.com/shopify/polaris-tokens'],
      ['Atlassian design tokens', 'https://atlassian.design/foundations/design-tokens/'],
      ['Atlassian token reference', 'https://atlassian.design/components/tokens'],
      ['Amazon Style Dictionary', 'https://styledictionary.com/'],
      ['Terrazzo', 'https://terrazzo.app/'],
      ['Meta StyleX', 'https://stylexjs.com/'],
      ['Nielsen Norman Group articles', 'https://www.nngroup.com/articles/'],
      ['Practical Typography', 'https://practicaltypography.com/'],
    ],
  },
  {
    title: 'Practice and tools',
    links: [
      ['Frontend Mentor', 'https://www.frontendmentor.io/'],
      ['Flexbox Froggy', 'https://flexboxfroggy.com/'],
      ['Grid Garden', 'https://cssgridgarden.com/'],
      ['Learn Git Branching', 'https://learngitbranching.js.org/'],
      ['WebAIM Contrast Checker', 'https://webaim.org/resources/contrastchecker/'],
    ],
  },
  {
    title: 'Security and performance',
    links: [
      ['OWASP Top Ten', 'https://owasp.org/www-project-top-ten/'],
      ['web.dev Core Web Vitals', 'https://web.dev/articles/vitals'],
    ],
  },
  {
    title: 'Writing',
    links: [
      ['Wikipedia: Signs of AI writing', 'https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing'],
      ['QuillBot on AI writing', 'https://quillbot.com/blog/ai-writing-tools/avoid-ai-detection/'],
    ],
  },
];

/** Skill collections for Claude used while building Prizm, named by their authors. */
export const CLAUDE_SKILLS: readonly CreditLink[] = [
  ['Charles Liu', 'https://github.com/lemonface0309/charles-skills'],
  ['Hallmark', 'https://github.com/nutlope/hallmark'],
  ['Humanizer', 'https://github.com/blader/humanizer'],
  ['Emil Kowalski', 'https://github.com/emilkowalski/skills'],
  ['Stop Slop', 'https://github.com/hardikpandya/stop-slop'],
  ['No AI Slop', 'https://github.com/petergyang/no-ai-slop'],
  ['Anti AI Slop Writing', 'https://github.com/jalaalrd/anti-ai-slop-writing'],
  ['Impeccable', 'https://github.com/pbakaus/impeccable'],
  ['Taste Skill', 'https://github.com/leonxlnx/taste-skill'],
  ['Unslop', 'https://github.com/heydamir/unslop'],
  ['Matt Pocock', 'https://github.com/mattpocock/skills'],
  ['Anti Slop', 'https://skills-hub.ai/sources/anti-slop'],
  ['AI Slop Cleaner', 'https://buildwithclaude.com/skill/ai-slop-cleaner'],
  ['Andrej Karpathy', 'https://github.com/multica-ai/andrej-karpathy-skills/tree/main'],
  ['Obra Superpowers', 'https://github.com/obra/superpowers'],
  ['Firecrawl', 'https://github.com/firecrawl/skills'],
  ['Context Mode by mksglu', 'https://github.com/mksglu/context-mode'],
  ['Caveman by Julius Brussee', 'https://github.com/juliusbrussee/caveman'],
  ['Vercel agent skills', 'https://github.com/vercel-labs/agent-skills'],
  ['AutumnsGrove', 'https://github.com/AutumnsGrove/ClaudeSkills/tree/master'],
  ['Trail of Bits', 'https://github.com/trailofbits/skills'],
  ['Remotion', 'https://github.com/remotion-dev/skills'],
  ['LLM Council by gcpdev', 'https://github.com/gcpdev/llm-council-skill'],
  ['LLM Council by AI With Remy', 'https://github.com/aiwithremy/claude-skills-llm-council'],
  ['LLM Council by Tenfold Marc', 'https://github.com/tenfoldmarc/llm-council-skill'],
];
