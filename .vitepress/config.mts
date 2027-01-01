import { defineConfig } from 'vitepress'
import llmstxt from 'vitepress-plugin-llms'
import typedocSidebar from '../content/api/typedoc-sidebar.json'
import mainSidebar from '../content/sidebar'
import uiSidebar from '../content/ui/sidebar'
import pluginsSidebar from '../content/plugins/sidebar'
import nav from './nav'
import './clientAppEnhance';
// import './theme/cliLanguage'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { SiteMap } from './genSitemap.mjs'
import { describePage } from './pageDescription'

const isDev = process.env.NODE_ENV !== 'production'
const branch = process.env.CF_PAGES_BRANCH ?? 'main'

const apiSidebar = [
  {
    text: 'API Reference',
    link: '/api/',
  },
  ...typedocSidebar,
]

const sitemap = new SiteMap()
const baseUrl = 'https://docs.nativescript.org'
const socialImage = 'https://nativescript.org/assets/og/nativescript-social.png'

/** The address a page is served at: a folder's index keeps its slash, other pages have none. */
function toUrl(path: string) {
  return new URL(path.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, ''), baseUrl).toString()
}

/** Fragments other pages include, and placeholders: built as pages, but not for search engines. */
const isUnlisted = (path: string) => /^(parts|public)\/|^(soon|404)\.md$/.test(path)

/** In a shallow clone, as on Cloudflare Pages, git gives every page the last commit's date. */
function isShallowClone() {
  try {
    return execFileSync('git', ['rev-parse', '--is-shallow-repository'], { encoding: 'utf8' }).trim() === 'true'
  } catch {
    return true
  }
}
const hasPageDates = !isShallowClone()

export default defineConfig({
  srcDir: './content',
  lang: 'en-US',
  title: 'NativeScript',
  description:
    'NativeScript documentation: build native iOS, Android, visionOS and tvOS apps with TypeScript and direct access to every platform API.',
  head: [
    [
      'script',
      {
        async: 'true',
        src: 'https://vueschool.io/banner.js?affiliate=NSCRIPT&type=top',
      }
    ],
    // The banner is fixed at z-index 99999 and covers DocSearch's input when
    // the modal goes full-screen (DocSearch's 768px breakpoint).
    [
      'style',
      {},
      '@media (max-width:768px){body.DocSearch--active #bb-banner-container{display:none!important}}',
    ],
  ],
  ignoreDeadLinks: true,
  cleanUrls: true,
  lastUpdated: true,
  appearance: false,
  vite: {
    ssr: {
      noExternal: ['@nativescript/vitepress-theme'],
    },
    plugins: [
      llmstxt({
        domain: 'https://docs.nativescript.org',
        title: 'NativeScript',
        description:
          'NativeScript empowers you to access native platform APIs from JavaScript directly. Develop iOS, Android, tvOS and visionOS apps with TypeScript, Angular, Vue, React, Svelte or Solid.',
        // also emit /index.md for the home page (default skips it)
        excludeIndexPage: false,
      }),
    ],
  },
  themeConfig: {
    editLink: {
      ...(isDev && {
        text: 'Edit in VS Code',
      }),
      pattern: isDev
        ? `vscode://file/${path.resolve(__dirname, '../content/:filePath')}`
        : `https://github.com/NativeScript/docs/edit/${branch}/content/:filePath`,
    },
    algolia: {
      appId: '110JARHFDU',
      apiKey: '1092c85b01c392fc821d783427c7f27a',
      indexName: 'nativescript',
    },
    nav,
    sidebar: {
      '/api': apiSidebar,
      '/ui': uiSidebar,
      '/plugins': pluginsSidebar,
      '/': mainSidebar,
    },
  },
  markdown: {
    headers: true,
    theme: "github-dark",
    config(md) {
      // Inject the "Copy page" button (markdown/LLM/MCP actions) at the top
      // of every page body, right below the theme-rendered title.
      md.core.ruler.push('copy-page-button', (state) => {
        // only inject into full page renders (not inline snippets like
        // custom container titles), and only for actual doc pages
        if (state.inlineMode) return
        if (!state.env?.relativePath) return
        if (state.env?.frontmatter?.copyPage === false) return
        const token = new state.Token('html_block', '', 0)
        token.content = '<CopyPageButton />\n'
        state.tokens.unshift(token)
      })
    },
  },
  async transformPageData(pageData, { siteConfig }) {
    // const contributors = await githubAuthors.getAuthorsForFilePath(
    //   path.resolve(siteConfig.srcDir, pageData.relativePath)
    // )
    // pageData.frontmatter.contributors ??= contributors ?? []

    pageData.frontmatter.contributors = transformContributors(
      pageData.frontmatter.contributors
    )
    pageData.description ||=
      describePage(
        path.resolve(siteConfig.srcDir, pageData.filePath),
        pageData.relativePath,
        pageData.title
      ) ?? ''
  },
  transformHead({ pageData, title, description }) {
    if (isUnlisted(pageData.relativePath)) return [['meta', { name: 'robots', content: 'noindex' }]]
    const url = toUrl(pageData.relativePath)
    return [
      ['link', { rel: 'canonical', href: url }],
      ['meta', { property: 'og:type', content: 'website' }],
      ['meta', { property: 'og:site_name', content: 'NativeScript Docs' }],
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { property: 'og:url', content: url }],
      ['meta', { property: 'og:image', content: socialImage }],
      ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ]
  },
  transformHtml(_, id, { pageData }) {
    if (!isUnlisted(pageData.relativePath))
      sitemap.add({
        url: toUrl(pageData.relativePath),
        lastmod: hasPageDates ? pageData.lastUpdated : undefined,
      })
  },
  async buildEnd(config) {
    await sitemap.write(config)
  },
})

function transformContributors(contributors?: string[] | false) {
  // explicitly set to false to disable contributors list
  if (contributors === false) {
    return []
  }

  // if not set, default to NativeScript
  if (!contributors) {
    return [
      {
        username: 'NativeScript',
        avatarURL: 'https://github.com/NativeScript.png?size=24',
        profileURL: 'https://github.com/NativeScript',
      },
    ]
  }

  // otherwise, transform the list of usernames into a list of objects
  return contributors.map((username: string) => {
    return {
      username,
      avatarURL: `https://github.com/${username}.png?size=24`,
      profileURL: `https://github.com/${username}`,
    }
  })
}
