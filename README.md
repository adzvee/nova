# Nova
A goal tracker you talk to normally. Type "gym 3 times a week", "do 70,000 steps a week" or "read Dune by March" and it works out the number, the unit, the time and how to count it. Daily things sit on shelves, everything else gets a flower in a koi pond that opens as you get closer, and whatever you log becomes a scrapbook.

React and TypeScript, built with Vite, installable from the browser to a phone's home screen. Everything is saved on the device first and works offline. People on the guest list can sign in to keep a copy online, in Supabase. It's encrypted on the phone first, so only their password or recovery code opens it. Reminders work without an account, and their wording is encrypted too. Nobody's goals, logs, photos or recordings are ever part of this repository.

- `app/src/lib/parse.ts` turns a sentence into a goal
- `app/src/lib/model.ts` counts: what's done, what's left, what's finished. It's always worked out from the logs
- `app/src/lib/units.ts`, `dates.ts` units and dates
- `app/src/lib/badges.ts` badges, by totals
- `app/src/lib/store.ts`, `cloud.ts` saving on the phone, and keeping an account in step with it
- `app/src/lib/lock.ts` encrypting what goes online
- `app/src/lib/remind.ts`, `push.ts`, `app/server/remind.ts` what to remind someone of and when, and sending it
- `app/src/lib/migrate.ts` brings everything over from the first version
- `app/src/ui` screens, `app/src/art` drawings and colours

The code is in `app`. What people open is the built version beside it.

In `app`: `npm install`, then `npm run dev` to work on it, `npm test` to check it, `npm run build` to make the version people use.
