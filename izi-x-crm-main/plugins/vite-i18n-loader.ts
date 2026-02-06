import type { Plugin } from 'vite';
import type { PluginContext } from 'rollup';
import { readFileSync, existsSync, readdirSync, statSync, mkdirSync, writeFileSync } from 'fs';
import { resolve, relative, join } from 'path';

type Locale = 'en' | 'ru' | 'ar';
const SUPPORTED_LANGUAGES: Locale[] = ['en', 'ru', 'ar'];

type NestedTranslations = Record<string, unknown>;

type I18nFile = {
  [K in Locale]?: NestedTranslations;
};

function flattenTranslations(obj: NestedTranslations, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};

  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}.${key}` : key;

    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      Object.assign(result, flattenTranslations(value as NestedTranslations, newKey));
    } else {
      result[newKey] = String(value);
    }
  }

  return result;
}

function extractICUVariables(message: string): Set<string> {
  const variables = new Set<string>();

  // Helper function to find matching closing brace
  function findMatchingBrace(str: string, start: number): number {
    let depth = 1;
    let i = start + 1;

    while (depth > 0 && i < str.length) {
      if (str[i] === '{') depth++;
      if (str[i] === '}') depth--;
      if (depth > 0) i++;
    }

    return i;
  }

  // Helper function to parse a block and extract variables
  function parseBlock(str: string, start: number, end: number, isInsidePlural: boolean): void {
    const block = str.substring(start + 1, end);

    // Check if this is a plural block
    if (block.includes('plural')) {
      // Extract variable name from plural block (e.g., "count, plural, ...")
      const pluralMatch = block.match(/^(\w+),/);

      if (pluralMatch) {
        variables.add(pluralMatch[1]);
      }

      // Parse nested blocks inside plural (but don't extract their variables)
      let i = start + 1;

      while (i < end) {
        if (str[i] === '{') {
          const nestedEnd = findMatchingBrace(str, i);

          // Recursively parse nested block, but mark as inside plural
          parseBlock(str, i, nestedEnd, true);
          i = nestedEnd + 1;
        } else {
          i++;
        }
      }
    } else if (!isInsidePlural) {
      // Only extract variables if we're not inside a plural block
      const varMatch = block.match(/^(\w+)(?:,|$)/);

      if (varMatch) {
        variables.add(varMatch[1]);
      }

      // Parse nested blocks
      let i = start + 1;

      while (i < end) {
        if (str[i] === '{') {
          const nestedEnd = findMatchingBrace(str, i);

          parseBlock(str, i, nestedEnd, false);
          i = nestedEnd + 1;
        } else {
          i++;
        }
      }
    }
  }

  // Parse the entire message
  let i = 0;

  while (i < message.length) {
    if (message[i] === '{') {
      const end = findMatchingBrace(message, i);

      parseBlock(message, i, end, false);
      i = end + 1;
    } else {
      i++;
    }
  }

  return variables;
}

function validateKeys(translations: Record<Locale, Record<string, string>>): void {
  const allKeys = new Set<string>();

  // Collect all keys from all languages
  for (const lang of SUPPORTED_LANGUAGES) {
    Object.keys(translations[lang]).forEach((key) => allKeys.add(key));
  }

  // Check that all languages have the same keys
  for (const lang of SUPPORTED_LANGUAGES) {
    const langKeys = new Set(Object.keys(translations[lang]));
    const missingKeys = Array.from(allKeys).filter((key) => !langKeys.has(key));

    if (missingKeys.length > 0) {
      throw new Error(`Language "${lang}" is missing keys: ${missingKeys.join(', ')}`);
    }

    const extraKeys = Array.from(langKeys).filter((key) => !allKeys.has(key));

    if (extraKeys.length > 0) {
      throw new Error(`Language "${lang}" has extra keys: ${extraKeys.join(', ')}`);
    }
  }
}

function validateVariables(translations: Record<Locale, Record<string, string>>): void {
  const allKeys = new Set<string>();

  for (const lang of SUPPORTED_LANGUAGES) {
    Object.keys(translations[lang]).forEach((key) => allKeys.add(key));
  }

  for (const key of allKeys) {
    const variableSets = new Map<Locale, Set<string>>();

    for (const lang of SUPPORTED_LANGUAGES) {
      const message = translations[lang][key];

      if (message) {
        variableSets.set(lang, extractICUVariables(message));
      }
    }

    // Compare variable sets across all languages
    const langArray = Array.from(variableSets.entries());

    if (langArray.length > 1) {
      const firstLang = langArray[0][0];
      const firstVariables = langArray[0][1];

      for (let i = 1; i < langArray.length; i++) {
        const [currentLang, currentVariables] = langArray[i];
        const missing = Array.from(firstVariables).filter((v) => !currentVariables.has(v));
        const extra = Array.from(currentVariables).filter((v) => !firstVariables.has(v));

        if (missing.length > 0 || extra.length > 0) {
          const issues: string[] = [];

          if (missing.length > 0) {
            issues.push(`missing: ${missing.join(', ')}`);
          }

          if (extra.length > 0) {
            issues.push(`extra: ${extra.join(', ')}`);
          }

          throw new Error(
            `Message ID "${key}" has mismatched ICU variables between "${firstLang}" and "${currentLang}": ${issues.join('; ')}`
          );
        }
      }
    }
  }
}

function generateMessagesFile(translations: Record<Locale, Record<string, string>>): string {
  const indent = (level: number) => '  '.repeat(level);

  // Generate messages object
  let output = `// This file is auto-generated by vite-i18n-loader plugin. Do not edit manually.\n\n`;

  output += `export const messages = {\n`;

  for (const lang of SUPPORTED_LANGUAGES) {
    output += `${indent(1)}${lang}: {\n`;
    const langMessages = translations[lang];
    const sortedKeys = Object.keys(langMessages).sort();

    for (const key of sortedKeys) {
      const value = langMessages[key];
      // Escape quotes and newlines in the value
      const escapedValue = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');

      output += `${indent(2)}"${key}": "${escapedValue}",\n`;
    }

    output += `${indent(1)}},\n`;
  }

  output += `} as const;\n\n`;

  // Generate type
  output += `export type MessageKey = keyof typeof messages.en;\n`;

  return output;
}

function findI18nFiles(dir: string, fileList: string[] = []): string[] {
  const files = readdirSync(dir);

  for (const file of files) {
    const filePath = join(dir, file);
    const stat = statSync(filePath);

    if (stat.isDirectory()) {
      findI18nFiles(filePath, fileList);
    } else if (file.includes('i18n.json')) {
      fileList.push(filePath);
    }
  }

  return fileList;
}

function loadAndProcessI18nFiles(srcDir: string): Record<Locale, Record<string, string>> {
  const result: Record<Locale, Record<string, string>> = {
    en: {},
    ru: {},
    ar: {},
  };

  // Track which file each key came from for duplicate detection
  const keySources: Record<Locale, Record<string, string>> = {
    en: {},
    ru: {},
    ar: {},
  };

  // Find all *i18n.json files in src directory
  const files = findI18nFiles(srcDir);

  for (const filePath of files) {
    if (!existsSync(filePath)) {
      continue;
    }

    try {
      const fileContent = readFileSync(filePath, 'utf-8');
      const translations = JSON.parse(fileContent) as I18nFile;

      // Process each language in the file
      for (const lang of SUPPORTED_LANGUAGES) {
        const langTranslations = translations[lang];

        if (langTranslations) {
          // Flatten nested structure - keys are used as-is without path prefix
          const flattened = flattenTranslations(langTranslations);

          // Use keys directly from flattened structure
          for (const [key, value] of Object.entries(flattened)) {
            // Check for duplicate keys
            if (key in result[lang]) {
              const existingFile = keySources[lang][key];
              const relativeFilePath = relative(srcDir, filePath);
              const relativeExistingFile = relative(srcDir, existingFile);

              throw new Error(
                `Duplicate translation key "${key}" for language "${lang}" found in:\n  - ${relativeExistingFile}\n  - ${relativeFilePath}\n\nEach key must be unique per language.`
              );
            }

            result[lang][key] = value;
            keySources[lang][key] = filePath;
          }
        }
      }
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error(`Failed to parse JSON file "${filePath}": ${error.message}`);
      }

      throw error;
    }
  }

  return result;
}

export function viteI18nLoader(): Plugin {
  const srcDir = resolve(process.cwd(), 'src');
  const outputPath = resolve(srcDir, 'generated', 'messages.ts');
  const generatedDir = resolve(srcDir, 'generated');

  const generateMessages = (plugin?: PluginContext): void => {
    try {
      // Load and process all i18n files
      const translations = loadAndProcessI18nFiles(srcDir);

      // Validate translations
      validateKeys(translations);
      validateVariables(translations);

      // Generate TypeScript file
      const content = generateMessagesFile(translations);

      // Ensure generated directory exists
      if (!existsSync(generatedDir)) {
        mkdirSync(generatedDir, { recursive: true });
      }

      // Write generated file
      writeFileSync(outputPath, content, 'utf-8');

      plugin?.addWatchFile(outputPath);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);

      console.error(`[vite-i18n-loader] Error: ${errorMessage}`);
      plugin?.error(errorMessage);
    }
  };

  return {
    name: 'vite-i18n-loader',
    buildStart() {
      generateMessages(this);
    },
    configureServer(server) {
      // Watch for changes to i18n files
      server.watcher.add(resolve(srcDir, '**/*i18n.json'));

      const handleFileChange = (file: string) => {
        if (file.includes('i18n.json')) {
          // In dev mode, we don't need to pass plugin instance
          generateMessages();
        }
      };

      server.watcher.on('change', handleFileChange);
      server.watcher.on('add', handleFileChange);
      server.watcher.on('unlink', handleFileChange);
    },
  };
}
