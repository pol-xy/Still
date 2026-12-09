using System.Text.Json;
using System.Text.Json.Serialization;

namespace Still.Windows.Core;

public sealed class PersistedSettingsDto
{
    public LockConfig Config { get; set; } = new();
    public StartupDurationPreference StartupDurationPreference { get; set; } = StartupDurationPreference.RememberLastUsed;
}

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
        try
        {
            if (!File.Exists(_settingsFilePath))
            {
                return (new LockConfig(), StartupDurationPreference.RememberLastUsed);
            }

            string json = File.ReadAllText(_settingsFilePath);
            PersistedSettingsDto? dto = JsonSerializer.Deserialize<PersistedSettingsDto>(json, SerializerOptions);
            if (dto is null)
            {
                return (new LockConfig(), StartupDurationPreference.RememberLastUsed);
            }

            LockConfig config = dto.Config;
            if (dto.StartupDurationPreference.GetMatchingPreset() is { } overridePreset)
            {
                config = config with { SelectedPreset = overridePreset };
            }

            return (config, dto.StartupDurationPreference);
        }
        catch
        {
            return (new LockConfig(), StartupDurationPreference.RememberLastUsed);
        }
    }

    public void Save(LockConfig config, StartupDurationPreference startupPreference)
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
                StartupDurationPreference = startupPreference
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
