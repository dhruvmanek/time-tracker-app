import ExpoModulesCore
import UIKit

// A tiny text field for picking one emoji, used on "Add your own activity".
// Tapping it opens the iPhone's emoji keyboard straight away, and it only
// accepts emoji: letters, numbers and other text are ignored.
public class EmojiInputModule: Module {
  public func definition() -> ModuleDefinition {
    Name("EmojiInput")

    View(EmojiInputView.self) {
      Events("onChangeEmoji")

      Prop("value") { (view: EmojiInputView, value: String?) in
        view.setEmoji(value ?? "")
      }

      Prop("placeholder") { (view: EmojiInputView, placeholder: String?) in
        view.field.placeholder = placeholder
      }

      Prop("fontSize") { (view: EmojiInputView, size: Double?) in
        view.field.font = UIFont.systemFont(ofSize: CGFloat(size ?? 26))
      }
    }
  }
}

/// A text field that asks iOS for the emoji keyboard instead of the usual one.
final class EmojiTextField: UITextField {
  // An empty identifier stops iOS from bringing back the last keyboard used here.
  override var textInputContextIdentifier: String? { "" }

  override var textInputMode: UITextInputMode? {
    for mode in UITextInputMode.activeInputModes where mode.primaryLanguage == "emoji" {
      return mode
    }
    // The emoji keyboard is turned off in the iPhone's settings: use the normal one.
    return super.textInputMode
  }

  // No blinking cursor: the box just shows the chosen emoji.
  override func caretRect(for position: UITextPosition) -> CGRect { .zero }
}

public final class EmojiInputView: ExpoView, UITextFieldDelegate {
  let field = EmojiTextField()
  let onChangeEmoji = EventDispatcher()

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    field.delegate = self
    field.textAlignment = .center
    field.font = UIFont.systemFont(ofSize: 26)
    field.tintColor = .clear
    field.autocorrectionType = .no
    field.spellCheckingType = .no
    field.returnKeyType = .done
    addSubview(field)
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    field.frame = bounds
  }

  func setEmoji(_ value: String) {
    if field.text != value {
      field.text = value
    }
  }

  public func textField(
    _ textField: UITextField,
    shouldChangeCharactersIn range: NSRange,
    replacementString string: String
  ) -> Bool {
    // Keep the last emoji typed; ignore anything that isn't an emoji.
    guard let emoji = string.reversed().first(where: { EmojiInputView.isEmoji($0) }) else {
      return false
    }
    let value = String(emoji)
    textField.text = value
    onChangeEmoji(["emoji": value])
    // One emoji is all we need, so close the keyboard.
    textField.resignFirstResponder()
    return false
  }

  public func textFieldShouldReturn(_ textField: UITextField) -> Bool {
    textField.resignFirstResponder()
    return true
  }

  /// True for emoji like 🎸, ❤️ or 👍🏽, false for letters, numbers and symbols.
  static func isEmoji(_ character: Character) -> Bool {
    let scalars = character.unicodeScalars
    guard let first = scalars.first else { return false }
    if first.properties.isEmojiPresentation { return true }
    // Text-style symbols become emoji with a variation selector (e.g. ❤️) or a modifier.
    return first.properties.isEmoji && scalars.count > 1
  }
}
