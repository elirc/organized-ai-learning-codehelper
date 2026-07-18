import { buildNotificationsServiceApp } from "./app.js";
import { notificationsServiceConfig } from "./lib/config.js";

const app = buildNotificationsServiceApp();

app.listen({ port: notificationsServiceConfig.port, host: "0.0.0.0" }).catch((error) => {
  app.log.error(error);
  process.exit(1);
});
