# MindSpring - Fix Log

## Syntax / loading
- shoppingtask.js, soundrecall.js: stray literal "\n" text inside code (from a bad patch script) caused SyntaxError; both games failed to load. Fixed.

## Backend (app.py)
- Saving a game session no longer overwrites the patient's PIN, mobile, caregiver, or medication fields with defaults. Only fields present in the session are updated.
- Forgot-PIN / reset: name must match exactly (no substring matching), and if the patient has a registered mobile number, the supplied number must match (403 otherwise). Previously the phone was checked but never enforced.
- A corrupt db.json is copied to db.json.corrupt-<timestamp> before recovery, so it can't be silently overwritten.
- db.json is written atomically (temp file + replace).

## Front end
- app.js: window.MindSpring.navigateToView is now exposed, so the games' Leave/Home buttons return the patient to the home screen (previously they saved but stayed on the game screen).
- app.js: login PIN check no longer accepts any PIN when a profile has no stored PIN; it falls back to the server default 1234.
- database.js: a server rejection during PIN reset is reported as a failure.
- Table Preparation game is now playable: home-screen card, launch, exit-and-save, and cleanup wiring. tablepreptask.js gained exitAndSave().
- index.html: "Connect Devices" button added to the header (its modal already existed), plus a server status dot.

## Known remaining items (not changed)
- Table Preparation card and its in-game text are English only; no Hindi strings added.
- No results/analytics tab yet for Table Preparation (its scores are stored and included in the dashboard summary).
- /api/send-otp trusts the OTP generated in the browser and has no rate limiting.
- PINs are still stored in plain text; admin default PIN is still 9999.
- Legacy profiles without a registered phone can still reset PIN by name only.
- Login name matching is still fuzzy (typo tolerance); shared PINs across patients make this matter.

## Round 3
- gridpuzzle.js: `img` was never declared, so the jigsaw stayed on "preparing" forever. It now creates the Image. Verified: a 2x2 level renders with its pieces.
- Dashboard accuracy: trials with no accuracy result are no longer counted as 100%. If nothing is graded the accuracy shows as no data (0 / "--"), not 100%. Implemented by a shared gradeTrial() helper in app.js.
- shoppingtask.js: every checkout attempt is recorded. Wrong checkouts were previously never saved, so failures were invisible and accuracy looked perfect. Passed checkouts count as 100%; wrong ones as 0%.
- Table Preparation removed from the website: home card, script include, and launch/exit/cleanup wiring. tablepreptask.js is still in the folder but no longer loaded.

## Known dashboard limitation (not changed)
- "Speed" and "Avg latency" use the total time of a level, not the time per response, so they are not true reaction times for multi-step games. Labels or the metric should be revised.
- app.js contains two renderPostGameDashboard definitions; the later one is the one that runs. The earlier one is dead code and can be deleted.

## Round 4: Jigsaw visual style
- Board uses a blue gradient background (light and dark themes) instead of the dark tablet frame.
- Empty slots are translucent with a white contour instead of solid white cut-outs.
- Pieces have a white outline that follows the knobbed edges, plus a soft shadow (also on hover).

## Round 5: Exit button in every game
- The top "Exit" button in the game view now uses the same red pill style as the Shopping/Cooking exit button ("👈 Exit Game" / "खेल छोड़ें (Exit)"). It appears on all nine games and returns to the home screen.
- Shopping and Cooking still have their own exit pill in their stats bar, so those two screens show two exit buttons. Remove the in-game one if you want a single button.

## Daily content (checked, no change)
- Each game has seven daily sets, one per weekday. Content changes each day and repeats weekly. Difficulty levels are fixed and do not change daily.

## Round 6: Daily content (no weekly repeat)
- Old behaviour: each game chose content from a fixed table by weekday, so the same content came back every week.
- New: database.js exposes window.MindSpring.Daily, a date-seeded helper. Content is chosen from the full pool of each game's items using today's date, so it is the same all day and changes at midnight.
- Shopping, memory, odd-one-out, sound, and card match draw each day's items from the full pool of their items. Theme names are chosen by date and never repeat yesterday's.
- Cooking chooses today's recipe per level from that level's full list, never repeating yesterday's.
- Jigsaw: picture order and crop change daily (only three photos exist, so the photos themselves repeat).
- Digit span and spatial span: the daily theme changes by date. Their sequences were already random each session.
- Weekday words are removed from titles, since the content is no longer tied to weekdays.
- Verified: over a year, theme choices never repeat yesterday's and show no fixed weekly cycle.

## Known limits
- Only three jigsaw photos exist, so picture variety is limited to the crop and order. Add photos to increase variety.
- Cooking has seven recipes per level, so a recipe can return after about a week.
- Puzzle titles were written for the original weekday photo sets and may not match the photo (e.g., a "Cute Kitten" title on a Holi photo).
