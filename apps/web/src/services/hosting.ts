/** True in the GitHub Pages build, where there is no server and data stays in the browser. */
export const BROWSER_ONLY = import.meta.env.MODE === 'pages';
/** Public files, wherever the site is mounted. */
export const asset = (path: string) => import.meta.env.BASE_URL + path.replace(/^\//, '');
