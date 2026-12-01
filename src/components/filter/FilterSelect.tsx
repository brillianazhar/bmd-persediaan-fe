"use client";
import { ListBox, Select } from "@heroui/react";

export function FilterSelect({
  label,
  value,
  onChange,
  items,
  semua,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  items: { id: string; text: string }[];
  semua: string;
  className?: string;
}) {
  return (
    <Select
      aria-label={label}
      className={className}
      placeholder={semua}
      value={value || "all"}
      onChange={(v) => onChange(v === "all" ? "" : String(v))}
    >
      <Select.Trigger>
        <Select.Value className="min-w-0 flex-1 truncate" />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          <ListBox.Item id="all" textValue={semua}>
            {semua}
            <ListBox.ItemIndicator />
          </ListBox.Item>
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
}
