
"use client";

import { useState } from "react";

type FormValues = Record<string, string>;

type ValidationRules<T extends FormValues> = {
  [K in keyof T]?: (value: string, values: T) => string;
};

export function useFormValidation<T extends FormValues>(
  initialValues: T,
  validators: ValidationRules<T>
) {
  const [values, setValues] = useState<T>(initialValues);

  const [touched, setTouched] = useState<
    Partial<Record<keyof T, boolean>>
  >({});

  const errors = {} as Record<keyof T, string>;

  (Object.keys(values) as (keyof T)[]).forEach((field) => {
    errors[field] = validators[field]?.(values[field], values) ?? "";
  });

  const isValid = Object.values(errors).every(
    (error) => error === ""
  );

  const setFieldValue = (field: keyof T, value: string) => {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setTouched((previous) => ({
      ...previous,
      [field]: true,
    }));
  };

  const setFieldTouched = (field: keyof T) => {
    setTouched((previous) => ({
      ...previous,
      [field]: true,
    }));
  };

  return {
    values,
    errors,
    touched,
    isValid,
    setFieldValue,
    setFieldTouched,
  };
}
