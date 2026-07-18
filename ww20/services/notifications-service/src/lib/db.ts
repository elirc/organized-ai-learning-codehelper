import { PrismaClient } from "@prisma/client";

import { notificationsServiceConfig } from "./config.js";

export const notificationsDb = new PrismaClient({
  datasourceUrl: notificationsServiceConfig.databaseUrl
});
