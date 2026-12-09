namespace Still.Windows.Core;

public static class InputFilterPolicy
{
    public const int EscapeVirtualKey = 0x1B; // VK_ESCAPE
    public const int WmKeyDown = 0x0100;
    public const int WmKeyUp = 0x0101;
    public const int WmSysKeyDown = 0x0104;
    public const int WmSysKeyUp = 0x0105;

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
