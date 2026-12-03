#!/usr/bin/env bash
# 한국어 DSH 키트 설치기: plugins/ 아래 플러그인을 DSH 프로필에 한 번에 넣거나 뺀다.
#
#   ./install.sh                 Desktop 프로필에 키트 플러그인을 모두 넣는다(GitHub의 이 판 태그에서 받음)
#   ./install.sh --local         이 폴더의 플러그인을 link:로 넣는다(키트를 고치는 개발용)
#   ./install.sh --remove        키트 플러그인을 모두 뺀다
#   ./install.sh --dry-run       실제로 바꾸지 않고 할 일만 보여 준다
#   ./install.sh --profile web   다른 프로필에 넣는다(기본 desktop)
#   ./install.sh --yes           묻지 않고 진행한다(다른 이름으로 깔린 같은 플러그인 빼기, DSH 버전이 달라도 넣기)
#
# 되돌리기와 점검:
#   ./install.sh --restore           가장 새 스냅숏으로 프로필 설정을 되돌린다(DSH를 끈 뒤)
#   ./install.sh --restore list      스냅숏 목록을 본다
#   ./install.sh --restore <이름>    고른 스냅숏으로 되돌린다
#   ./install.sh --repair            키트 플러그인을 뺐다가 다시 넣는다(다른 플러그인은 그대로)
#   ./install.sh --doctor            DSH 버전·프로필 설정·키트 플러그인을 점검만 한다
#   ./install.sh --backup-home <폴더>  데이터 폴더(~/.dsh)를 통째로 복사해 둔다(DSH를 끈 뒤, DSH를 올리기 전에)
#
# 넣기·빼기·수리·되돌리기 전에는 프로필 설정 파일(package.json, 잠금 파일, cordis.patch.yml 등)을
# ~/.dsh/backups/dsh-korean-kit/<프로필>/에 스냅숏으로 남긴다(가장 새 것 5개). 대화 기록은 건드리지 않는다.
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
RESTORE_ID=""
BACKUP_TO=""

while [ $# -gt 0 ]; do
  case "$1" in
    --remove) MODE=remove ;;
    --repair) MODE=repair ;;
    --doctor) MODE=doctor ;;
    --restore)
      MODE=restore
      case "${2:-}" in ''|-*) ;; *) RESTORE_ID="$2"; shift ;; esac ;;
    --backup-home) MODE=backup-home; BACKUP_TO="${2:?--backup-home 뒤에 백업을 둘 폴더를 적어 주세요}"; shift ;;
    --local) LOCAL=1 ;;
    --dry-run) DRY=1 ;;
    --yes|-y) YES=1 ;;
    --profile) PROFILE="${2:?--profile 뒤에 프로필 이름을 적어 주세요}"; shift ;;
    -h|--help) awk 'NR == 1 { next } /^#/ { sub(/^# ?/, ""); print; next } { exit }' "$0"; exit 0 ;;
    *) echo "모르는 옵션: $1 (도움말: ./install.sh --help)" >&2; exit 2 ;;
  esac
  shift
done

DSH_APP="${DSH_APP:-/Applications/DeepSeek Harness.app}"

find_dsh() {
  if [ -n "${DSH_BIN:-}" ]; then echo "$DSH_BIN"; return; fi
  local app="$DSH_APP/Contents/Resources/runtime/cli/bin/dsh"
  if [ -x "$app" ]; then echo "$app"; return; fi
  if command -v dsh >/dev/null 2>&1; then command -v dsh; return; fi
  echo "DSH 명령을 찾지 못했어요. DeepSeek Harness를 설치했는지 확인하거나 DSH_BIN에 dsh 경로를 넣어 주세요." >&2
  exit 1
}
DSH="$(find_dsh)"
HOME_DIR="${DSH_HOME:-$HOME/.dsh}"
AGENTS_HOME="${DSH_AGENTS_HOME:-$HOME/.agents}"
PROFILE_DIR="$HOME_DIR/profiles/$PROFILE"
PROFILE_JSON="$PROFILE_DIR/package.json"
PROFILE_PATCH="$PROFILE_DIR/cordis.patch.yml"
BACKUPS="$HOME_DIR/backups/dsh-korean-kit/$PROFILE"
SCOPE="@dsh-korean"
LEGACY="@lyngmn/dsh-"
NODE="$(command -v node || echo "$DSH_APP/Contents/Resources/runtime/bin/node")"
SAFETY="$KIT/lib/kit-safety.mjs"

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

# --yes로도 넘어가지 않는 질문: 사람이 y를 쳐야만 0.
ask_person() {
  if [ "$DRY" = 1 ]; then return 1; fi
  printf '%s [y/N] ' "$1"
  read -r answer || return 1
  case "$answer" in y|Y|yes|YES|예|네) return 0 ;; *) return 1 ;; esac
}

done_msg() {
  if [ "$DRY" = 1 ]; then echo "미리 보기라 아무것도 바꾸지 않았어요."; else echo "$1"; fi
}

safety() { "$NODE" "$SAFETY" "$@"; }

KIT_VERSION="$("$NODE" -p 'require(process.argv[1]).version' "$KIT/package.json" 2>/dev/null || true)"
DSH_TESTED="$("$NODE" -p 'require(process.argv[1]).dshTested ?? ""' "$KIT/package.json" 2>/dev/null || true)"
DSH_VERSION="$(safety dsh-version --app "$DSH_APP" 2>/dev/null || true)"

# DSH Desktop(앱 본체·도우미)이 떠 있는지. 떠 있는 동안 프로필 파일을 갈아 끼우면 앱이 다시 덮어쓸 수 있다.
desktop_running() { pgrep -f -- "$DSH_APP/Contents/MacOS/" >/dev/null 2>&1; }

require_closed() {
  if desktop_running; then
    echo "DSH Desktop이 켜져 있어요. ⌘Q로 끈 뒤 다시 실행해 주세요." >&2
    exit 1
  fi
}

# 프로필 설정 파일을 스냅숏으로 남긴다. 미리 보기에서는 남기지 않는다.
take_snapshot() {
  [ "$DRY" = 1 ] && return 0
  local made
  made="$(safety snapshot --profile-dir "$PROFILE_DIR" --backups "$BACKUPS" --reason "$1" --kit "$KIT_VERSION" --dsh "$DSH_VERSION")" || {
    echo "프로필 스냅숏을 남기지 못해 멈출게요." >&2
    exit 1
  }
  [ -n "$made" ] && echo "지금 프로필 설정을 스냅숏으로 남겼어요: $made (되돌리기: ./install.sh --restore)"
  return 0
}

case "$MODE" in
  backup-home)
    require_closed
    echo "데이터 폴더 $HOME_DIR 를 $BACKUP_TO 아래에 복사할게요(cache·node_modules는 빼요)."
    if [ "$DRY" = 1 ]; then done_msg ""; exit 0; fi
    made="$(safety backup-home --home "$HOME_DIR" --to "$BACKUP_TO")" || exit 1
    echo "끝났어요: $made"
    echo "API 키 파일(.credentials.yaml)도 들어 있어 이 폴더는 나만 열 수 있게(700) 두었어요. 다른 곳에 올리지 마세요."
    exit 0 ;;
  restore)
    if [ "$RESTORE_ID" = list ]; then
      echo "프로필 '$PROFILE'의 스냅숏(새 것부터):"
      safety list --backups "$BACKUPS"
      exit 0
    fi
    require_closed
    dry_flag=0; [ "$DRY" = 1 ] && dry_flag=1
    safety restore --profile-dir "$PROFILE_DIR" --backups "$BACKUPS" --id "$RESTORE_ID" --kit "$KIT_VERSION" --dsh "$DSH_VERSION" --dry 1 >/dev/null || exit 1
    ask "프로필 '$PROFILE'의 설정 파일을 스냅숏${RESTORE_ID:+ $RESTORE_ID}(으)로 되돌릴까요?" || { echo "그만뒀어요."; exit 0; }
    safety restore --profile-dir "$PROFILE_DIR" --backups "$BACKUPS" --id "$RESTORE_ID" --kit "$KIT_VERSION" --dsh "$DSH_VERSION" --dry "$dry_flag" || exit 1
    echo "되돌린 설정대로 플러그인을 다시 맞출게요."
    run install
    done_msg "끝났어요. DSH를 켜면 되돌린 설정으로 떠요."
    exit 0 ;;
esac

# DSH 버전이 키트를 확인한 버전과 다르면 알린다(점검은 --doctor에서 따로 한다).
check_dsh_version() {
  [ -n "$DSH_VERSION" ] && [ -n "$DSH_TESTED" ] && [ "$DSH_VERSION" != "$DSH_TESTED" ] || return 0
  echo "이 키트는 DSH ${DSH_TESTED}에서 확인했어요. 지금 DSH는 ${DSH_VERSION}이에요."
  echo "화면이 깨지면 ./install.sh --restore로 바로 전 설정으로 되돌릴 수 있어요."
  ask "그래도 계속할까요?" || { echo "그만뒀어요."; exit 0; }
}

REPO="github:dsh-korean/dsh-korean"
if [ "$LOCAL" = 0 ]; then
  VERSION="$KIT_VERSION"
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

# 깔려 있는 키트 플러그인과, 합치기·이름 바꾸기 전 이름으로 남은 같은 플러그인.
kit_targets() {
  TARGETS=()
  for name in "${NAMES[@]}"; do has "$name" && TARGETS+=("$name"); done
  # 합치기 전 이름으로 남은 같은 플러그인도 함께 뺀다(예: search-brave).
  for folder in "${FOLDERS[@]}"; do
    has "$LEGACY$folder" && TARGETS+=("$LEGACY$folder")
    for previous in $(previous_folders "$folder"); do
      for old in "$LEGACY$previous" "$SCOPE/$previous"; do has "$old" && TARGETS+=("$old"); done
    done
  done
  return 0
}

if [ "$MODE" = doctor ]; then
  LEGACY_NAMES=()
  for folder in "${FOLDERS[@]}"; do
    LEGACY_NAMES+=("$LEGACY$folder" "@local/$folder" "dsh-$folder")
    for previous in $(previous_folders "$folder"); do LEGACY_NAMES+=("$LEGACY$previous" "$SCOPE/$previous" "@local/$previous" "dsh-$previous"); done
  done
  running=0; desktop_running && running=1
  latest=""
  if [ -z "${DSH_KIT_OFFLINE:-}" ] && command -v git >/dev/null 2>&1; then
    latest="$(git ls-remote --tags --refs https://github.com/dsh-korean/dsh-korean.git 'v*' 2>/dev/null \
      | sed 's#.*refs/tags/v##' | grep -E '^[0-9]+\.[0-9]+\.[0-9]+$' | sort -t. -k1,1n -k2,2n -k3,3n | tail -1 || true)"
  fi
  echo "DSH 명령: $DSH"
  safety doctor --profile-dir "$PROFILE_DIR" --backups "$BACKUPS" --app "$DSH_APP" --tested "$DSH_TESTED" --running "$running" \
    --names "${NAMES[*]}" --legacy "${LEGACY_NAMES[*]}" --home "$HOME_DIR" --agents-home "$AGENTS_HOME" --kit "$KIT_VERSION" --latest "$latest"
  exit $?
fi

if [ "$MODE" = remove ]; then
  kit_targets
  if [ ${#TARGETS[@]} -eq 0 ]; then
    echo "프로필 '$PROFILE'에 키트 플러그인이 없어요."
    exit 0
  fi
  echo "키트 플러그인 ${#TARGETS[@]}개를 프로필 '$PROFILE'에서 뺄게요."
  ask "계속할까요?" || { echo "그만뒀어요."; exit 0; }
  take_snapshot "키트 플러그인 빼기(--remove) 전"
  run remove "${TARGETS[@]}"
  done_msg "끝났어요. DSH를 다시 켜면 반영돼요."
  exit 0
fi

check_dsh_version

if [ "$MODE" = repair ]; then
  kit_targets
  echo "키트 플러그인을 프로필 '$PROFILE'에서 뺐다가 다시 넣을게요(다른 플러그인은 그대로 둬요)."
  ask "계속할까요?" || { echo "그만뒀어요."; exit 0; }
  take_snapshot "키트 수리(--repair) 전"
  SNAPSHOT_TAKEN=1
  if [ ${#TARGETS[@]} -gt 0 ]; then
    run remove "${TARGETS[@]}"
    # 방금 뺀 이름은 아래 '다른 이름' 확인에서 다시 빼지 않는다.
    INSTALLED="$(printf '%s\n' "$INSTALLED" | grep -vxF -f <(printf '%s\n' "${TARGETS[@]}") || true)"
  fi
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
    [ "${SNAPSHOT_TAKEN:-0}" = 1 ] || take_snapshot "키트 설치 전(옛 이름 빼기)"
    SNAPSHOT_TAKEN=1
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
[ "${SNAPSHOT_TAKEN:-0}" = 1 ] || take_snapshot "키트 설치 전"
run add "${SPECS[@]}"
done_msg "끝났어요. DSH 플러그인 화면에서 새로 고침을 누르거나 DSH를 다시 켜면 보여요."

# 전역 지시 글이 하나도 없을 때만 견본을 권한다. 이미 있으면 읽지도 고치지도 않는다.
TEMPLATE="$KIT/templates/AGENTS.template.md"
if [ "$MODE" = install ] && [ -f "$TEMPLATE" ] \
  && [ ! -e "$HOME_DIR/AGENTS.md" ] && [ ! -e "$HOME_DIR/CLAUDE.md" ] \
  && [ ! -e "$AGENTS_HOME/AGENTS.md" ] && [ ! -e "$AGENTS_HOME/CLAUDE.md" ]; then
  echo
  echo "DSH가 모든 대화 앞에 읽는 전역 지시 글(AGENTS.md)이 없어요. 한국어로 답하기, 지우기·Push 전에 묻기 같은 기본 지시 글 견본이 있어요: $TEMPLATE"
  if [ "$YES" = 0 ] && ask_person "이 견본으로 $HOME_DIR/AGENTS.md를 만들까요?"; then
    mkdir -p "$HOME_DIR"
    cp "$TEMPLATE" "$HOME_DIR/AGENTS.md"
    echo "만들었어요. 내 작업 방식에 맞게 고쳐 쓰세요: $HOME_DIR/AGENTS.md"
  else
    echo "만들지 않았어요. 쓰려면 견본을 $HOME_DIR/AGENTS.md로 복사해 고쳐 쓰세요."
  fi
fi
