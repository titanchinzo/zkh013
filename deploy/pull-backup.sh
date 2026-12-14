#!/usr/bin/env bash
# Серверийн нөөцийг ӨӨР компьютер (жишээ нь админы Windows, Git Bash) руу татна — сервер эвдэрвэл өгөгдөл
# тэнд үлдэнэ. Windows-ийн Task Scheduler-ээр өдөр бүр ажиллуулна (README «Нөөц хуулбар»-ыг үзнэ үү).
#
#   deploy/pull-backup.sh <user@сервер> <хадгалах хавтас> [ssh түлхүүр]
#
# Юуг татах вэ:
#   db/        — /srv/zkh013/backups-ийн өдөр бүрийн MongoDB хуулбар (шинэ нь л), энд 365 хоног хадгална.
#                Чатын зурвас тэнд анхнаасаа ордоггүй (deploy/backup.sh).
#   uploads/   — /srv/zkh013/uploads-ийн толь: шинэ, өөрчлөгдсөн файлыг л татна. Серверээс устсан файлыг
#                uploads-removed/<огноо>/ руу зөөж, 30 хоногийн дараа устгана. Чатын файл (chat-files) татахгүй.
#   server.env.local — серверийн .env.local (нууц түлхүүрүүд; шинэ сервер босгоход хэрэгтэй). Бусдад бүү өг.
#
# Нэвтрэх: нууц үггүй SSH түлхүүр (анхдагч ~/.ssh/zkh013_server). Алдаа гарвал 0 биш кодоор гарна;
# бүртгэл <хавтас>/pull-backup.log, сүүлд амжилттай татсан огноо <хавтас>/last-ok. Windows дээр 2 хоногоос
# удаан амжилттай татаагүй, эсвэл серверийн өдөр бүрийн хуулбар зогссон бол дэлгэцэнд мэдэгдэл (toast) гаргана.
set -euo pipefail

HOST=${1:?user@сервер}
DEST=${2:?хадгалах хавтас}
KEY=${3:-$HOME/.ssh/zkh013_server}
SRV_DB=/srv/zkh013/backups
SRV_UP=/srv/zkh013/uploads
export LC_ALL=C

mkdir -p "$DEST/db" "$DEST/uploads" "$DEST/uploads-removed"
cd "$DEST"
LOG=pull-backup.log
log() { printf '%s %s\n' "$(date '+%F %T')" "$*" >> "$LOG"; }
failed= errmsg= alert=
fail() { log "АЛДАА: $*"; failed=1; errmsg=$*; exit 1; }

# Windows-ийн мэдэгдэл (Task Scheduler-ээс далд ажиллах үед алдаа өөр хаана ч харагдахгүй)
notify() {
  command -v powershell.exe >/dev/null 2>&1 || return 0
  local ps body
  body=$(printf '%s' "$1" | sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g')
  ps=$(cat <<'PS'
$null = [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
$null = [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime]
$x = New-Object Windows.Data.Xml.Dom.XmlDocument
$x.LoadXml('<toast scenario="reminder"><visual><binding template="ToastGeneric"><text>unit013.mn — нөөц татагдсангүй</text><text>@BODY@</text></binding></visual><actions><action content="Хаах" arguments="dismiss" activationType="system"/></actions></toast>')
$id = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($id).Show([Windows.UI.Notifications.ToastNotification]::new($x))
PS
)
  ps=${ps//@BODY@/${body//\'/\'\'}}
  powershell.exe -NoProfile -NonInteractive -EncodedCommand \
    "$(printf '%s' "$ps" | iconv -f UTF-8 -t UTF-16LE | base64 -w0)" >/dev/null 2>&1 || true
}
stale() { [ ! -f last-ok ] || [ $(( $(date +%s) - $(date -r last-ok +%s) )) -gt 172800 ]; }
on_exit() {
  local rc=$?
  rm -f .remote.lst .local.lst .need.lst .gone.lst
  [ "$rc" -eq 0 ] && return
  [ -n "$failed" ] || { errmsg="гэнэт зогссон (код $rc)"; log "АЛДАА: $errmsg"; }
  if [ -n "$alert" ] || stale; then
    notify "$errmsg. Сүүлд амжилттай: $(cat last-ok 2>/dev/null || echo 'хэзээ ч'). Бүртгэл: $DEST/pull-backup.log"
  fi
}
trap on_exit EXIT

rsh() { ssh -i "$KEY" -o BatchMode=yes -o IdentitiesOnly=yes -o ConnectTimeout=20 \
  -o ServerAliveInterval=30 -o ServerAliveCountMax=4 "$HOST" "$@"; }

# "хэмжээ секунд зам" — бутархай секундыг хаяна (tar бүхэл секундээр хадгалдаг тул хоёр тал таарна).
listing() { find . -type f -printf '%s %T@ %P\n' | sed -E 's/^([0-9]+) ([0-9]+)(\.[0-9]+)? /\1 \2 /' | sort; }

log "эхэллээ ($HOST)"
rsh true || fail "сервертэй холбогдож чадсангүй"

# ---- MongoDB хуулбар -------------------------------------------------------------------------------
rsh "cd $SRV_DB && ls -1 zkh013-*.archive.gz" | sort > .remote.lst || fail "серверийн DB хуулбарын жагсаалт"
[ -s .remote.lst ] || fail "сервер дээр DB хуулбар алга"
( cd db && ls -1 zkh013-*.archive.gz 2>/dev/null | sort ) > .local.lst || true
comm -23 .remote.lst .local.lst > .need.lst
newdb=0
while IFS= read -r f; do
  rsh "cat $SRV_DB/$f" < /dev/null > "db/$f.part" || fail "$f татаж чадсангүй"
  gzip -t "db/$f.part" 2>/dev/null || fail "$f эвдэрсэн (gzip -t)"
  mv "db/$f.part" "db/$f"
  newdb=$((newdb + 1))
done < .need.lst
find db -name 'zkh013-*.archive.gz' -mtime +365 -delete
latest=$(tail -n 1 .remote.lst)
# Серверийн өдөр бүрийн хуулбар зогссон эсэх (zkh013-backup.timer)
latest_day=${latest#zkh013-}; latest_day=${latest_day%.archive.gz}
age_days=$(( ( $(date +%s) - $(date -d "$latest_day" +%s) ) / 86400 ))

# ---- Зураг, бичлэг, сургалтын файл ----------------------------------------------------------------
rsh "cd $SRV_UP && find . -type f -printf '%s %T@ %P\n'" \
  | sed -E 's/^([0-9]+) ([0-9]+)(\.[0-9]+)? /\1 \2 /' | sort > .remote.lst || fail "серверийн файлын жагсаалт"
( cd uploads && listing ) > .local.lst
comm -23 .remote.lst .local.lst | cut -d' ' -f3- > .need.lst
newfiles=$(wc -l < .need.lst)
if [ "$newfiles" -gt 0 ]; then
  rsh "cd $SRV_UP && tar cf - --verbatim-files-from -T -" < .need.lst | (cd uploads && tar xf -) \
    || fail "файл татаж чадсангүй"
fi
( cd uploads && listing ) > .local.lst
missing=$(comm -23 .remote.lst .local.lst | wc -l)
[ "$missing" -eq 0 ] || fail "$missing файл серверийнхтэй таарахгүй байна"
# Серверээс устсан файл → uploads-removed/<огноо>/
cut -d' ' -f3- .remote.lst | sort > .need.lst
cut -d' ' -f3- .local.lst | sort | comm -13 .need.lst - > .gone.lst
gone=$(wc -l < .gone.lst)
if [ "$gone" -gt 0 ]; then
  bin="uploads-removed/$(date +%F)"
  while IFS= read -r p; do
    mkdir -p "$bin/$(dirname "$p")"
    mv "uploads/$p" "$bin/$p"
  done < .gone.lst
fi
find uploads-removed -mindepth 1 -maxdepth 1 -type d -mtime +30 -exec rm -rf {} +
find uploads -mindepth 1 -type d -empty -delete

# ---- .env.local -----------------------------------------------------------------------------------
rsh 'cat ~/zkh013/.env.local' > server.env.local.part || fail ".env.local татаж чадсангүй"
[ -s server.env.local.part ] || fail ".env.local хоосон"
mv server.env.local.part server.env.local

total=$(wc -l < .remote.lst)
size=$(du -sh uploads | cut -f1)
log "дууслаа: DB +$newdb (сүүлийнх $latest), файл +$newfiles / нийт $total ($size), устсан $gone"
date '+%F %T' > last-ok
# Бүртгэлийг сүүлийн 1000 мөрөөр хязгаарлана
tail -n 1000 "$LOG" > "$LOG.tmp" && mv "$LOG.tmp" "$LOG"
if [ "$age_days" -gt 2 ]; then
  alert=1
  fail "серверийн өдөр бүрийн DB хуулбар $age_days хоног шинэчлэгдээгүй — zkh013-backup.timer-ийг шалгана уу"
fi
