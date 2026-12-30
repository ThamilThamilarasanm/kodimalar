/**
 * The size or colour that will be ordered. A single option needs no tap. A choice that a refresh
 * has removed counts as not chosen, so the customer is asked again.
 */
export const currentChoice = (options: string[], tapped: string | undefined): string | undefined =>
  (options.length === 1 ? options[0] : options.find((option) => option === tapped));
