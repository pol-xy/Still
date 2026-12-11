namespace Still.Windows.Core;

public static class InputFilterPolicy
{
    public const int EscapeVirtualKey = 0x1B; // VK_ESCAPE
    public const int WmKeyDown = 0x0100;
    public const int WmKeyUp = 0x0101;
    public const int WmSysKeyDown = 0x0104;
    public const int WmSysKeyUp = 0x0105;

    public const int WmMouseMove = 0x0200;
    public const int WmLButtonDown = 0x0201;
    public const int WmLButtonUp = 0x0202;
    public const int WmRButtonDown = 0x0204;
    public const int WmRButtonUp = 0x0205;
    public const int WmMButtonDown = 0x0207;
    public const int WmMButtonUp = 0x0208;
    public const int WmXButtonDown = 0x020B;
    public const int WmXButtonUp = 0x020C;

    /// <summary>
    /// Always install WH_KEYBOARD_LL whenever any device is locked so Hold Esc (3s)
    /// works even in Trackpad-Only mode.
    /// </summary>
    public static bool ShouldInstallKeyboardHook(bool lockKeyboard, bool lockTrackpad) =>
        lockKeyboard || lockTrackpad;

    public static bool ShouldInstallMouseHook(bool lockKeyboard, bool lockTrackpad) =>
        lockTrackpad;

    public static bool IsKeyDownMessage(int message) =>
        message == WmKeyDown || message == WmSysKeyDown;

    public static bool IsKeyUpMessage(int message) =>
        message == WmKeyUp || message == WmSysKeyUp;

    /// <summary>
    /// Determines whether an intercepted Win32 low-level keyboard event should be swallowed.
    /// </summary>
    public static bool ShouldSwallowKeyboardEvent(
        int vkCode,
        bool isKeyDown,
        bool isAutorepeat,
        bool lockKeyboard,
        bool lockTrackpad)
    {
        if (lockKeyboard)
        {
            return true;
        }

        // In Trackpad-Only mode, allow regular typing and initial Esc press through,
        // suppressing only repeated Esc key-downs while holding Esc for 3 seconds to unlock.
        if (lockTrackpad && vkCode == EscapeVirtualKey && isKeyDown && isAutorepeat)
        {
            return true;
        }

        return false;
    }

    public static bool ShouldSwallowMouseEvent(bool lockTrackpad) => lockTrackpad;
}

/// <summary>
/// Counts meaningful blocked interactions while deduplicating held keys and throttling pointer streams.
/// </summary>
public sealed class BlockedInputCounter
{
    private readonly double _pointerCooldownSeconds;
    private readonly HashSet<int> _heldKeys = new();
    private double _lastPointerCountTime = double.NegativeInfinity;

    public int Count { get; private set; }

    public BlockedInputCounter(double pointerCooldownSeconds = 0.35)
    {
        _pointerCooldownSeconds = Math.Max(0.05, pointerCooldownSeconds);
    }

    public void Reset()
    {
        Count = 0;
        _heldKeys.Clear();
        _lastPointerCountTime = double.NegativeInfinity;
    }

    public bool RecordSwallowedKeyboard(int vkCode, bool isKeyDown)
    {
        if (vkCode == InputFilterPolicy.EscapeVirtualKey)
        {
            return false;
        }

        if (!isKeyDown)
        {
            _heldKeys.Remove(vkCode);
            return false;
        }

        if (!_heldKeys.Add(vkCode))
        {
            return false;
        }

        Count++;
        return true;
    }

    public bool RecordSwallowedMouse(int mouseMessage, double nowSeconds)
    {
        if (mouseMessage == InputFilterPolicy.WmLButtonUp ||
            mouseMessage == InputFilterPolicy.WmRButtonUp ||
            mouseMessage == InputFilterPolicy.WmMButtonUp ||
            mouseMessage == InputFilterPolicy.WmXButtonUp)
        {
            return false;
        }

        if (mouseMessage == InputFilterPolicy.WmLButtonDown ||
            mouseMessage == InputFilterPolicy.WmRButtonDown ||
            mouseMessage == InputFilterPolicy.WmMButtonDown ||
            mouseMessage == InputFilterPolicy.WmXButtonDown)
        {
            _lastPointerCountTime = nowSeconds;
            Count++;
            return true;
        }

        if ((nowSeconds - _lastPointerCountTime) < _pointerCooldownSeconds)
        {
            return false;
        }

        _lastPointerCountTime = nowSeconds;
        Count++;
        return true;
    }
}
