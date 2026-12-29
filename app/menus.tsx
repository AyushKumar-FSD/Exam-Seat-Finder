import * as Select from '@radix-ui/react-select'
import * as Dropdown from '@radix-ui/react-dropdown-menu'
import { Check, ChevronDown, ChevronUp, type LucideIcon } from 'lucide-react'
import type { ReactElement, ReactNode } from 'react'

type Option = { value: string; label: string; detail?: string; disabled?: boolean }

export function Choice({
  label,
  value,
  options,
  onChange,
  empty,
  disabled,
  required,
  icon: Icon,
  className = '',
}: {
  label: string
  value: string
  options: readonly (string | Option)[]
  onChange: (value: string) => void
  empty?: string
  disabled?: boolean
  required?: boolean
  icon?: LucideIcon
  className?: string
}) {
  const items: Option[] = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
  if (empty) items.unshift({ value: '', label: empty })
  // Radix reserves the empty string for an unselected field.
  const selected = items.find((o) => o.value === value)
  return (
    <Select.Root
      value={selected ? 'v' + value : ''}
      onValueChange={(v) => {
        if (v) onChange(v.slice(1))
      }}
      disabled={disabled || !items.length}
      required={required}
    >
      <Select.Trigger aria-label={label} className={'choice ' + className}>
        {Icon && <Icon />}
        <span className="choice-value">
          <Select.Value placeholder={items.length ? label : 'None available'} />
        </span>
        <Select.Icon asChild>
          <ChevronDown className="chev" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          align="start"
          sideOffset={5}
          collisionPadding={10}
          className="popup choice-listbox"
        >
          <Select.ScrollUpButton className="scroll-arrow">
            <ChevronUp />
          </Select.ScrollUpButton>
          <Select.Viewport className="choice-viewport">
            {items.map((o) => (
              <Select.Item
                className="menu-option"
                key={o.value}
                value={'v' + o.value}
                textValue={o.label}
                aria-label={o.detail ? o.label + ' · ' + o.detail : undefined}
                disabled={o.disabled}
              >
                <span>
                  <Select.ItemText>{o.label}</Select.ItemText>
                  {o.detail && <small>{o.detail}</small>}
                </span>
                <Select.ItemIndicator className="selected-tick">
                  <Check />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton className="scroll-arrow">
            <ChevronDown />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}

export function Menu({ trigger, children }: { trigger: ReactElement; children: ReactNode }) {
  return (
    <Dropdown.Root modal={false}>
      <Dropdown.Trigger asChild>{trigger}</Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content className="popup action-menu" sideOffset={7} collisionPadding={10} align="end">
          {children}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  )
}
export function Action({
  children,
  icon: Icon,
  run,
  selected,
  disabled,
}: {
  children: ReactNode
  icon: LucideIcon
  run: () => void
  selected?: boolean
  disabled?: boolean
}) {
  return (
    <Dropdown.Item
      className="menu-option"
      disabled={disabled}
      aria-current={selected || undefined}
      data-active={selected || undefined}
      onSelect={run}
    >
      <Icon />
      <span>{children}</span>
      {selected && <Check className="selected-tick" />}
    </Dropdown.Item>
  )
}
