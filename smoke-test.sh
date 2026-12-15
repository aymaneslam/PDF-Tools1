set -e
adb install app/build/outputs/apk/debug/app-debug.apk
adb logcat -G 16M
adb logcat -c
adb shell am start -W -n com.pdftools.offline/.MainActivity
sleep 20
adb logcat -d > log.txt
if grep -q "FATAL EXCEPTION" log.txt; then grep -A30 "FATAL EXCEPTION" log.txt; exit 1; fi
adb shell pidof com.pdftools.offline
adb shell am force-stop com.pdftools.offline
adb logcat -c
adb shell am start -W -n com.pdftools.offline/.MainActivity --ez selftest true
seen=""
for i in $(seq 1 200); do
  sleep 1
  adb logcat -d > log2.txt
  for n in $(grep -o "SNAP [a-z_]*" log2.txt | awk '{print $2}'); do
    case " $seen " in *" $n "*) ;; *)
      seen="$seen $n"; sleep 2; adb exec-out screencap -p > $n.png
      echo "SHOT_BEGIN $n"; base64 -w 120 $n.png | sed "s/^/SHOT_$n:/";;
    esac
  done
  if grep -qE "SELFTEST PASSED|SELFTEST FAILED|FATAL EXCEPTION" log2.txt; then break; fi
done
grep -E "SELFTEST|Uncaught|CONSOLE|FATAL EXCEPTION|Fatal signal|[Rr]enderer|lowmemorykiller|ANR in|pdftools" log2.txt | tail -80 || true
grep -q "SELFTEST PASSED" log2.txt
echo "APP OPENED OK"
