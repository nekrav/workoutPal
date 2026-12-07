# RepBreak privacy disclosure guidance (nonpublic)

Reviewed against the repository and official documentation on October 24, 2026. This is implementation guidance, not legal certification. Re-check the exact release build and every bundled third-party SDK before publishing disclosures.

## App Store Connect

Apple requires both a public privacy-policy URL and separate App Privacy answers. The policy URL does **not** populate or correct the App Privacy labels. Apple says disclosures must include the developer's practices and those of integrated third-party partners, match the version currently shipped, and stay current.

Review at least these candidate categories against the submitted build:

| Candidate Apple data type | Repository basis | Likely disclosure question |
| --- | --- | --- |
| Contact Info → Email Address | Optional account signup/login and server user record | Linked to identity for account management and app functionality. |
| User Content → Other User Content | Custom exercise text and optional recovery notes can be synced | Confirm which sync fields are enabled. |
| Health & Fitness → Fitness | Activity, plans, assessment, limitations, pain/energy check-ins, and progress | Classify conservatively; no HealthKit integration was found. |
| Purchases → Purchase History | Store proof verification and server entitlement record | App functionality and fraud prevention; stores handle payment-card details. |
| Identifiers → User ID | Account ID and authenticated sync ownership | Linked to identity for app functionality. |
| Identifiers → Device ID | Google Mobile Ads may access advertising or app/device identifiers | Determine tracking status from actual ad, ATT, consent, and SDK configuration. |
| Usage Data → Product Interaction / Advertising Data | Google disclosures include app/ad interactions and viewed ads | Applies when advertising is active. |
| Diagnostics → Performance / Other Diagnostic Data | Google disclosures include launch time, hangs, energy use, and diagnostics | Confirm any additional logging SDKs in the archive. |
| Location → Coarse Location | Google says IP address may estimate general location | Applies when Google Mobile Ads requests occur. |

Do not select “data not collected” merely because core workout data begins on-device. Optional account sync, leaderboard, purchase verification, server request handling, and active advertising can change the answer. Conversely, do not disclose future ad behavior as active for an already-published version whose production ad configuration is dormant; labels must match the shipped build.

No HealthKit code or entitlement was found. Do not disclose HealthKit access unless it is added. Device-local notifications and native video processing/sharing are not uploads to the RepBreak server, but permission prompts and user-selected destination apps still require accurate review.

## Account deletion gap

The backend supports administrator/operator deletion with cascading account-linked records. The mobile client does not currently expose an in-app self-service deletion flow. Publishing this policy does not add that feature or by itself satisfy any store rule requiring deletion initiation inside an app that supports account creation. Resolve and test that separately before submission if required.

## Advertising checks before release

- Production ad-unit IDs are placeholders in the inspected tree, so release advertising is dormant under the current configuration. Re-check before submission.
- Review the SDK privacy manifest/report and Google's current disclosure for the exact shipped native SDK. The inspected lockfile includes React Native Google Mobile Ads 12.5.0 and Google Mobile Ads SDK 10.14.0.
- ATT denial must keep personalized/cross-app tracking unavailable; it does not mean non-personalized or limited ads collect no data.
- Non-personalized ads may still use cookies or mobile identifiers for frequency capping and aggregated reporting.
- Verify consent, privacy options, regional behavior, ad-free behavior, and actual release-candidate network traffic.

## Primary references

- Apple, [Manage app privacy](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy)
- Apple, [App privacy reference](https://developer.apple.com/help/app-store-connect/reference/app-information/app-privacy)
- Google, [Google Play data disclosure for Mobile Ads](https://developers.google.com/admob/android/privacy/play-data-disclosure)
- Google, [iOS privacy strategies](https://developers.google.com/admob/ios/privacy/strategies)
- Google, [Ad serving modes](https://developers.google.com/admob/ios/privacy/ad-serving-modes)
