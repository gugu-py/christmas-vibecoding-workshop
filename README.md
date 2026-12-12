# Christmas Vibe Coding Workshop

A starting point for building a festive creative coding project with a coding agent.

1. Select **Use this template → Create a new repository** on GitHub, then clone your new repository.
2. Browse the [workshop resources](christmas-vibe-coding-resources.md) ([PDF version](christmas-vibe-coding-resources.pdf)) to pick a tool, a visual style, or an interaction to try.
3. Build your project in a folder such as `project/` if you want to commit it. Use `playground/` for local experiments that should stay out of Git. Create it locally with `mkdir -p playground` if needed.

Keep API keys out of Git. Store them in a local `.env` file or configure them directly in your coding agent.

## Example project

`project/` holds a complete, self-contained 3D winter scene (Three.js, no build step). Open `project/index.html` in a browser to view it locally.

## Deploy

The repo is a static site served by Cloudflare Workers (see `wrangler.jsonc`):

```sh
./deploy.sh        # npx wrangler deploy
```
