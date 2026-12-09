namespace Still.Windows.Core;

public enum DurationPreset
{
    ThirtySeconds,
    OneMinute,
    TwoMinutes,
    ThreeMinutes,
    Custom
}

public enum CustomUnit
{
    Seconds,
    Minutes
}

public enum StartupDurationPreference
{
    RememberLastUsed,
    ThirtySeconds,
    OneMinute,
    TwoMinutes,
    ThreeMinutes
}

public static class DurationExtensions
{
    public static string ToLabel(this DurationPreset preset) => preset switch
    {
        DurationPreset.ThirtySeconds => "30s",
        DurationPreset.OneMinute => "1m",
        DurationPreset.TwoMinutes => "2m",
        DurationPreset.ThreeMinutes => "3m",
        DurationPreset.Custom => "Custom",
        _ => "1m"
    };

    public static int? GetPresetSeconds(this DurationPreset preset) => preset switch
    {
        DurationPreset.ThirtySeconds => 30,
        DurationPreset.OneMinute => 60,
        DurationPreset.TwoMinutes => 120,
        DurationPreset.ThreeMinutes => 180,
        DurationPreset.Custom => null,
        _ => 60
    };

    public static int GetMultiplier(this CustomUnit unit) => unit switch
    {
        CustomUnit.Seconds => 1,
        CustomUnit.Minutes => 60,
        _ => 1
    };

    public static string ToLabel(this CustomUnit unit) => unit switch
    {
        CustomUnit.Seconds => "sec",
        CustomUnit.Minutes => "min",
        _ => "sec"
    };

    public static string ToDisplayName(this StartupDurationPreference pref) => pref switch
    {
        StartupDurationPreference.RememberLastUsed => "Remember last used",
        StartupDurationPreference.ThirtySeconds => "30 seconds",
        StartupDurationPreference.OneMinute => "1 minute",
        StartupDurationPreference.TwoMinutes => "2 minutes",
        StartupDurationPreference.ThreeMinutes => "3 minutes",
        _ => "Remember last used"
    };

    public static DurationPreset? GetMatchingPreset(this StartupDurationPreference pref) => pref switch
    {
        StartupDurationPreference.RememberLastUsed => null,
        StartupDurationPreference.ThirtySeconds => DurationPreset.ThirtySeconds,
        StartupDurationPreference.OneMinute => DurationPreset.OneMinute,
        StartupDurationPreference.TwoMinutes => DurationPreset.TwoMinutes,
        StartupDurationPreference.ThreeMinutes => DurationPreset.ThreeMinutes,
        _ => null
    };
}

public sealed record LockConfig
{
    public const int MinDurationSeconds = 5;
    public const int MaxDurationSeconds = 900; // 15 minutes

    public bool LockKeyboard { get; init; } = true;
    public bool LockTrackpad { get; init; } = true;
    public DurationPreset SelectedPreset { get; init; } = DurationPreset.OneMinute;
    public int CustomValue { get; init; } = 45;
    public CustomUnit CustomUnit { get; init; } = CustomUnit.Seconds;
    public bool DimScreen { get; init; } = true;

    public bool HasSelectedDevice => LockKeyboard || LockTrackpad;

    public int RawCustomSeconds
    {
        get
        {
            if (CustomValue <= 0)
            {
                return 0;
            }

            long product = (long)CustomValue * CustomUnit.GetMultiplier();
            return product > int.MaxValue ? int.MaxValue : (int)product;
        }
    }

    public bool IsCustomDurationValid =>
        RawCustomSeconds >= MinDurationSeconds && RawCustomSeconds <= MaxDurationSeconds;

    public bool IsConfigurationValid =>
        HasSelectedDevice && (SelectedPreset != DurationPreset.Custom || IsCustomDurationValid);

    public int ClampedCustomSeconds => ClampDuration(RawCustomSeconds);

    public int EffectiveDurationSeconds =>
        SelectedPreset.GetPresetSeconds() ?? ClampedCustomSeconds;

    public LockConfig WithClampedCustomInput()
    {
        int clampedTotal = ClampedCustomSeconds;
        int nextValue = CustomUnit == CustomUnit.Minutes
            ? Math.Clamp((int)Math.Round(clampedTotal / 60.0), 1, 15)
            : clampedTotal;

        return this with { CustomValue = nextValue };
    }

    public static int ClampDuration(int seconds) =>
        Math.Clamp(seconds, MinDurationSeconds, MaxDurationSeconds);

    public static string FormatTrayCountdown(int seconds)
    {
        int clamped = Math.Max(0, seconds);
        if (clamped < 60)
        {
            return $"{clamped}s";
        }

        int mins = clamped / 60;
        int secs = clamped % 60;
        return $"{mins}:{secs:D2}";
    }

    public static string FormatClockCountdown(int seconds)
    {
        int clamped = Math.Max(0, seconds);
        int mins = clamped / 60;
        int secs = clamped % 60;
        return $"{mins}:{secs:D2}";
    }
}
