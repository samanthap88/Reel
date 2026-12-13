set -e
swiftc -module-cache-path "$TMPDIR/reel-cache" -parse-as-library Reel.swift -o Contents/MacOS/Reel
codesign --force --sign - Contents/MacOS/Reel
