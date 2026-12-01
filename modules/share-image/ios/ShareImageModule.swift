import ExpoModulesCore
import UIKit

// Shares a picture file as a real image (UIImage), not as a file. With an image,
// the iPhone share sheet offers "Save Image", and WhatsApp, Instagram and Messages
// receive a photo. (A file link only gives "Save to Files", and some apps refuse it.)
public class ShareImageModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ShareImage")

    AsyncFunction("shareAsync") { (path: String, promise: Promise) in
      let filePath = path.hasPrefix("file://") ? (URL(string: path)?.path ?? path) : path
      guard let image = UIImage(contentsOfFile: filePath) else {
        promise.reject("ERR_NO_IMAGE", "Couldn't read the picture.")
        return
      }
      guard let presenter = self.appContext?.utilities?.currentViewController() else {
        promise.reject("ERR_NO_VIEW", "Nothing to show the share sheet from.")
        return
      }

      let controller = UIActivityViewController(activityItems: [image], applicationActivities: nil)
      var finished = false
      controller.completionWithItemsHandler = { activityType, completed, _, _ in
        // iOS can call this more than once; answer only the first time.
        if finished { return }
        finished = true
        let result: [String: Any] = [
          "completed": completed,
          "activityType": activityType?.rawValue ?? "",
        ]
        promise.resolve(result)
      }
      // Needed when the sheet shows as a popover (e.g. on iPad); ignored on iPhone.
      if let popover = controller.popoverPresentationController {
        popover.sourceView = presenter.view
        popover.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.maxY, width: 0, height: 0)
      }
      presenter.present(controller, animated: true)
    }
    .runOnQueue(.main)
  }
}
