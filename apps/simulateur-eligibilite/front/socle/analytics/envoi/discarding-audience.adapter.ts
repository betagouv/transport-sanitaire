import type { Audience } from "./audience.port";

export class DiscardingAudience implements Audience {
  track(): void {}
}
