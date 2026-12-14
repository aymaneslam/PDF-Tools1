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
adb shell uiautomator dump /sdcard/ui.xml
adb shell cat /sdcard/ui.xml > ui.xml
grep -o 'text="[^"]\+"' ui.xml | head -20
grep -q "تصوير المستندات" ui.xml
echo "APP OPENED OK"
