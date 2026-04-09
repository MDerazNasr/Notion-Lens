import type { SortState } from "../types.js";

type SortHeaderProps = {
  label: string;
  sort: SortState;
  onToggle: () => void;
};

export function SortHeader({ label, sort, onToggle }: SortHeaderProps) {
  const chevronClassName = sort
    ? `sort-header__chevron sort-header__chevron--${sort.direction}`
    : "sort-header__chevron";

  return (
    <button className="sort-header" type="button" onClick={onToggle}>
      <span className="sort-header__label">{label}</span>
      <span aria-hidden="true" className={chevronClassName}>
        ^
      </span>
    </button>
  );
}
