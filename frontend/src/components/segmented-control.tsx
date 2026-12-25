import { Host } from '@expo/ui';
import { SegmentedButton, SingleChoiceSegmentedButtonRow, Text } from '@expo/ui/jetpack-compose';
import { fillMaxWidth, semantics } from '@expo/ui/jetpack-compose/modifiers';

import { useTheme } from '@/theme/theme-provider';

export interface SegmentedControlProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  selected: T;
  onChange: (value: T) => void;
}

/** Material 3 segmented buttons. iOS uses segmented-control.ios.tsx. */
export function SegmentedControl<T extends string>({ label, options, selected, onChange }: SegmentedControlProps<T>) {
  const { colors, scheme } = useTheme();
  return (
    <Host matchContents={{ vertical: true }} colorScheme={scheme}>
      <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth(), semantics({ contentDescription: label })]}>
        {options.map((option) => (
          <SegmentedButton
            key={option.value}
            selected={option.value === selected}
            onClick={() => onChange(option.value)}
            colors={{ activeContainerColor: colors.primaryContainer, activeContentColor: colors.onPrimaryContainer }}
          >
            <SegmentedButton.Label><Text>{option.label}</Text></SegmentedButton.Label>
          </SegmentedButton>
        ))}
      </SingleChoiceSegmentedButtonRow>
    </Host>
  );
}
