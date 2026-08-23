import { describe, expect, it } from 'vitest'
import { formatMarkdown } from './format'

describe('formatMarkdown', () => {
  it('aligns a ragged table', async () => {
    const input = '| a | bbb |\n|---|---|\n| cccc | d |\n'
    const { formatted } = await formatMarkdown(input, 0, 2)
    expect(formatted).toBe('| a    | bbb |\n| ---- | --- |\n| cccc | d   |\n')
  })

  it('normalises list markers', async () => {
    const input = '* one\n* two\n* three\n'
    const { formatted } = await formatMarkdown(input, 0, 2)
    expect(formatted).toBe('- one\n- two\n- three\n')
  })

  it('keeps the cursor on the same character inside a reflowed table', async () => {
    const input = '| a | bbb |\n|---|---|\n| cccc | d |\n'
    const offset = input.indexOf('d |')
    const { formatted, cursorOffset } = await formatMarkdown(input, offset, 2)
    expect(formatted[cursorOffset]).toBe('d')
  })

  it('keeps the cursor on the same character after a reflowed region', async () => {
    const input = '| a | bbb |\n|---|---|\n| cccc | d |\n\nTail text\n'
    const offset = input.indexOf('Tail')
    const { formatted, cursorOffset } = await formatMarkdown(input, offset, 2)
    expect(formatted.slice(cursorOffset, cursorOffset + 4)).toBe('Tail')
  })

  it('preserves prose wrapping', async () => {
    const input = 'a very long line that would normally be wrapped by prettier if proseWrap were set to always which it is not here ok\n'
    const { formatted } = await formatMarkdown(input, 0, 2)
    expect(formatted).toBe(input)
  })

  it('handles an empty document', async () => {
    const { formatted, cursorOffset } = await formatMarkdown('', 0, 2)
    expect(formatted).toBe('')
    expect(cursorOffset).toBe(0)
  })
})
