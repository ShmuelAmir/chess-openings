import type { DateRange, GameFilters, TimeClass } from "../../backend/backend";
import { TIME_CLASSES, DATE_RANGES } from "../../recall/storedFilters";

/**
 * The Recall view's Game Filters but the Study filter, which the Studies list
 * in the navigation sets. No Color filter: the Study filter decides the color.
 */
type FilterRailProps = {
  filters: GameFilters;
  disabled: boolean;
  onChange: (filters: GameFilters) => void;
};

export default function FilterRail({
  filters,
  disabled,
  onChange,
}: FilterRailProps) {
  const set = (patch: Partial<GameFilters>) =>
    onChange({ ...filters, ...patch });

  const toggleTimeClass = (tc: TimeClass) =>
    set({
      timeClasses: filters.timeClasses.includes(tc)
        ? filters.timeClasses.filter((t) => t !== tc)
        : [...filters.timeClasses, tc],
    });

  const noTimeClassSelected = filters.timeClasses.length === 0;

  return (
    <aside className="rv-rail">
      <fieldset className="rv-rail-fields" disabled={disabled}>
        <div className="rv-rail-section">
          <div className="rv-rail-title">Games</div>
          <div className="rv-seg">
            {TIME_CLASSES.map((tc) => (
              <button
                key={tc}
                type="button"
                className={
                  filters.timeClasses.includes(tc)
                    ? "on"
                    : noTimeClassSelected
                      ? "implicit"
                      : ""
                }
                onClick={() => toggleTimeClass(tc)}
              >
                {tc}
              </button>
            ))}
          </div>
          <select
            aria-label="Date range"
            className="rv-select"
            value={filters.dateRange}
            onChange={(e) =>
              // The options are the DATE_RANGES ids
              set({ dateRange: e.target.value as DateRange })
            }
          >
            {DATE_RANGES.map((range) => (
              <option key={range.id} value={range.id}>
                {range.label}
              </option>
            ))}
          </select>
          <label className="rv-switch">
            <input
              type="checkbox"
              checked={filters.ratedOnly}
              onChange={() => set({ ratedOnly: !filters.ratedOnly })}
            />
            <span className="rv-switch-track" />
            Rated only
          </label>
        </div>
      </fieldset>
    </aside>
  );
}
