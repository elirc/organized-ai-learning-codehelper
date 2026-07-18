import { buildUsersServiceApp } from "./app.js";
import { usersServiceConfig } from "./lib/config.js";

const app = buildUsersServiceApp();

app.listen({ port: usersServiceConfig.port, host: "0.0.0.0" }).catch((error) => {
  app.log.error(error);
  process.exit(1);
});
