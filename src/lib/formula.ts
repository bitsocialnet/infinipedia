// Recreate just presentation MathML. Do not copy Wikipedia nodes, attributes or HTML into the document.
const elements = new Set([
  'math',
  'mrow',
  'mi',
  'mn',
  'mo',
  'ms',
  'mtext',
  'mspace',
  'msqrt',
  'mroot',
  'mfrac',
  'msub',
  'msup',
  'msubsup',
  'munder',
  'mover',
  'munderover',
  'mmultiscripts',
  'mprescripts',
  'none',
  'mtable',
  'mtr',
  'mtd',
  'mstyle',
  'mphantom',
  'menclose',
  'mpadded',
  'semantics',
]);
export type Formula = { name: string; attrs: Record<string, string>; children: (Formula | string)[] };

export function formula(node: Element): Formula {
  const attrs: Record<string, string> = {};
  for (const key of ['display', 'mathvariant', 'displaystyle', 'stretchy', 'fence', 'accent', 'accentunder', 'scriptlevel', 'linethickness']) {
    const value = node.getAttribute(key);
    if (value && /^[a-z0-9.-]{1,24}$/.test(value)) attrs[key] = value;
  }
  const children: Formula['children'] = [];
  for (const child of node.childNodes) {
    if (child.nodeType === Node.TEXT_NODE && child.textContent?.trim()) children.push(child.textContent);
    if (child instanceof Element && elements.has(child.localName)) children.push(formula(child));
  }
  return { name: node.localName, attrs, children };
}

// A signed paragraph and the editor are plain text. Preserve the order of operations there too.
export function linear(node: Formula | string): string {
  if (typeof node === 'string') return node;
  const parts = node.children.map(linear);
  const [base, second, third] = parts;
  switch (node.name) {
    case 'mfrac':
      return '(' + base + ')/(' + second + ')';
    case 'msqrt':
      return '√(' + parts.join('') + ')';
    case 'mroot':
      return 'root(' + second + ', ' + base + ')';
    case 'munder':
    case 'msub':
      return base + '_(' + second + ')';
    case 'mover':
    case 'msup':
      return base + '^(' + second + ')';
    case 'munderover':
    case 'msubsup':
      return base + '_(' + second + ')^(' + third + ')';
    case 'mtable':
      return parts.join(' / ');
    case 'mtr':
      return parts.join(' ');
    case 'mspace':
      return ' ';
    case 'mphantom':
      return '';
    default:
      return parts.join('');
  }
}
