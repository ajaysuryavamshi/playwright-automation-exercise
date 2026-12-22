# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui/login.spec.ts >> Automation Exercise - Login & Signup Page >> TC08 - should prevent signup submission when email is empty
- Location: tests/ui/login.spec.ts:85:3

# Error details

```
Error: browserType.launch: Failed to launch the browser process.
Browser logs:

╔═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════╗
║ Firefox is unable to launch if the $HOME folder isn't owned by the current user.                                  ║
║ Workaround: Set the HOME=/root environment variable in your GitHub Actions workflow file when running Playwright. ║
╚═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════╝
Call log:
  - <launching> /ms-playwright/firefox-1589/firefox/firefox -no-remote -headless -profile /tmp/playwright_firefoxdev_profile-w1Ezc5 -juggler-pipe -silent
  - <launched> pid=3294
  - [pid=3294][err] [3294] Sandbox: CanCreateUserNamespace() clone() failure: EPERM
  - [pid=3294][err] Running Nightly as root in a regular user's session is not supported.  ($HOME is /github/home which is owned by pwuser.)
  - [pid=3294] <process did exit: exitCode=1, signal=null>
  - [pid=3294] starting temporary directories cleanup
  - [pid=3294] <gracefully close start>
  - [pid=3294] <kill>
  - [pid=3294] <skipped force kill spawnedProcess.killed=false processClosed=true>
  - [pid=3294] finished temporary directories cleanup
  - [pid=3294] <gracefully close end>

```