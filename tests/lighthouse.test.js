import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Guards on the Lighthouse audit, whose failure modes all look like success: a
// dark run that is quietly light, a page dropped from the list, a threshold
// relaxed to make one red build go away, or a report pushed somewhere public.

const read = (path) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8')

const workflow = read('.github/workflows/lighthouse.yml')
const config = JSON.parse(read('lighthouserc.json'))

describe('the Lighthouse workflow', () => {
  it('runs on pull requests only', () => {
    // A push to main is the deploy, and the deploy is a cron pull this job
    // cannot stop. Running there would only report a score nobody can act on.
    expect(workflow).toMatch(/^on:\s*\n\s*pull_request:/m)
    expect(workflow).not.toMatch(/^\s*push:/m)
  })

  it('audits both themes', () => {
    expect(workflow).toMatch(/theme:\s*\[\s*light,\s*dark\s*\]/)
  })

  it('makes the dark run dark with a real media query', () => {
    // Every surface (Starlight, the custom layout, the demo shells) has its own
    // theme bootstrap, and all of them fall back to prefers-color-scheme. This
    // flag sets that query in Chrome itself, so no page needs a test-only hook.
    expect(workflow).toContain('--force-dark-mode')
  })

  it('builds the site before auditing it', () => {
    expect(workflow).toContain('npm run build')
  })

  it('keeps the report private, as a workflow artifact', () => {
    expect(workflow).toContain('actions/upload-artifact')
    expect(JSON.stringify(config)).not.toContain('temporary-public-storage')
  })
})

describe('the Lighthouse config', () => {
  const urls = config.ci.collect.url.map((url) => new URL(url).pathname)

  it('audits the landing, the demo, the roadmap and a docs page', () => {
    expect(urls).toEqual(['/', '/demo/', '/roadmap/', '/getting-started/installation/'])
  })

  it('blocks the analytics beacon, which cannot report from localhost', () => {
    // The Cloudflare beacon posts to its collector with a CORS check tied to
    // trussphp.com. From localhost that fails, logs a console error, and costs
    // every page its best-practices score for a fault the live site does not have.
    expect(config.ci.collect.settings.blockedUrlPatterns).toContain('*cloudflareinsights.com*')
  })

  it('takes the median of three runs', () => {
    expect(config.ci.collect.numberOfRuns).toBe(3)
  })

  it('requires a perfect accessibility score on every page', () => {
    const matrix = config.ci.assert.assertMatrix

    for (const path of urls) {
      const rule = matrix.find((entry) => new RegExp(entry.matchingUrlPattern).test(`http://localhost${path}`))
      expect(rule, path).toBeDefined()
      expect(rule.assertions['categories:accessibility'], path).toEqual(['error', { minScore: 1 }])
    }
  })

  it('gives every page exactly one rule, so no page escapes or doubles up', () => {
    const matrix = config.ci.assert.assertMatrix

    for (const path of urls) {
      const hits = matrix.filter((entry) => new RegExp(entry.matchingUrlPattern).test(`http://localhost${path}`))
      expect(hits, path).toHaveLength(1)
    }
  })
})
