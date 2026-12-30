// Files in and out (SPEC §11a): a download goes by an address that is signed for a minute, since a link
// can't log in, and an upload is the file as it is.

import type { Hass, Look } from "./api";
import { language } from "./i18n/index.ts";

const SIGNED_FOR = 60; // seconds

export async function download(hass: Hass, what: string, options: Record<string, string>): Promise<true> {
  const { path } = await hass.callWS<{ path: string }>({ type: "auth/sign_path", path: `/api/swizzle/export/${what}?${new URLSearchParams(options)}`, expires: SIGNED_FOR });
  const link = document.createElement("a");
  link.href = path;
  link.download = "";
  document.body.append(link);
  link.click();
  link.remove();
  return true;
}

/** Have the server look at a file. Nothing is written yet. */
export async function lookAt(hass: Hass, file: File): Promise<Look> {
  const answer = await hass.fetchWithAuth!(`/api/swizzle/import?language=${encodeURIComponent(language())}`, { method: "POST", body: file });
  if (answer.ok) return answer.json();
  const said = await answer.json().catch(() => ({}));
  throw { message: answer.statusText, ...said, translation_domain: "swizzle", translation_key: said.translation_key ?? (answer.status === 413 ? "import_too_big" : undefined) };
}
