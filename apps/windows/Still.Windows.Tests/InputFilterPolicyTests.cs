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

    [Fact]
    public void BlockedInputCounter_DeduplicatesHeldKeysAndThrottlesMouseStream()
    {
        BlockedInputCounter counter = new(pointerCooldownSeconds: 0.35);

        Assert.True(counter.RecordSwallowedKeyboard(0x41, isKeyDown: true));
        Assert.False(counter.RecordSwallowedKeyboard(0x41, isKeyDown: true)); // held repeat ignored
        Assert.False(counter.RecordSwallowedKeyboard(0x41, isKeyDown: false)); // key up clears held state
        Assert.True(counter.RecordSwallowedKeyboard(0x41, isKeyDown: true)); // fresh press counts
        Assert.False(counter.RecordSwallowedKeyboard(InputFilterPolicy.EscapeVirtualKey, isKeyDown: true)); // Esc excluded
        Assert.Equal(2, counter.Count);

        Assert.True(counter.RecordSwallowedMouse(InputFilterPolicy.WmMouseMove, 1.0));
        Assert.False(counter.RecordSwallowedMouse(InputFilterPolicy.WmMouseMove, 1.15));
        Assert.True(counter.RecordSwallowedMouse(InputFilterPolicy.WmMouseMove, 1.40));
        Assert.Equal(4, counter.Count);

        counter.Reset();
        Assert.Equal(0, counter.Count);
    }
}
