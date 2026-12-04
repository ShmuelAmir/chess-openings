import type { OpeningDistributionRow } from "../backend/backend";
import { Table } from "../ui/Table";
import { ScorePill } from "./ScorePill";
import { WDLBar } from "./WDLBar";
import styles from "./OpeningTable.module.css";

/** "Every opening": one row per Chess.com opening label, most played first. */
export function OpeningTable({
  rows,
}: {
  rows: readonly OpeningDistributionRow[];
}) {
  return (
    <Table label="Every opening">
      <thead>
        <tr>
          <th scope="col">Chess.com opening label</th>
          <th scope="col" data-numeric>
            Games
          </th>
          <th scope="col" data-numeric>
            <abbr title="Wins">W</abbr>
          </th>
          <th scope="col" data-numeric>
            <abbr title="Draws">D</abbr>
          </th>
          <th scope="col" data-numeric>
            <abbr title="Losses">L</abbr>
          </th>
          <th scope="col">Results</th>
          <th scope="col">Score</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.opening}>
            <th scope="row" className={styles.opening}>
              {row.opening}
            </th>
            <td data-numeric>{row.games}</td>
            <td data-numeric className={styles.win}>
              {row.wins}
            </td>
            <td data-numeric className={styles.draw}>
              {row.draws}
            </td>
            <td data-numeric className={styles.loss}>
              {row.losses}
            </td>
            <td>
              <WDLBar wins={row.wins} draws={row.draws} losses={row.losses} />
            </td>
            <td>
              <ScorePill score={row.win_rate} />
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
