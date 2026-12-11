#!/usr/bin/env bash
# Uso: scripts/kie.sh create <json-body-file>             -> imprime la respuesta (taskId)
#      scripts/kie.sh status <taskId>                     -> imprime JSON de estado
#      scripts/kie.sh wait <taskId> <out-file> [timeout_s] -> espera y descarga el primer resultado
# La autenticación la agrega el proxy del entorno (no se manda Authorization).
set -euo pipefail
API=https://api.kie.ai/api/v1/jobs
case "$1" in
  create)
    curl -sS -X POST "$API/createTask" -H 'Content-Type: application/json' --data @"$2" ;;
  status)
    curl -sS "$API/recordInfo?taskId=$2" ;;
  wait)
    t=0; limit=${4:-900}
    while :; do
      r=$(curl -sS "$API/recordInfo?taskId=$2")
      state=$(echo "$r" | python3 -c 'import sys,json; print(json.load(sys.stdin)["data"]["state"])')
      if [ "$state" = success ]; then
        url=$(echo "$r" | python3 -c 'import sys,json; d=json.load(sys.stdin)["data"]; print(json.loads(d["resultJson"])["resultUrls"][0])')
        curl -sS -L -o "$3" "$url"; echo "$r" > "$3.json"; echo "OK $url"; exit 0
      fi
      if [ "$state" = fail ]; then echo "FAIL $r"; exit 1; fi
      sleep 10; t=$((t+10)); [ $t -ge $limit ] && { echo "TIMEOUT $state"; exit 2; }
    done ;;
esac
