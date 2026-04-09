# Architecture

```mermaid
flowchart LR
  U[User in Claude] --> T[show_database tool]
  T --> S[MCP server]
  S --> N[Notion client]
  N --> A[Python schema analyser]
  A --> S
  S --> R[ui://notion-lens/table]
  R --> I[Single file React iframe]
  I --> C[tools/call update_row]
  C --> S
  S --> P[Notion pages.update]
  S --> B[Cached bootstrap state]
  I --> M[ui/update-model-context]
  M --> H[Host model context]
```
