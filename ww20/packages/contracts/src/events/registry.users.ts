import { userInvitedEventV1Schema } from "./user-events.js";

export const userEvents = [
  {
    eventName: "platform.user.invited",
    schemaVersion: 1,
    schema: userInvitedEventV1Schema
  }
];
