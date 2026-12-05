import styles from "./ChartData.module.css";

export type ChartDataProps = {
  /** What the numbers are: the chart's title, usually. */
  caption: string;
  /** The header row: the first names the rows, the rest the columns of values. */
  columns: readonly string[];
  /** One row per point or bar: its name, then its values as they read aloud. */
  rows: readonly (readonly (string | number)[])[];
};

/**
 * A chart's numbers as a table for assistive tech only: the text alternative
 * beside a chart whose surface only gives them one tooltip at a time.
 */
export function ChartData({ caption, columns, rows }: ChartDataProps) {
  return (
    // A table grows to its content whatever its width, so the box around it
    // is what's hidden and clipped
    <div className={styles.box}>
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...values]) => (
            <tr key={String(name)}>
              <th scope="row">{name}</th>
              {values.map((value, i) => (
                <td key={columns[i + 1] ?? i}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
