import type { ReactNode } from "react";
import type { SortState } from "../types.js";

type SortHeaderProps = {
  icon?: ReactNode;
  label: string;
  sort: SortState;
  onToggle: () => void;
};

export function SortHeader({ icon, label, sort, onToggle }: SortHeaderProps) {
  const chevronClassName = sort
    ? `sort-header__chevron sort-header__chevron--${sort.direction}`
    : "sort-header__chevron";

  return (
    <button className="sort-header" type="button" onClick={onToggle}>
      {icon ? <span className="sort-header__icon">{icon}</span> : null}
      <span className="sort-header__label">{label}</span>
      <span aria-hidden="true" className={chevronClassName}>
        ▾
      </span>
    </button>
  );
}
