import { Pill } from "../ui/Pill";
import { VisuallyHidden } from "../ui/VisuallyHidden";

/**
 * The coral count after a navigation label. It reads as ", 7 Due", so the
 * control's accessible name is "Recall, 7 Due" while it shows "Recall 7".
 */
export function DueBadge({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  if (count <= 0) return null;
  return (
    <>
      <VisuallyHidden>, </VisuallyHidden>
      <Pill tone="due" size="sm" className={className}>
        {count}
        <VisuallyHidden> Due</VisuallyHidden>
      </Pill>
    </>
  );
}
