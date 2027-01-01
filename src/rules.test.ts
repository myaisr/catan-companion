import { expect, test } from 'vitest'
import { pirateGuide, standardSections } from './rules'

test('早見表は人数に合った手順とルームの目標点を表示する', () => {
  const contents = (expanded: boolean) =>
    standardSections(expanded, 12)
      .map(({ title, paragraphs }) => [title, ...paragraphs].join(' '))
      .join('\n')
  expect(contents(false)).not.toContain('5〜6人')
  expect(contents(false)).toContain('12点以上')
  expect(contents(true)).toContain('追加アクション')
  expect(contents(true)).not.toContain('3人のとき')
  expect(contents(true)).not.toContain('探検者')
})

test('5〜6人用の小見出しは7の処理と分け、出目にかかわらず表示する', () => {
  const sections = standardSections(true, 10)
  expect(sections.map((s) => s.title)).toEqual([
    '自分の番（ターン）になったら',
    '7が出たら',
    '5〜6人プレイ時の追加アクション',
    '得点と勝利',
    '発展カード',
  ])
  expect(sections[1].paragraphs.join('')).not.toContain('追加アクション')
  expect(sections[2].paragraphs.join('')).toContain('できないこと')
  expect(sections[4].paragraphs.join('')).toContain('ポイント(5枚)')
})

test('シナリオ5は人数にかかわらず自分の手番に17点で勝利する', () => {
  for (const expanded of [false, true]) {
    expect(pirateGuide(expanded).victory).toBe('自分の手番に17点に達したら勝利。')
  }
})

test('探検者と海賊の準備と手番を参加人数に合わせる', () => {
  const small = pirateGuide(false, 17)
  const large = pirateGuide(true, 18)
  expect(small.victory).toContain('17点')
  expect(large.victory).toContain('18点')
  for (const [guide, board] of [
    [small, 'small'],
    [large, 'large'],
  ] as const) {
    expect(guide.sections.map((s) => s.id)).toEqual([
      'boxes',
      board,
      'start',
      'turn',
      'ships',
      'pirate',
      'missions',
    ])
    expect(guide.sections[3].text).toContain('[海賊船の処理](#pirate)')
    expect(guide.sections[6].text).toContain('カタンのスパイス')
  }
  expect(small.sections[1].text).toContain('緑は箱に戻し')
  expect(large.sections[1].text).toContain('緑もオレンジも表にして')
  expect(small.sections[1].text).toContain('18ページ')
  expect(large.sections[1].text).toContain('図7')
  expect(small.sections[3].text).not.toContain('2番船')
  expect(large.sections[3].text).toContain('2番船')
})
