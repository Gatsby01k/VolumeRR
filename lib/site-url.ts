/** Used when neither the owner nor the host names an address. */
const publicAddress = "https://volume-rr.vercel.app";

/**
 * Full address of the site for link cards, canonical links and the sitemap.
 * Other services read them, so localhost never counts, even if a local
 * environment file was copied to the server. Vercel's production domain follows
 * a custom domain without a change here.
 */
export function siteAddress(chosen?: string, vercelDomain?: string) {
  if (chosen && !chosen.includes("//localhost")) return new URL(chosen).origin;
  return vercelDomain ? `https://${vercelDomain}` : publicAddress;
}

export const siteUrl = siteAddress(
  process.env.NEXT_PUBLIC_SITE_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
);
