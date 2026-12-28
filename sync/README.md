# Sonim Messages — synchronization infrastructure

The first deployment validates Cloudflare credentials, provisions a private D1 database, and publishes a health endpoint and informational landing page. It does not transmit or store phone data.

Deployment: GitHub Actions → Deploy Sonim Sync. Repository secrets: CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. The workflow uses an existing database of the exact configured name or creates one. No R2 bucket, paid plan, custom domain or DNS changes are required for this phase.

Security gates before enabling synchronization: authenticated owner enrollment, device pairing, revocation, end-to-end authenticated encryption with client-held keys, explicit phone opt-in, replay protection and idempotent outbound commands, storage quotas, and device-side send confirmation/status. The current build deliberately exposes no message APIs. The existing APK is unchanged.

## Pairing preview
Set SONIM_SYNC_SETUP_SECRET (64 lowercase hex characters) in Actions secrets. This commit triggers deployment so Wrangler installs the secret. Open Messaging > Settings > Linked devices, enroll using that secret, then generate a one-time code and enter it at the Worker website. The code contains a random ticket and a client-generated encryption key, separated by a dot. Only the ticket is sent to the API. Browser credentials are tab-session-only for now. Phone credentials are encrypted using Android Keystore. Revocation blocks further API use but cannot erase data already held by a browser; future message sync will need key rotation and an explicit opt-in. Losing phone credentials requires an administrative recovery procedure, not yet implemented. No SMS data or remote send endpoint is enabled.
