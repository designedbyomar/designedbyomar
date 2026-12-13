# Recover the portfolio before consulting

On December 12, 2026, the production checkpoint was saved as the annotated Git tag [archive/pre-consulting-2026-12-12](https://github.com/designedbyomar/designedbyomar/tree/archive/pre-consulting-2026-12-12). It points to [d98fe20223b5f901522d82d263826288b9cee1a9](https://github.com/designedbyomar/designedbyomar/commit/d98fe20223b5f901522d82d263826288b9cee1a9), the source for [production deployment 8114358910](https://designedbyomar-n904b9dvw-bklynsouljahs-projects.vercel.app). [Download the source ZIP](https://github.com/designedbyomar/designedbyomar/archive/d98fe20223b5f901522d82d263826288b9cee1a9.zip).

The alternate homepage headline and portrait label were separate work in [PR #114](https://github.com/designedbyomar/designedbyomar/pull/114). To preview that version instead, use [9de1fce979de818058bf9dbd6fb25bab087bbd46](https://github.com/designedbyomar/designedbyomar/tree/9de1fce979de818058bf9dbd6fb25bab087bbd46) in place of the tag.

## Preview the checkpoint

From the repository root, use an unused sibling directory. The first command fetches only the named tag. Confirm the printed commit matches the full SHA above.

```sh
git fetch origin tag archive/pre-consulting-2026-12-12
git rev-parse 'archive/pre-consulting-2026-12-12^{commit}'
git worktree add --detach ../omar-portfolio-preview archive/pre-consulting-2026-12-12
cd ../omar-portfolio-preview
nvm use
npm ci
npm run build
npm run preview
```

Check the homepage, /work, a case study, /ask, Contact and /design-system. Stop the server before running `CI=1 npm test`. The tests rebuild with fixture settings. Rebuild normally before previewing again.

Git preserves tracked files and the dependency lockfile. Vercel settings, secrets, analytics history, inbox messages and external providers are separate. See [deployment settings](../README.md#deploy) for the environment variable names. Never put their values in Git.

## Restore through review

For a recent incident, check whether Vercel still retains the successful deployment above. Confirm the commit and obtain approval before rolling back production. Reconcile the source through a pull request so the next deployment keeps the fix.

For a source restoration, first consider reverting only the consulting change on a fresh branch. To reproduce the entire snapshot, use another **new** worktree from current main. The restore command replaces every tracked file inside that worktree and stages deletions of files added later. Keep these instructions open separately.

```sh
git fetch origin main
git worktree add -b fix/restore-portfolio ../omar-restore origin/main
cd ../omar-restore
git restore --source=archive/pre-consulting-2026-12-12 --staged --worktree -- .
git diff --cached --stat
git diff --cached
```

Review unrelated changes, security updates and this guide before committing. Keep any needed later files with `git restore --source=HEAD --staged --worktree -- path/to/file`. Use Node 24, install with `npm ci`, then run lint, build and tests. Push the reviewed branch and check its Vercel preview before requesting a merge. Never move the tag or force-push main.

For future checkpoints, verify the deployed commit, create a new dated annotated tag, push that exact tag and compare the remote peeled commit with the deployment. Record both here.
