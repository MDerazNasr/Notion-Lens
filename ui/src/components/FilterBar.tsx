import { useEffect, useRef, useState } from "react";
import type { PropertySchema } from "../../../src/types/index.js";
import { PropertyIcon } from "./PropertyIcon.js";

type FilterBarProps = {
  schema: PropertySchema[];
  filters: Record<string, string[]>;
  onFilterChange: (propertyName: string, values: string[]) => void;
  onFilterClear: (propertyName: string) => void;
};

export function FilterBar({
  schema,
  filters,
  onFilterChange,
  onFilterClear,
}: FilterBarProps) {
  const [openPropertyName, setOpenPropertyName] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const filterableSchema = schema.filter((property) =>
    ["select", "status", "multi_select"].includes(property.type),
  );

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setOpenPropertyName(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, []);

  if (filterableSchema.length === 0) {
    return null;
  }

  return (
    <div className="filter-bar" ref={containerRef}>
      <span className="filter-bar__label">
        <PropertyIcon type="filter" />
        Filter
      </span>
      {filterableSchema.map((property) => {
        const activeValues = filters[property.name] ?? [];
        const isOpen = openPropertyName === property.name;
        const className = activeValues.length > 0 ? "filter-chip filter-chip--active" : "filter-chip";

        return (
          <div className="filter-chip-wrap" key={property.id}>
            <button
              className={className}
              type="button"
              onClick={() =>
                setOpenPropertyName((current) =>
                  current === property.name ? null : property.name,
                )
              }
            >
              <span className="filter-chip__label">
                <PropertyIcon type={property.type} />
                {property.name}
              </span>
              {activeValues.length > 0 ? (
                <span className="filter-chip__value">
                  {activeValues.join(", ")}
                </span>
              ) : null}
              {activeValues.length > 0 ? (
                <span
                  aria-label={`Clear ${property.name} filter`}
                  className="filter-chip__clear"
                  onClick={(event) => {
                    event.stopPropagation();
                    onFilterClear(property.name);
                    setOpenPropertyName(null);
                  }}
                  role="button"
                  tabIndex={0}
                >
                  ×
                </span>
              ) : null}
            </button>
            {isOpen && property.options ? (
              <div className="filter-dropdown">
                {property.options.map((option) => {
                  const selected = activeValues.includes(option.name);

                  return (
                    <button
                      className="filter-dropdown__item"
                      key={option.id}
                      type="button"
                      onClick={() => {
                        const nextValues = selected
                          ? activeValues.filter((value) => value !== option.name)
                          : [...activeValues, option.name];

                        if (nextValues.length === 0) {
                          onFilterClear(property.name);
                        } else {
                          onFilterChange(property.name, nextValues);
                        }
                      }}
                    >
                      <span className="filter-dropdown__check">{selected ? "✓" : ""}</span>
                      {property.type === "status" || property.type === "select" ? (
                        <span
                          className="filter-dropdown__dot"
                          style={{ backgroundColor: option.color }}
                        />
                      ) : null}
                      <span>{option.name}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
