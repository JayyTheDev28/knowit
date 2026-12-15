# Help & Tutorials

Open **Settings → Help & Tutorials** in the personal workspace. First-time invitations are optional. A question-mark control beside the folder, question format, study mode or results controls opens the relevant guide. Sessions stay quiet unless the learner starts a guide. A learner can pause at any step, skip a guide, replay it, restart the introductory sequence, or turn off automatic invitations.

Guides use the real workspace. The learner chooses the folder name, reviewer, question and answer. A failed save leaves the instruction open. Study guides require compatible material. Mistake review requires a completed session with an incorrect graded answer. A missing target offers guidance and an exit. The administration guide covers six read-only destinations and requires the existing administrator and MFA checks.

**Smart Learn** starts on Daily review. Pick a focus, inspect the mastery key, start a review and record one response. **Recall ratings** starts on an unanswered flashcard. Reveal the back and rate your recall. These actions use real personal material and save normal learning progress.

**Read your progress** starts on Progress. Change the date or reviewer filter, inspect the chart, select a mastery stage and pick a calendar day. Select a range with saved answers to follow the chart step. **Explore achievements** starts on Achievements. Choose a filter and open a collectible. Close the details to finish the guide. The two guides use separate progress keys and leave earlier guide versions unchanged.

## Register a guide

1. Add a definition in `web/src/tutorials/guides.ts`. Give it a stable ID, feature group, title and a short sequence of steps. Use the existing format and mode registries for features with multiple variants. Each registered guide uses a supplied cat.
2. Give the real control a stable ID or accessible selector. Specify the route, target and a short instruction using the visible control name. A dynamic reviewer or session must belong to the learner. Link to the library or Study when they need to choose one.
3. For a state-changing step, give it an action name and emit `tutorialAction(name)` only after the normal operation succeeds. For a local interaction, emit on the actual interaction. Keep guides independent of database mutation functions. For explanatory steps, Next becomes available when the target exists.
4. Add a contextual hint or first-visit invitation at the point of use. Reserve space for the companion and test the target with keyboard, touch and motion reduction. Future features should ship their guides with the feature.
5. Increment that guide's version when the meaning or order of steps changes. Other guides retain their progress. Exercise pause, replay, an unavailable target, and at least one real success and failure in the local browser fixtures.

## Storage and verification

The signed-in account's `profiles.preferences.tutorials` holds versioned entries, last steps, active guide, first-visit invitations and the suggestion preference. A missing entry means not started. Writes use existing profile permissions, merge into the latest preferences and check the profile timestamp before updating. Concurrent changes trigger a bounded retry. A visible Retry sync action is available after failure. Changes still awaiting sync may be lost if the tab closes.

No migration or extra environment variable is required for tutorials. The study guides depend on the Phase 6 study migration and its existing rollout process. Verify persistence across devices on the hosted release, exercise a guide using a screen reader, and check Safari, Firefox and a physical touch device.

