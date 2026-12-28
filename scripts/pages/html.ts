// Escaped HTML templates. Interpolated text is always escaped. Only another html`` result passes through as markup.
export class Html {
  readonly text: string;
  constructor(text: string) {
    this.text = text;
  }
}

type Value = string | number | Html | Value[] | false | undefined;
const escapes: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function markup(value: Value): string {
  if (value === undefined || value === false) return '';
  if (Array.isArray(value)) return value.map(markup).join('');
  return value instanceof Html ? value.text : String(value).replace(/[&<>"']/g, (character) => escapes[character]);
}

export const html = (strings: TemplateStringsArray, ...values: Value[]) => new Html(strings.reduce((text, part, index) => text + markup(values[index - 1]) + part));
