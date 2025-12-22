---
description: Check remote git status and recommend action
---

1. Fetch the latest changes from the remote repository
   ```bash
   git fetch
   ```

2. Check the status of the local repository compared to the remote
   ```bash
   git status
   ```

3. If the branches have diverged, show the commits that are different
   ```bash
   git log HEAD..origin/main --oneline
   git log origin/main..HEAD --oneline
   ```

4. Recommend the appropriate action based on the status:
   - If behind: `git pull`
   - If ahead: `git push`
   - If diverged: `git pull --rebase` then `git push`
