"""Read a flat frames.ps1 archive without expanding the numbered JPEGs."""
import hashlib
import json
import re
import shutil
import subprocess
import sys
import zipfile


def index(movie):
    limits = {"done.txt": 128, "chapters.tsv": 1 << 20,
              "chapters-original.tsv": 1 << 20, "audio.wav": 1 << 30}
    files = {}
    for entry in movie.infolist():
        name = entry.filename
        limit = (16 << 20) if re.fullmatch(r"[0-9]{5}\.jpg", name) else limits.get(name, 0)
        if (name in files or entry.orig_filename != name or not 0 < entry.file_size <= limit
                or entry.compress_type != zipfile.ZIP_STORED or entry.flag_bits & 1):
            raise ValueError(f"Mục ZIP không hợp lệ: {name[:100]}")
        files[name] = (entry.file_size, entry.CRC)
    if not {"done.txt", "chapters.tsv", "audio.wav"}.issubset(files):
        raise ValueError("ZIP thiếu kết quả, mốc cảnh hoặc âm thanh")
    # Recheck the central directory on the second open. zipfile also verifies
    # every entry's CRC while reading its bytes, including the last frame.
    token = hashlib.sha256(json.dumps(files).encode()).hexdigest()
    return files, token


def main(archive, mode, target, *args):
    with zipfile.ZipFile(archive) as movie:
        files, token = index(movie)
        if mode == "probe":
            done = movie.read("done.txt").decode("utf-8-sig")
            rows = movie.read("chapters.tsv").decode("utf-8-sig")
            with movie.open("audio.wav") as wav, open(target, "xb") as output:
                shutil.copyfileobj(wav, output, 1 << 20)
            print(json.dumps(dict(token=token, done=done, rows=rows, files=list(files))))
            return
        if mode != "encode" or target != token:
            raise ValueError("ZIP đã thay đổi sau khi kiểm tra")
        with subprocess.Popen(["ffmpeg", *args], stdin=subprocess.PIPE) as encoder:
            with encoder.stdin as stream:
                for name in sorted(k for k in files if k.endswith(".jpg")):
                    stream.write(movie.read(name))
            if encoder.wait():
                raise ValueError("Không xuất được MP4")


if __name__ == "__main__":
    main(*sys.argv[1:])
