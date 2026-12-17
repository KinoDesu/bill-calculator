const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
const appDeepLink = process.env.EXPO_PUBLIC_APP_DEEP_LINK;

if (!apiBaseUrl) {
  throw new Error("EXPO_PUBLIC_API_BASE_URL não configurada!");
}

if (!appDeepLink) {
  throw new Error("EXPO_PUBLIC_APP_DEEP_LINK não configurada!");
}

export const environment = {
  apiBaseUrl,
  appDeepLink,
};