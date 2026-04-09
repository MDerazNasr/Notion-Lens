import type { DataSourceObjectResponse } from "@notionhq/client";
import type { PropertyGroup, PropertyOption, PropertySchema } from "../types/index.js";

export function mapDataSourceToPropertySchemas(
  dataSource: DataSourceObjectResponse,
): PropertySchema[] {
  return Object.values(dataSource.properties).map((property) => {
    const base: PropertySchema = {
      id: property.id,
      name: property.name,
      type: property.type,
      description: property.description,
    };

    switch (property.type) {
      case "number":
        return {
          ...base,
          numberFormat: property.number.format,
        };
      case "select":
        return {
          ...base,
          options: mapOptions(property.select.options),
        };
      case "multi_select":
        return {
          ...base,
          options: mapOptions(property.multi_select.options),
        };
      case "status":
        return {
          ...base,
          options: mapOptions(property.status.options),
          groups: mapGroups(property.status.groups),
        };
      case "formula":
        return {
          ...base,
          formulaExpression: property.formula.expression,
        };
      case "relation":
        return {
          ...base,
          relationDatabaseId: property.relation.database_id,
          relationDataSourceId: property.relation.data_source_id,
        };
      case "rollup":
        return {
          ...base,
          rollupFunction: property.rollup.function,
          rollupPropertyName: property.rollup.rollup_property_name,
          relationPropertyName: property.rollup.relation_property_name,
        };
      case "unique_id":
        return {
          ...base,
          uniqueIdPrefix: property.unique_id.prefix,
        };
      default:
        return base;
    }
  });
}

function mapOptions(
  options: Array<{
    id: string;
    name: string;
    color: string;
    description: string | null;
  }>,
): PropertyOption[] {
  return options.map((option) => ({
    id: option.id,
    name: option.name,
    color: option.color,
    description: option.description,
  }));
}

function mapGroups(
  groups: Array<{
    id: string;
    name: string;
    color: string;
    option_ids: string[];
  }>,
): PropertyGroup[] {
  return groups.map((group) => ({
    id: group.id,
    name: group.name,
    color: group.color,
    optionIds: group.option_ids,
  }));
}
