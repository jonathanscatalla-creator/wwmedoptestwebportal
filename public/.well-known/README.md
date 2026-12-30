# Digital Asset Links (TWA / Google Play Readiness)

Before publishing a Trusted Web Activity (TWA) via **PWABuilder** or **Bubblewrap** to the Google Play Store:

1. Replace `"ph.wwme.dop.portal"` in `assetlinks.json` with your chosen Android `applicationId` / package name.
2. Replace `"REPLACE_WITH_GOOGLE_PLAY_APP_SIGNING_SHA256_FINGERPRINT"` with the SHA-256 certificate fingerprint from **Google Play Console → Setup → App signing** (or your local upload keystore during internal testing).
3. Deploy to your live HTTPS domain and verify `https://<your-domain>/.well-known/assetlinks.json` returns HTTP `200` with `Content-Type: application/json`.
