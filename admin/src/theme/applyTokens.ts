import tokens from './tokens.json';

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** Makes the brand tokens available to CSS, for example var(--color-primary) and var(--space-md). */
export function applyTokens(root: HTMLElement) {
  for (const [name, value] of Object.entries(tokens.color)) {
    root.style.setProperty(`--color-${kebab(name)}`, value);
  }
  for (const group of ['space', 'radius', 'size'] as const) {
    for (const [name, value] of Object.entries(tokens[group])) {
      root.style.setProperty(`--${group}-${kebab(name)}`, `${value}px`);
    }
  }
}
