import * as prettier from 'prettier/standalone'
import * as markdown from 'prettier/plugins/markdown'

export interface FormatResult {
  formatted: string
  cursorOffset: number
}

/**
 * Format Markdown text with Prettier, tracking where `cursorOffset` ends up
 * in the formatted output. Pure: no Inkdrop or editor dependencies.
 */
export async function formatMarkdown(
  text: string,
  cursorOffset: number,
  tabWidth: number,
): Promise<FormatResult> {
  const result = await prettier.formatWithCursor(text, {
    cursorOffset,
    parser: 'markdown',
    plugins: [markdown],
    proseWrap: 'preserve',
    tabWidth,
  })
  // Prettier reports -1 when it cannot place the cursor (e.g. empty input);
  // clamp so the value is always a valid offset into `formatted`.
  const offset = Math.min(Math.max(result.cursorOffset, 0), result.formatted.length)
  return { formatted: result.formatted, cursorOffset: offset }
}
