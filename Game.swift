import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let configuration = UISceneConfiguration(name: nil, sessionRole: session.role)
        configuration.delegateClass = SceneDelegate.self
        return configuration
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: windowScene)
        window.rootViewController = GameController()
        self.window = window
        window.makeKeyAndVisible()
    }
}

final class GameController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private var game: WKWebView!
    private var origin: URL?
    private var pendingLoad = false
    override var prefersStatusBarHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.06, green: 0.08, blue: 0.18, alpha: 1)
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.websiteDataStore = .default()
        game = WKWebView(frame: view.bounds, configuration: config)
        game.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        game.scrollView.contentInsetAdjustmentBehavior = .never
        game.scrollView.bounces = false
        game.isOpaque = false
        game.navigationDelegate = self
        game.uiDelegate = self
        view.addSubview(game)
        guard let file = Bundle.main.url(forResource: "Origin", withExtension: "txt"),
              let raw = try? String(contentsOf: file, encoding: .utf8),
              let url = URL(string: raw.trimmingCharacters(in: .whitespacesAndNewlines)),
              url.scheme == "https", url.host != nil else {
            let label = UILabel(frame: view.bounds.insetBy(dx: 24, dy: 24))
            label.numberOfLines = 0
            label.textAlignment = .center
            label.textColor = .white
            label.text = "Set the game server in release.json and run npm run ios before building."
            view.addSubview(label)
            return
        }
        origin = url
        loadGame()
    }

    private func loadGame() {
        guard let origin, let file = Bundle.main.url(forResource: "Game", withExtension: "html"),
              let data = try? Data(contentsOf: file) else { return }
        let response = URLResponse(url: origin, mimeType: "text/html", expectedContentLength: data.count, textEncodingName: "utf-8")
        pendingLoad = true
        game.loadSimulatedRequest(URLRequest(url: origin), response: response, responseData: data)
    }

    // Reload the packaged page after sign-out or web process eviction.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        loadGame()
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if url.scheme == "mailto" && action.navigationType == .linkActivated {
            decisionHandler(.cancel)
            UIApplication.shared.open(url)
            return
        }
        guard url.scheme == "https", url.host == origin?.host, url.port == origin?.port else {
            decisionHandler(.cancel)
            return
        }
        if action.navigationType == .reload && !pendingLoad {
            decisionHandler(.cancel)
            DispatchQueue.main.async { [weak self] in self?.loadGame() }
            return
        }
        let allowed = pendingLoad || url.fragment?.hasPrefix("r-") == true
        pendingLoad = false
        decisionHandler(allowed ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        pendingLoad = false
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let dialog = UIAlertController(title: "Underground Putt", message: message, preferredStyle: .alert)
        dialog.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        dialog.addAction(UIAlertAction(title: "Continue", style: .default) { _ in completionHandler(true) })
        present(dialog, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let dialog = UIAlertController(title: "Underground Putt", message: prompt, preferredStyle: .alert)
        dialog.addTextField { $0.text = defaultText }
        dialog.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(nil) })
        dialog.addAction(UIAlertAction(title: "OK", style: .default) { [weak dialog] _ in completionHandler(dialog?.textFields?.first?.text) })
        present(dialog, animated: true)
    }
}
