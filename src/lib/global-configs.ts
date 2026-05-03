export const COBUILD_DOMAIN = "cobuild.ch";

export const isCobuildDomain = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }
  return window.location.hostname.includes(COBUILD_DOMAIN);
};
