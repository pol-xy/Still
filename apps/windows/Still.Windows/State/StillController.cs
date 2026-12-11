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
    private readonly SoundService _soundService;
    private readonly GlobalShortcutService _globalShortcutService;
    private readonly DispatcherTimer _countdownTimer;
    private readonly DispatcherTimer _celebrationTimer;
    private readonly Stopwatch _sessionStopwatch = new();

    private LockConfig _config;
    private StartupDurationPreference _startupDurationPreference;
    private bool _soundEnabled;
    private bool _globalShortcutEnabled;
    private bool _isCleaning;
    private int _totalSessionSeconds = 60;
    private int _remainingSeconds;
    private double _exactFractionRemaining;
    private double _escHoldProgress;
    private bool _isHoldingEsc;
    private int _blockedInputCount;
    private int _shieldPulseToken;
    private bool _showingCompletionCelebration;
    private int _lastCompletedBlockedCount;
    private int _lastEscMilestone;
    private bool _showingInlineInfo;
    private string? _lastErrorMessage;

    public event PropertyChangedEventHandler? PropertyChanged;
    public event Action? StateSummaryChanged;

    public StillController(JsonSettingsStore? settingsStore = null)
    {
        _settingsStore = settingsStore ?? new JsonSettingsStore();
        LoadedAppSettings loaded = _settingsStore.LoadAll();
        _config = loaded.Config;
        _startupDurationPreference = loaded.StartupPreference;
        _soundEnabled = loaded.SoundEnabled;
        _globalShortcutEnabled = loaded.GlobalShortcutEnabled;

        _inputBlocker = new InputBlocker();
        _awakeManager = new AwakeManager();
        _overlayManager = new OverlayWindowManager();
        _escapeHudManager = new EscapeHUDManager();
        _soundService = new SoundService();
        _globalShortcutService = new GlobalShortcutService();

        _countdownTimer = new DispatcherTimer(DispatcherPriority.Normal)
        {
            Interval = TimeSpan.FromMilliseconds(50)
        };
        _countdownTimer.Tick += (_, _) => TickSession();

        _celebrationTimer = new DispatcherTimer(DispatcherPriority.Normal)
        {
            Interval = TimeSpan.FromMilliseconds(1850)
        };
        _celebrationTimer.Tick += (_, _) => FinishCompletionCelebration();

        _inputBlocker.EmergencyUnlockTriggered += () => StopCleaning(playManualFeedback: true);
        _inputBlocker.HoldProgressChanged += OnEscHoldProgressChanged;
        _inputBlocker.BlockedInputRecorded += OnBlockedInputRecorded;

        _globalShortcutService.Triggered += () =>
        {
            if (!_isCleaning && CanStartCleaning)
            {
                StartCleaning();
            }
        };
        _globalShortcutService.SetEnabled(_globalShortcutEnabled);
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
            PersistSettings();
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
            PersistSettings();
            OnPropertyChanged();
        }
    }

    public bool SoundEnabled
    {
        get => _soundEnabled;
        set
        {
            if (_soundEnabled == value)
            {
                return;
            }

            _soundEnabled = value;
            PersistSettings();
            OnPropertyChanged();
        }
    }

    public bool GlobalShortcutEnabled
    {
        get => _globalShortcutEnabled;
        set
        {
            if (_globalShortcutEnabled == value)
            {
                return;
            }

            _globalShortcutEnabled = value;
            PersistSettings();
            _globalShortcutService.SetEnabled(value);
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
            OnPropertyChanged(nameof(CountdownFractionRemaining));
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
            StateSummaryChanged?.Invoke();
        }
    }

    public double ExactFractionRemaining
    {
        get => _exactFractionRemaining;
        private set
        {
            if (Math.Abs(_exactFractionRemaining - value) < 0.0005)
            {
                return;
            }

            _exactFractionRemaining = value;
            OnPropertyChanged();
            OnPropertyChanged(nameof(CountdownFractionRemaining));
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

    public int BlockedInputCount
    {
        get => _blockedInputCount;
        private set
        {
            if (_blockedInputCount == value)
            {
                return;
            }

            _blockedInputCount = value;
            OnPropertyChanged();
        }
    }

    public int ShieldPulseToken
    {
        get => _shieldPulseToken;
        private set
        {
            if (_shieldPulseToken == value)
            {
                return;
            }

            _shieldPulseToken = value;
            OnPropertyChanged();
        }
    }

    public bool ShowingCompletionCelebration
    {
        get => _showingCompletionCelebration;
        private set
        {
            if (_showingCompletionCelebration == value)
            {
                return;
            }

            _showingCompletionCelebration = value;
            OnPropertyChanged();
            OnPropertyChanged(nameof(StatusBadgeText));
            StateSummaryChanged?.Invoke();
        }
    }

    public int LastCompletedBlockedCount
    {
        get => _lastCompletedBlockedCount;
        private set
        {
            if (_lastCompletedBlockedCount == value)
            {
                return;
            }

            _lastCompletedBlockedCount = value;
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
    public string StatusBadgeText => _isCleaning ? "Cleaning" : (_showingCompletionCelebration ? "All Clean" : "Ready");
    public string TrayCountdownLabel => LockConfig.FormatTrayCountdown(_remainingSeconds);
    public string RingCountdownLabel => LockConfig.FormatClockCountdown(_remainingSeconds);

    public double CountdownFractionRemaining =>
        _isCleaning ? Math.Clamp(_exactFractionRemaining, 0.0, 1.0) : 0.0;

    public void PlayUiTick() =>
        _soundService.Play(SoundCue.UiTick, _soundEnabled);

    public void ToggleSound()
    {
        SoundEnabled = !_soundEnabled;
        if (_soundEnabled)
        {
            PlayUiTick();
        }
    }

    public void ToggleKeyboard()
    {
        if (_isCleaning)
        {
            return;
        }

        Config = _config with { LockKeyboard = !_config.LockKeyboard };
        PlayUiTick();
    }

    public void ToggleTrackpad()
    {
        if (_isCleaning)
        {
            return;
        }

        Config = _config with { LockTrackpad = !_config.LockTrackpad };
        PlayUiTick();
    }

    public void SetDimScreen(bool enabled)
    {
        if (_isCleaning || _config.DimScreen == enabled)
        {
            return;
        }

        Config = _config with { DimScreen = enabled };
        PlayUiTick();
    }

    public void SelectPreset(DurationPreset preset)
    {
        if (_isCleaning || _config.SelectedPreset == preset)
        {
            return;
        }

        LockConfig updated = _config with { SelectedPreset = preset };
        if (preset == DurationPreset.Custom && !updated.IsCustomDurationValid)
        {
            updated = updated.WithClampedCustomInput();
        }

        Config = updated;
        PlayUiTick();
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
            ? Math.Clamp(_config.CustomValue + delta, LockConfig.MinDurationSeconds, LockConfig.MaxDurationSeconds)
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
        PlayUiTick();
    }

    public void StartCleaning()
    {
        LastErrorMessage = null;

        if (!_config.IsConfigurationValid || _isCleaning)
        {
            return;
        }

        _celebrationTimer.Stop();
        ShowingCompletionCelebration = false;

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
        ExactFractionRemaining = 1.0;
        EscHoldProgress = 0.0;
        IsHoldingEsc = false;
        BlockedInputCount = 0;
        ShieldPulseToken = 0;
        _lastEscMilestone = 0;
        IsCleaning = true;

        _soundService.Play(SoundCue.LockStart, _soundEnabled);
        _sessionStopwatch.Restart();
        _awakeManager.BeginKeepingAwake();
        _overlayManager.Show(this);

        _countdownTimer.Start();
    }

    public void StopCleaning(bool playManualFeedback = false)
    {
        bool wasCleaning = _isCleaning;
        _countdownTimer.Stop();
        _celebrationTimer.Stop();
        _sessionStopwatch.Reset();

        _inputBlocker.Stop();
        _escapeHudManager.Hide();
        ShowingCompletionCelebration = false;
        _overlayManager.Hide(animated: wasCleaning);
        _awakeManager.EndKeepingAwake();

        IsCleaning = false;
        RemainingSeconds = 0;
        ExactFractionRemaining = 0.0;
        EscHoldProgress = 0.0;
        IsHoldingEsc = false;
        _lastEscMilestone = 0;

        if (wasCleaning && playManualFeedback)
        {
            _soundService.Play(SoundCue.ManualUnlock, _soundEnabled);
        }
    }

    private void CompleteCleaningNaturally()
    {
        _countdownTimer.Stop();
        _sessionStopwatch.Reset();

        int totalBlocked = _blockedInputCount;
        _inputBlocker.Stop();
        _escapeHudManager.Hide();
        _awakeManager.EndKeepingAwake();

        IsCleaning = false;
        RemainingSeconds = 0;
        ExactFractionRemaining = 0.0;
        EscHoldProgress = 0.0;
        IsHoldingEsc = false;
        _lastEscMilestone = 0;
        LastCompletedBlockedCount = totalBlocked;
        ShowingCompletionCelebration = true;

        _overlayManager.EnterPassThroughCelebrationMode();
        _soundService.Play(SoundCue.CleanComplete, _soundEnabled);

        _celebrationTimer.Stop();
        _celebrationTimer.Start();
    }

    private void FinishCompletionCelebration()
    {
        _celebrationTimer.Stop();
        ShowingCompletionCelebration = false;
        _overlayManager.Hide(animated: true);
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
            CompleteCleaningNaturally();
            return;
        }

        if (_totalSessionSeconds > 0)
        {
            ExactFractionRemaining = Math.Clamp(remainingExact / _totalSessionSeconds, 0.0, 1.0);
        }

        int nextSeconds = Math.Max(1, (int)Math.Ceiling(remainingExact));
        if (nextSeconds != _remainingSeconds)
        {
            RemainingSeconds = nextSeconds;
            if (nextSeconds is >= 1 and <= 3 && _totalSessionSeconds > 3)
            {
                _soundService.Play(SoundCue.CountdownTick, _soundEnabled);
            }
        }
    }

    private void OnBlockedInputRecorded(int newCount)
    {
        if (!_isCleaning)
        {
            return;
        }

        BlockedInputCount = newCount;
        ShieldPulseToken++;
    }

    private void OnEscHoldProgressChanged(double progress, bool isHolding)
    {
        EscHoldProgress = progress;
        IsHoldingEsc = isHolding;

        if (!isHolding)
        {
            _lastEscMilestone = 0;
            return;
        }

        int milestone = progress >= 0.67 ? 2 : (progress >= 0.34 ? 1 : 0);
        if (milestone > _lastEscMilestone)
        {
            _lastEscMilestone = milestone;
            _soundService.Play(milestone <= 1 ? SoundCue.EscStep1 : SoundCue.EscStep2, _soundEnabled);
        }
    }

    private void PersistSettings() =>
        _settingsStore.Save(_config, _startupDurationPreference, _soundEnabled, _globalShortcutEnabled);

    private void NotifyConfigComputedProperties()
    {
        OnPropertyChanged(nameof(Config));
        OnPropertyChanged(nameof(CanStartCleaning));
    }

    private void OnPropertyChanged([CallerMemberName] string? propertyName = null) =>
        PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(propertyName));

    public void Dispose()
    {
        StopCleaning(playManualFeedback: false);
        _globalShortcutService.Dispose();
        _inputBlocker.Dispose();
        _overlayManager.Dispose();
        _escapeHudManager.Dispose();
    }
}
