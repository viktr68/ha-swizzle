// The host's side of the guest pages (SPEC §7b): the websocket commands of websocket_guest.py and the link.
// Shared, like that file; only DOMAIN is the product's.

import type { Hass } from "../api";

export const DOMAIN = "swizzle";

/** One that is on. */
export interface GuestPage<O> {
  /** Where it is, in the product's own sense: one at a time at each place. */
  place: string;
  /** The product's own choices for it. */
  options: O;
  /** Its link works from the internet. */
  remote: boolean;
  started_at: string;
  ends_at: string;
}

export interface GuestStatus<O> {
  pages: GuestPage<O>[];
  hours: number[];
  default_hours: number;
  /** An admin has allowed the remote address, and Home Assistant has one. */
  remote_allowed: boolean;
  remote_address: boolean;
  /** The other integration has a guest page on, to link to. */
  other: boolean;
}

export interface GuestLinks {
  link: string;
  large: string;
  tv: string;
}

const command = (name: string) => `${DOMAIN}/guest_page/${name}`;

export const guestHostApi = {
  status: <O>(hass: Hass) => hass.callWS<GuestStatus<O>>({ type: command("status") }),
  start: <O extends object>(hass: Hass, options: O, hours: number, remote: boolean) =>
    hass.callWS<GuestStatus<O>>({ type: command("start"), options, hours, remote }),
  end: <O>(hass: Hass, place: string) => hass.callWS<GuestStatus<O>>({ type: command("end"), place }),
  letIn: (hass: Hass, place: string, short: string) => hass.callWS<void>({ type: command("let_in"), place, short }),
  view: <V>(hass: Hass, options: object, language: string) => hass.callWS<V>({ type: command("view"), options, language }),

  /** The link holds the code, so it comes over HTTP: Home Assistant can log what goes over the websocket. Null: nothing runs there. */
  async links(hass: Hass, place: string): Promise<GuestLinks | null> {
    const response = await hass.fetchWithAuth(`/api/${DOMAIN}/guest_link?place=${encodeURIComponent(place)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(response.statusText || String(response.status));
    const links = (await response.json()) as GuestLinks;
    // Without an address of its own Home Assistant gives paths; the one the panel is open on goes in front.
    const base = (hass.auth?.data?.hassUrl || window.location.origin).replace(/\/+$/, "");
    const full = (address: string) => (address.startsWith("/") ? base + address : address);
    return { link: full(links.link), large: full(links.large), tv: full(links.tv) };
  },
};
