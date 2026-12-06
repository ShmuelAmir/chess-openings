import styles from "./Skeleton.module.css";

export type SkeletonShape = "row" | "bar" | "pill";

/**
 * A grey placeholder while something loads: a gap row's card, a text bar, or
 * the Practise slot's pill. Hidden from assistive tech; say "Loading" nearby.
 */
export function Skeleton({
  shape,
  className,
}: {
  shape: SkeletonShape;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={[styles.skeleton, styles[shape], className]
        .filter(Boolean)
        .join(" ")}
    />
  );
}
