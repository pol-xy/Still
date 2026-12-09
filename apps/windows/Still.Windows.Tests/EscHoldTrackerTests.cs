using Still.Windows.Core;
using Xunit;

namespace Still.Windows.Tests;

public sealed class EscHoldTrackerTests
{
    [Fact]
    public void CompletesAfterThreeSeconds_WithoutKeyRepeatAndIgnoresRepeatKeyDowns()
    {
        double clock = 10.0;
        EscHoldTracker tracker = new(3.0, () => clock);
        int unlockCount = 0;
        tracker.UnlockTriggered += () => unlockCount++;

        bool firstRepeat = tracker.HandleEscapeKeyDown();
        Assert.False(firstRepeat);
        Assert.True(tracker.IsHolding);

        clock = 11.5;
        tracker.EvaluateProgress();
        Assert.Equal(0.5, tracker.Progress, 3);
        Assert.Equal(0, unlockCount);

        // Consecutive key-down while holding is treated as autorepeat without resetting clock
        bool secondRepeat = tracker.HandleEscapeKeyDown();
        Assert.True(secondRepeat);

        clock = 13.0;
        tracker.EvaluateProgress();
        Assert.False(tracker.IsHolding);
        Assert.Equal(1, unlockCount);
    }

    [Fact]
    public void EarlyRelease_CancelsHoldAndAllowsSubsequentUnlock()
    {
        double clock = 20.0;
        EscHoldTracker tracker = new(3.0, () => clock);
        int unlockCount = 0;
        tracker.UnlockTriggered += () => unlockCount++;

        tracker.HandleEscapeKeyDown();
        clock = 22.4;
        tracker.EvaluateProgress();
        Assert.Equal(0.8, tracker.Progress, 3);

        tracker.HandleEscapeKeyUp();
        Assert.False(tracker.IsHolding);
        Assert.Equal(0.0, tracker.Progress, 3);

        clock = 25.0;
        tracker.EvaluateProgress();
        Assert.Equal(0, unlockCount);

        tracker.HandleEscapeKeyDown();
        clock = 28.1;
        tracker.EvaluateProgress();
        Assert.Equal(1, unlockCount);
    }
}
