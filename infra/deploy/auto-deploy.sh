#!/usr/bin/env bash
# Atualização automática da produção a partir do GitHub (corre no servidor, via barbershop-deploy.timer).
# Se o ramo DEPLOY_BRANCH (por omissão main) avançou desde o último deploy bem-sucedido, faz checkout desse
# commit e reconstrói a stack. O .env e a pasta backups/ não estão no git e ficam intactos.
# Um commit cuja construção falhou não é repetido: fica à espera do próximo push (ou de --force).
#   auto-deploy.sh          atualiza só se houver um commit novo
#   auto-deploy.sh --force  reconstrói o último commit do ramo, mesmo que já esteja instalado
set -euo pipefail

main() {
  local app_dir branch state_dir target deployed failed
  app_dir=$(cd "$(dirname "$0")/../.." && pwd)
  branch=${DEPLOY_BRANCH:-main}
  # O systemd define STATE_DIRECTORY (StateDirectory= na unidade)
  state_dir=${STATE_DIRECTORY:-/var/lib/barbershop-deploy}
  mkdir -p "$state_dir"
  cd "$app_dir"

  git fetch --quiet origin "$branch"
  target=$(git rev-parse "origin/$branch")
  deployed=$(cat "$state_dir/deployed" 2>/dev/null || true)
  failed=$(cat "$state_dir/failed" 2>/dev/null || true)

  if [[ ${1:-} != --force && ( $target == "$deployed" || $target == "$failed" ) ]]; then
    exit 0
  fi

  echo "a instalar ${target:0:7} ($branch): $(git log -1 --format=%s "$target")"
  git checkout --quiet --force -B "$branch" "$target"
  # As imagens são todas construídas antes de recriar contentores: se a construção falhar, nada é substituído
  if docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build --remove-orphans; then
    echo "$target" > "$state_dir/deployed"
    rm -f "$state_dir/failed"
    docker image prune -f > /dev/null
    echo "instalado ${target:0:7}"
  else
    echo "$target" > "$state_dir/failed"
    echo "ERRO: a atualização para ${target:0:7} falhou; a stack anterior continua a correr" >&2
    exit 1
  fi
}

# Tudo dentro de main e exit na mesma linha: o git checkout pode reescrever este ficheiro enquanto o bash o lê
main "$@"; exit
