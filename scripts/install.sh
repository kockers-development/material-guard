#!/usr/bin/env sh
set -eu

REPO="kockers-development/material-guard"
PLUGIN_DIR="${HOME}/.gemini/config/plugins/material-guard"
AGENTS_SKILLS_DIR="${HOME}/.agents/skills"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 20+ не найден в PATH. Установи Node.js и повтори запуск." >&2
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Требуется Node.js 20 или новее (найдена $(node -v))." >&2
  exit 1
fi

mkdir -p "$(dirname "$PLUGIN_DIR")" "$AGENTS_SKILLS_DIR"

if command -v git >/dev/null 2>&1; then
  if [ -d "$PLUGIN_DIR/.git" ]; then
    echo "Обновляю material-guard..."
    git -C "$PLUGIN_DIR" pull --ff-only
  else
    rm -rf "$PLUGIN_DIR"
    echo "Устанавливаю material-guard из GitHub..."
    git clone --depth 1 "https://github.com/${REPO}.git" "$PLUGIN_DIR"
  fi
else
  TMP_DIR="$(mktemp -d)"
  trap 'rm -rf "$TMP_DIR"' EXIT
  echo "Скачиваю архив material-guard..."
  curl -fsSL "https://github.com/${REPO}/archive/refs/heads/main.tar.gz" | tar -xz -C "$TMP_DIR"
  rm -rf "$PLUGIN_DIR"
  mv "$TMP_DIR/material-guard-main" "$PLUGIN_DIR"
fi

rm -rf "${AGENTS_SKILLS_DIR}/material"
cp -R "${PLUGIN_DIR}/skills/material" "${AGENTS_SKILLS_DIR}/material"

echo "Готово: $PLUGIN_DIR"
echo "Скилл /material также скопирован в ${AGENTS_SKILLS_DIR}/material"
echo "Перезапусти Antigravity — хук и скилл /material заработают автоматически."
