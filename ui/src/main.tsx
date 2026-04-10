import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App.js";
import { ErrorBoundary } from "./components/ErrorBoundary.js";
import "./styles/tokens.css";
import "./styles/layout.css";
import "./styles/header.css";
import "./styles/table.css";
import "./styles/chips.css";
import "./styles/editors.css";
import "./styles/animations.css";
import type { UiBootstrapData } from "./types.js";

declare global {
  interface Window {
    __NOTION_LENS_BOOTSTRAP__?: UiBootstrapData;
  }
}

const bootstrap = window.__NOTION_LENS_BOOTSTRAP__ ?? createFallbackBootstrap();
const rootElement = document.getElementById("app");

if (!rootElement) {
  throw new Error("Missing #app root element.");
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App bootstrap={bootstrap} />
    </ErrorBoundary>
  </React.StrictMode>,
);

function createFallbackBootstrap(): UiBootstrapData {
  return {
    databaseId: "demo-database",
    databaseTitle: "Roadmap",
    iconEmoji: "📝",
    notionUrl: "https://www.notion.so/demodatabase",
    schema: [
      {
        id: "title",
        name: "Name",
        type: "title",
        description: null,
      },
      {
        id: "status",
        name: "Status",
        type: "status",
        description: null,
        options: [
          { id: "done", name: "Done", color: "#1f7a4a", description: null },
          { id: "progress", name: "In Progress", color: "#977422", description: null },
          { id: "none", name: "Not Started", color: "#787774", description: null },
        ],
        groups: [],
      },
      {
        id: "due_date",
        name: "Due Date",
        type: "date",
        description: null,
      },
    ],
    rows: [
      {
        id: "row_1",
        url: "https://notion.so/row_1",
        title: "API refactor",
        createdTime: "2026-04-09T00:00:00.000Z",
        lastEditedTime: "2026-04-09T00:00:00.000Z",
        properties: {
          Status: "In Progress",
          "Due Date": {
            start: "2026-04-10",
            end: null,
            timeZone: null,
          },
        },
        raw: {} as never,
      },
      {
        id: "row_2",
        url: "https://notion.so/row_2",
        title: "Landing page polish",
        createdTime: "2026-04-09T00:00:00.000Z",
        lastEditedTime: "2026-04-09T00:00:00.000Z",
        properties: {
          Status: "Not Started",
          "Due Date": {
            start: "2026-04-12",
            end: null,
            timeZone: null,
          },
        },
        raw: {} as never,
      },
      {
        id: "row_3",
        url: "https://notion.so/row_3",
        title: "Release notes",
        createdTime: "2026-04-09T00:00:00.000Z",
        lastEditedTime: "2026-04-09T00:00:00.000Z",
        properties: {
          Status: "Done",
          "Due Date": {
            start: "2026-04-05",
            end: null,
            timeZone: null,
          },
        },
        raw: {} as never,
      },
    ],
    truncated: false,
  };
}
