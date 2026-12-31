# PixelProTech Video Studio

Prompt to video: Cloudflare Workers AI writes the script, JSON2Video renders it.

## Deploy
1. Push every file (including `.assetsignore`) to the root of a repository.
2. Cloudflare: Workers & Pages, create a Worker, import the repository, deploy.
3. In the Worker's settings add two secrets: `JSON2VIDEO_API_KEY`, `ADMIN_PASSWORD`.
4. Open the Worker URL on Android in Chrome and install the app.

Command line: `npx wrangler deploy`, then `npx wrangler secret put <NAME>`.

Never commit keys. GitHub Pages alone will not work: the app needs the Worker.
