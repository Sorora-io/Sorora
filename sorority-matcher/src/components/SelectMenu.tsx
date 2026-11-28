import * as Select from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import Button from './Button';

interface SelectMenuProps<Value extends string> {
  label: string;
  value: Value;
  options: ReadonlyArray<{ value: Value; label: string }>;
  onChange: (value: Value) => void;
}

export default function SelectMenu<Value extends string>({ label, value, options, onChange }: SelectMenuProps<Value>) {
  return (
    <Select.Root value={value} onValueChange={nextValue => {
      const option = options.find(item => item.value === nextValue);
      if (option) onChange(option.value);
    }}>
      <Select.Trigger asChild aria-label={label}>
        <Button variant="outline" className="!justify-between !gap-3 !border-[color:var(--ss-input-border)] !bg-white !px-3 !font-normal">
          <Select.Value />
          <Select.Icon asChild>
            <ChevronDown size={16} className="shrink-0" aria-hidden="true" />
          </Select.Icon>
        </Button>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          className="z-50 min-w-[var(--radix-select-trigger-width)] max-w-[var(--radix-select-content-available-width)] max-h-[var(--radix-select-content-available-height)] rounded-panel border border-[color:var(--ss-surface-border)] bg-white shadow-md"
        >
          <Select.Viewport className="p-1">
            {options.map(option => (
              <Select.Item
                key={option.value}
                value={option.value}
                className="flex min-h-[44px] cursor-pointer select-none items-center justify-between gap-3 rounded-control px-3 py-2 text-sm text-[color:var(--ss-ink-2)] outline-none data-[state=checked]:bg-[color:var(--ss-selection-bg)] data-[state=checked]:text-[color:var(--ss-selection-text)] data-[highlighted]:ring-2 data-[highlighted]:ring-inset data-[highlighted]:ring-[color:var(--ss-jade-soft)]"
              >
                <Select.ItemText>{option.label}</Select.ItemText>
                <span className="w-4 shrink-0" aria-hidden="true">
                  <Select.ItemIndicator><Check size={16} /></Select.ItemIndicator>
                </span>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
