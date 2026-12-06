import { redirect } from "@sveltejs/kit";
import type { RequestHandler } from "./$types.js";

export const GET: RequestHandler = ({ params, url }) => {
  const query = new URLSearchParams(url.searchParams);
  if (params.identifier !== "0") {
    query.set("identifier", params.identifier);
  }

  return redirect(308, `/p/${encodeURIComponent(params.username)}${query.size ? `?${query}` : ""}`);
};
