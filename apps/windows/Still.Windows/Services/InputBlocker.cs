using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Windows.Threading;
using Still.Windows.Core;

namespace Still.Windows.Services;

public sealed class InputBlocker : IDisposable
{
    // Pin delegate instances on the object so the GC never collects unmanaged callbacks.
    private readonly Win32Native.LowLevelKeyboardProc _keyboardProc;
    private readonly Win32Native.LowLevelMouseProc _mouseProc;
    private readonly EscHoldTracker _escHoldTracker;
    private readonly DispatcherTimer _escTickTimer;
    private readonly BlockedInputCounter _blockedCounter = new();

    private IntPtr _keyboardHookId = IntPtr.Zero;
    private IntPtr _mouseHookId = IntPtr.Zero;
    private bool _lockKeyboard;
    private bool _lockTrackpad;

    public bool IsActive { get; private set; }

    public event Action? EmergencyUnlockTriggered;
    public event Action<double, bool>? HoldProgressChanged;
    public event Action<int>? BlockedInputRecorded;

    public InputBlocker(EscHoldTracker? escHoldTracker = null)
    {
        _keyboardProc = KeyboardHookCallback;
        _mouseProc = MouseHookCallback;
        _escHoldTracker = escHoldTracker ?? new EscHoldTracker(3.0);

        _escTickTimer = new DispatcherTimer(DispatcherPriority.Normal)
        {
            Interval = TimeSpan.FromMilliseconds(50)
        };
        _escTickTimer.Tick += (_, _) => _escHoldTracker.EvaluateProgress();

        _escHoldTracker.ProgressChanged += (progress, isHolding) =>
        {
            if (isHolding && !_escTickTimer.IsEnabled)
            {
                _escTickTimer.Start();
            }
            else if (!isHolding && _escTickTimer.IsEnabled)
            {
                _escTickTimer.Stop();
            }

            HoldProgressChanged?.Invoke(progress, isHolding);
        };

        _escHoldTracker.UnlockTriggered += () =>
        {
            _escTickTimer.Stop();
            EmergencyUnlockTriggered?.Invoke();
        };
    }

    public void Start(bool lockKeyboard, bool lockTrackpad)
    {
        Stop();

        if (!lockKeyboard && !lockTrackpad)
        {
            throw new InvalidOperationException("Select Keyboard or Trackpad before starting.");
        }

        IntPtr moduleHandle = ResolveCurrentModuleHandle();

        if (InputFilterPolicy.ShouldInstallKeyboardHook(lockKeyboard, lockTrackpad))
        {
            _keyboardHookId = Win32Native.SetWindowsHookEx(
                Win32Native.WH_KEYBOARD_LL,
                _keyboardProc,
                moduleHandle,
                0);

            if (_keyboardHookId == IntPtr.Zero)
            {
                Stop();
                throw new InvalidOperationException("Could not install Windows low-level keyboard hook.");
            }
        }

        if (InputFilterPolicy.ShouldInstallMouseHook(lockKeyboard, lockTrackpad))
        {
            _mouseHookId = Win32Native.SetWindowsHookEx(
                Win32Native.WH_MOUSE_LL,
                _mouseProc,
                moduleHandle,
                0);

            if (_mouseHookId == IntPtr.Zero)
            {
                Stop();
                throw new InvalidOperationException("Could not install Windows low-level mouse hook.");
            }
        }

        _lockKeyboard = lockKeyboard;
        _lockTrackpad = lockTrackpad;
        _blockedCounter.Reset();
        IsActive = true;
    }

    public void Stop()
    {
        _escTickTimer.Stop();
        _escHoldTracker.Reset(notify: true);
        _blockedCounter.Reset();

        if (_keyboardHookId != IntPtr.Zero)
        {
            Win32Native.UnhookWindowsHookEx(_keyboardHookId);
            _keyboardHookId = IntPtr.Zero;
        }

        if (_mouseHookId != IntPtr.Zero)
        {
            Win32Native.UnhookWindowsHookEx(_mouseHookId);
            _mouseHookId = IntPtr.Zero;
        }

        IsActive = false;
        _lockKeyboard = false;
        _lockTrackpad = false;
    }

    private IntPtr KeyboardHookCallback(int nCode, IntPtr wParam, IntPtr lParam)
    {
        if (nCode >= 0 && IsActive)
        {
            int msg = wParam.ToInt32();
            bool isKeyDown = InputFilterPolicy.IsKeyDownMessage(msg);
            bool isKeyUp = InputFilterPolicy.IsKeyUpMessage(msg);

            if (isKeyDown || isKeyUp)
            {
                Win32Native.KBDLLHOOKSTRUCT kb = Marshal.PtrToStructure<Win32Native.KBDLLHOOKSTRUCT>(lParam);
                int vkCode = (int)kb.vkCode;
                bool isAutorepeat = false;

                // Evaluate 3-second Esc emergency unlock BEFORE deciding whether to swallow the event.
                if (vkCode == InputFilterPolicy.EscapeVirtualKey)
                {
                    if (isKeyDown)
                    {
                        isAutorepeat = _escHoldTracker.HandleEscapeKeyDown();
                    }
                    else if (isKeyUp)
                    {
                        _escHoldTracker.HandleEscapeKeyUp();
                    }
                }

                if (InputFilterPolicy.ShouldSwallowKeyboardEvent(
                        vkCode,
                        isKeyDown,
                        isAutorepeat,
                        _lockKeyboard,
                        _lockTrackpad))
                {
                    if (_blockedCounter.RecordSwallowedKeyboard(vkCode, isKeyDown))
                    {
                        BlockedInputRecorded?.Invoke(_blockedCounter.Count);
                    }

                    return (IntPtr)1;
                }
            }
        }

        return Win32Native.CallNextHookEx(_keyboardHookId, nCode, wParam, lParam);
    }

    private IntPtr MouseHookCallback(int nCode, IntPtr wParam, IntPtr lParam)
    {
        if (nCode >= 0 && IsActive && InputFilterPolicy.ShouldSwallowMouseEvent(_lockTrackpad))
        {
            double nowSeconds = (double)Stopwatch.GetTimestamp() / Stopwatch.Frequency;
            if (_blockedCounter.RecordSwallowedMouse(wParam.ToInt32(), nowSeconds))
            {
                BlockedInputRecorded?.Invoke(_blockedCounter.Count);
            }

            return (IntPtr)1;
        }

        return Win32Native.CallNextHookEx(_mouseHookId, nCode, wParam, lParam);
    }

    private static IntPtr ResolveCurrentModuleHandle()
    {
        using Process curProcess = Process.GetCurrentProcess();
        using ProcessModule? curModule = curProcess.MainModule;
        return Win32Native.GetModuleHandle(curModule?.ModuleName);
    }

    public void Dispose() => Stop();
}
