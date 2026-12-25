import { Host } from '@expo/ui';
import { Picker, Text } from '@expo/ui/swift-ui';
import { controlSize, pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';

import { useTheme } from '@/theme/theme-provider';

export interface SegmentedControlProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  selected: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({ label, options, selected, onChange }: SegmentedControlProps<T>) {
  const { scheme } = useTheme();
  return (
    <Host matchContents={{ vertical: true }} colorScheme={scheme}>
      <Picker label={label} selection={selected} onSelectionChange={onChange} modifiers={[pickerStyle('segmented'), controlSize('large')]}>
        {options.map((option) => (
          <Text key={option.value} modifiers={[tag(option.value)]}>{option.label}</Text>
        ))}
      </Picker>
    </Host>
  );
}
