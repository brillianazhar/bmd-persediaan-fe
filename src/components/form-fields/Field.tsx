"use client";
import { Input, Label, TextField } from "@heroui/react";

const Field = ({
  label,
  value,
  onChange,
  type = "text",
  required,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  className?: string;
}) => {
  return (
    <TextField
      fullWidth
      isRequired={required}
      type={type}
      value={value}
      onChange={onChange}
      className={className}
    >
      <Label>{label}</Label>
      <Input min={type === "number" ? 0 : undefined} />
    </TextField>
  );
};

export default Field;
