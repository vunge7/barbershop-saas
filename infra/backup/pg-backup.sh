#!/bin/sh
# Cópia de segurança diária da base de dados com pg_dump (formato custom, comprimido).
#   loop  (por omissão): faz uma cópia por dia à hora BACKUP_TIME (HH:MM, fuso TZ) — usado pelo serviço "backup"
#   once : faz uma cópia agora e termina
# Apaga as cópias com mais de BACKUP_RETENTION_DAYS dias.
# Restaurar: pg_restore --clean --if-exists -h postgres -U barbearia -d barbearia /backups/<ficheiro>.dump
set -eu

: "${PGHOST:=postgres}"
: "${PGUSER:=barbearia}"
: "${PGDATABASE:=barbearia}"
: "${BACKUP_DIR:=/backups}"
: "${BACKUP_TIME:=02:00}"
: "${BACKUP_RETENTION_DAYS:=14}"
export PGHOST PGUSER PGDATABASE

backup_once() {
  mkdir -p "$BACKUP_DIR"
  file="$BACKUP_DIR/${PGDATABASE}-$(date +%Y%m%d-%H%M%S).dump"
  # Escreve para um ficheiro temporário: uma cópia interrompida nunca fica com o nome final
  pg_dump --format=custom --compress=9 --file="$file.part"
  mv "$file.part" "$file"
  echo "$(date '+%F %T') cópia criada: $file ($(du -h "$file" | cut -f1))"
  find "$BACKUP_DIR" -name "${PGDATABASE}-*.dump" -type f -mtime +"$BACKUP_RETENTION_DAYS" -print -delete
}

seconds_until() {
  now=$(date +%s)
  target=$(date -d "$(date +%F) $1" +%s)
  [ "$target" -le "$now" ] && target=$((target + 86400))
  echo $((target - now))
}

case "${1:-loop}" in
  once) backup_once ;;
  loop)
    echo "Cópias diárias às $BACKUP_TIME (retenção: $BACKUP_RETENTION_DAYS dias) em $BACKUP_DIR"
    until pg_isready -q; do sleep 2; done
    while true; do
      sleep "$(seconds_until "$BACKUP_TIME")"
      backup_once || echo "$(date '+%F %T') ERRO: a cópia falhou" >&2
    done
    ;;
  *) echo "uso: $0 [loop|once]" >&2; exit 2 ;;
esac
