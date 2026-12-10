import type { AudienceEvent } from "./audience-event.entity";

export interface Audience {
  track(event: AudienceEvent): void;
}
