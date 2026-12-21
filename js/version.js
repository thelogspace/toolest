// The app's name, version and where it runs: small, so startup does not load the release notes and legal texts (js/about.js).
export const APP_NAME = 'Toolest';
export const SLOGAN = 'The Best Toolset';
export const APP_VERSION = '1.0.83';
export const LEGAL_CONTACT = 'info@logspace.xyz';
export const SITE_URL = 'https://thelogspace.github.io/toolest/';
// The store app: these same files inside an iOS or Android app shell (not an http(s) page, or a Capacitor
// shell, which serves them from https://localhost). Its files come with the app, so there is no install
// step and no service worker, and files are saved through the system share sheet.
export const IN_APP = typeof location === 'object' && (!/^https?:$/.test(location.protocol) || !!globalThis.Capacitor?.isNativePlatform?.());
