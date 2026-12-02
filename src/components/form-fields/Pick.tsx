"use client";
import { PickProps } from "@/type/pengadaanType";
import { Label, ListBox, Select } from "@heroui/react";

const Pick = ({
  label,
  value,
  onChange,
  items,
  required,
  className,
  placeholder = "Pilih",
  disabled,
}: PickProps) => {
  return (
    <Select
      fullWidth
      isRequired={required}
      isDisabled={disabled}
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
