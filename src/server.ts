import { loadConfig } from "./config";
import { createDatabase } from "./db";
import { createApp } from "./app";

const config = loadConfig();
const db = createDatabase(config.databasePath);
const app = createApp({ db, baseUrl: config.baseUrl });

const server = app.listen(config.port, () => {
  console.log(`[server] ouvindo em ${config.baseUrl} (porta ${config.port})`);
});

function shutdown(signal: string): void {
  console.log(`[server] ${signal} recebido, encerrando.`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
