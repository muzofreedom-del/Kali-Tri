package com.kalispark.launcher

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.StatFs
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import org.json.JSONObject
import java.io.File
import java.net.InetSocketAddress
import java.net.Socket

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    private val allowedLaunchPackages = setOf(
        "com.termux",
        "com.termux.api",
        "com.termux.x11",
        "com.offsec.nethunter",
        "com.offsec.nethunter.kex",
        "com.offsec.nethunter.store"
    )

    private val allowedExternalHosts = setOf(
        "f-droid.org",
        "www.kali.org",
        "store.nethunter.com",
        "github.com",
        "termux.dev",
        "portswigger.net",
        "tryhackme.com",
        "www.hackthebox.com",
        "owasp.org"
    )

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.allowFileAccess = false
            settings.cacheMode = WebSettings.LOAD_DEFAULT
            settings.mediaPlaybackRequiresUserGesture = false
            overScrollMode = WebView.OVER_SCROLL_NEVER
        }

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.webViewClient = object : WebViewClientCompat() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }
        }

        webView.addJavascriptInterface(KaliSparkNativeBridge(this), "KaliSparkBridge")

        setContentView(webView)
        webView.loadUrl("https://appassets.androidplatform.net/index.html?autostart=1")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                }
            }
        })
    }

    private inner class KaliSparkNativeBridge(private val ctx: Context) {

        private fun isPackageInstalled(pkg: String): Boolean {
            return try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    ctx.packageManager.getPackageInfo(pkg, PackageManager.PackageInfoFlags.of(0))
                } else {
                    @Suppress("DEPRECATION")
                    ctx.packageManager.getPackageInfo(pkg, 0)
                }
                true
            } catch (_: Exception) {
                false
            }
        }

        private fun detectRootStatus(): String {
            val paths = listOf(
                "/system/bin/su",
                "/system/xbin/su",
                "/sbin/su",
                "/su/bin/su",
                "/data/local/su",
                "/data/local/bin/su",
                "/data/adb/magisk",
                "/data/adb/ksu"
            )
            val found = paths.any { File(it).exists() }
            return if (found) "detected" else "not-detected"
        }

        @JavascriptInterface
        fun getEnvironmentSnapshot(): String {
            val json = JSONObject()
            json.put("runtimeMode", "android-apk")
            json.put("manufacturer", Build.MANUFACTURER)
            json.put("deviceModel", Build.MODEL)
            json.put("androidRelease", Build.VERSION.RELEASE)
            json.put("sdkInt", Build.VERSION.SDK_INT)
            json.put("abi", Build.SUPPORTED_ABIS.firstOrNull() ?: "arm64-v8a")
            json.put("rootStatus", detectRootStatus())

            // Real battery status
            val batteryIntent = ctx.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
            val level = batteryIntent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
            val scale = batteryIntent?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
            val status = batteryIntent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
            val pct = if (level >= 0 && scale > 0) (level * 100) / scale else -1
            val charging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
                status == BatteryManager.BATTERY_STATUS_FULL
            json.put("batteryPct", pct)
            json.put("isCharging", charging)

            // Real internal storage metrics
            val stat = StatFs(Environment.getDataDirectory().path)
            json.put("storageTotalBytes", stat.totalBytes)
            json.put("storageFreeBytes", stat.availableBytes)

            // Real network transport
            val cm = ctx.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            val network = cm?.activeNetwork
            val caps = cm?.getNetworkCapabilities(network)
            val transport = when {
                caps == null -> "Offline"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "Wi-Fi"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "Cellular"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "Ethernet"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN) -> "VPN"
                else -> "Connected"
            }
            json.put("networkType", transport)
            json.put("isOnline", caps != null)

            // Installed packages visibility
            val pkgs = JSONObject()
            pkgs.put("termux", isPackageInstalled("com.termux"))
            pkgs.put("termuxApi", isPackageInstalled("com.termux.api"))
            pkgs.put("termuxX11", isPackageInstalled("com.termux.x11"))
            pkgs.put("nethunter", isPackageInstalled("com.offsec.nethunter"))
            pkgs.put("kex", isPackageInstalled("com.offsec.nethunter.kex"))
            pkgs.put("nethunterStore", isPackageInstalled("com.offsec.nethunter.store"))
            json.put("packages", pkgs)

            return json.toString()
        }

        @JavascriptInterface
        fun checkLocalVncPort(port: Int): String {
            val json = JSONObject()
            if (port !in 5900..5910) {
                json.put("reachable", false)
                json.put("error", "Port outside VNC 5900-5910 range")
                return json.toString()
            }
            return try {
                Socket().use { socket ->
                    socket.connect(InetSocketAddress("127.0.0.1", port), 350)
                    json.put("port", port)
                    json.put("reachable", true)
                }
                json.toString()
            } catch (e: Exception) {
                json.put("port", port)
                json.put("reachable", false)
                json.put("detail", e.message ?: "Connection refused")
                json.toString()
            }
        }

        @JavascriptInterface
        fun launchPackage(packageName: String): String {
            val res = JSONObject()
            if (!allowedLaunchPackages.contains(packageName)) {
                res.put("ok", false)
                res.put("message", "Package not on verified security launcher allowlist.")
                return res.toString()
            }
            if (!isPackageInstalled(packageName)) {
                res.put("ok", false)
                res.put("message", "$packageName is not installed on this device.")
                return res.toString()
            }
            return try {
                val intent = ctx.packageManager.getLaunchIntentForPackage(packageName)
                if (intent == null) {
                    res.put("ok", false)
                    res.put("message", "No launchable activity exposed for $packageName.")
                } else {
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    ctx.startActivity(intent)
                    res.put("ok", true)
                    res.put("message", "Launched $packageName via Android Intent.")
                }
                res.toString()
            } catch (e: Exception) {
                res.put("ok", false)
                res.put("message", e.message ?: "Failed to launch package.")
                res.toString()
            }
        }

        @JavascriptInterface
        fun dispatchTermuxCommand(executablePath: String, argsCsv: String, background: Boolean): String {
            val res = JSONObject()
            if (!isPackageInstalled("com.termux")) {
                res.put("ok", false)
                res.put("message", "Termux (com.termux) is not installed.")
                return res.toString()
            }
            val safeExec = executablePath.trim()
            if (!safeExec.startsWith("/data/data/com.termux/files/usr/bin/")) {
                res.put("ok", false)
                res.put("message", "Executable must reside in Termux usr/bin.")
                return res.toString()
            }
            val args = if (argsCsv.isBlank()) emptyArray() else argsCsv.split("\u001f").toTypedArray()
            return try {
                val intent = Intent("com.termux.RUN_COMMAND").apply {
                    setClassName("com.termux", "com.termux.app.RunCommandService")
                    putExtra("com.termux.RUN_COMMAND_PATH", safeExec)
                    putExtra("com.termux.RUN_COMMAND_ARGUMENTS", args)
                    putExtra("com.termux.RUN_COMMAND_BACKGROUND", background)
                }
                ctx.startService(intent)
                res.put("ok", true)
                res.put("message", "Dispatched RUN_COMMAND intent to Termux.")
                res.toString()
            } catch (e: SecurityException) {
                res.put("ok", false)
                res.put("message", "Permission denied: enable allow-external-apps=true in ~/.termux/termux.properties and grant Termux RUN_COMMAND permission.")
                res.toString()
            } catch (e: ActivityNotFoundException) {
                res.put("ok", false)
                res.put("message", "Termux RunCommandService unavailable.")
                res.toString()
            } catch (e: Exception) {
                res.put("ok", false)
                res.put("message", e.message ?: "Failed to dispatch Termux intent.")
                res.toString()
            }
        }

        @JavascriptInterface
        fun openTrustedUrl(url: String): String {
            val res = JSONObject()
            return try {
                val uri = Uri.parse(url)
                if (uri.scheme != "https" || !allowedExternalHosts.contains(uri.host)) {
                    res.put("ok", false)
                    res.put("message", "URL host is outside the trusted documentation allowlist.")
                    res.toString()
                } else {
                    val intent = Intent(Intent.ACTION_VIEW, uri).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    ctx.startActivity(intent)
                    res.put("ok", true)
                    res.put("message", "Opened in system browser.")
                    res.toString()
                }
            } catch (e: Exception) {
                res.put("ok", false)
                res.put("message", e.message ?: "Unable to open link.")
                res.toString()
            }
        }
    }
}
