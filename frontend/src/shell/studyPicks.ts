import type { Color, GameFilters, Study } from "../backend/backend";

export type StudyGroup = {
  color: Color;
  label: string;
  studies: Study[];
};

const COLORS: { color: Color; label: string }[] = [
  { color: "white", label: "White" },
  { color: "black", label: "Black" },
];

/** The Studies list under All Studies: White, then Black, without an empty group. */
export function studyGroups(studies: readonly Study[]): StudyGroup[] {
  return COLORS.map(({ color, label }) => ({
    color,
    label,
    studies: studies.filter((study) => study.color === color),
  })).filter((group) => group.studies.length > 0);
}

/**
 * A Study's badge count. The API has no Due count per Study yet, so this is
 * its gap count under the other Game Filters (`Study.gaps`), as the old
 * filter rail showed. Swap it here once the API sends a Due count.
 */
export function studyBadge(study: Study): number {
  return study.gaps;
}

/** The badge on All Studies and on the rail's Recall button. */
export function totalBadge(studies: readonly Study[]): number {
  return studies.reduce((sum, study) => sum + studyBadge(study), 0);
}

/** The name a Study goes by in the list. */
export function studyLabel(study: Study): string {
  return study.opening_name || study.name;
}

/**
 * What the Study filter is called: All Studies, the Study picked, or "N
 * Studies" for a filter of several remembered from the old filter rail.
 */
export function pickedLabel(
  filters: GameFilters,
  studies: readonly Study[],
): string {
  const picked = filters.studies;
  if (picked.length === 0) return "All Studies";
  const only =
    picked.length === 1 ? studies.find((s) => s.id === picked[0]) : undefined;
  if (only) return studyLabel(only);
  return picked.length === 1 ? "1 Study" : `${picked.length} Studies`;
}

/**
 * Picking a Study *is* the Study filter: that Study alone, or `null` for All
 * Studies, which clears it. The other Game Filters stay.
 */
export function pickStudy(
  filters: GameFilters,
  studyId: string | null,
): GameFilters {
  return { ...filters, studies: studyId === null ? [] : [studyId] };
}

/**
 * Whether the Studies list marks this row (`null` is All Studies). A filter of
 * several Studies, remembered from the old filter rail, marks none.
 */
export function isPicked(
  filters: GameFilters,
  studyId: string | null,
): boolean {
  return studyId === null
    ? filters.studies.length === 0
    : filters.studies.length === 1 && filters.studies[0] === studyId;
}
