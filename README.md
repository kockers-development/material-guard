<div align="center">
  <img src="assets/logo.svg" width="84" height="84" alt="Material Guard" />
  <h1>Material Guard</h1>
  <p>Хук и скилл <code>/material</code> для Antigravity: проверяет отступы по сетке 4/8dp, шкалу скруглений, выравнивание, зоны нажатия 48dp и композицию UI по стандарту Google Material Design 3 (Material You).</p>

  <p>
    <a href="https://github.com/kockers-development/material-guard/releases"><img src="https://img.shields.io/github/v/release/kockers-development/material-guard?style=flat-square&color=3d8bff" alt="Release" /></a>
    <img src="https://img.shields.io/badge/Node.js-20%2B-5fc98a?style=flat-square" alt="Node.js 20+" />
    <img src="https://img.shields.io/badge/license-MIT-a8a8af?style=flat-square" alt="MIT License" />
  </p>
</div>

---

Работает полностью локально, без сетевых запросов и без внешних зависимостей.

## Что умеет

- **Хук `PreInvocation`** — перед каждым шагом проверяет новые UI-строки в `git diff HEAD` (`.css`, `.scss`, `.less`, `.html`, `.tsx`, `.jsx`, `.vue`, `.svelte`) и сразу ловит нарушения сетки `4dp/8dp` (`padding`, `margin`, `gap`), произвольные `border-radius` вне шкалы M3 и односторонние цветные `border-left`/`border-right` на скруглённых карточках.
- **Скилл `/material`** — полное руководство по Google Material Design 3: шкала отступов `4/8dp`, адаптивные брейкпоинты (Window Size Classes), канонические раскладки (`List-Detail`, `Supporting Pane`, `Feed`), осевое и оптическое выравнивание, анатомия компонентов, минимальные зоны нажатия `48×48dp` и правило концентрических скруглений `R_inner = max(0, R_outer - padding)`.
- **CLI-проверка** — можно запускать вручную для аудита отдельных файлов стилей и компонентов.

## Требования

- **Antigravity** (App, IDE или CLI)
- **Node.js 20+**

## Установка

### Antigravity CLI (рекомендуется)

```bash
agy plugin install https://github.com/kockers-development/material-guard
```

### Windows (PowerShell)

```powershell
irm https://raw.githubusercontent.com/kockers-development/material-guard/main/scripts/install.ps1 | iex
```

### macOS и Linux

```sh
curl -fsSL https://raw.githubusercontent.com/kockers-development/material-guard/main/scripts/install.sh | sh
```

После установки перезапусти Antigravity — хук и скилл `/material` заработают автоматически. Повторный запуск команды обновляет плагин до последней версии.

## Использование

1. **Автоматически:** при правках стилей и компонентов хук сам подскажет агенту, если в `git diff` попали некратные `4dp` отступы, произвольные скругления или боковые рамки на скруглённых карточках.
2. **В чате:** вызови `/material` для проектирования, вёрстки или аудита интерфейса по Material You 3.
3. **Вручную из терминала:**

```sh
node ~/.gemini/config/plugins/material-guard/dist/check.mjs src/styles.css src/App.tsx
```

## Безопасность

Подробности — в [SECURITY.md](./SECURITY.md). Плагин читает только локальный `git diff HEAD` текущего проекта, не ходит в сеть и не собирает телеметрию.

## Разработка и проверка

```bash
npm run build
npm test
```

Собранные файлы в `dist/` коммитятся в репозиторий, чтобы установка работала без `npm install`.

## Лицензия

[MIT](LICENSE)
