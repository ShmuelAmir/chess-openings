const MAX_LABEL = 22;

/**
 * An opening label cut to fit a chart's name column, with an ellipsis; the
 * tooltip and the table carry the full label.
 */
export function shortLabel(label: string): string {
  return label.length <= MAX_LABEL
    ? label
    : `${label.slice(0, MAX_LABEL - 1).trimEnd()}…`;
}
