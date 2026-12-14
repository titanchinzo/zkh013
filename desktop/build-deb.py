"""Ubuntu-гийн суулгах файл (.deb)-ыг Windows дээр бүтээнэ.

electron-builder .deb-ийг fpm-ээр хийдэг ч fpm Windows дээр ажилладаггүй. Тиймээс эхлээд
`electron-builder --linux dir` (dist/linux-unpacked — Linux-ийн Electron + манай app.asar) гаргаад, энэ скрипт
түүнийг electron-builder-ийн .deb-тэй ижил бүтэцтэй багцлана: /opt/Unit013, цэсний дүрс, /usr/bin/unit013,
electron-builder-ийн суулгах/устгах скриптүүд (Ubuntu 24.04-ийн AppArmor профайл, chrome-sandbox).

Ашиглах:  npm run dist:deb   (= electron-builder --linux dir --x64 && python build-deb.py)
"""

import hashlib
import io
import json
import os
import sys
import tarfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
PKG = json.loads((HERE / "package.json").read_text(encoding="utf-8"))
VERSION = PKG["version"]
PRODUCT = PKG["build"]["productName"]  # Unit013 → /opt/Unit013
EXE = PKG["build"]["executableName"]  # unit013
SRC = HERE / "dist" / "linux-unpacked"
OUT = HERE / "dist" / f"unit013_{VERSION}_amd64.deb"
TEMPLATES = HERE / "node_modules" / "app-builder-lib" / "templates" / "linux"

# electron-builder-ийн анхдагч хамаарал + Electron-д хэрэгтэй gbm, alsa. Ubuntu 24.04-д эдгээрийн «t64» хувилбарууд
# хуучин нэрээ Provides-оор өгдөг тул 22.04, 24.04 хоёуланд суухад болно.
DEPENDS = [
    "libgtk-3-0", "libnotify4", "libnss3", "libxss1", "libxtst6", "xdg-utils", "libatspi2.0-0",
    "libuuid1", "libsecret-1-0", "libgbm1", "libasound2",
]
EXECUTABLES = {EXE, "chrome-sandbox", "chrome_crashpad_handler"}

DESKTOP_ENTRY = f"""[Desktop Entry]
Name=013 анги
Comment=Чат, зарлан мэдээлэл
Exec=/opt/{PRODUCT}/{EXE} %U
Terminal=false
Type=Application
Icon={EXE}
StartupWMClass={PRODUCT}
Categories=Network;Chat;InstantMessaging;
"""

CONTROL = f"""Package: {EXE}
Version: {VERSION}
Section: net
Priority: optional
Architecture: amd64
Maintainer: {PKG["author"]}
Installed-Size: {{size}}
Depends: {", ".join(DEPENDS)}
Homepage: {PKG["homepage"]}
Description: 013 анги — чат, зарлан мэдээлэл
 Зэвсэгт хүчний 013 дугаар ангийн алба хаагчдын компьютерийн апп (unit013.mn).
"""


def script(name: str) -> bytes:
    text = (TEMPLATES / name).read_text(encoding="utf-8")
    text = text.replace("${executable}", EXE).replace("${sanitizedProductName}", PRODUCT)
    assert "${" not in text, f"{name}: орлуулаагүй хувьсагч үлдлээ"
    return text.replace("\r\n", "\n").encode()


def add_dir(tar: tarfile.TarFile, name: str, seen: set) -> None:
    parts = name.strip("/").split("/")
    for i in range(1, len(parts) + 1):
        path = "./" + "/".join(parts[:i]) + "/"
        if path in seen:
            continue
        seen.add(path)
        info = tarfile.TarInfo(path)
        info.type = tarfile.DIRTYPE
        info.mode = 0o755
        info.mtime = int(time.time())
        tar.addfile(info)


def add_file(tar: tarfile.TarFile, name: str, data: bytes, mode: int, seen: set, sums: list) -> None:
    add_dir(tar, os.path.dirname(name), seen)
    info = tarfile.TarInfo("./" + name)
    info.size = len(data)
    info.mode = mode
    info.mtime = int(time.time())
    tar.addfile(info, io.BytesIO(data))
    sums.append(f"{hashlib.md5(data).hexdigest()}  {name}\n")


def tar_bytes(fill, compression: str) -> bytes:
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode=f"w:{compression}", format=tarfile.GNU_FORMAT) as tar:
        tar.addfile(_root())
        fill(tar)
    return buf.getvalue()


def _root() -> tarfile.TarInfo:
    info = tarfile.TarInfo("./")
    info.type = tarfile.DIRTYPE
    info.mode = 0o755
    info.mtime = int(time.time())
    return info


def ar_member(name: str, data: bytes) -> bytes:
    header = (
        name.ljust(16)
        + str(int(time.time())).ljust(12)
        + "0".ljust(6)
        + "0".ljust(6)
        + "100644".ljust(8)
        + str(len(data)).ljust(10)
        + "`\n"
    ).encode()
    assert len(header) == 60
    return header + data + (b"\n" if len(data) % 2 else b"")


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    if not (SRC / EXE).exists():
        print(f"{SRC} алга — эхлээд: npx electron-builder --linux dir --x64", file=sys.stderr)
        return 1

    sums: list[str] = []
    total = 0

    def fill_data(tar: tarfile.TarFile) -> None:
        nonlocal total
        seen: set = set()
        for path in sorted(SRC.rglob("*")):
            if path.is_dir():
                continue
            rel = path.relative_to(SRC).as_posix()
            if rel == "resources/apparmor-profile":
                continue  # доор шинээр бичнэ
            data = path.read_bytes()
            total += len(data)
            executable = path.name in EXECUTABLES or path.suffix == ".so" or ".so." in path.name
            add_file(tar, f"opt/{PRODUCT}/{rel}", data, 0o755 if executable else 0o644, seen, sums)
        # Ubuntu 24.04: Electron-ы sandbox-д хэрэгтэй AppArmor профайл (postinst /etc/apparmor.d-д хуулна)
        profile = script("apparmor-profile.tpl")
        total += len(profile)
        add_file(tar, f"opt/{PRODUCT}/resources/apparmor-profile", profile, 0o644, seen, sums)
        entry = DESKTOP_ENTRY.encode()
        icon = (HERE / "build" / "icon.png").read_bytes()
        total += len(entry) + len(icon)
        add_file(tar, f"usr/share/applications/{EXE}.desktop", entry, 0o644, seen, sums)
        add_file(tar, f"usr/share/icons/hicolor/512x512/apps/{EXE}.png", icon, 0o644, seen, sums)

    data_tar = tar_bytes(fill_data, "xz")

    def fill_control(tar: tarfile.TarFile) -> None:
        def put(name: str, data: bytes, mode: int) -> None:
            info = tarfile.TarInfo("./" + name)
            info.size = len(data)
            info.mode = mode
            info.mtime = int(time.time())
            tar.addfile(info, io.BytesIO(data))

        put("control", CONTROL.format(size=(total + 1023) // 1024).encode(), 0o644)
        put("md5sums", "".join(sums).encode(), 0o644)
        put("postinst", script("after-install.tpl"), 0o755)
        put("postrm", script("after-remove.tpl"), 0o755)

    control_tar = tar_bytes(fill_control, "gz")

    deb = b"!<arch>\n" + ar_member("debian-binary", b"2.0\n") + ar_member("control.tar.gz", control_tar) + ar_member(
        "data.tar.xz", data_tar
    )
    OUT.write_bytes(deb)
    print(f"{OUT.name}: {len(deb) / 1024 / 1024:.1f} MB, {len(sums)} файл, суусны дараа {total / 1024 / 1024:.0f} MB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
