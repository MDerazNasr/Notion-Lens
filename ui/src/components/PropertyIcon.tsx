import type { PropertySchema } from "../../../src/types/index.js";

type PropertyIconProps = {
  type: PropertySchema["type"] | "filter";
};

export function PropertyIcon({ type }: PropertyIconProps) {
  return <span aria-hidden="true" className="property-icon">{getIcon(type)}</span>;
}

function getIcon(type: PropertyIconProps["type"]) {
  switch (type) {
    case "title":
    case "rich_text":
      return "Aa";
    case "number":
      return "#";
    case "select":
      return "◌";
    case "status":
      return "◐";
    case "date":
      return "◫";
    case "checkbox":
      return "✓";
    case "url":
      return "↗";
    case "multi_select":
      return "⋯";
    case "filter":
      return "☰";
    default:
      return "•";
  }
}
