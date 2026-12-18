#!/usr/bin/env bash
set +e

mkdir -p "appium-tests/Test Results/Logs" "appium-tests/Test Results/Screenshots"

echo "=== Emulator & Environment Check ==="
ls -la /dev/kvm || echo "::warning::/dev/kvm device node not found"
adb devices
for i in $(seq 1 30); do
  BOOT=$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')
  if [ "$BOOT" = "1" ]; then
    break
  fi
  sleep 2
done
adb shell input keyevent 82 2>/dev/null || true
adb shell settings put secure show_ime_with_hard_keyboard 0 2>/dev/null || true

echo "=== Starting Appium 2 Server ==="
nohup appium --port 4723 --relaxed-security </dev/null > "appium-tests/Test Results/Logs/appium-server.log" 2>&1 &
APPIUM_PID=$!

APPIUM_READY=false
for i in $(seq 1 30); do
  if curl -sf http://127.0.0.1:4723/status >/dev/null 2>&1; then
    APPIUM_READY=true
    break
  fi
  sleep 2
done

if [ "$APPIUM_READY" != "true" ]; then
  ERR_TAIL=$(tail -n 30 "appium-tests/Test Results/Logs/appium-server.log" 2>/dev/null | tr '\n' ' ')
  echo "::error title=Appium Server Startup Failed::$ERR_TAIL"
  cat "appium-tests/Test Results/Logs/appium-server.log" || true
  exit 1
fi

echo "=== Installing Debug APK ==="
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
INSTALL_STATUS=$?
if [ "$INSTALL_STATUS" -ne 0 ]; then
  echo "::error title=APK Install Failed::adb install returned $INSTALL_STATUS"
  kill "$APPIUM_PID" 2>/dev/null || true
  exit "$INSTALL_STATUS"
fi

echo "=== Executing Live Appium E2E Suite ==="
cd appium-tests || exit 1
APPIUM_LIVE=true node runners/runAppiumSuite.js
TEST_STATUS=$?

cat "Test Results/Logs/appium-execution.log" || true
adb logcat -d > "Test Results/Logs/device-logcat.log" || true
if [ "$TEST_STATUS" -ne 0 ]; then
  LOG_SUMMARY=$(tail -n 25 "Test Results/Logs/appium-execution.log" 2>/dev/null | tr '\n' ' ')
  echo "::error title=Appium E2E Failure (exit $TEST_STATUS)::$LOG_SUMMARY"
fi

kill "$APPIUM_PID" 2>/dev/null || true
exit "$TEST_STATUS"
