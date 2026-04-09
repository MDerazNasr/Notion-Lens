import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerResources, registerTools } from "./tools.js";

export function createServer(): McpServer {
  const server = new McpServer({
    name: "notion-lens",
    version: "1.0.0",
  });

  registerTools(server);
  registerResources(server);

  return server;
}

export async function startServer(): Promise<void> {
  const server = createServer();
  const transport = new StdioServerTransport();

  await server.connect(transport);
}

const entryFile = process.argv[1];
const isMainModule = entryFile
  ? import.meta.url === new URL(entryFile, "file:").href
  : false;

if (isMainModule) {
  startServer().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);

    process.stderr.write(`${message}\n`);
    process.exit(1);
  });
}
