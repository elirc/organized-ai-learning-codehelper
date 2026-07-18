import { PrismaClient } from "@prisma/client";

import { billingServiceConfig } from "./config.js";

export const billingDb = new PrismaClient({
  datasourceUrl: billingServiceConfig.databaseUrl
});
