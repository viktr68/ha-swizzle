// What the panel asks the server for (websocket commands `swizzle/*`, SPEC §3).

export interface Hass {
  locale?: { language?: string };
  language?: string;
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
}

/** Who can edit (SPEC §10). The server decides; the panel only hides. */
export interface Access {
  read_only: boolean;
  admin: boolean;
}

/** Everything the panel shows, in one go. The record types come with the features that use them. */
export interface SwizzleData {
  settings: Record<string, unknown>;
  access: Access;
}

export const api = {
  data: (hass: Hass) => hass.callWS<SwizzleData>({ type: "swizzle/data" }),
};
