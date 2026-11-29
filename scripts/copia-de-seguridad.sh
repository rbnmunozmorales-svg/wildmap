#!/bin/zsh
# COPIA DE SEGURIDAD DE WILDMAP.
#
# Se lleva a disco TODO lo que han escrito las personas. Una carpeta por
# dia, un fichero JSON por tabla. No borra nada, solo lee.
#
# Uso:  ./scripts/copia-de-seguridad.sh
# Sale en:  ~/Documents/Emp. Salvaje HQ/APPS/copias-wildmap/AAAA-MM-DD/

set -e
cd "$(dirname "$0")/.."

PROYECTO="wfhrdfgjglwgumpdspuf"
TOKEN=$(grep '^SUPABASE_ACCESS_TOKEN_RUBEN=' .env.local | cut -d= -f2- | tr -d '"'"'"'')
DESTINO="$HOME/Documents/Emp. Salvaje HQ/APPS/copias-wildmap/$(date +%Y-%m-%d)"
mkdir -p "$DESTINO"

consulta() {
  curl -s -X POST "https://api.supabase.com/v1/projects/$PROYECTO/database/query" \
    -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
    -d "$(jq -Rn --arg q "$1" '{query:$q}')"
}

TABLAS=$(consulta "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by table_name;" | jq -r '.[].table_name')

TOTAL=0
for T in ${(f)TABLAS}; do
  consulta "select coalesce(jsonb_agg(t), '[]'::jsonb) from public.\"$T\" t;" \
    | jq '.[0].coalesce' > "$DESTINO/$T.json"
  N=$(jq 'length' "$DESTINO/$T.json")
  TOTAL=$((TOTAL + N))
  printf '%-28s %s\n' "$T" "$N"
done

# Las cuentas, para poder devolverle el acceso a alguien.
consulta "select id, email, created_at, last_sign_in_at from auth.users order by created_at;" \
  > "$DESTINO/_cuentas.json"

echo
echo "$TOTAL filas guardadas en $DESTINO"
