// Public information only. Never put database credentials in release.json.
const config=require("./release.json")
const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")
const publisher=esc(config.publisher||"the publisher of Underground Putt")
if(config.supportEmail&&!/^[^\s<>"@?]+@[^\s<>"@?]+\.[^\s<>"@?]+$/.test(config.supportEmail))throw Error("Check supportEmail in release.json")
const contact=config.supportEmail?'<a href="mailto:'+esc(config.supportEmail)+'">'+esc(config.supportEmail)+'</a>':'the App Support link on the game’s App Store page'
const body=`<h2 id="privacyTitle23">Privacy policy</h2>
<p><strong>Publisher</strong> · ${publisher}</p>
<p>For help with privacy, account data or player conduct, contact us by email.</p>
<p>${contact}</p>
<p>Never send a password, recovery code or guest key.</p>
<h3>What the game uses</h3>
<p>Guest play uses a random golfer key on your device. The server uses a derived identifier for online play, wallets and rewards. Account creation adds a username, a salted password verifier and a session cookie. Sessions last up to 14 days. We use these records to identify your golfer and sync saves.</p>
<p>The game stores Career scores and shot inputs, practice bests, multiplayer results, earned coins, ball purchases and equipment to run matches, verify rewards and restore progress. Guest backups include the name you choose. Settings, follows and replay footage stay on your device.</p>
<h3>Who can see your data</h3>
<p>For password recovery, the account database stores a one-way digest of each recovery code. Saved codes are replaced after use. When email recovery is available, you can choose to verify an email address. We store the verified address for account recovery until you replace it, remove it in Account or delete the account. Resend processes the address and delivery data to send verification and reset messages. Email codes expire after 10 minutes. Other players cannot see your address.</p>
<p>Other players see your username when you play online while signed in. Guests use a numbered golfer label. Other players can see match activity, preset chat messages and scores. Public leaderboards use numbered labels for everyone except your own row. Holes in one from Ranked and Cup matches can appear publicly even for private rooms. Entering the weekly Underground Open saves your round on the server. Your username and final score are public on the weekly leaderboard. Only share invitation links with intended players.</p>
<p>Hosting and database providers process network and game data to deliver the service. The hosted configuration uses Render and Turso. Requests include your network address. The account service uses temporary request counts to limit excessive attempts. This build contains no advertising or third-party tracking code.</p>
<h3>Retention and choices</h3>
<p>Progress, account details, rewards, guest backups and rankings remain on the service until removed. Account → Delete account permanently removes your server account, sessions and associated game records. You need your password. Contact support for guest data requests. Provider backup and log retention can differ from the active database.</p>
<p>You can play as a guest, log out or clear local data by removing the app or clearing this site’s storage. Back up guest progress first. Local data on other devices may remain until cleared.</p>`
const page='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Underground Putt · Privacy and support</title><style>body{max-width:42em;margin:auto;padding:1.5em;font:17px/1.55 system-ui;background:#14152b;color:#fff}a{color:#94f5ed;overflow-wrap:anywhere}h2,h3{color:#ffdd8a}</style><main>'+body+'</main></html>'
const help=`<h1>Underground Putt support</h1>
<p>For game help, privacy requests or player reports, email ${publisher}.</p>
<p>${contact}</p>
<p>Include your device model, operating system version and what happened. Never send a password, recovery code, guest key or invitation link.</p>
<h2>Missing progress or coins</h2>
<p>Check which golfer you’re using. For an account, sign in and choose Account → Sync progress. Guest progress is separate. To move a guest, use Online → Sync golfer on the original device first. Keep that device and its data until you have confirmed the transfer.</p>
<p>When saves are pending, reconnect and open Career or Online to check the confirmed balance. Don’t delete the app while progress is missing.</p>
<h2>Connection trouble</h2>
<p>Retry on a stable internet connection. If the server is unavailable, you can continue as a guest. This opens a separate save from your account.</p>
<h2>Account access and deletion</h2>
<p>Choose Forgot password? on the login screen. Enter your username, your saved recovery code and a new password of 8–128 characters. If you previously verified an email and the service is available, choose Email me a code. Check your spam folder. Email codes expire after 10 minutes.</p>
<p>Resetting signs out all devices. Log in again and save your new code. A saved code is shown only once. If you still know your password, use Account to get a replacement. Accounts created before recovery was added need to set it up first. Without a saved code, verified recovery email or current password, we cannot restore access.</p>
<p>For permanent removal, leave your match, wait for results to save, then choose Account → Delete account and confirm with your password. Contact support about guest data or access issues.</p>
<p><a href="/privacy.html">Privacy policy</a></p>`
const support=page.replace(body,()=>help).replace("Privacy and support","Support").replace("</style>","h1,h2{color:#ffdd8a}</style>")
module.exports={body,page,support}

