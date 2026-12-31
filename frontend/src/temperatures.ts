// How cold it is at each place, live (SPEC §6c). One subscription for everything on the page, apart from Swizzle's
// data, so that a fridge that hums along never makes the screens be drawn again.

import type { Hass } from "./api.ts";

type Connection = NonNullable<Hass["connection"]>;
/** In °C by place. A place without a figure isn't in it. Undefined until the server has answered. */
export type Places = Record<string, number> | undefined;
type Listener = (places: Places) => void;

/** How long to go on without a listener: going to another screen is no reason to ask anew. */
const LINGER_MS = 30_000;

interface Channel {
  places: Places;
  listeners: Set<Listener>;
  stop: Promise<() => void>;
  timer?: ReturnType<typeof setTimeout>;
}
const channels = new Map<Connection, Channel>();

function open(connection: Connection): Channel {
  const listeners = new Set<Listener>();
  const heard = ({ places }: { places: Record<string, number> }) => {
    channel.places = places;
    for (const one of listeners) one(places);
  };
  const channel: Channel = { places: undefined, listeners, stop: connection.subscribeMessage(heard, { type: "swizzle/temperatures" }) };
  channels.set(connection, channel);
  // Refused, as by a server that is older than this page: asked again by whoever comes next.
  channel.stop.catch(() => channels.delete(connection));
  return channel;
}

/** Calls back now and at every change. Returns what ends it. */
export function followTemperatures(connection: Connection, listener: Listener): () => void {
  const channel = channels.get(connection) ?? open(connection);
  clearTimeout(channel.timer);
  channel.listeners.add(listener);
  listener(channel.places);
  return () => {
    channel.listeners.delete(listener);
    if (channel.listeners.size) return;
    clearTimeout(channel.timer);
    channel.timer = setTimeout(() => {
      if (channels.get(connection) === channel) channels.delete(connection);
      void channel.stop.then((stop) => stop()).catch(() => undefined);
    }, LINGER_MS);
  };
}
