import { PrismaClient } from "@prisma/client";

import { usersServiceConfig } from "./config.js";

export const usersDb = new PrismaClient({
  datasourceUrl: usersServiceConfig.databaseUrl
});
