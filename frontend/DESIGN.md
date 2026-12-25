# Screen specs

**Rule:** if it scrolls, it is solid. If it floats over scrolling content, it is `GlassSurface`. Never put glass on glass.

Install: `npx expo install expo-blur expo-haptics react-native-reanimated react-native-safe-area-context @expo/vector-icons`. Needs Reanimated 4, React 19 and the New Architecture.

## 1. Home

```
View background
├─ FlatList                    paddingTop: insets.top + 72, paddingBottom: insets.bottom + 160
│  ├─ Title                    screenTitle
│  ├─ Filter chips             horizontal, bleed to the screen edge, solid
│  └─ Routine cards            surface, radius 20, gap 12
├─ GlassSurface pill           search, 48 high, insets.top + 8, avatar 32 on the right
├─ FAB                         56, radius 18, right 16, 16 above the tab bar
└─ Floating tab bar
```

- Routine card: name, one line ("6 exercises · 45 min"), tonal Start pill.
- FAB: `primaryContainer` fill with `floatingShadow`. Solid blue keeps the main action findable; use `GlassSurface shape="fab"` for a second, quieter button.

## 2. Active workout

```
View background
├─ ScrollView                  paddingTop: insets.top + 64 + 12
│  ├─ ExerciseLogCard[]        solid, gap 12
│  └─ "Add exercise"           full-width tonal pill
├─ GlassSurface bar            insets.top + 64: collapse, elapsed pill, Finish pill
└─ RestTimerBar                glass pill, insets.bottom + 8
```

- The elapsed pill inside the header is solid `surface`, not glass.
- Hide the tab bar here. If you keep it, pass `bottomOffset={layout.tabBarHeight + 16}` to `RestTimerBar`.
- With the keyboard open, the rest bar stays behind it.

## 3. Exercise picker sheet

```
Scrim                          rgba(0,0,0,0.28), fades with the drag
└─ GlassSurface sheet          intensity "prominent", max 90% height
   ├─ Grabber                  32×4 pill, 12 from the top, outline colour
   ├─ Search pill              48 high, solid surface
   ├─ Filter chips             muscle, then equipment, one scrolling row
   ├─ FlatList                 56 rows: 40 thumbnail, one-line name, info icon in a 48 target
   └─ "Add 3 exercises"        primary pill, insets.bottom + 8
```

- Tapping a row selects it (`activeSetBg` and a check over the thumbnail). Info opens details without losing the selection.
- Quick edit and rest timer sheets use the same shell; the rest timer uses `timerDisplay`.

## 4. Floating tab bar

```
GlassSurface pill              intensity "regular", 64 high, left and right 16, bottom insets.bottom + 8
└─ 4 × Pressable               flex 1, full height, accessibilityRole "tab"
   ├─ Pill 56×32               primaryContainer when selected, icon 24 centred
   └─ Label                    chipLabel, always visible
```

- Selected: filled icon in `onPrimaryContainer`, label in `textPrimary`. Others: outlined icon and label in `textSecondary`.
- Animate only the pill's opacity and scaleX, 250ms.
- Lists behind it need `insets.bottom + 64 + 24` bottom padding, plus 72 when a FAB is shown.

## Motion and haptics

| Moment | Motion | Haptic |
|---|---|---|
| Set checked | 150ms tint, scale 0.85 to 1 | Light impact |
| Set cannot be checked (no numbers) | Focus moves to the empty field | Warning |
| Rest finished | Bar leaves | Success |
| Sheet open or close | 300ms slide, follows the finger | None |

With Reduce Motion on, tint and scale change instantly.
