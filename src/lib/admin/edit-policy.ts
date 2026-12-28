// Fixed academy configuration is changed only through a reviewed release.
export const isFixedTaxonomy = (resource: string) => resource === "stages" || resource === "grades";
export const isFixedPage = (page: unknown, block: unknown) =>
  page === "about" && (block === "vision" || block === "mission" || block === "goals");
export const isFixedRequestConfig = (resource: string) => resource === "privacy" || resource === "templates";
