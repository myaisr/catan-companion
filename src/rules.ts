import explorers from '../docs/explorers-and-pirates.md?raw'
import manuscript from '../docs/rules.md?raw'

// The guide uses the standard edition's level-three and level-four headings and paragraphs.
const standard = manuscript
  .replaceAll('\r\n', '\n')
  .split(/^## /m)
  .find((part) => part.startsWith('スタンダード版\n'))
if (!standard) throw new Error('docs/rules.md にスタンダード版の見出しがありません')

const sections = standard
  .split(/^#{3,4} /m)
  .slice(1)
  .map((part) => {
    const [title, ...lines] = part.trim().split('\n')
    return {
      title,
      paragraphs: lines
        .join('\n')
        .trim()
        .split(/\n\s*\n/),
    }
  })

export function standardSections(expanded: boolean, target: number) {
  return sections
    .filter(({ title }) => expanded || !title.startsWith('5〜6人'))
    .map(({ title, paragraphs }) => ({
      title,
      collapsible: title === '発展カード',
      paragraphs:
        title === '得点と勝利'
          ? paragraphs.map((text) => text.replace('10点以上', target + '点以上'))
          : paragraphs,
    }))
}

// Use the manuscript's named anchors for in-guide navigation without changing #room.
const [intro, ...topics] = explorers.replaceAll('\r\n', '\n').split(/^<a name="/m)
const victory = intro.match(/^\*\*(.+)\*\*$/m)?.[1] ?? '自分の手番に17点で勝利。'
const pirateTopics = topics.map((topic) => {
  const [id, body] = topic.split('"></a>')
  const [heading, ...lines] = body.trim().split('\n')
  return { id, title: heading.replace(/^## /, ''), text: lines.join('\n').trim() }
})

export function pirateGuide(expanded: boolean, target = 17) {
  return {
    victory: victory.replace('17点', target + '点'),
    sections: pirateTopics
      .filter(({ id }) => id !== (expanded ? 'small' : 'large'))
      .map(({ id, title, text }) => {
        if (!expanded && id === 'turn') text = text.split(/^### 5〜6人/m)[0].trim()
        return { id, title, text }
      }),
  }
}
