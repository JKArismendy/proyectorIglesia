#!/usr/bin/env bash
# Prepara el proyecto en un Mac y arranca la app o genera el .dmg.
#
# Uso (desde la carpeta del proyecto, en Terminal):
#   ./plataformas/mac/preparar.sh          -> instala dependencias y abre la app en desarrollo
#   ./plataformas/mac/preparar.sh build    -> instala dependencias y genera dist/mac/*.dmg
#
# Requisitos: macOS, Node.js LTS (https://nodejs.org) y, si se quiere regenerar el logo, ffmpeg.

set -euo pipefail

if [ "$(uname)" != "Darwin" ]; then
  echo "Este script es solo para macOS. En Windows usa: npm run build:win"
  exit 1
fi

cd "$(dirname "$0")/../.."

if ! command -v node >/dev/null 2>&1; then
  echo "Falta Node.js. Instala la versión LTS desde https://nodejs.org y vuelve a ejecutar."
  exit 1
fi

if [ ! -d resources ]; then
  echo "AVISO: falta la carpeta resources/ (fondos, logo y medios). No está en git."
  echo "Cópiala desde el PC con Windows dentro de la carpeta del proyecto y vuelve a ejecutar."
  exit 1
fi

echo "==> Instalando dependencias (npm install)"
npm install

echo "==> Descargando Electron (npx install-electron)"
npx install-electron

case "${1:-dev}" in
  dev)
    echo "==> Abriendo la app en desarrollo (npm run dev)"
    npm run dev
    ;;
  build)
    echo "==> Generando el .dmg (npm run build:mac)"
    npm run build:mac
    echo "Listo. Revisa dist/mac/"
    ;;
  *)
    echo "Uso: $0 [dev|build]"
    exit 1
    ;;
esac
