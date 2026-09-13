# Privacy policy draft — V.A.N.E.C.K.

**Status:** Draft for Phase 1 MVP  
**Last updated:** 2026-07-21

## Who we are

V.A.N.E.C.K. is a mobile assistant that helps you control your Android phone by voice or text and answers questions from a local knowledge base.

## Data processed on your device

- Chat messages and task history (SQLite on device)
- Accessibility UI tree snapshots while executing a task you requested
- Contacts you configure for SOS
- Optional location suffix for emergency SMS (when permission granted)

## Data we do not send to the cloud (Phase 1)

- Accessibility UI trees
- Message contents
- Mobile Money PIN / OTP (never captured or filled automatically)

## Permissions

| Permission | Why |
|------------|-----|
| Accessibility | Read screen / simulate gestures for requested tasks |
| SMS | Send messages and SOS alerts you confirm |
| Phone | Dial / USSD after confirmation |
| Location | Append approximate position to SOS SMS |
| Contacts (optional) | Resolve names to phone numbers |

## Your controls

- Disable AccessibilityService anytime in Android Settings
- Cancel any critical action confirmation dialog
- Uninstall the app to delete local data

## Contact

privacy@vaneck.cm (placeholder — replace before Play Store launch)
