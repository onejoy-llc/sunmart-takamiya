#!/bin/zsh
# ダブルクリックで管理画面を開きます。閉じるときはこのウィンドウを閉じてください。
cd "$(dirname "$0")"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
if ! curl -s -o /dev/null http://localhost:8871/api/status; then
  node server.js &
  sleep 1
fi
open "http://localhost:8871/admin/"
wait
