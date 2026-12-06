Настройка шаблона React + TypeScript + Vite
Данный шаблон предоставляет минимальную конфигурацию для запуска проекта React с использованием сборщика Vite. В комплект включены поддержка горячей замены модулей (HMR) и базовые правила статического анализа кода (ESLint).
Официальные плагины
Для обеспечения быстрой перезагрузки компонентов (Fast Refresh) доступны два официальных плагина:
@vitejs/plugin-react: использует Babel (или oxc при использовании rolldown-vite).
@vitejs/plugin-react-swc: использует SWC для обеспечения максимальной производительности.
React Compiler
Компилятор React отключен в данном шаблоне по умолчанию в связи с его негативным влиянием на производительность среды разработки и процесса сборки. Инструкция по его ручному добавлению доступна в официальной документации React.
Расширение конфигурации ESLint для производственной среды
При разработке приложений для промышленной эксплуатации (production) рекомендуется обновить конфигурацию ESLint для включения правил линтинга с учетом типов данных (type-aware lint rules).
Пример конфигурации (файл eslint.config.js):
javascript
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Замена базовых рекомендаций на строгую проверку типов
      tseslint.configs.recommendedTypeChecked,
      // Альтернативный вариант для максимальной строгости:
      // tseslint.configs.strictTypeChecked,
      // Опциональное добавление стилистических правил:
      // tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
])
Специфичные правила линтинга для React
Для применения правил, специфичных непосредственно для экосистемы React, рекомендуется установить дополнительные пакеты: eslint-plugin-react-x и eslint-plugin-react-dom.
Пример интеграции данных плагинов в конфигурацию (файл eslint.config.js):
javascript
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Включение рекомендуемых правил для React и TypeScript
      reactX.configs['recommended-typescript'],
      // Включение рекомендуемых правил для React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
])
Также следует подключить node.js для открытия приложения.
