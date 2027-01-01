# Privacy Policy & Terms Draft

## Privacy-First Architecture

- **Local-First Default**: Personal health logs (meals, water, steps, workouts, weights, measurements) are stored exclusively in your browser's IndexedDB database.
- **No Required Account**: You can use the tracker without creating an account or sharing your email address.
- **Optional Encrypted Backups**: Client-side backups are encrypted in the browser with AES-256-GCM and PBKDF2-SHA256 before export. Your passphrase is never sent to or stored by the server.
- **Consent-Gated Server Requests**: Food photo estimation and optional AI coaching only run when you explicitly grant consent and click the action button. Requests are processed statelessly (`store: false`).
- **No Advertising Trackers**: Health records are never sent to advertising networks.

## Terms & Medical Disclaimer

- BMI, BMR, TDEE, calorie targets, macro splits, Daily Tracking Scores, transformation date estimates, and reference food values are informational approximations and **not medical advice or clinical diagnoses**.
- Reference food entries draw from approximate published sources (IFCT 2017 / USDA FoodData Central / Open Food Facts). Always verify nutrition labels on packaged foods.
- Consult a qualified healthcare provider before starting aggressive calorie restriction or intensive exercise programs.

## Security Reporting

No software system can be guaranteed unhackable. If you discover a security issue, please report it privately to the deployment administrator rather than posting personal data publicly.
