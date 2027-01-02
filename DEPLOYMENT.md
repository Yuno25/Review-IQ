# ReviewIQ private preview

## 1. Isolate the preview

Use Node 22 and the folder containing package.json as the project root. This folder is inside a larger Git workspace. Upload only the Review-IQ project, or use its isolated source archive. Never upload the parent folder, local .env, logs, database exports or .next.

Create or link a Vercel project with the Next.js preset. Check Settings → Deployment Protection and enable Vercel Authentication for preview deployments before uploading. Use Preview, not Production. Configure a stable protected hostname for OAuth. Sign in and start OAuth on that exact hostname so the state cookie returns to the same host.

## 2. Create a dedicated empty Neon database

Use a new database or branch with no existing application tables. Run these commands in PowerShell from the project root after installing dependencies with npm.cmd ci. Set the connection through a masked prompt to keep it out of shell history.

```powershell
$connection = Read-Host 'Neon direct PostgreSQL URL with SSL' -AsSecureString
if (!$connection.Length) { throw 'No database URL supplied' }
$previous = $env:DATABASE_URL
try {
  $env:DATABASE_URL = [Net.NetworkCredential]::new('', $connection).Password
  if (([uri]$env:DATABASE_URL).Host -notlike '*.neon.tech') { throw 'Expected a Neon host' }
  npm.cmd run db:deploy
  if ($LASTEXITCODE) { throw 'Migration failed' }
} finally {
  $env:DATABASE_URL = $previous
  $connection.Dispose()
}
```

This applies all pending migrations, including the initial schema and repository scan history. Do not run the seed script. It deletes application records. Do not run the initial migration on an existing database created with db:push without baselining it first.

## 3. Set Vercel environment variables for Preview

| Name | Value |
| --- | --- |
| NEXT_PUBLIC_APP_URL | Exact protected HTTPS origin, without a trailing slash |
| DATABASE_URL | Pooled Neon PostgreSQL URL with SSL for the migrated database |
| REDIS_URL | Upstash TLS Redis connection string beginning with rediss://, not the REST endpoint |
| PREVIEW_GITHUB_IDS | Comma-separated numeric GitHub user IDs allowed to sign in |
| GITHUB_CLIENT_ID | Dedicated preview OAuth app client ID |
| GITHUB_CLIENT_SECRET | Dedicated preview OAuth app secret |
| JWT_SECRET | Independent random 32-byte hex string |
| GITHUB_TOKEN_KEY | Another independent random 32-byte hex string for stored GitHub tokens |
| GROQ_API_KEY | Preview AI service key with access to the selected model |

Generate each random value separately with PowerShell. Paste into the Vercel settings and clear your clipboard after use.

```powershell
node.exe -p "require('node:crypto').randomBytes(32).toString('hex')" | Set-Clipboard
```

Keep GITHUB_TOKEN_KEY stable. Replacing it makes existing stored OAuth tokens unreadable until users sign in again. JWT_SECRET rotation invalidates sessions. Do not reuse development secrets. To find your numeric GitHub ID, read the id field at https://api.github.com/users/YOUR_USERNAME.

Register the GitHub OAuth app with the exact preview origin as its homepage and append `/api/auth/callback/github` for the callback URL. If you need the preview hostname first, make an initial protected preview with sign-in disabled, then set the variables and redeploy.

## 4. Deploy and verify

```powershell
npx.cmd vercel login
npx.cmd vercel link
npx.cmd vercel deploy
```

Choose the intended project and scope. Use the default npm run build command. Do not use --prod for this private preview. Redeploy after changing environment variables.

- Check the preview in a signed-out browser. Vercel should require authentication before the homepage is visible.
- Open the configured hostname, sign in with an allowed GitHub account and connect a disposable project.
- Run a repository review and check that progress and the final report appear. A review sends code excerpts to the AI provider and may consume paid quota.
- The PR dashboard uses imported pull requests. Connecting a repository alone does not import them. Leave GITHUB_WEBHOOK_SECRET and REVIEW_WORKER_ENABLED unset for the initial private preview. Protected previews may block GitHub webhook delivery.
- Checkout, invitations and automatic background reviews are not included.

## Repository scan history

For an existing Neon database already managed by Prisma migrations, reuse the masked PowerShell block in section 2 with its direct URL. Keep the existing database. Apply the 20270102000000_repository_reviews migration with `npm run db:deploy` against the intended database before releasing this version. The build regenerates Prisma Client. Previous in-browser reports cannot be backfilled.

Each run stores its report, file paths, commit, model, prompt version and metrics in the workspace. Source excerpts are sent for inference but are not stored separately. Generated findings may quote code. Removing the repository deletes its scans. After deployment, run a new scan and open it from Reviews.

For an existing local installation, keep your original .env and continue with npm.cmd run dev. Production-mode sign-in requires the HTTPS preview settings above.
