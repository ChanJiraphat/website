# Chan Jiraphat portfolio

Static GitHub Pages portfolio built with plain HTML, CSS, and JavaScript. No build step or external runtime dependencies are required.

## Files

- `index.html`: Page content, semantic structure, and metadata.
- `css/styles.css`: Light and dark theme tokens, responsive layout, and print styles.
- `js/app.js`: Theme toggle, mobile drawer, section observer, email copy button, and portrait fallback.
- `assets/profile-placeholder.svg`: Fallback portrait displayed until `assets/profile.jpg` exists.

## Add your portrait photo

Save your portrait as `assets/profile.jpg`. The page loads `assets/profile.jpg` automatically and falls back to `assets/profile-placeholder.svg` when the file is missing.

- Recommended dimensions: 800 by 1000 pixels (4:5 vertical portrait).
- Supported formats: JPG, PNG, or WebP.
- If you save a PNG or WebP file instead of a JPG, update `src="assets/profile.jpg"` on the portrait `<img>` element in `index.html` to match your filename.

## Preview locally

Run a local static server from the `portfolio` folder:

```bash
python -m http.server 8000
```

Open `http://localhost:8000` in your browser.

## Deploy to GitHub Pages

1. Create a public GitHub repository named `ChanJiraphat.github.io`, or use an existing repository.
2. Copy the contents of the `portfolio` folder (`index.html`, `css/`, `js/`, `assets/`, and `README.md`) to the root of that repository.
3. Commit and push the files to the `main` branch.
4. Open the repository on GitHub, go to **Settings**, then **Pages**.
5. Under **Build and deployment**, set **Source** to **Deploy from a branch**, select `main` and `/ (root)`, then select **Save**.
6. Wait about one minute and open `https://ChanJiraphat.github.io`.
