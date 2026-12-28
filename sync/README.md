# Sonim Messages — synchronization infrastructure

The first deployment validates Cloudflare credentials, provisions a private D1 database, and publishes a health endpoint and informational landing page. It does not transmit or store phone data.

Deployment: GitHub Actions → Deploy Sonim Sync. Repository secrets: CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. The workflow uses an existing database of the exact configured name or creates one. No R2 bucket, paid plan, custom domain or DNS changes are required for this phase.

Security gates before enabling synchronization: authenticated owner enrollment, device pairing, revocation, end-to-end authenticated encryption with client-held keys, explicit phone opt-in, replay protection and idempotent outbound commands, storage quotas, and device-side send confirmation/status. The current build deliberately exposes no message APIs. The existing APK is unchanged.
