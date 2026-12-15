#!/usr/bin/env bash
# 定时备份入口：从生产 app.env 逐键解析出备份所需环境后执行同目录 backup-db.sh。
#
# 独立成脚本而不是把引号堆进 systemd ExecStart：systemd 会先对 ExecStart 做变量展开，
# 内联的 $(...) 与 $VAR 在到达 bash 前就已变形（实机验证：库名被展开成 /bin/bash）。
# 也不直接 source app.env：其值未必是合法 shell（如 JDBC URL 含未引用的 & 会被
# 当作后台运行符吞掉整条赋值），逐键解析并去尾部 CR 与成对引号才是稳健的读法。
# 口令不进 argv、不进日志。
set -euo pipefail

APP_ENV_FILE="${VS_APP_ENV_FILE:-/opt/visionspace/app.env}"

read_key() {
  awk -v key="$1" -F= '$1 == key { print substr($0, index($0, "=") + 1) }' "$APP_ENV_FILE" \
    | tail -n 1 \
    | tr -d '\r' \
    | sed -E 's/^"(.*)"$/\1/; s/^'\''(.*)'\''$/\1/'
}

export PGPASSWORD="$(read_key SPRING_DATASOURCE_PASSWORD)"
export VS_APP_ROLE="$(read_key SPRING_DATASOURCE_USERNAME)"
export VS_BACKUP_KEEP="${VS_BACKUP_KEEP:-7}"
export VS_DB_NAME="$(printf '%s' "$(read_key SPRING_DATASOURCE_URL)" | sed -E 's|^jdbc:postgresql://[^/]+/||; s|\?.*||')"

exec "$(dirname "$0")/backup-db.sh"
