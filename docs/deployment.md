# Deployment

GitHub Pages serves the Vite output from [kmkrworks/project-glyph](https://github.com/kmkrworks/project-glyph). The workflow at `.github/workflows/pages.yml` builds and tests the application, uploads the `dist` artifact and deploys verified pushes on `main` to the `github-pages` environment. The GitHub Pages source is GitHub Actions. [Pages configuration documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

With a standalone static host, run `npm ci` and `npm run build`, then publish `dist/`. The Vite build uses relative assets. If you deploy to a different public origin, update the canonical and Open Graph URLs in `index.html` and the URLs in `public/robots.txt` and `public/sitemap.xml`.

The public GitHub Pages deployment has no mandatory paid service or recurring application infrastructure cost under the current public repository plan and host limits.
