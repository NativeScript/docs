import { readFileSync } from 'node:fs'

const MAX = 180

/**
 * A description for a page whose frontmatter has none: its first paragraph of
 * prose, or what it is for an API page that has only a signature.
 */
export function describePage(
  file: string,
  relativePath: string,
  title: string
): string | undefined {
  const prose = firstParagraph(readFileSync(file, 'utf8'))
  if (prose) return clip(prose)
  if (relativePath.startsWith('api/') && title) {
    const namespaces = [...relativePath.matchAll(/namespaces\/([^/]+)\//g)]
    const name = [...namespaces.map(([, parent]) => parent), title].join('.')
    return `${name} in the @nativescript/core API reference.`
  }
}

export function firstParagraph(markdown: string): string | undefined {
  const blocks = markdown
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^(```|~~~)[\s\S]*?^\1\s*$/gm, '')
    .replace(/^:::[\s\S]*?^:::\s*$/gm, '')
    .split(/\n\s*\n/)
  for (const block of blocks) {
    const text = block.trim()
    // headings, lists, tables, quotes, HTML blocks, images and badges, snippets
    if (!text || /^(#|[-*+] |\d+\. |\||>|<|!\[|\[!\[|@|\{)/.test(text)) continue
    if (/^(Defined in|Inherited from|Overrides|Implementation of):/.test(text))
      continue
    const plain = toText(text)
    if (plain.length >= 25) return plain
  }
}

function toText(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\](\([^)]*\)|\[[^\]]*\])/g, '$1')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/[`]|\*\*|__/g, '')
    .replace(/(^|\W)[*_]([^*_\n]+)[*_](?=\W|$)/g, '$1$2')
    .replace(/&mdash;/g, '—')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\\([^\w\s])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

function clip(text: string): string {
  if (text.length <= MAX) return text
  return `${text
    .slice(0, MAX - 1)
    .replace(/\s+\S*$/, '')
    .replace(/[,;:.]$/, '')}…`
}
