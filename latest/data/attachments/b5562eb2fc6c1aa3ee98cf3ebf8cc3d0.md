# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui/login.spec.ts >> Automation Exercise - Login & Signup Page >> TC03 - should prevent login submission when email and password are empty
- Location: tests/ui/login.spec.ts:32:3

# Error details

```
Error: browserType.launch: Failed to launch the browser process.
Browser logs:

╔═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════╗
║ Firefox is unable to launch if the $HOME folder isn't owned by the current user.                                  ║
║ Workaround: Set the HOME=/root environment variable in your GitHub Actions workflow file when running Playwright. ║
╚═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════╝
Call log:
  - <launching> /ms-playwright/firefox-1589/firefox/firefox -no-remote -headless -profile /tmp/playwright_firefoxdev_profile-3nqrR0 -juggler-pipe -silent
  - <launched> pid=3054
  - [pid=3054][err] [3054] Sandbox: CanCreateUserNamespace() clone() failure: EPERM
  - [pid=3054][err] Running Nightly as root in a regular user's session is not supported.  ($HOME is /github/home which is owned by pwuser.)
  - [pid=3054] <process did exit: exitCode=1, signal=null>
  - [pid=3054] starting temporary directories cleanup
  - [pid=3054] <gracefully close start>
  - [pid=3054] <kill>
  - [pid=3054] <skipped force kill spawnedProcess.killed=false processClosed=true>
  - [pid=3054] finished temporary directories cleanup
  - [pid=3054] <gracefully close end>

```