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
echo SHOT_BEGIN
base64 -w 120 screen.png | sed 's/^/SHOT:/'
echo SHOT_END
adb shell am force-stop com.pdftools.offline
adb logcat -c
adb shell am start -W -n com.pdftools.offline/.MainActivity --ez selftest true
sleep 40
adb logcat -d > log2.txt
grep -E "SELFTEST|Uncaught|FATAL EXCEPTION" log2.txt || true
grep -q "SELFTEST PASSED" log2.txt
echo "APP OPENED OK"
