/** Screen box of what a node really shows: its words, not the full width of its block. */
export function textBox(node) {
  if (node.tagName === 'CANVAS') return node.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(node);
  return (range.getBoundingClientRect ? range : node).getBoundingClientRect();
}
