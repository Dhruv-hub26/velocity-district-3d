#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
open -a "/Applications/Antigravity IDE.app" "$PWD/Velocity-District-Studio.code-workspace" || echo "Open this folder manually in Antigravity: $PWD"
node build.js --local
exec python3 - <<'PY'
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import subprocess
handler=partial(SimpleHTTPRequestHandler,directory=".local-preview")
with ThreadingHTTPServer(("127.0.0.1",0),handler) as server:
    url="http://127.0.0.1:%d/"%server.server_port
    print("Velocity District",url,"— keep this window open. Press Ctrl+C to stop.",flush=True)
    if subprocess.call(["open","-a","/Applications/Brave Browser.app",url]):
        subprocess.call(["open",url])
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
PY
