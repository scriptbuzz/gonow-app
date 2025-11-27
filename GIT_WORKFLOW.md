# Git Workflow for Multiple Devices

To work on this project from multiple laptops (e.g., Laptop A and Laptop B) without conflicts, follow this "Happy Path" routine.

## The Golden Rule
**Always PULL before you start working, and PUSH when you are done.**

## Step-by-Step Routine

### 1. Starting Work (On Laptop A)
**Before you touch any code:**
```powershell
git checkout gonow-arabic
git pull origin gonow-arabic
```
*This ensures you have the latest changes from Laptop B.*

### 2. Doing the Work
- Make your changes.
- Test your changes.

### 3. Finishing Work (On Laptop A)
**Before you switch devices:**
```powershell
git add .
git commit -m "Describe what you did"
git push origin gonow-arabic
```
*This saves your work to the cloud (GitHub/GitLab).*

---

### 4. Switching to Laptop B
**Before you start working on Laptop B:**
```powershell
git checkout gonow-arabic
git pull origin gonow-arabic
```
*Now Laptop B has exactly what Laptop A pushed.*

## What if I forget? (Handling Conflicts)

If you forget to push from Laptop A and start working on Laptop B, you might get a "Merge Conflict" when you eventually try to push/pull.

1. **Stash your changes** (saves them temporarily):
   ```powershell
   git stash
   ```
2. **Pull the remote changes**:
   ```powershell
   git pull origin gonow-arabic
   ```
3. **Apply your stashed changes**:
   ```powershell
   git stash pop
   ```
4. **Resolve Conflicts**:
   - VS Code will show files with conflicts (highlighted in red/purple).
   - Open them and choose "Accept Current", "Accept Incoming", or "Accept Both".
5. **Commit and Push**:
   ```powershell
   git add .
   git commit -m "Resolved conflicts"
   git push origin gonow-arabic
   ```
