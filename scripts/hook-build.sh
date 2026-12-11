#!/bin/sh
# Claude Code hook: after an edit to the app's code, check that it still builds.
# Exit 2 sends the build error back to Claude.
cd "$(dirname "$0")/.." || exit 0
file=$(node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);console.log(j.tool_input?.file_path||j.tool_response?.filePath||"")}catch{}})')
case "$file" in
  */src/*.js|*/src/*.css|*/src/*.html|*/index.html|*/pond.html|*/croc.html) ;;
  *) exit 0 ;;
esac
out=$(npx vite build --outDir tmp/hook-build --emptyOutDir --logLevel error 2>&1)
status=$?
rm -rf tmp/hook-build
if [ $status -ne 0 ]; then
  echo "vite build failed after editing $file:" >&2
  echo "$out" | head -40 >&2
  exit 2
fi
exit 0
