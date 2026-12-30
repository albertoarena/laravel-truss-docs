import { describe, it, expect } from 'vitest'
import { SECTIONS, STATUS_ORDER } from '../src/data/roadmap.ts'

const ALL = SECTIONS.flatMap((s) => s.items)

describe('roadmap data', () => {
  it('has the four agreed sections in momentum order', () => {
    expect(SECTIONS.map((s) => s.status)).toEqual([
      'shipped',
      'approved',
      'exploring',
      'wishlist',
    ])
    expect(STATUS_ORDER).toEqual(['shipped', 'approved', 'exploring', 'wishlist'])
  })

  it('gives every section a human label and a commitment note', () => {
    for (const s of SECTIONS) {
      expect(s.label, `label for ${s.status}`).toBeTruthy()
      expect(s.commitment, `commitment for ${s.status}`).toBeTruthy()
      // A section may be empty (e.g. nothing committed as "Approved next"); an
      // empty section simply does not render. Items must be an array either way.
      expect(Array.isArray(s.items), `items array for ${s.status}`).toBe(true)
    }
  })

  it('gives every item a title, a blurb, and a status that matches its section', () => {
    for (const s of SECTIONS) {
      for (const item of s.items) {
        expect(item.title, 'title').toBeTruthy()
        expect(item.blurb, `blurb for ${item.title}`).toBeTruthy()
        expect(item.status, `status for ${item.title}`).toBe(s.status)
      }
    }
  })

  it('links only to GitHub or Ko-fi when a link is present', () => {
    for (const item of ALL) {
      if (item.issueUrl) {
        expect(item.issueUrl, item.title).toMatch(
          /^https:\/\/github\.com\/albertoarena\/laravel-truss/,
        )
      }
    }
  })

  it('marks shipped package releases with the version that landed them', () => {
    const shipped = SECTIONS.find((s) => s.status === 'shipped').items
    for (const item of shipped) {
      if (item.tag === 'docs-site') {
        // Docs-site tools ship with the website, not a package release, so they
        // carry no version. Guard against one being fabricated.
        expect(item.version, `docs-site item ${item.title} must not claim a package version`).toBeUndefined()
      } else {
        expect(item.version, `version for ${item.title}`).toMatch(/^v\d+\.\d+\.\d+$/)
      }
    }
  })

  it('files the community-requested manual layout under wishlist, linked to issue #2', () => {
    const manual = ALL.find((i) => /manual/i.test(i.title))
    expect(manual, 'manual layout item exists').toBeTruthy()
    expect(manual.status).toBe('wishlist')
    expect(manual.tag).toBe('community requested')
    expect(manual.issueUrl).toBe('https://github.com/albertoarena/laravel-truss/issues/2')
  })

  it('ships the community-requested dependency slimming in v1.16.1, linked to issue #45', () => {
    const deps = ALL.find((i) => /dependenc/i.test(i.title))
    expect(deps, 'dependency item exists').toBeTruthy()
    expect(deps.status).toBe('shipped')
    expect(deps.version).toBe('v1.16.1')
    expect(deps.tag).toBe('community requested')
    expect(deps.issueUrl).toBe('https://github.com/albertoarena/laravel-truss/issues/45')
    // A roadmap card shares the concept, not the plan. It should describe what
    // a user would notice and name no vendor package, since which dependency
    // goes and how is an implementation decision that is not committed to.
    expect(deps.blurb).not.toMatch(/spatie|package-tools/i)
  })

  it('ships Laravel Boost support in v1.10.0', () => {
    const boost = ALL.filter((i) => /boost/i.test(i.title))
    // Moved from approved next to shipped on release. Asserted as exactly one
    // card, because promoting an item means moving it rather than copying it,
    // and a duplicate would show the same feature as both shipped and planned.
    expect(boost, 'exactly one Laravel Boost card').toHaveLength(1)
    expect(boost[0].status).toBe('shipped')
    expect(boost[0].version).toBe('v1.10.0')
    // The point of the item is that Boost users get Truss context without
    // wiring our MCP server up by hand, so the blurb has to say so.
    expect(boost[0].blurb).toMatch(/boost/i)
    // Discovery is automatic, installation is not: nothing third-party is
    // preselected, so a card claiming it just appears would be wrong.
    expect(boost[0].blurb).toMatch(/tick|boost:install/i)
  })

  it('ships the keyboard and screen reader work in v1.9.0', () => {
    const a11y = ALL.find((i) => /accessib/i.test(i.title) && i.tag !== 'docs-site')
    expect(a11y, 'accessibility item exists').toBeTruthy()
    expect(a11y.status).toBe('shipped')
    expect(a11y.version).toBe('v1.9.0')
  })

  it('claims no WCAG conformance anywhere on the roadmap', () => {
    // v1.9.0 closed the Level A keyboard failures it found; it did not audit
    // every criterion, and a custom theme can fail contrast whatever the
    // package ships. A roadmap card is a published claim, so it must not read
    // as a conformance statement.
    for (const item of ALL) {
      expect(item.blurb, item.title).not.toMatch(/wcag[^.]*\b(conformant|compliant)\b/i)
    }
  })

  it('keeps the accessible structure view and the conformance statement exploring, as two cards', () => {
    // One card promised both the feature and the statement under "committed,
    // building next", while no release slot was ever set aside for either and
    // the four questions the structure view turns on are all still open. Two
    // Exploring cards say what is actually true.
    const view = ALL.find((i) => /structure view/i.test(i.title))
    // Titled "Accessibility conformance review", not "WCAG 2.2 AA conformance
    // statement": naming a level in the card is close enough to claiming one,
    // and what gets claimed is decided by the review rather than before it.
    const review = ALL.find((i) => /conformance review/i.test(i.title))
    for (const [label, item] of [['structure view', view], ['conformance review', review]]) {
      expect(item, `${label} card exists`).toBeTruthy()
      expect(item.status, label).toBe('exploring')
      expect(item.version, 'unshipped items carry no version').toBeUndefined()
    }
  })

  it('ships the searchable Focus picker in v1.9.0, credited to its issue', () => {
    const picker = ALL.find((i) => /focus picker/i.test(i.title))
    expect(picker, 'Focus picker item exists').toBeTruthy()
    expect(picker.status).toBe('shipped')
    expect(picker.version).toBe('v1.9.0')
    expect(picker.tag).toBe('community requested')
    expect(picker.issueUrl).toBe('https://github.com/albertoarena/laravel-truss/issues/39')
  })

  it('ships the doctor CI formats in v1.17.0, leaving more rules approved and PR comments exploring', () => {
    // The CI formats shipped as annotations, JUnit XML and a suppression file.
    // Pull request comments were not built and stay a concept under Exploring.
    // The since-baseline run was cut and is on no card.
    const followUps = ALL.filter((i) => /doctor/i.test(i.title) && i.status !== 'shipped')
    expect(followUps.map((i) => [i.title, i.status])).toEqual([
      ['Schema doctor: more rules', 'approved'],
      ['Schema doctor: pull request comments', 'exploring'],
    ])
    // Codes above the shipped rules are not published anywhere yet, and a
    // roadmap card is a publication. Naming them here would lock them.
    expect(followUps[0].blurb, 'rules card publishes no rule codes').not.toMatch(/TRUSS-[A-Z]+-\d+/)
    expect(followUps[1].blurb, 'the cut baseline idea is on no card').not.toMatch(/migration adds|baseline/i)

    const formats = ALL.find((i) => i.title === 'Schema doctor: CI formats')
    expect(formats.status).toBe('shipped')
    expect(formats.version).toBe('v1.17.0')
    expect(formats.blurb).toMatch(/GitHub Actions/)
    expect(formats.blurb).toMatch(/JUnit XML/)
    expect(formats.blurb).toMatch(/suppression file/)
    expect(formats.blurb, 'no claims about cut or unverified work').not.toMatch(/pull request|migration adds|baseline|GitLab/i)
  })

  it('files the self-contained HTML export as shipped in v1.14.0', () => {
    const html = ALL.find((i) => /HTML export/i.test(i.title))
    expect(html, 'HTML export card exists').toBeTruthy()
    expect(html.status).toBe('shipped')
    expect(html.version, 'a shipped item says which release').toBe('v1.14.0')
    // The point of the format is that the file needs nothing at all to open.
    expect(html.blurb).toMatch(/single|self-contained/i)
    // No tryUrl: it is a command that writes a file, not something a visitor
    // can have a go at in a browser, and a link here would promise one.
    expect(html.tryUrl, 'nothing to try in a browser').toBeUndefined()
  })

  it('files the standalone binary as shipped in v1.15.0', () => {
    const binary = ALL.find((i) => /^Truss as a standalone binary$/i.test(i.title))
    expect(binary, 'standalone binary card exists').toBeTruthy()
    expect(binary.status).toBe('shipped')
    expect(binary.version, 'a shipped item says which release').toBe('v1.15.0')
    expect(binary.tryUrl).toBe('/binary/installation/')
    // A card shares the concept, not the plan: how it is built and shipped is
    // an implementation decision that is not committed to in public.
    expect(binary.blurb, 'no build mechanics in the card').not.toMatch(/phar|box|export-ignore/i)
  })

  it('files the Homebrew tap as shipped, carrying the binary release it installs', () => {
    // The tap has no release numbering of its own. Its formula installs the
    // v1.15.0 binary, so that is the version the card reports.
    const tap = ALL.find((i) => /homebrew/i.test(i.title))
    expect(tap, 'Homebrew card exists').toBeTruthy()
    expect(tap.status).toBe('shipped')
    expect(tap.version).toBe('v1.15.0')
    expect(tap.tryUrl).toBe('/binary/installation/')
  })

  it('files the MySQL and MariaDB diff as shipped in v1.15.1', () => {
    const diff = ALL.find((i) => i.title === 'Schema diff across MySQL and MariaDB')
    expect(diff, 'MySQL and MariaDB diff card exists').toBeTruthy()
    expect(diff.status).toBe('shipped')
    expect(diff.version).toBe('v1.15.1')
  })

  it('files the Mermaid fix for awkward names as shipped in v1.15.2', () => {
    const mermaid = ALL.find((i) => i.title === 'Mermaid diagrams with awkward names')
    expect(mermaid, 'Mermaid card exists').toBeTruthy()
    expect(mermaid.status).toBe('shipped')
    expect(mermaid.version).toBe('v1.15.2')
    expect(mermaid.issueUrl).toBe('https://github.com/albertoarena/laravel-truss/issues/94')
  })

  it('files the v1.17.0 card first among shipped, then v1.16.1, ahead of v1.16.0', () => {
    const shipped = SECTIONS.find((s) => s.status === 'shipped').items
    expect(shipped.slice(0, 3).map((i) => i.version)).toEqual(['v1.17.0', 'v1.16.1', 'v1.16.1'])
    expect(shipped[3].version).toBe('v1.16.0')
  })

  it('splits large-schema navigation: the Cmd-K jump shipped in v1.16.1, the rest still exploring', () => {
    const cmdK = ALL.find((i) => /Cmd-K/.test(i.title))
    expect(cmdK, 'Cmd-K card exists').toBeTruthy()
    expect(cmdK.status).toBe('shipped')
    expect(cmdK.version).toBe('v1.16.1')
    const nav = ALL.find((i) => i.title === 'Large-schema navigation')
    expect(nav.status).toBe('exploring')
    expect(nav.blurb).not.toMatch(/Cmd-K/)
  })

  it('files the three v1.16.0 doctor rules as shipped, leaving the rest approved', () => {
    const rules = ALL.find((i) => i.title === 'Schema doctor: three new rules')
    expect(rules.status).toBe('shipped')
    expect(rules.version).toBe('v1.16.0')
    const more = ALL.find((i) => i.title === 'Schema doctor: more rules')
    expect(more.status).toBe('approved')
    expect(more.version).toBeUndefined()
  })

  it('files the structural lint hints as shipped, since truss:doctor is what they became', () => {
    const hints = ALL.find((i) => /lint hints/i.test(i.title))
    expect(hints, 'structural lint hints card exists').toBeTruthy()
    expect(hints.status).toBe('shipped')
    expect(hints.version).toBe('v1.5.0')
    // It sat under "no timeline" for months describing a feature three cards
    // above it. A reader has to be able to tell the two cards apart, so it has
    // to name the thing it turned into.
    expect(hints.blurb).toMatch(/truss:doctor/)
  })

  it('keeps the shipped doctor card current with the rule v1.11.0 added', () => {
    // The reference guide documents every rule; the roadmap card is the only
    // place a reader sees what a release added without opening the changelog.
    const doctor = ALL.find((i) => /^Schema doctor$/i.test(i.title))
    expect(doctor, 'shipped doctor card exists').toBeTruthy()
    expect(doctor.status).toBe('shipped')
    expect(doctor.blurb).toMatch(/v1\.11\.0/)
  })

  it('ships the Filament plugin at its own v1.0.0, not Truss\'s', () => {
    const filament = ALL.find((i) => /filament/i.test(i.title))
    expect(filament, 'Filament item exists').toBeTruthy()
    // Wishlist, then exploring, then approved once the shape was settled, and
    // shipped on 18/09/2026: a native panel page in a package of its own, not
    // the diagram in a frame.
    expect(filament.status).toBe('shipped')
    expect(filament.version).toBe('v1.0.0')

    // The version is the plugin's and every other version on this page is
    // Truss's, which at v1.13.0 is far ahead of it. Unlabelled, a v1.0.0 sat
    // among them reads as a Truss release and therefore as a regression. The
    // tag is what stops that, so it is asserted rather than left to taste.
    expect(filament.tag).toBe('separate package')
    expect(filament.blurb, 'the card names the package it ships as').toContain(
      'albertoarena/filament-truss',
    )

    // A card shares the concept, not the plan. How the page reaches the schema
    // and how the panel's theme is consumed are implementation decisions that
    // are not committed to in public.
    expect(filament.blurb, 'no build mechanics in the card').not.toMatch(
      /payload|facade|livewire|mermaid|css custom propert/i
    )
  })

  it('keeps private strategy items out of the public roadmap', () => {
    const haystack = JSON.stringify(ALL).toLowerCase()
    for (const secret of ['ko-fi mechanics', 'fiscal', 'commercialista', 'pest v5', 'depth-autofocus', 'wordmark']) {
      expect(haystack, `leaked: ${secret}`).not.toContain(secret)
    }
  })

  it('keeps every card to 40 words at most', () => {
    // Cards ran to 130 words and read like changelogs. The target is about 30;
    // 40 is the ceiling, so a card that needs more is saying too much.
    for (const item of ALL) {
      expect(item.blurb.trim().split(/\s+/).length, item.title).toBeLessThanOrEqual(40)
    }
  })

  it('uses no em or en dashes in any blurb', () => {
    for (const item of ALL) {
      expect(item.blurb + (item.tag ?? ''), item.title).not.toMatch(/[—–]/)
    }
  })
})

describe('try-it links', () => {
  // A docs-site item ships with the website rather than a package release, so it
  // carries no version and had nothing pointing at the thing it delivered. The
  // roadmap said "shipped" and left the reader to go and find it. issueUrl could
  // not fill the gap: it is constrained to GitHub, which is the wrong
  // destination for something that lives on this site.
  const withTry = ALL.filter((item) => item.tryUrl)

  it('exist at all, since a shipped page nobody can reach from here is a dead end', () => {
    expect(withTry.length).toBeGreaterThan(0)
  })

  it('point somewhere on this site, not off it', () => {
    for (const item of withTry) {
      expect(item.tryUrl, item.title).toMatch(/^\/[\w/-]*\/$/)
    }
  })

  it('only appear on shipped items, since you cannot try what is not built', () => {
    for (const item of withTry) {
      expect(item.status, item.title).toBe('shipped')
    }
  })

  it('say what the link leads to, when it is not something to try', () => {
    // The demo and the theme builder are tried in a browser. Something you have
    // to install is not, so the Filament plugin, the binary and its Homebrew tap
    // link to their documentation under their own label rather than promising
    // a hands-on the destination cannot give. Lighthouse CI is a check on pull
    // requests, with nothing to try, so it links to the guide that describes
    // it. Everything else keeps the default.
    const toDocs = (i) => /filament|standalone binary|lighthouse/i.test(i.title)
    for (const item of withTry.filter(toDocs)) {
      expect(item.linkLabel, item.title).toBe('Read the docs')
    }
    expect(withTry.filter(toDocs).length).toBe(4)

    for (const item of withTry.filter((i) => !toDocs(i))) {
      expect(item.linkLabel, `${item.title} should use the default label`).toBeUndefined()
    }
  })

  it('cover every shipped docs-site item', () => {
    // These are the only cards whose deliverable is a page on this site, so
    // every one of them has somewhere to send the reader.
    const docsSite = SECTIONS.find((s) => s.status === 'shipped').items
      .filter((item) => item.tag === 'docs-site')

    expect(docsSite.length).toBeGreaterThan(0)
    for (const item of docsSite) {
      expect(item.tryUrl, `${item.title} ships a page but links nowhere`).toBeTruthy()
    }
  })
})
