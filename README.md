# Notion Lens

Demo GIF: record a 30 second Claude Desktop flow and replace this line with the asset once a real Notion workspace is wired end to end.

Notion Lens is an MCP app that lets Claude open a shared Notion database as a compact editable table. The server resolves Notion database metadata, maps schema into UI editor configs, serves a single file iframe app, and sends model context updates back to the host after every successful edit so Claude can react without extra user input.

## Installation

### Local clone

```bash
npm install
python3 -m venv .venv
source .venv/bin/activate
pip install -r schema-analyser/requirements.txt
```

### Run with a local checkout

```bash
export NOTION_TOKEN=secret_xxx
npm run build
npm run build:ui
npm run test
npm run test:python
npm start
```

### Run with npx

```bash
npx tsx src/server/index.ts
```

## Configuration

Set `NOTION_TOKEN` to a Notion integration token that has the target database shared with it. The app keeps `database_id` as the external contract, resolves the active `data_source_id` internally, and only allows iframe network access to `https://api.notion.com`.

## Architecture

The high level flow is documented in [docs/architecture.md](/Users/mderaznasr/conductor/workspaces/notion-lens/accra/docs/architecture.md).

## Notes

- `dist/ui.html` is a self contained iframe bundle built with Vite single file output.
- The UI bundle currently builds to `161.62 kB`, which stays within the spec limit.
- `update_row` writes to Notion, updates cached bootstrap state, and emits a natural language context summary through `ui/update-model-context`.
