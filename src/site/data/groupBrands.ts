/**
 * The company behind APTCODER and its brands. Shown quietly in the footer and in the home page's
 * structured data, so search engines can connect the three sites to one company.
 */
export const GROUP_COMPANY = "SNN EDUWORLD Private Limited";
/** How the company is named in the footer line. */
export const GROUP_COMPANY_SHORT = "SNN Eduworld Pvt Ltd";

export const groupBrands = [
  // aptcoder.com currently answers HTTP 521, so APTCODER points at the live site for now.
  { name: "APTCODER", domain: "newweb.aptcoder.com", url: "https://newweb.aptcoder.com/" },
  { name: "Kaushal Hub", domain: "kaushalhub.in", url: "https://kaushalhub.in/" },
  { name: "Edubate", domain: "edubate.in", url: "https://www.edubate.in/" },
] as const;
