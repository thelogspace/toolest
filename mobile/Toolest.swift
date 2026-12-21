import AVFoundation

extension SceneDelegate {
    func windowScene(_ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem,
                     completionHandler: @escaping (Bool) -> Void) {
        completionHandler(openShortcut(shortcutItem))
    }

    func openShortcut(_ item: UIApplicationShortcutItem) -> Bool {
        guard let url=URL(string:"toolest://open/"+item.type) else {return false}
        return ApplicationDelegateProxy.shared.application(UIApplication.shared,open:url,options:[:])
    }
}

class ToolestController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(ToolestPlugin())
    }
}

@objc(ToolestPlugin)
class ToolestPlugin: CAPPlugin, CAPBridgedPlugin, UIDocumentPickerDelegate {
    let identifier = "ToolestPlugin"
    let jsName = "Toolest"
    let pluginMethods = ["torch","save","settings"].map {
        CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise)
    }
    private var saving: CAPPluginCall?
    private var light: AVCaptureDevice?

    override func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(stopLight),
            name: UIApplication.willResignActiveNotification, object: nil)
    }

    @objc private func stopLight() {
        guard let device = light else { return }
        do {
            try device.lockForConfiguration()
            device.torchMode = .off
            device.unlockForConfiguration()
            light = nil
        } catch { NSLog("Torch unavailable") }
    }

    @objc func torch(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard call.getBool("enabled") == true, UIApplication.shared.applicationState == .active else {
                self.stopLight()
                if self.light != nil { call.reject("Fener kapatılamadı","BUSY") }
                else { call.resolve(["enabled":false]) }
                return
            }
            guard let device = AVCaptureDevice.default(for:.video), device.hasTorch else {
                call.reject("Flaş bulunamadı","UNAVAILABLE")
                return
            }
            do {
                try device.lockForConfiguration()
                defer { device.unlockForConfiguration() }
                try device.setTorchModeOn(level: AVCaptureDevice.maxAvailableTorchLevel)
                self.light = device
                call.resolve(["enabled":true])
            } catch { call.reject("Fener meşgul","BUSY") }
        }
    }

    @objc func settings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            UIApplication.shared.open(URL(string:UIApplication.openSettingsURLString)!)
            call.resolve()
        }
    }

    @objc func save(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let cache = FileManager.default.urls(for:.cachesDirectory,in:.userDomainMask)[0]
            guard self.saving == nil, let vc = self.bridge?.viewController,
                  vc.presentedViewController == nil, let uri = call.getString("uri"),
                  let url = URL(string:uri), url.isFileURL,
                  url.resolvingSymlinksInPath().path.hasPrefix(cache.resolvingSymlinksInPath().path+"/exports/") else {
                call.reject("Dosya açılamadı")
                return
            }
            self.saving = call
            let picker = UIDocumentPickerViewController(forExporting:[url],asCopy:true)
            picker.delegate = self
            vc.present(picker,animated:true)
        }
    }
    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        saving?.resolve(["status":"cancelled"])
        saving = nil
    }
    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls:[URL]) {
        saving?.resolve(["status":urls.isEmpty ? "cancelled" : "downloaded"])
        saving = nil
    }
}
