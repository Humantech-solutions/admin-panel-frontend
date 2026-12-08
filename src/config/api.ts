export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://apis.admin.hutechsolutions.in";

export const PROD_BACKEND_URL = "https://apis.admin.hutechsolutions.in";
export const PROD_FRONTEND_URL = "https://admin.hutechsolutions.ai";
export const PROD_SCRIPT_URL = "https://apis.admin.hutechsolutions.in/crm-embed.js";

// Lets resume analysis run on a different backend, e.g. a local one before it is deployed.
export const ANALYSIS_API_URL = process.env.NEXT_PUBLIC_ANALYSIS_API_URL || API_BASE_URL;

export const RECRUITPRO_URL = (
  process.env.NEXT_PUBLIC_RECRUITPRO_URL || "https://recruitpro.hutechsolutions.in"
).replace(/\/+$/, "");
