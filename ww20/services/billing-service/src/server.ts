import { buildBillingServiceApp } from "./app.js";
import { billingServiceConfig } from "./lib/config.js";

const app = buildBillingServiceApp();

app.listen({ port: billingServiceConfig.port, host: "0.0.0.0" }).catch((error) => {
  app.log.error(error);
  process.exit(1);
});
