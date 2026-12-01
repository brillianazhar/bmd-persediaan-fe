"use client";
import { Label, ListBox, Select } from "@heroui/react";

const Pick = ({
  label,
  value,
  onChange,
  items,
  required,
  className,
  placeholder = "Pilih",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  items: { id: string; text: string }[];
  required?: boolean;
  className?: string;
  placeholder?: string;
}) => {
  return (
    <Select
      fullWidth
      isRequired={required}
      className={className}
      placeholder={placeholder}
      aria-label={label}
      value={value || null}
      onChange={(v) => onChange(v ? String(v) : "")}
    >
      <Label>{label}</Label>
      <Select.Trigger>
        <Select.Value className="truncate" />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {items.map((i) => (
            <ListBox.Item key={i.id} id={i.id} textValue={i.text}>
              {i.text}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
};

export default Pick;
