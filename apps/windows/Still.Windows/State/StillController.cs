using System;
using System.ComponentModel;
using System.Diagnostics;
using System.Runtime.CompilerServices;
using System.Windows.Threading;
using Still.Windows.Core;
using Still.Windows.Services;

namespace Still.Windows.State;

public sealed class StillController : INotifyPropertyChanged, IDisposable
{
    private readonly JsonSettingsStore _settingsStore;
    private readonly InputBlocker _inputBlocker;
    private readonly AwakeManager _awakeManager;
    private readonly OverlayWindowManager _overlayManager;
    private readonly EscapeHUDManager _escapeHudManager;
    private readonly DispatcherTimer _countdownTimer;
    private readonly Stopwatch _sessionStopwatch = new();

    private LockConfig _config;
    private StartupDurationPreference _startupDurationPreference;
    private bool _isCleaning;
    private int _totalSessionSeconds = 60;
    private int _remainingSeconds;
    private double _escHoldProgress;
    private bool _isHoldingEsc;
    private bool _showingInlineInfo;
    private string? _lastErrorMessage;

    public event PropertyChangedEventHandler? PropertyChanged;
    public event Action? StateSummaryChanged;

    public StillController(JsonSettingsStore? settingsStore = null)
    {
        _settingsStore = settingsStore ?? new JsonSettingsStore();
        (_config, _startupDurationPreference) = _settingsStore.Load();

        _inputBlocker = new InputBlocker();
        _awakeManager = new AwakeManager();
        _overlayManager = new OverlayWindowManager();
        _escapeHudManager = new EscapeHUDManager();

        _countdownTimer = new DispatcherTimer(DispatcherPriority.Normal)
        {
            Interval = TimeSpan.FromMilliseconds(200)
        };
        _countdownTimer.Tick += (_, _) => TickSession();

        _inputBlocker.EmergencyUnlockTriggered += StopCleaning;
        _inputBlocker.HoldProgressChanged += OnEscHoldProgressChanged;
    }

    public LockConfig Config
    {
        get => _config;
        private set
        {
            if (_config == value)
            {
                return;
            }

            _config = value;
            _settingsStore.Save(_config, _startupDurationPreference);
            NotifyConfigComputedProperties();
        }
    }

    public StartupDurationPreference StartupDurationPreference
    {
        get => _startupDurationPreference;
        set
        {
            if (_startupDurationPreference == value)
            {
                return;
            }

            _startupDurationPreference = value;
            _settingsStore.Save(_config, _startupDurationPreference);
            OnPropertyChanged();
        }
    }

    public bool IsCleaning
    {
        get => _isCleaning;
        private set
        {
            if (_isCleaning == value)
            {
                return;
            }

            _isCleaning = value;
            OnPropertyChanged();
            OnPropertyChanged(nameof(CanStartCleaning));
            OnPropertyChanged(nameof(StatusBadgeText));
            StateSummaryChanged?.Invoke();
        }
    }

    public int TotalSessionSeconds
    {
        get => _totalSessionSeconds;
        private set
        {
            if (_totalSessionSeconds == value)
            {
                return;
            }

            _totalSessionSeconds = value;
            OnPropertyChanged();
            OnPropertyChanged(nameof(CountdownFractionRemaining));
        }
    }

    public int RemainingSeconds
    {
        get => _remainingSeconds;
        private set
        {
            if (_remainingSeconds == value)
            {
                return;
            }

            _remainingSeconds = value;
            OnPropertyChanged();
            OnPropertyChanged(nameof(TrayCountdownLabel));
            OnPropertyChanged(nameof(RingCountdownLabel));
            OnPropertyChanged(nameof(CountdownFractionRemaining));
            StateSummaryChanged?.Invoke();
        }
    }

    public double EscHoldProgress
    {
        get => _escHoldProgress;
        private set
        {
            if (Math.Abs(_escHoldProgress - value) < 0.001)
            {
                return;
            }

            _escHoldProgress = value;
            OnPropertyChanged();
        }
    }

    public bool IsHoldingEsc
    {
        get => _isHoldingEsc;
        private set
        {
            if (_isHoldingEsc == value)
            {
                return;
            }

            _isHoldingEsc = value;
            OnPropertyChanged();
        }
    }

    public bool ShowingInlineInfo
    {
        get => _showingInlineInfo;
        set
        {
            if (_showingInlineInfo == value)
            {
                return;
            }

            _showingInlineInfo = value;
            OnPropertyChanged();
        }
    }

    public string? LastErrorMessage
    {
        get => _lastErrorMessage;
        private set
        {
            if (_lastErrorMessage == value)
            {
                return;
            }

            _lastErrorMessage = value;
            OnPropertyChanged();
        }
    }

    public bool CanStartCleaning => !_isCleaning && _config.IsConfigurationValid;
    public string StatusBadgeText => _isCleaning ? "Cleaning" : "Ready";
    public string TrayCountdownLabel => LockConfig.FormatTrayCountdown(_remainingSeconds);
    public string RingCountdownLabel => LockConfig.FormatClockCountdown(_remainingSeconds);

    public double CountdownFractionRemaining =>
        _totalSessionSeconds > 0
            ? Math.Clamp((double)_remainingSeconds / _totalSessionSeconds, 0.0, 1.0)
            : 0.0;

    public void ToggleKeyboard()
    {
        if (_isCleaning)
        {
            return;
        }

        Config = _config with { LockKeyboard = !_config.LockKeyboard };
    }

    public void ToggleTrackpad()
    {
        if (_isCleaning)
        {
            return;
        }

        Config = _config with { LockTrackpad = !_config.LockTrackpad };
    }

    public void SetDimScreen(bool enabled)
    {
        if (_isCleaning)
        {
            return;
        }

        Config = _config with { DimScreen = enabled };
    }

    public void SelectPreset(DurationPreset preset)
    {
        if (_isCleaning)
        {
            return;
        }

        LockConfig updated = _config with { SelectedPreset = preset };
        if (preset == DurationPreset.Custom && !updated.IsCustomDurationValid)
        {
            updated = updated.WithClampedCustomInput();
        }

        Config = updated;
    }

    public void SetCustomValue(int value)
    {
        if (_isCleaning)
        {
            return;
        }

        Config = _config with { CustomValue = value };
    }

    public void StepCustomValue(int delta)
    {
        if (_isCleaning)
        {
            return;
        }

        int next = _config.CustomUnit == CustomUnit.Seconds
            ? Math.Clamp(_config.CustomValue + (delta * 5), LockConfig.MinDurationSeconds, LockConfig.MaxDurationSeconds)
            : Math.Clamp(_config.CustomValue + delta, 1, 15);

        Config = _config with { CustomValue = next };
    }

    public void ConvertCustomUnit(CustomUnit newUnit)
    {
        if (_isCleaning || _config.CustomUnit == newUnit)
        {
            return;
        }

        int clampedTotal = _config.ClampedCustomSeconds;
        int convertedValue = newUnit == CustomUnit.Seconds
            ? clampedTotal
            : Math.Clamp((int)Math.Round(clampedTotal / 60.0), 1, 15);

        Config = _config with
        {
            CustomUnit = newUnit,
            CustomValue = convertedValue
        };
    }

    public void StartCleaning()
    {
        LastErrorMessage = null;

        if (!_config.IsConfigurationValid || _isCleaning)
        {
            return;
        }

        int duration = LockConfig.ClampDuration(_config.EffectiveDurationSeconds);

        try
        {
            _inputBlocker.Start(_config.LockKeyboard, _config.LockTrackpad);
        }
        catch (Exception ex)
        {
            LastErrorMessage = ex.Message;
            return;
        }

        ShowingInlineInfo = false;
        TotalSessionSeconds = duration;
        RemainingSeconds = duration;
        EscHoldProgress = 0.0;
        IsHoldingEsc = false;
        IsCleaning = true;

        _sessionStopwatch.Restart();
        _awakeManager.BeginKeepingAwake();

        if (_config.DimScreen)
        {
            _overlayManager.Show(this);
        }

        _countdownTimer.Start();
    }

    public void StopCleaning()
    {
        _countdownTimer.Stop();
        _sessionStopwatch.Reset();

        _inputBlocker.Stop();
        _escapeHudManager.Hide();
        _overlayManager.Hide();
        _awakeManager.EndKeepingAwake();

        IsCleaning = false;
        RemainingSeconds = 0;
        EscHoldProgress = 0.0;
        IsHoldingEsc = false;
    }

    private void TickSession()
    {
        if (!_isCleaning)
        {
            return;
        }

        double remainingExact = _totalSessionSeconds - _sessionStopwatch.Elapsed.TotalSeconds;
        if (remainingExact <= 0.0)
        {
            StopCleaning();
            return;
        }

        RemainingSeconds = Math.Max(1, (int)Math.Ceiling(remainingExact));
    }

    private void OnEscHoldProgressChanged(double progress, bool isHolding)
    {
        EscHoldProgress = progress;
        IsHoldingEsc = isHolding;

        if (!_config.DimScreen)
        {
            if (isHolding && _isCleaning)
            {
                _escapeHudManager.ShowOrUpdate(this);
            }
            else
            {
                _escapeHudManager.Hide();
            }
        }
    }

    private void NotifyConfigComputedProperties()
    {
        OnPropertyChanged(nameof(Config));
        OnPropertyChanged(nameof(CanStartCleaning));
    }

    private void OnPropertyChanged([CallerMemberName] string? propertyName = null) =>
        PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(propertyName));

    public void Dispose()
    {
        StopCleaning();
        _inputBlocker.Dispose();
        _overlayManager.Dispose();
        _escapeHudManager.Dispose();
    }
}
