using System.Text.Json;
using System.Text.Json.Serialization;

namespace Still.Windows.Core;

public sealed class PersistedSettingsDto
{
    public LockConfig Config { get; set; } = new();
    public StartupDurationPreference StartupDurationPreference { get; set; } = StartupDurationPreference.RememberLastUsed;
    public bool SoundEnabled { get; set; } = true;
    public bool GlobalShortcutEnabled { get; set; } = true;
}

public readonly record struct LoadedAppSettings(
    LockConfig Config,
    StartupDurationPreference StartupPreference,
    bool SoundEnabled,
    bool GlobalShortcutEnabled);

public sealed class JsonSettingsStore
{
    private static readonly JsonSerializerOptions SerializerOptions = new()
    {
        WriteIndented = true,
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly string _settingsFilePath;

    public JsonSettingsStore(string? settingsFilePath = null)
    {
        if (!string.IsNullOrWhiteSpace(settingsFilePath))
        {
            _settingsFilePath = settingsFilePath;
        }
        else
        {
            string baseDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "Still");
            _settingsFilePath = Path.Combine(baseDir, "settings.json");
        }
    }

    public (LockConfig Config, StartupDurationPreference StartupPreference) Load()
    {
        LoadedAppSettings full = LoadAll();
        return (full.Config, full.StartupPreference);
    }

    public LoadedAppSettings LoadAll()
    {
        try
        {
            if (!File.Exists(_settingsFilePath))
            {
                return new LoadedAppSettings(
                    new LockConfig(),
                    StartupDurationPreference.RememberLastUsed,
                    SoundEnabled: true,
                    GlobalShortcutEnabled: true);
            }

            string json = File.ReadAllText(_settingsFilePath);
            PersistedSettingsDto? dto = JsonSerializer.Deserialize<PersistedSettingsDto>(json, SerializerOptions);
            if (dto is null)
            {
                return new LoadedAppSettings(
                    new LockConfig(),
                    StartupDurationPreference.RememberLastUsed,
                    SoundEnabled: true,
                    GlobalShortcutEnabled: true);
            }

            LockConfig config = dto.Config;
            if (dto.StartupDurationPreference.GetMatchingPreset() is { } overridePreset)
            {
                config = config with { SelectedPreset = overridePreset };
            }

            return new LoadedAppSettings(
                config,
                dto.StartupDurationPreference,
                dto.SoundEnabled,
                dto.GlobalShortcutEnabled);
        }
        catch
        {
            return new LoadedAppSettings(
                new LockConfig(),
                StartupDurationPreference.RememberLastUsed,
                SoundEnabled: true,
                GlobalShortcutEnabled: true);
        }
    }

    public void Save(
        LockConfig config,
        StartupDurationPreference startupPreference,
        bool soundEnabled = true,
        bool globalShortcutEnabled = true)
    {
        try
        {
            string? dir = Path.GetDirectoryName(_settingsFilePath);
            if (!string.IsNullOrEmpty(dir))
            {
                Directory.CreateDirectory(dir);
            }

            PersistedSettingsDto dto = new()
            {
                Config = config,
                StartupDurationPreference = startupPreference,
                SoundEnabled = soundEnabled,
                GlobalShortcutEnabled = globalShortcutEnabled
            };

            string json = JsonSerializer.Serialize(dto, SerializerOptions);
            File.WriteAllText(_settingsFilePath, json);
        }
        catch
        {
            // Ignore transient disk errors so input unlocking is never disrupted.
        }
    }
}
