import axe from 'axe-core';

/** Lance axe-core (règles WCAG A/AA) ; le contraste est vérifié à part, jsdom ne calcule pas les styles. */
export async function axeViolations(root: Element) {
  const res = await axe.run(root, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return res.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
}
