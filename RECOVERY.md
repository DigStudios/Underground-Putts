# Underground Putt V23.10 account recovery

## Update the existing game

1. Open START-HERE.html. Back up the current Turso database and record the running Render commit. Check that pendingSaves is zero. Deploy when rooms are quiet because live games end on restart.
2. Extract the ZIP on Windows. Upload the contents to the game folder on a new GitHub branch. Keep recovery.cjs beside accounts.cjs and server.js. The Render ZIP contains just the hosting files. In the full project, keep test/account-recovery.test.cjs inside test/.
3. Keep TURSO_DATABASE_URL and TURSO_AUTH_TOKEN unchanged. The Node service creates the recovery table and triggers at startup. Existing players keep their passwords and saves. No manual import is needed.
4. Review and merge the branch. Wait for Render to show Live. Check /health/storage again. Open the hosted game in a private window. On older tabs use Restart now.
5. Test Play as guest, then create a disposable account, save its code, log out and reset the password. Check the new login and saved progress. Delete only your test account.

## Recovery available immediately

- Save the private, single-use recovery code shown at signup or the first password login without a code. Store it with the username in a password manager. The server stores a digest and cannot display the original again.
- Existing players who are already signed in can choose Account → Get recovery code and enter their password. Replace recovery code invalidates the previous code. Set up recovery while you still know the password.
- Choose Forgot password? on the welcome or login screen. Enter the username, code and new password twice. Passwords accept 8–128 characters. Sign in again with the new password and save the replacement code.
- Resetting ends existing sessions and invalidates old recovery codes. A player already locked out without a saved code or verified email cannot be recovered by username alone. Support should never request a password, recovery code or guest key.
- Play as guest keeps saves separate. On shared devices use Account → Log out before handing the device to someone else. Guest play alone leaves an existing login available on the next launch. Guest keys are separate from account recovery codes.

## Optional email delivery

Leave both email settings unset for code-only recovery. The support inbox undergroundputthelp@gmail.com stays the public contact.

1. [Verify a domain you control in Resend](https://resend.com/docs/dashboard/domains/introduction) and create a sending API key. Use an address on that verified domain as the sender. Do not use your Gmail password.
2. In the Render web service, open Environment and add RESEND_API_KEY privately. Set PUTT_RECOVERY_FROM to the sender address alone, for example recovery@your-domain.example with your own verified domain substituted. Keep credentials out of GitHub, logs, the game client and the ZIP.
3. Save and redeploy. Check your privacy notices and App Store answers against actual data collection. The included iOS privacy manifest includes Email Address for optional recovery. Review this entry if the feature stays off.
4. With a test account choose Account → Add recovery email. Enter the address and current password. Type the emailed verification code on the same device. Verify delivery to a real inbox before relying on this option.
5. Log out and choose Forgot password? → Email me a code. Supply the username and previously verified address. The game gives the same response even when the details do not match. Codes expire after ten minutes. Wait at least a minute before requesting a replacement.
6. Confirm that the reset works, the previous password fails and the player can remove the address in Account. If delivery fails, check Render logs and Resend delivery status. Players can still use saved recovery codes.

If deployment fails, restore a compatible previous commit while preserving the database. Do not overwrite current player records with an old backup. Earlier versions lack recovery controls. Retest account deletion and recovery before reopening signups.

