set -e
adb install app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -W -n com.pdftools.offline/.MainActivity
sleep 25
adb logcat -d > log.txt
echo "--- app log ---"
grep -E "FATAL EXCEPTION|AndroidRuntime|chromium.*CONSOLE" log.txt || true
if grep -q "FATAL EXCEPTION" log.txt; then exit 1; fi
adb shell pidof com.pdftools.offline
adb exec-out screencap -p > screen.png
convert screen.png -resize 360x screen.jpg
echo SHOT_BEGIN
base64 -w 120 screen.jpg | sed 's/^/SHOT:/'
echo SHOT_END
echo "APP OPENED OK"
