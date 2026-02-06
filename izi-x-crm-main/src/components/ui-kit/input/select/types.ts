export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface SelectOptionGroup<TOption extends SelectOption = SelectOption> {
  label: string;
  title: string;
  options: TOption[];
}
