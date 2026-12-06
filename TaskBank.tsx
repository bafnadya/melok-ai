
import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'

import {
  BookOpen,
  ChevronDown,
  CloudDownload,
  FileUp,
  Info,
  Plus,
  Search,
  Upload,
  X,
} from 'lucide-react'

import type { Task } from '../data'
import { EmptyState, Modal, PageTitle } from './UI'

type TaskBankProps = {
  tasks: Task[]
  onChange: (tasks: Task[]) => void
  onNotify: (message: string) => void
}

type ImportedTask = Omit<Task, 'id'>

// Преобразование одного задания из импортируемого файла.
function normalizeImportedTask(
  value: Record<string, unknown>
): ImportedTask | null {
  const number = String(
    value.number ?? value.Номер ?? ''
  ).trim()

  const topic = String(
    value.topic ?? value.Тема ?? ''
  ).trim()

  const text = String(
    value.text ??
      value.task ??
      value.Задание ??
      value.Формулировка ??
      ''
  ).trim()

  const answer = String(
    value.answer ?? value.Ответ ?? ''
  ).trim()

  const rawDifficulty = String(
    value.difficulty ??
      value.сложность ??
      value.Сложность ??
      ''
  )
    .trim()
    .toLowerCase()

  if (!number || !topic || !text || !answer) {
    return null
  }

  return {
    number,
    topic,
    text,
    answer,
    difficulty: rawDifficulty.includes('повыш')
      ? 'Повышенный'
      : 'Базовый',
  }
}

// Чтение заданий из HTML, TXT и JSON.
function parseTaskFile(
  fileName: string,
  raw: string
): ImportedTask[] {
  const extension = fileName
    .split('.')
    .pop()
    ?.toLowerCase()

  if (extension === 'json') {
    const data = JSON.parse(raw)

    const rows = Array.isArray(data)
      ? data
      : Array.isArray(data?.tasks)
        ? data.tasks
        : []

    return rows
      .map((row: unknown) =>
        row && typeof row === 'object'
          ? normalizeImportedTask(
              row as Record<string, unknown>
            )
          : null
      )
      .filter(
        (task: ImportedTask | null): task is ImportedTask =>
          task !== null
      )
  }

  let source = raw

  if (extension === 'html' || extension === 'htm') {
    const document = new DOMParser().parseFromString(
      raw,
      'text/html'
    )

    source =
      document.body.innerText ||
      document.body.textContent ||
      ''
  }

  return source
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const cells = line
        .split(';')
        .map((cell) => cell.trim())

      // Пропускаем заголовок таблицы.
      if (
        index === 0 &&
        cells.some((cell) =>
          ['номер', 'number'].includes(
            cell.toLowerCase()
          )
        )
      ) {
        return null
      }

      if (cells.length < 4) {
        return null
      }

      return normalizeImportedTask({
        number: cells[0],
        topic: cells[1],
        text: cells[2],
        answer: cells[3],
        difficulty: cells[4] ?? '',
      })
    })
    .filter(
      (task): task is ImportedTask =>
        task !== null
    )
}

export default function TaskBank({
  tasks,
  onChange,
  onNotify,
}: TaskBankProps) {
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState('all')

  const [manualOpen, setManualOpen] = useState(false)
  const [meshOpen, setMeshOpen] = useState(false)
  const [importError, setImportError] = useState('')

  const fileRef = useRef<HTMLInputElement>(null)

  const [newTask, setNewTask] = useState({
    number: '',
    topic: '',
    text: '',
    answer: '',
    difficulty: 'Базовый' as Task['difficulty'],
  })

  const topics = useMemo(
    () => Array.from(new Set(tasks.map((task) => task.topic))),
    [tasks]
  )

  const filtered = tasks.filter((task) => {
    const textMatch = `${task.number} ${task.topic} ${task.text}`
      .toLowerCase()
      .includes(query.toLowerCase())

    return (
      textMatch &&
      (topic === 'all' || task.topic === topic)
    )
  })

  // Импорт заданий из выбранного файла.
  const importFile = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0]

    event.target.value = ''

    if (!file) return

    setImportError('')

    try {
      const parsed = parseTaskFile(
        file.name,
        await file.text()
      )

      if (!parsed.length) {
        throw new Error(
          'В файле не найдены задания. Проверьте формат и обязательные поля.'
        )
      }

      const imported: Task[] = parsed.map(
        (task, index) => ({
          ...task,
          id: `file-${Date.now()}-${index}`,
        })
      )

      onChange([...tasks, ...imported])

      onNotify(
        `Добавлено заданий: ${imported.length}`
      )

      setMeshOpen(false)
    } catch (error) {
      setImportError(
        error instanceof Error
          ? error.message
          : 'Не удалось прочитать файл.'
      )
    }
  }

  // Ручное добавление задания.
  const addTask = (event: FormEvent) => {
    event.preventDefault()

    const task: Task = {
      ...newTask,
      id: `manual-${Date.now()}`,
    }

    onChange([task, ...tasks])

    setManualOpen(false)

    setNewTask({
      number: '',
      topic: '',
      text: '',
      answer: '',
      difficulty: 'Базовый',
    })

    onNotify('Задание добавлено в банк')
  }

  return (
    <div className="page bank-page">
      <PageTitle
        eyebrow="Единая база для проверки и практики"
        title="Банк заданий"
        description="Добавляйте задания вручную или загружайте файлы, чтобы использовать их в практике."
        action={
          <button
            className="button button-primary"
            onClick={() => setManualOpen(true)}
          >
            <Plus size={18} />
            Добавить задание
          </button>
        }
      />

      {/* Загрузка заданий из МЭШ */}
      <section className="import-banner">
        <div className="import-banner-icon">
          <CloudDownload size={27} />
        </div>

        <div>
          <h2>Задания из МЭШ</h2>
          <p>
            Загрузите сохранённую подборку в формате
            HTML, TXT или JSON. Прямая синхронизация
            с МЭШ не подключена.
          </p>
        </div>

        <button
          className="button button-dark"
          onClick={() => {
            setImportError('')
            setMeshOpen(true)
          }}
        >
          Загрузка файлов
          <ChevronDown size={17} />
        </button>
      </section>

      {/* Список заданий */}
      <section className="panel bank-list-panel">
        <div className="table-toolbar bank-toolbar">
          <label className="search-field">
            <Search size={18} />

            <input
              value={query}
              onChange={(event) =>
                setQuery(event.target.value)
              }
              placeholder="Номер, тема или текст задания"
              aria-label="Поиск заданий"
            />
          </label>

          <select
            value={topic}
            onChange={(event) =>
              setTopic(event.target.value)
            }
            aria-label="Фильтр по теме"
          >
            <option value="all">Все темы</option>

            {topics.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <span className="roster-count">
            {filtered.length} заданий
          </span>
        </div>

        {filtered.length ? (
          <div className="bank-grid">
            {filtered.map((task) => (
              <article
                className="bank-task"
                key={task.id}
              >
                <div className="bank-task-top">
                  <span className="task-number">
                    {task.number}
                  </span>
                </div>

                <span className="bank-task-topic">
                  {task.topic}
                </span>

                <h3>{task.text}</h3>

                <div className="bank-task-bottom">
                  <span>
                    {task.difficulty} уровень
                  </span>

                  <details>
                    <summary>Ответ</summary>
                    <b>{task.answer}</b>
                  </details>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Задания не найдены"
            text="Измените поисковый запрос или добавьте новое задание."
          />
        )}
      </section>

      {/* Скрытый выбор файла */}
      <input
        ref={fileRef}
        className="visually-hidden-input"
        type="file"
        accept=".html,.htm,.txt,.json,text/html,text/plain,application/json"
        onChange={importFile}
        tabIndex={-1}
      />

      {/* Форма ручного добавления */}
      {manualOpen && (
        <Modal
          title="Новое задание"
          description="Оно сразу появится в банке и станет доступно для подбора практики."
          onClose={() => setManualOpen(false)}
        >
          <form
            className="manual-task-form"
            onSubmit={addTask}
          >
            <div className="form-grid-two">
              <label>
                Номер

                <input
                  required
                  autoFocus
                  value={newTask.number}
                  onChange={(event) =>
                    setNewTask({
                      ...newTask,
                      number: event.target.value,
                    })
                  }
                  placeholder="Например, ЛУ-102"
                />
              </label>

              <label>
                Тема

                <input
                  required
                  list="topic-suggestions"
                  value={newTask.topic}
                  onChange={(event) =>
                    setNewTask({
                      ...newTask,
                      topic: event.target.value,
                    })
                  }
                  placeholder="Линейные уравнения"
                />

                <datalist id="topic-suggestions">
                  {topics.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </datalist>
              </label>
            </div>

            <label>
              Формулировка задания

              <textarea
                required
                rows={4}
                value={newTask.text}
                onChange={(event) =>
                  setNewTask({
                    ...newTask,
                    text: event.target.value,
                  })
                }
                placeholder="Введите условие задания"
              />
            </label>

            <div className="form-grid-two">
              <label>
                Эталонный ответ

                <input
                  required
                  value={newTask.answer}
                  onChange={(event) =>
                    setNewTask({
                      ...newTask,
                      answer: event.target.value,
                    })
                  }
                  placeholder="Например, 6"
                />
              </label>

              <label>
                Сложность

                <select
                  value={newTask.difficulty}
                  onChange={(event) =>
                    setNewTask({
                      ...newTask,
                      difficulty: event.target.value as Task['difficulty'],
                    })
                  }
                >
                  <option>Базовый</option>
                  <option>Повышенный</option>
                </select>
              </label>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setManualOpen(false)}
              >
                Отмена
              </button>

              <button
                className="button button-primary"
                type="submit"
              >
                <Plus size={17} />
                Добавить в банк
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Окно загрузки из МЭШ */}
      {meshOpen && (
        <Modal
          title="Загрузка заданий из МЭШ"
          description="Выберите сохранённый файл с заданиями. Для загрузки поддерживаются HTML, TXT и JSON."
          onClose={() => setMeshOpen(false)}
        >
          <div className="mesh-instructions">
            <div className="mesh-step">
              <span>1</span>

              <div>
                <h3>Сохраните подборку</h3>
                <p>
                  Выгрузите или сохраните страницу
                  с заданиями из МЭШ на устройство.
                </p>
              </div>
            </div>

            <div className="mesh-step">
              <span>2</span>

              <div>
                <h3>Подготовьте файл</h3>
                <p>
                  Для TXT используйте строки с
                  полями через точку с запятой:
                  номер; тема; задание; ответ; сложность.
                  JSON поддерживает массив объектов
                  с такими же полями.
                </p>
              </div>
            </div>

            <div className="mesh-step">
              <span>3</span>

              <div>
                <h3>Загрузите файл</h3>
                <p>
                  Проверьте задания в банке после импорта.
                </p>
              </div>
            </div>
          </div>

          <div className="integration-note">
            <Info size={18} />

            <p>
              Файл обрабатывается локально в браузере.
              Автоматический вход и синхронизация с
              МЭШ не выполняются.
            </p>
          </div>

          {importError && (
            <div className="form-error" role="alert">
              {importError}
            </div>
          )}

          <div className="modal-actions spread">
            <button
              className="button button-secondary"
              onClick={() => fileRef.current?.click()}
            >
              <FileUp size={17} />
              Выбрать файл
            </button>

            <button
              className="button button-primary"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={17} />
              Загрузить задания
            </button>
          </div>
        </Modal>
      )}

      {/* Ошибка импорта */}
      {importError && !meshOpen && (
        <div className="floating-error">
          <X size={17} />
          {importError}

          <button
            onClick={() => setImportError('')}
            aria-label="Закрыть ошибку"
          >
            ×
          </button>
        </div>
      )}

      <div className="bank-bottom-note">
        <BookOpen size={16} />
        Добавляйте задания вручную или из сохранённых файлов.
      </div>
    </div>
  )
}
