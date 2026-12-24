export type SitePage = {
  path: string;
  indexable: boolean;
  changefreq: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority: number;
};

export function sitePages(): SitePage[];
/** [old address, new page path] pairs. */
export function oldPages(): [string, string][];
export function siteUrl(): string;
