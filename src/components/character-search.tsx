"use client";

import type * as React from "react";
import { RotateCcw, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SPECIES, type CharacterFilters } from "@/lib/types";

const STATUS_OPTIONS = {
  "": "Any",
  Alive: "Alive",
  Dead: "Dead",
  unknown: "Unknown",
} as const;

const SPECIES_OPTIONS = Object.fromEntries([
  ["", "Any"],
  ...SPECIES.map((s) => [s, s === "unknown" ? "Unknown" : s]),
]) as Record<CharacterFilters["species"], string>;

const GENDER_OPTIONS = {
  "": "Any",
  Female: "Female",
  Male: "Male",
  Genderless: "Genderless",
  unknown: "Unknown",
} as const;

type Update = (
  patch: Partial<CharacterFilters>,
  options?: { immediate?: boolean },
) => void;

function FilterSelect<K extends "status" | "species" | "gender">({
  field,
  label,
  options,
  value,
  onChange,
}: {
  field: K;
  label: string;
  options: Record<CharacterFilters[K], string>;
  value: CharacterFilters[K];
  onChange: Update;
}) {
  const id = `search-${field}`;
  return (
    <div className="flex flex-col gap-2">
      <Label id={`${id}-label`} htmlFor={id}>
        {label}
      </Label>
      <Select
        items={options}
        value={value}
        onValueChange={(next) =>
          onChange(
            { [field]: (next ?? "") as CharacterFilters[K] },
            { immediate: true },
          )
        }
      >
        <SelectTrigger
          id={id}
          aria-labelledby={`${id}-label`}
          className="h-9 w-full"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(options).map(([optionValue, optionLabel]) => (
            <SelectItem key={optionValue} value={optionValue}>
              {optionLabel as string}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function FilterInput({
  field,
  label,
  placeholder,
  value,
  onChange,
  inputRef,
}: {
  inputRef?: React.Ref<HTMLInputElement>;
  field: "name";
  label: string;
  placeholder: string;
  value: string;
  onChange: Update;
}) {
  const id = `search-${field}`;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          ref={inputRef}
          id={id}
          type="search"
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange({ [field]: e.target.value })}
          className="h-9 pl-8"
        />
      </div>
    </div>
  );
}

export function CharacterSearch({
  filters,
  onChange,
  onReset,
  canReset,
  nameInputRef,
}: {
  nameInputRef?: React.Ref<HTMLInputElement>;
  filters: CharacterFilters;
  onChange: Update;
  onReset: () => void;
  canReset: boolean;
}) {
  return (
    <form
      role="search"
      aria-label="Search characters"
      onSubmit={(e) => {
        e.preventDefault();
        // Enter applies the pending text right away instead of waiting.
        onChange({}, { immediate: true });
      }}
      className="grid grid-cols-1 items-end gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
    >
      <FilterInput
        field="name"
        label="Name"
        placeholder="e.g. Rick"
        value={filters.name}
        onChange={onChange}
        inputRef={nameInputRef}
      />
      <FilterSelect
        field="status"
        label="Status"
        options={STATUS_OPTIONS}
        value={filters.status}
        onChange={onChange}
      />
      <FilterSelect
        field="species"
        label="Species"
        options={SPECIES_OPTIONS}
        value={filters.species}
        onChange={onChange}
      />
      <FilterSelect
        field="gender"
        label="Gender"
        options={GENDER_OPTIONS}
        value={filters.gender}
        onChange={onChange}
      />
      <Button
        type="button"
        variant="outline"
        className="h-9 sm:col-span-2 lg:col-span-1"
        onClick={onReset}
        disabled={!canReset}
      >
        <RotateCcw aria-hidden />
        Reset
      </Button>
    </form>
  );
}
