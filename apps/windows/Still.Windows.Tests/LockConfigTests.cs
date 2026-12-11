using Still.Windows.Core;
using Xunit;

namespace Still.Windows.Tests;

public sealed class LockConfigTests
{
    [Fact]
    public void PresetDurations_MatchExpectedSeconds()
    {
        Assert.Equal(30, DurationPreset.ThirtySeconds.GetPresetSeconds());
        Assert.Equal(60, DurationPreset.OneMinute.GetPresetSeconds());
        Assert.Equal(120, DurationPreset.TwoMinutes.GetPresetSeconds());
        Assert.Equal(180, DurationPreset.ThreeMinutes.GetPresetSeconds());
        Assert.Null(DurationPreset.Custom.GetPresetSeconds());
    }

    [Theory]
    [InlineData(-10, 5)]
    [InlineData(0, 5)]
    [InlineData(4, 5)]
    [InlineData(5, 5)]
    [InlineData(120, 120)]
    [InlineData(900, 900)]
    [InlineData(901, 900)]
    [InlineData(10000, 900)]
    public void ClampDuration_EnforcesFiveSecondToFifteenMinuteBounds(int input, int expected)
    {
        Assert.Equal(expected, LockConfig.ClampDuration(input));
    }

    [Fact]
    public void CustomValidationAndOverflowProtection_WorkCleanly()
    {
        LockConfig invalidLow = new()
        {
            SelectedPreset = DurationPreset.Custom,
            CustomValue = 4,
            CustomUnit = CustomUnit.Seconds
        };
        Assert.False(invalidLow.IsCustomDurationValid);
        Assert.False(invalidLow.IsConfigurationValid);
        Assert.Equal(5, invalidLow.EffectiveDurationSeconds);

        LockConfig validMinutes = new()
        {
            SelectedPreset = DurationPreset.Custom,
            CustomValue = 15,
            CustomUnit = CustomUnit.Minutes
        };
        Assert.True(validMinutes.IsCustomDurationValid);
        Assert.Equal(900, validMinutes.EffectiveDurationSeconds);

        LockConfig overflow = new()
        {
            SelectedPreset = DurationPreset.Custom,
            CustomValue = int.MaxValue,
            CustomUnit = CustomUnit.Minutes
        };
        Assert.False(overflow.IsCustomDurationValid);
        Assert.Equal(900, overflow.EffectiveDurationSeconds);
    }

    [Fact]
    public void JsonSettingsStore_PersistsAndAppliesStartupDurationOverride()
    {
        string tempFile = Path.Combine(Path.GetTempPath(), $"still-test-{Guid.NewGuid():N}.json");
        try
        {
            JsonSettingsStore store = new(tempFile);
            LockConfig saved = new()
            {
                LockKeyboard = true,
                LockTrackpad = false,
                SelectedPreset = DurationPreset.Custom,
                CustomValue = 90,
                CustomUnit = CustomUnit.Seconds,
                DimScreen = false
            };

            store.Save(saved, StartupDurationPreference.RememberLastUsed);
            var (loaded, pref) = store.Load();
            Assert.Equal(saved, loaded);
            Assert.Equal(StartupDurationPreference.RememberLastUsed, pref);

            store.Save(saved, StartupDurationPreference.TwoMinutes, soundEnabled: false, globalShortcutEnabled: false);
            var full = store.LoadAll();
            Assert.Equal(DurationPreset.TwoMinutes, full.Config.SelectedPreset);
            Assert.Equal(90, full.Config.CustomValue);
            Assert.Equal(StartupDurationPreference.TwoMinutes, full.StartupPreference);
            Assert.False(full.SoundEnabled);
            Assert.False(full.GlobalShortcutEnabled);
        }
        finally
        {
            if (File.Exists(tempFile))
            {
                File.Delete(tempFile);
            }
        }
    }
}
