# Sveltia CMS (`/admin/`)

This site ships with [Sveltia CMS](https://github.com/sveltia/sveltia-cms) at `/admin/`, editing Markdown content, uploads (`assets/uploads/`), and `_data/*.yml` directly in GitHub.

## Option A — 1-Minute Login (Fine-Grained Personal Access Token)

No extra server or worker needed:

1. Go to **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
2. Click **Generate new token**:
   - **Repository access**: *Only select repositories* → `anshuman3kdka/anshuman3kdka.github.io`
   - **Permissions → Repository permissions → Contents**: **Read and write**
3. Open `https://www.anshuman3kdka.in/admin/`.
4. Choose **Sign In with Token** and paste the token. Sveltia stores it locally in your browser.

## Option B — One-Click GitHub OAuth Button (Cloudflare Worker)

If you prefer a normal **Sign In with GitHub** button:

1. Deploy the official [`sveltia-cms-auth`](https://github.com/sveltia/sveltia-cms-auth) Cloudflare Worker and follow its README to register a GitHub OAuth App.
2. Uncomment `base_url` inside [`admin/config.yml`](config.yml) and set it to your deployed Worker URL:
   ```yaml
   backend:
     name: github
     repo: anshuman3kdka/anshuman3kdka.github.io
     branch: main
     base_url: https://your-sveltia-auth-worker.workers.dev
   ```
3. Commit and push. Reload `/admin/` and use **Sign In with GitHub**.
