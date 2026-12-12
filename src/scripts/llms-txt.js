/**
 * The llms.txt index, built from the docs content collection.
 *
 * Written here rather than taken from a plugin. The obvious dependency,
 * starlight-llms-txt, has moved on to Astro 6 and 7 and only fits this repo at a
 * version four minors behind, which would have meant a dependency frozen until a
 * major framework upgrade. This site has seventeen pages and already carries two
 * custom build hooks, so generating the file locally costs less than owning that.
 *
 * Worth being clear about what this buys. No major provider has committed to
 * consuming llms.txt and measured bot traffic to it is negligible, so it is not
 * what makes the site citable. It is here because IDE agents and MCP clients do
 * fetch it, that is exactly this package's audience, and a site that ships a
 * "Truss as AI context" guide without one would be odd.
 *
 * Generated, never hand-maintained: a new docs page cannot be forgotten, and
 * tests assert every page in the collection reaches the file.
 */

/** Sidebar order, because that is the order a reader meets the material. */
export const SECTIONS = [
  { dir: 'getting-started', heading: 'Getting started' },
  { dir: 'guides', heading: 'Guides' },
  { dir: 'filament', heading: 'Filament panel' },
  { dir: 'binary', heading: 'Truss binary' },
  { dir: 'reference', heading: 'Reference' },
  { dir: 'help', heading: 'Help' },
]

/**
 * Which section a page belongs to, from its top directory.
 *
 * Anything unrecognised falls into Optional rather than being dropped. The spec
 * treats Optional as secondary material an agent may skip, which is right for
 * credits and privacy, and losing a page silently is the failure this generator
 * exists to prevent.
 */
export function sectionOf(id) {
  const [dir, ...rest] = id.split('/')
  if (rest.length === 0) return 'Optional'
  return SECTIONS.find((section) => section.dir === dir)?.heading ?? 'Optional'
}

/**
 * A page's path inside src/content/docs, extension included: "filament/index.mdx".
 *
 * Every helper here and in social-cover.js keys on this, not on entry.id. Since
 * Starlight moved to the content layer loader, the id is the slug: "filament"
 * for the section landing page, the same shape as a top-level "privacy.mdx". The
 * two cannot be told apart from the id, and on the upgrade /filament/ fell out of
 * its section in llms.txt, out of llms-full.txt and lost its Filament card.
 */
export const sourceIdOf = (entry) => entry.filePath.replace(/^(.*\/)?src\/content\/docs\//, '')

const ORDER = [...SECTIONS.map((section) => section.heading), 'Optional']

/**
 * Source ids keep the extension: "guides/theming.mdx". The route does
 * not. Left in, every URL in this file pointed at a 404.
 *
 * A section landing page is written as "filament/index.mdx" and Starlight serves
 * it at /filament/, so the trailing "index" comes off too. Without that the
 * first landing page this site gained was advertised to every answer engine at
 * /filament/index/, which is a 404, and it is the one URL in the section that a
 * released package links to from inside other people's admin panels.
 *
 * Only "<dir>/index" is stripped, never a bare "index": callers build the URL as
 * `${site}/${routeIdOf(id)}/`, so returning an empty string would emit a double
 * slash rather than the site root.
 */
export const routeIdOf = (id) => id.replace(/\.mdx?$/, '').replace(/\/index$/, '')

export function groupIntoSections(site, entries) {
  const byHeading = new Map()

  for (const entry of entries) {
    const heading = sectionOf(sourceIdOf(entry))
    if (!byHeading.has(heading)) byHeading.set(heading, [])
    byHeading.get(heading).push({
      title: entry.data.title,
      description: entry.data.description,
      url: `${site}/${routeIdOf(sourceIdOf(entry))}/`,
    })
  }

  return ORDER.filter((heading) => byHeading.has(heading)).map((heading) => ({
    heading,
    // Sorted by title rather than left in collection order, so the file is
    // stable between builds and a diff means a real change.
    links: byHeading.get(heading).sort((a, b) => a.title.localeCompare(b.title)),
  }))
}

const linkLine = ({ title, url, description }) =>
  description ? `- [${title}](${url}): ${description}` : `- [${title}](${url})`

/** https://llmstxt.org: one H1, a blockquote summary, then H2 link sections. */
export function renderLlmsTxt({ title, summary, intro, sections }) {
  const parts = [`# ${title}`, '', `> ${summary}`]

  if (intro) parts.push('', intro)

  for (const section of sections) {
    parts.push('', `## ${section.heading}`, '')
    parts.push(...section.links.map(linkLine))
  }

  return `${parts.join('\n')}\n`
}

/**
 * Every page in full, for an agent that would otherwise fetch seventeen URLs.
 *
 * Each page keeps its title and canonical URL so a passage lifted from here can
 * still be attributed, and pages are separated by a rule so two documents cannot
 * be read as one continuous text.
 */
export function renderLlmsFullTxt({ title, summary, pages }) {
  const parts = [`# ${title}`, '', `> ${summary}`, '']

  for (const page of pages) {
    parts.push('', '---', '', `# ${page.title}`, '', `Source: ${page.url}`, '', page.body.trim())
  }

  return `${parts.join('\n')}\n`
}
