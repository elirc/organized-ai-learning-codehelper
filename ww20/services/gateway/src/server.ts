import { buildGatewayApp } from "./app.js";
import { gatewayConfig } from "./lib/config.js";

const app = buildGatewayApp();

app.listen({ port: gatewayConfig.port, host: "0.0.0.0" }).catch((error) => {
  app.log.error(error);
  process.exit(1);
});
