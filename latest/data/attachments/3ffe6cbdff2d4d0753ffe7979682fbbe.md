# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui/login.spec.ts >> Automation Exercise - Login & Signup Page >> TC09 - should prevent signup submission with invalid email format
- Location: tests/ui/login.spec.ts:96:3

# Error details

```
Error: browserType.launch: Failed to launch the browser process.
Browser logs:

╔═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════╗
║ Firefox is unable to launch if the $HOME folder isn't owned by the current user.                                  ║
║ Workaround: Set the HOME=/root environment variable in your GitHub Actions workflow file when running Playwright. ║
╚═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════╝
Call log:
  - <launching> /ms-playwright/firefox-1589/firefox/firefox -no-remote -headless -profile /tmp/playwright_firefoxdev_profile-a3sN7s -juggler-pipe -silent
  - <launched> pid=3324
  - [pid=3324][err] [3324] Sandbox: CanCreateUserNamespace() clone() failure: EPERM
  - [pid=3324][err] Running Nightly as root in a regular user's session is not supported.  ($HOME is /github/home which is owned by pwuser.)
  - [pid=3324] <process did exit: exitCode=1, signal=null>
  - [pid=3324] starting temporary directories cleanup
  - [pid=3324] <gracefully close start>
  - [pid=3324] <kill>
  - [pid=3324] <skipped force kill spawnedProcess.killed=false processClosed=true>
  - [pid=3324] finished temporary directories cleanup
  - [pid=3324] <gracefully close end>

```