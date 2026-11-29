// One-emoji picker box. On iPhone it's a small native field (modules/emoji-input)
// that opens the emoji keyboard straight away and ignores anything that isn't an emoji.
// Elsewhere (web preview, Expo Go) it falls back to a normal text box with the same filter.

import { requireNativeView, requireOptionalNativeModule } from 'expo';
import type { ComponentType } from 'react';
import { Platform, type StyleProp, TextInput, type ViewStyle } from 'react-native';

type NativeProps = {
  value: string;
  placeholder?: string;
  fontSize?: number;
  onChangeEmoji: (e: { nativeEvent: { emoji: string } }) => void;
  style?: StyleProp<ViewStyle>;
};

// Only when the native module is in this build (it isn't in Expo Go or on the web).
const NativeEmojiInput: ComponentType<NativeProps> | null =
  Platform.OS === 'ios' && requireOptionalNativeModule('EmojiInput') ? requireNativeView<NativeProps>('EmojiInput') : null;

// A whole emoji: a picture, with optional skin tone or ❤️-style selector, possibly joined
// with others (🧑‍🍳, 👨‍👩‍👧), or a flag. Letters, numbers and punctuation never match.
const EMOJI =
  /\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*/gu;

/** The last emoji in a piece of text, or null if there is none. */
export function lastEmoji(text: string): string | null {
  const all = text.match(EMOJI);
  return all ? all[all.length - 1] : null;
}

export function EmojiInput({
  value,
  onChange,
  style,
  placeholder = '＋',
}: {
  value: string;
  onChange: (emoji: string) => void;
  style?: StyleProp<ViewStyle>;
  placeholder?: string;
}) {
  if (NativeEmojiInput) {
    return (
      <NativeEmojiInput
        value={value}
        placeholder={placeholder}
        fontSize={26}
        onChangeEmoji={(e) => onChange(e.nativeEvent.emoji)}
        style={style}
      />
    );
  }
  return (
    <TextInput
      value={value}
      placeholder={placeholder}
      onChangeText={(t) => {
        const e = lastEmoji(t);
        if (e) onChange(e);
      }}
      style={[style, { textAlign: 'center', fontSize: 26 }]}
      autoCorrect={false}
    />
  );
}
