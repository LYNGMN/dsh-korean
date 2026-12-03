#!/usr/bin/env bash
# 한국어 DSH 키트 설치기: plugins/ 아래 플러그인을 DSH 프로필에 한 번에 넣거나 뺀다.
#
#   ./install.sh                 Desktop 프로필에 키트 플러그인을 모두 넣는다(GitHub의 이 판 태그에서 받음)
#   ./install.sh --local         이 폴더의 플러그인을 link:로 넣는다(키트를 고치는 개발용)
#   ./install.sh --remove        키트 플러그인을 모두 뺀다
#   ./install.sh --dry-run       실제로 바꾸지 않고 할 일만 보여 준다
#   ./install.sh --profile web   다른 프로필에 넣는다(기본 desktop)
#   ./install.sh --yes           다른 이름으로 깔린 같은 플러그인을 묻지 않고 뺀다
#
# 같은 플러그인이 다른 이름(@local/korean, 단체로 옮기기 전 @lyngmn/dsh-korean, 폴더 이름을 바꾸기 전 이름 등)으로
# 깔려 있으면 둘이 겹치므로, 그 이름을 먼저 빼도 되는지 묻는다. 플러그인 설정·키는 플러그인 id로 저장돼 있어 그대로 남고,
# 프로필 설정 파일(cordis.patch.yml)에 적힌 옛 패키지 이름은 빼기 전에 새 이름으로 고친다(고치기 전 백업을 남김).
# 기본은 github:dsh-korean/dsh-korean#v<버전>&path:plugins/<폴더>로 넣어, DSH 상세 화면 코드 소스에 GitHub 주소가 보이고
# 플러그인이 쓰는 npm 패키지도 DSH가 함께 받는다. --local은 플러그인이 쓰는 npm 패키지가 아직 없으면 넣기 전에
# 이 폴더에서 npm install --omit=dev로 받는다.
set -euo pipefail

KIT="$(cd "$(dirname "$0")" && pwd)"
PROFILE=desktop
MODE=install
LOCAL=0
DRY=0
YES=0

while [ $# -gt 0 ]; do
  case "$1" in
    --remove) MODE=remove ;;
    --local) LOCAL=1 ;;
    --dry-run) DRY=1 ;;
    --yes|-y) YES=1 ;;
    --profile) PROFILE="${2:?--profile 뒤에 프로필 이름을 적어 주세요}"; shift ;;
    -h|--help) sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "모르는 옵션: $1 (도움말: ./install.sh --help)" >&2; exit 2 ;;
  esac
  shift
done

find_dsh() {
  if [ -n "${DSH_BIN:-}" ]; then echo "$DSH_BIN"; return; fi
  local app="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"
  if [ -x "$app" ]; then echo "$app"; return; fi
  if command -v dsh >/dev/null 2>&1; then command -v dsh; return; fi
  echo "DSH 명령을 찾지 못했어요. DeepSeek Harness를 설치했는지 확인하거나 DSH_BIN에 dsh 경로를 넣어 주세요." >&2
  exit 1
}
DSH="$(find_dsh)"
PROFILE_JSON="${DSH_HOME:-$HOME/.dsh}/profiles/$PROFILE/package.json"
PROFILE_PATCH="${DSH_HOME:-$HOME/.dsh}/profiles/$PROFILE/cordis.patch.yml"
SCOPE="@dsh-korean"
LEGACY="@lyngmn/dsh-"
NODE="$(command -v node || echo "/Applications/DeepSeek Harness.app/Contents/Resources/runtime/bin/node")"

run() {
  echo "  \$ dsh plugin --profile $PROFILE $*"
  if [ "$DRY" = 1 ]; then return 0; fi
  "$DSH" plugin --profile "$PROFILE" "$@"
}

# 프로필에 지금 깔린 패키지 이름들(한 줄에 하나).
installed_names() {
  [ -f "$PROFILE_JSON" ] || return 0
  "$NODE" -e 'const p = require(process.argv[1]); for (const name of Object.keys(p.dependencies ?? {})) console.log(name)' "$PROFILE_JSON"
}

ask() {
  if [ "$YES" = 1 ] || [ "$DRY" = 1 ]; then return 0; fi
  printf '%s [y/N] ' "$1"
  read -r answer
  case "$answer" in y|Y|yes|YES|예|네) return 0 ;; *) return 1 ;; esac
}

done_msg() {
  if [ "$DRY" = 1 ]; then echo "미리 보기라 아무것도 바꾸지 않았어요."; else echo "$1"; fi
}

REPO="github:dsh-korean/dsh-korean"
if [ "$LOCAL" = 0 ]; then
  VERSION="$("$NODE" -p 'require(process.argv[1]).version' "$KIT/package.json" 2>/dev/null || true)"
  if [ -z "$VERSION" ]; then
    echo "키트 판을 읽지 못했어요($KIT/package.json). 이 폴더의 플러그인을 바로 넣으려면 --local을 붙여 주세요." >&2
    exit 1
  fi
fi

FOLDERS=()
DIRS=()
NAMES=()
SPECS=()
for dir in "$KIT"/plugins/*/; do
  [ -f "$dir/package.json" ] || continue
  folder="$(basename "$dir")"
  FOLDERS+=("$folder")
  DIRS+=("${dir%/}")
  NAMES+=("$SCOPE/$folder")
  if [ "$LOCAL" = 1 ]; then
    SPECS+=("link:${dir%/}")
  else
    SPECS+=("$REPO#v$VERSION&path:plugins/$folder")
  fi
done
if [ ${#NAMES[@]} -eq 0 ]; then
  echo "plugins/ 아래에 플러그인이 없어요." >&2
  exit 1
fi

INSTALLED="$(installed_names)"
has() { printf '%s\n' "$INSTALLED" | grep -qxF "$1"; }

# 폴더 이름을 바꾸거나 합친 플러그인의 예전 폴더 이름들(공백으로 나눔).
# search-free·search-brave·search-exa·search-fallback(그 전 이름 brave-search·exa-search)은 search 하나로 합쳤다.
# 비슷한 종류끼리는 폴더 앞에 종류(view-·render-·input-·commands-)를 붙였다. 옛 패키지 앞부분은 LEGACY에 있다.
previous_folders() {
  case "$1" in
    search) echo search-free search-brave search-exa search-fallback brave-search exa-search ;;
    render-markdown) echo markdown footnote-hover mermaid path-links ;;
    render-terminal) echo terminal-run ;;
    commands-gpsm) echo gpsm gps ;;
    commands-agy) echo agy-commands ;;
    view-plan) echo plan-view ;;
    view-stages) echo git-stage ;;
    view-code-map) echo code-map ;;
    input-enter-keys) echo enter-keys ;;
    input-skill-hints) echo skill-hints ;;
    auto-review-recovery) echo auto-review-resilience ;;
    model-spare-keys) echo model-key-failover ;;
    input-command-keys) echo command-keys ;;
    tool-call-repair) echo tool-arg-hints ;;
  esac
}

if [ "$MODE" = remove ]; then
  TARGETS=()
  for name in "${NAMES[@]}"; do has "$name" && TARGETS+=("$name"); done
  # 합치기 전 이름으로 남은 같은 플러그인도 함께 뺀다(예: search-brave).
  for folder in "${FOLDERS[@]}"; do
    has "$LEGACY$folder" && TARGETS+=("$LEGACY$folder")
    for previous in $(previous_folders "$folder"); do
      for old in "$LEGACY$previous" "$SCOPE/$previous"; do has "$old" && TARGETS+=("$old"); done
    done
  done
  if [ ${#TARGETS[@]} -eq 0 ]; then
    echo "프로필 '$PROFILE'에 키트 플러그인이 없어요."
    exit 0
  fi
  echo "키트 플러그인 ${#TARGETS[@]}개를 프로필 '$PROFILE'에서 뺄게요."
  ask "계속할까요?" || { echo "그만뒀어요."; exit 0; }
  run remove "${TARGETS[@]}"
  done_msg "끝났어요. DSH를 다시 켜면 반영돼요."
  exit 0
fi

# 플러그인 dependencies 가운데 플러그인 폴더에서 위로 올라가며 찾아도 없는 패키지 이름(한 줄에 하나).
missing_deps() {
  "$NODE" -e '
const { existsSync, readFileSync } = require("node:fs")
const { dirname, join } = require("node:path")
for (const dir of process.argv.slice(1)) {
  const deps = Object.keys(JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).dependencies ?? {})
  for (const name of deps) {
    let at = dir
    while (!existsSync(join(at, "node_modules", name, "package.json")) && dirname(at) !== at) at = dirname(at)
    if (!existsSync(join(at, "node_modules", name, "package.json"))) console.log(name)
  }
}' "${DIRS[@]}"
}

MISSING=""
[ "$LOCAL" = 1 ] && MISSING="$(missing_deps | sort -u | tr '\n' ' ')"
if [ -n "${MISSING// /}" ]; then
  echo "플러그인이 쓰는 npm 패키지를 먼저 받을게요: ${MISSING% }"
  echo "  \$ npm install --omit=dev"
  if [ "$DRY" = 0 ]; then
    NPM="${NPM_BIN:-$(command -v npm || true)}"
    if [ -z "$NPM" ]; then
      echo "npm을 찾지 못했어요. Node.js(npm 포함)를 설치한 뒤 다시 실행해 주세요." >&2
      exit 1
    fi
    (cd "$KIT" && "$NPM" install --omit=dev --no-audit --no-fund) || {
      echo "npm 패키지를 받지 못했어요. 인터넷 연결을 확인하고 다시 실행해 주세요." >&2
      exit 1
    }
  fi
fi

# 같은 플러그인의 다른 이름: @local/<폴더>, dsh-<폴더>, @lyngmn/dsh-<폴더>, 예전 폴더마다 네 이름.
# RENAMES에는 "옛 이름 새 이름" 줄을 모아 프로필 설정 파일을 고칠 때 쓴다.
OLD=()
RENAMES=""
for i in "${!FOLDERS[@]}"; do
  folder="${FOLDERS[$i]}"
  candidates=("@local/$folder" "dsh-$folder" "$LEGACY$folder")
  for previous in $(previous_folders "$folder"); do
    candidates+=("$LEGACY$previous" "$SCOPE/$previous" "@local/$previous" "dsh-$previous")
  done
  for old in "${candidates[@]}"; do
    RENAMES+="$old ${NAMES[$i]}"$'\n'
    has "$old" && OLD+=("$old")
  done
done

# 프로필 설정 파일에서 옛 패키지 이름이 적힌 name: 줄을 찾아(check) 새 이름으로 고친다(write). 고친 줄을 한 줄씩 알린다.
patch_names() {
  local changes
  changes="$(RENAMES="$RENAMES" "$NODE" -e '
const fs = require("node:fs")
const file = process.argv[1]
const map = new Map(process.env.RENAMES.trim().split("\n").map((line) => line.split(" ")))
const lines = fs.readFileSync(file, "utf8").split("\n")
const changed = []
const next = lines.map((line) => {
  const m = line.match(/^(\s*-?\s*name:\s*)(["\x27]?)([^"\x27\s]+)\2(\s*)$/)
  if (!m || !map.has(m[3])) return line
  changed.push(`${m[3]} → ${map.get(m[3])}`)
  return `${m[1]}${m[2]}${map.get(m[3])}${m[2]}${m[4]}`
})
if (changed.length && process.argv[2] === "write") fs.writeFileSync(file, next.join("\n"))
console.log(changed.join("\n"))' "$PROFILE_PATCH" "$1")"
  printf '%s' "$changes"
}

migrate_patch() {
  [ -f "$PROFILE_PATCH" ] || return 0
  local changes
  changes="$(patch_names check)"
  [ -n "$changes" ] || return 0
  echo "프로필 설정 파일의 옛 패키지 이름을 새 이름으로 고칠게요(설정 값은 그대로예요):"
  printf '%s\n' "$changes" | sed 's/^/  - /'
  [ "$DRY" = 1 ] && return 0
  cp "$PROFILE_PATCH" "$PROFILE_PATCH.bak-kit-$STAMP"
  patch_names write >/dev/null
  echo "  고치기 전 파일은 $PROFILE_PATCH.bak-kit-$STAMP 에 남겼어요."
}
STAMP="$(date +%Y%m%d-%H%M%S)"

if [ ${#OLD[@]} -gt 0 ]; then
  echo "다른 이름으로 깔린 같은 플러그인이 있어요: ${OLD[*]}"
  echo "그대로 두면 새 이름과 겹쳐요. 키와 설정은 플러그인 id로 이어져 그대로 남아요."
  if ask "그 플러그인을 먼저 뺄까요?"; then
    migrate_patch
    run remove "${OLD[@]}"
  else
    echo "그대로 두면 겹쳐서 설치를 멈출게요." >&2
    exit 1
  fi
fi

if [ "$LOCAL" = 1 ]; then
  echo "키트 플러그인 ${#NAMES[@]}개를 이 폴더에서 프로필 '$PROFILE'에 이어 붙일게요:"
else
  echo "키트 플러그인 ${#NAMES[@]}개를 GitHub $REPO 의 v$VERSION 에서 받아 프로필 '$PROFILE'에 넣을게요:"
fi
for name in "${NAMES[@]}"; do echo "  - $name"; done
run add "${SPECS[@]}"
done_msg "끝났어요. DSH 플러그인 화면에서 새로 고침을 누르거나 DSH를 다시 켜면 보여요."
