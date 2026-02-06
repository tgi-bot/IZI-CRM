import React, { useMemo, useRef, useState } from 'react';
import type { ComponentRef, FC, KeyboardEvent, MouseEvent } from 'react';
import { AutoComplete } from 'antd';
import { Input } from 'antd';
import { FormulaVariable } from '../types';

interface FormulaBuilderProps {
  variables: FormulaVariable[];
  value: string | null;
  onChange: (formula: string | null) => void;
  placeholder?: string;
}

export const FormulaBuilder: FC<FormulaBuilderProps> = ({
  variables,
  value,
  onChange,
  placeholder = 'Например: {{order_total}} * 0.03',
}) => {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [cursorPos, setCursorPos] = useState(0);
  const inputRef = useRef<ComponentRef<typeof AutoComplete>>(null);

  const inputValue = value || '';

  // Поиск незакрытой {{ перед курсором
  const findOpenVariable = (
    text: string,
    pos: number
  ): { start: number; searchText: string } | null => {
    // Ищем последнюю {{ перед курсором
    let lastOpen = -1;

    for (let i = pos - 1; i >= 0; i--) {
      if (text[i] === '{' && i > 0 && text[i - 1] === '{') {
        lastOpen = i - 1;
        break;
      }

      if (text[i] === '}' && i > 0 && text[i - 1] === '}') {
        // Если встретили }}, значит переменная закрыта
        break;
      }
    }

    if (lastOpen === -1) return null;

    // Проверяем, есть ли }} после lastOpen
    const afterOpen = text.substring(lastOpen + 2, pos);

    if (afterOpen.includes('}}')) return null;

    return {
      start: lastOpen,
      searchText: afterOpen.toLowerCase(),
    };
  };

  // Обработка изменения текста
  const handleChange = (newValue: string) => {
    onChange(newValue || null);

    // Обновляем позицию курсора после небольшой задержки
    setTimeout(() => {
      const inputElement = inputRef.current?.nativeElement as HTMLInputElement | undefined;

      if (inputElement) {
        const cursorPos = inputElement.selectionStart || 0;

        setCursorPos(cursorPos);

        const openVar = findOpenVariable(newValue, cursorPos);

        setShowSuggestions(!!openVar);
      }
    }, 0);
  };

  // Обработка движения курсора
  const handleKeyUp = (e: KeyboardEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;

    setCursorPos(target.selectionStart || 0);

    const openVar = findOpenVariable(inputValue, target.selectionStart || 0);

    setShowSuggestions(!!openVar);
  };

  const handleClick = (e: MouseEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;

    setCursorPos(target.selectionStart || 0);

    const openVar = findOpenVariable(inputValue, target.selectionStart || 0);

    setShowSuggestions(!!openVar);
  };

  // Обработка выбора переменной из автодополнения
  const handleSelect = (selectedValue: string) => {
    const openVar = findOpenVariable(inputValue, cursorPos);

    if (!openVar) return;

    const before = inputValue.substring(0, openVar.start + 2);
    const after = inputValue.substring(cursorPos);
    const newValue = `${before}${selectedValue}}}${after}`;

    onChange(newValue || null);
    setShowSuggestions(false);

    // Устанавливаем курсор после }}
    setTimeout(() => {
      const inputElement = inputRef.current?.nativeElement as HTMLInputElement | undefined;

      if (inputElement) {
        const newCursorPos = before.length + 2 + selectedValue.length + 2;

        inputElement.setSelectionRange(newCursorPos, newCursorPos);
        inputElement.focus();
        setCursorPos(newCursorPos);
      }
    }, 0);
  };

  // Фильтрация переменных по введенному тексту
  const filteredVariables = useMemo(() => {
    if (!showSuggestions) return [];

    const openVar = findOpenVariable(inputValue, cursorPos);

    if (!openVar) return [];

    const searchText = openVar.searchText;

    return variables
      .filter((v) => {
        const keyMatch = v.key.toLowerCase().includes(searchText);
        const labelMatch = v.label.toLowerCase().includes(searchText);

        return keyMatch || labelMatch;
      })
      .map((v) => ({
        value: v.key,
        label: (
          <div>
            <div className="font-medium">{v.label}</div>
            {v.description && <div className="text-xs text-muted-foreground">{v.description}</div>}
          </div>
        ),
      }));
  }, [variables, inputValue, cursorPos, showSuggestions]);

  return (
    <div className="space-y-2">
      <AutoComplete
        ref={inputRef}
        value={inputValue}
        onChange={handleChange}
        options={showSuggestions ? filteredVariables : []}
        onSelect={handleSelect}
        open={showSuggestions && filteredVariables.length > 0}
        style={{ width: '100%' }}
      >
        <Input
          placeholder={placeholder}
          className="font-mono"
          onKeyUp={handleKeyUp}
          onClick={handleClick}
        />
      </AutoComplete>
      <div className="text-xs text-muted-foreground">
        Используйте переменные в формате {'{{variable_key}}'}. Разрешены математические операции (+,
        -, *, /) и скобки.
      </div>
      <div className="text-xs text-muted-foreground">
        Доступные переменные:{' '}
        {variables.map((v, i) => (
          <span key={v.key}>
            {i > 0 && ', '}
            <code className="bg-muted px-1 py-0.5 rounded">{'{{' + v.key + '}}'}</code> ({v.label})
          </span>
        ))}
      </div>
    </div>
  );
};
