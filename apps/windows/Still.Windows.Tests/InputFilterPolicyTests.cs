using Still.Windows.Core;
using Xunit;

namespace Still.Windows.Tests;

public sealed class InputFilterPolicyTests
{
    [Fact]
    public void HookInstallation_MonitorsKeyboardEvenInTrackpadOnlyMode()
    {
        Assert.False(InputFilterPolicy.ShouldInstallKeyboardHook(false, false));
        Assert.True(InputFilterPolicy.ShouldInstallKeyboardHook(true, false));
        Assert.True(InputFilterPolicy.ShouldInstallKeyboardHook(false, true));
        Assert.True(InputFilterPolicy.ShouldInstallKeyboardHook(true, true));

        Assert.False(InputFilterPolicy.ShouldInstallMouseHook(true, false));
        Assert.True(InputFilterPolicy.ShouldInstallMouseHook(false, true));
    }

    [Fact]
    public void KeyboardSwallowing_AllowsNormalTypingInTrackpadOnlyModeWhileSuppressingEscRepeat()
    {
        // Keyboard locked: swallow all keys
        Assert.True(InputFilterPolicy.ShouldSwallowKeyboardEvent(0x41, isKeyDown: true, isAutorepeat: false, lockKeyboard: true, lockTrackpad: false));

        // Trackpad-Only: pass normal keys and initial Esc press, swallow Esc autorepeat
        Assert.False(InputFilterPolicy.ShouldSwallowKeyboardEvent(0x41, isKeyDown: true, isAutorepeat: false, lockKeyboard: false, lockTrackpad: true));
        Assert.False(InputFilterPolicy.ShouldSwallowKeyboardEvent(InputFilterPolicy.EscapeVirtualKey, isKeyDown: true, isAutorepeat: false, lockKeyboard: false, lockTrackpad: true));
        Assert.True(InputFilterPolicy.ShouldSwallowKeyboardEvent(InputFilterPolicy.EscapeVirtualKey, isKeyDown: true, isAutorepeat: true, lockKeyboard: false, lockTrackpad: true));
    }
}
