using System;
using System.ComponentModel;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using System.Windows.Threading;
using Still.Windows.Core;
using Still.Windows.Services;
using Still.Windows.State;

namespace Still.Windows.Views;

public partial class MainWindow : Window
{
    private const string SpeakerOnGeometry = "M11 2.2L6.4 6H3v4h3.4L11 13.8V2.2zm2.5 2.4l-1.1 1.1c.9.9.9 3.7 0 4.6l1.1 1.1c1.6-1.6 1.6-5.2 0-6.8z";
    private const string SpeakerOffGeometry = "M11 2.2L6.4 6H3v4h3.4L11 13.8V2.2zm2.2 3.7l1.8 1.8 1.8-1.8 1.1 1.1-1.8 1.8 1.8 1.8-1.1 1.1-1.8-1.8-1.8 1.8-1.1-1.1 1.8-1.8-1.8-1.8 1.1-1.1z";

    private readonly StillController _controller;
    private readonly Action _openSettingsAction;
    private readonly Action _quitAction;
    private readonly DispatcherTimer _holdStepTimer;
    private int _holdStepDirection;
    private long _holdStartedTick;
    private int _holdTickCount;
    private bool _updatingCustomTextBox;
    private int _lastSeenPulseToken;
    private bool _dotBreathingActive;

    private static readonly SolidColorBrush WhiteBrush = new(Colors.White);
    private static readonly SolidColorBrush MutedTextBrush = new(Color.FromArgb(0xAD, 0xFF, 0xFF, 0xFF));
    private static readonly SolidColorBrush FaintIconBrush = new(Color.FromArgb(0x66, 0xFF, 0xFF, 0xFF));
    private static readonly SolidColorBrush CardSelectedBg = new(Color.FromArgb(0x85, 0x3D, 0x4F, 0x63));
    private static readonly SolidColorBrush CardSelectedHoverBg = new(Color.FromArgb(0x9C, 0x47, 0x5C, 0x73));
    private static readonly SolidColorBrush CardUnselectedBg = new(Color.FromArgb(0x10, 0xFF, 0xFF, 0xFF));
    private static readonly SolidColorBrush CardUnselectedHoverBg = new(Color.FromArgb(0x1A, 0xFF, 0xFF, 0xFF));
    private static readonly SolidColorBrush CardSelectedBorder = new(Color.FromArgb(0x61, 0x8F, 0xC7, 0xF5));
    private static readonly SolidColorBrush CardSelectedHoverBorder = new(Color.FromArgb(0x96, 0xA5, 0xD8, 0xFF));
    private static readonly SolidColorBrush CardUnselectedBorder = new(Color.FromArgb(0x14, 0xFF, 0xFF, 0xFF));
    private static readonly SolidColorBrush CardUnselectedHoverBorder = new(Color.FromArgb(0x2E, 0xFF, 0xFF, 0xFF));

    private static readonly SolidColorBrush BadgeSelectedBg = new(Color.FromArgb(0x52, 0x56, 0x94, 0xCC));
    private static readonly SolidColorBrush BadgeSelectedText = new(Color.FromRgb(0xB8, 0xE1, 0xFF));
    private static readonly SolidColorBrush BadgeOffBg = new(Color.FromArgb(0x12, 0xFF, 0xFF, 0xFF));
    private static readonly SolidColorBrush BadgeOffText = new(Color.FromArgb(0x6B, 0xFF, 0xFF, 0xFF));

    private static readonly SolidColorBrush SegmentActiveBg = new(Color.FromRgb(0x75, 0xAB, 0xDB));
    private static readonly SolidColorBrush TransparentBrush = new(Colors.Transparent);

    public MainWindow(StillController controller, Action openSettingsAction, Action quitAction)
    {
        InitializeComponent();
        _controller = controller;
        _openSettingsAction = openSettingsAction;
        _quitAction = quitAction;

        _controller.PropertyChanged += OnControllerPropertyChanged;
        Closed += (_, _) =>
        {
            _holdStepTimer.Stop();
            _controller.PropertyChanged -= OnControllerPropertyChanged;
        };

        _holdStepTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(50) };
        _holdStepTimer.Tick += (_, _) =>
        {
            if (_holdStepDirection == 0)
            {
                return;
            }

            _holdTickCount++;
            long heldMs = Environment.TickCount64 - _holdStartedTick;
            if (heldMs < 320)
            {
                return;
            }

            if (heldMs < 950 && _holdTickCount % 2 != 0)
            {
                return;
            }

            int stepSize = (_controller.Config.CustomUnit == CustomUnit.Seconds && heldMs > 1100) ? 5 : 1;
            _controller.StepCustomValue(_holdStepDirection * stepSize);
        };

        RefreshUi();
    }

    public void ShowAboveTaskbar()
    {
        RefreshUi();
        Show();
        UpdateLayout();

        Rect workArea = SystemParameters.WorkArea;
        double actualHeight = ActualHeight > 0 ? ActualHeight : 470;
        Left = workArea.Right - Width - 12;
        Top = workArea.Bottom - actualHeight - 10;

        Activate();
    }

    private void OnControllerPropertyChanged(object? sender, PropertyChangedEventArgs e)
    {
        if (e.PropertyName == nameof(StillController.ShieldPulseToken))
        {
            if (_controller.ShieldPulseToken > 0 && _controller.ShieldPulseToken != _lastSeenPulseToken)
            {
                _lastSeenPulseToken = _controller.ShieldPulseToken;
                TriggerShieldPulse(PopoverShieldPulseEllipse, PopoverShieldPulseScale);
            }
        }

        RefreshUi();
    }

    internal static void TriggerShieldPulse(Ellipse pulseRing, ScaleTransform scaleTransform)
    {
        if (!SystemParameters.ClientAreaAnimation)
        {
            return;
        }

        DoubleAnimation scaleAnim = new(0.96, 1.20, TimeSpan.FromMilliseconds(430))
        {
            EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut }
        };
        DoubleAnimation opacityAnim = new(0.62, 0.0, TimeSpan.FromMilliseconds(430))
        {
            EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut }
        };

        scaleTransform.BeginAnimation(ScaleTransform.ScaleXProperty, scaleAnim);
        scaleTransform.BeginAnimation(ScaleTransform.ScaleYProperty, scaleAnim);
        pulseRing.BeginAnimation(UIElement.OpacityProperty, opacityAnim);
    }

    private void UpdateStatusDotBreathing(bool isCleaning)
    {
        if (isCleaning == _dotBreathingActive)
        {
            return;
        }

        _dotBreathingActive = isCleaning;
        if (isCleaning && SystemParameters.ClientAreaAnimation)
        {
            DoubleAnimation breathe = new(1.0, 0.45, TimeSpan.FromMilliseconds(850))
            {
                AutoReverse = true,
                RepeatBehavior = RepeatBehavior.Forever
            };
            StatusDot.BeginAnimation(UIElement.OpacityProperty, breathe);
        }
        else
        {
            StatusDot.BeginAnimation(UIElement.OpacityProperty, null);
            StatusDot.Opacity = 1.0;
        }
    }

    private void RefreshUi()
    {
        LockConfig cfg = _controller.Config;

        // Status pill
        if (_controller.IsCleaning)
        {
            StatusPillText.Text = "Cleaning";
            StatusPillText.Foreground = new SolidColorBrush(Color.FromRgb(0xA3, 0xDB, 0xFF));
            StatusDot.Fill = new SolidColorBrush(Color.FromRgb(0xA3, 0xDB, 0xFF));
            StatusPillBorder.Background = new SolidColorBrush(Color.FromArgb(0x4D, 0x3D, 0x8A, 0xD1));
            StatusPillBorder.BorderBrush = new SolidColorBrush(Color.FromArgb(0x73, 0x84, 0xCA, 0xFA));
        }
        else if (_controller.ShowingCompletionCelebration)
        {
            StatusPillText.Text = "All Clean";
            StatusPillText.Foreground = new SolidColorBrush(Color.FromRgb(0x59, 0xE0, 0x8C));
            StatusDot.Fill = new SolidColorBrush(Color.FromRgb(0x59, 0xE0, 0x8C));
            StatusPillBorder.Background = new SolidColorBrush(Color.FromArgb(0x5B, 0x1C, 0x6B, 0x40));
            StatusPillBorder.BorderBrush = new SolidColorBrush(Color.FromArgb(0x59, 0x3D, 0xC7, 0x75));
        }
        else
        {
            StatusPillText.Text = "Ready";
            StatusPillText.Foreground = new SolidColorBrush(Color.FromRgb(0x59, 0xE0, 0x8C));
            StatusDot.Fill = new SolidColorBrush(Color.FromRgb(0x59, 0xE0, 0x8C));
            StatusPillBorder.Background = new SolidColorBrush(Color.FromArgb(0x5B, 0x1C, 0x6B, 0x40));
            StatusPillBorder.BorderBrush = new SolidColorBrush(Color.FromArgb(0x59, 0x3D, 0xC7, 0x75));
        }

        UpdateStatusDotBreathing(_controller.IsCleaning);

        // Header buttons
        SoundButton.Content = Geometry.Parse(_controller.SoundEnabled ? SpeakerOnGeometry : SpeakerOffGeometry);
        SoundButton.Foreground = _controller.SoundEnabled ? MutedTextBrush : FaintIconBrush;
        SoundButton.ToolTip = _controller.SoundEnabled ? "Mute sound effects" : "Enable sound effects";
        InfoButton.Content = _controller.ShowingInlineInfo ? "✕" : "i";

        // View switching
        bool showInfo = _controller.ShowingInlineInfo;
        bool showActive = !showInfo && _controller.IsCleaning;
        bool showCelebration = !showInfo && !showActive && _controller.ShowingCompletionCelebration;
        bool showReady = !showInfo && !showActive && !showCelebration;

        InlineInfoPanel.Visibility = showInfo ? Visibility.Visible : Visibility.Collapsed;
        ActiveCleaningPanel.Visibility = showActive ? Visibility.Visible : Visibility.Collapsed;
        CompletionCelebrationPanel.Visibility = showCelebration ? Visibility.Visible : Visibility.Collapsed;
        ReadySetupPanel.Visibility = showReady ? Visibility.Visible : Visibility.Collapsed;

        // Bento cards
        ApplyCardVisuals(cfg.LockKeyboard, KeyboardCardBorder, KeyboardTitleText, KeyboardBadgeBorder, KeyboardBadgeText);
        ApplyCardVisuals(cfg.LockTrackpad, TrackpadCardBorder, TrackpadTitleText, TrackpadBadgeBorder, TrackpadBadgeText);

        // Duration segments
        ApplySegmentStyle(Preset30Border, Preset30Text, cfg.SelectedPreset == DurationPreset.ThirtySeconds);
        ApplySegmentStyle(Preset1mBorder, Preset1mText, cfg.SelectedPreset == DurationPreset.OneMinute);
        ApplySegmentStyle(Preset2mBorder, Preset2mText, cfg.SelectedPreset == DurationPreset.TwoMinutes);
        ApplySegmentStyle(Preset3mBorder, Preset3mText, cfg.SelectedPreset == DurationPreset.ThreeMinutes);
        ApplySegmentStyle(PresetCustomBorder, PresetCustomText, cfg.SelectedPreset == DurationPreset.Custom);

        bool isCustom = cfg.SelectedPreset == DurationPreset.Custom;
        CustomInputRow.Visibility = isCustom ? Visibility.Visible : Visibility.Collapsed;
        CustomRangeHintText.Visibility = isCustom ? Visibility.Visible : Visibility.Collapsed;
        CustomRangeHintText.Text = cfg.IsCustomDurationValid ? "5s – 15m" : "Enter 5s – 15m";
        CustomRangeHintText.Foreground = cfg.IsCustomDurationValid
            ? new SolidColorBrush(Color.FromArgb(0x6B, 0xFF, 0xFF, 0xFF))
            : new SolidColorBrush(Color.FromRgb(0xFB, 0xBF, 0x24));

        if (!CustomValueTextBox.IsKeyboardFocusWithin)
        {
            _updatingCustomTextBox = true;
            CustomValueTextBox.Text = cfg.CustomValue.ToString();
            _updatingCustomTextBox = false;
        }

        ApplySegmentStyle(UnitSecBorder, UnitSecText, cfg.CustomUnit == CustomUnit.Seconds);
        ApplySegmentStyle(UnitMinBorder, UnitMinText, cfg.CustomUnit == CustomUnit.Minutes);

        // Dim Screen switch
        DimToggleTrack.Background = cfg.DimScreen
            ? new SolidColorBrush(Color.FromRgb(0x59, 0xAB, 0xED))
            : new SolidColorBrush(Color.FromArgb(0x28, 0xFF, 0xFF, 0xFF));
        DimToggleThumb.HorizontalAlignment = cfg.DimScreen
            ? HorizontalAlignment.Right
            : HorizontalAlignment.Left;

        // Error message & Start CTA
        if (!string.IsNullOrWhiteSpace(_controller.LastErrorMessage))
        {
            ErrorMessageText.Text = _controller.LastErrorMessage;
            ErrorMessageText.Visibility = Visibility.Visible;
        }
        else
        {
            ErrorMessageText.Visibility = Visibility.Collapsed;
        }

        StartCleaningButton.IsEnabled = _controller.CanStartCleaning;

        // Active cleaning view
        if (_controller.IsCleaning)
        {
            PopoverCountdownText.Text = _controller.RingCountdownLabel;
            PopoverCountdownArc.Data = ArcGeometryHelper.CreateRingArc(56, 56, 52.5, _controller.CountdownFractionRemaining);
            PopoverBlockedInputText.Text = FormatBlockedLabel(_controller.BlockedInputCount, activeMode: true);
            ActiveKeyboardStatusText.Text = cfg.LockKeyboard ? "Keyboard Locked" : "Keyboard Active";
            ActiveTrackpadStatusText.Text = cfg.LockTrackpad ? "Trackpad Locked" : "Trackpad Active";
        }

        // Celebration view
        if (_controller.ShowingCompletionCelebration)
        {
            CelebrationBlockedText.Text = FormatBlockedLabel(_controller.LastCompletedBlockedCount, activeMode: false);
        }

        FooterHintText.Text = _controller.GlobalShortcutEnabled
            ? $"Hold Esc 3s to unlock • {GlobalShortcutService.DisplayShortcut} quick lock"
            : "Hold Esc for 3 seconds to emergency unlock";
    }

    internal static string FormatBlockedLabel(int count, bool activeMode)
    {
        if (count <= 0)
        {
            return activeMode ? "🛡 Shield active • wipe freely" : "🛡 Input unlocked & ready";
        }

        return count == 1 ? "🛡 1 stray input blocked" : $"🛡 {count} stray inputs blocked";
    }

    private static void ApplyCardVisuals(
        bool selected,
        Border card,
        TextBlock title,
        Border badge,
        TextBlock badgeText)
    {
        bool hovered = card.IsMouseOver;
        card.Background = selected
            ? (hovered ? CardSelectedHoverBg : CardSelectedBg)
            : (hovered ? CardUnselectedHoverBg : CardUnselectedBg);
        card.BorderBrush = selected
            ? (hovered ? CardSelectedHoverBorder : CardSelectedBorder)
            : (hovered ? CardUnselectedHoverBorder : CardUnselectedBorder);
        card.BorderThickness = new Thickness(1);
        title.Foreground = selected ? WhiteBrush : MutedTextBrush;
        badge.Background = selected ? BadgeSelectedBg : BadgeOffBg;
        badgeText.Text = selected ? "Selected" : "Off";
        badgeText.Foreground = selected ? BadgeSelectedText : BadgeOffText;
    }

    private static void ApplySegmentStyle(Border pill, TextBlock label, bool active)
    {
        pill.Background = active ? SegmentActiveBg : TransparentBrush;
        label.Foreground = active ? WhiteBrush : MutedTextBrush;
        label.FontWeight = active ? FontWeights.SemiBold : FontWeights.Medium;
    }

    private void OnWindowDeactivated(object? sender, EventArgs e)
    {
        if (IsVisible)
        {
            Hide();
        }
    }

    private void OnCardMouseEnter(object sender, MouseEventArgs e) => RefreshUi();
    private void OnCardMouseLeave(object sender, MouseEventArgs e) => RefreshUi();

    private void OnToggleSoundClick(object sender, RoutedEventArgs e) =>
        _controller.ToggleSound();

    private void OnToggleInfoClick(object sender, RoutedEventArgs e)
    {
        _controller.PlayUiTick();
        _controller.ShowingInlineInfo = !_controller.ShowingInlineInfo;
    }

    private void OnBackFromInfoClick(object sender, MouseButtonEventArgs e)
    {
        _controller.PlayUiTick();
        _controller.ShowingInlineInfo = false;
    }

    private void OnKeyboardCardClick(object sender, MouseButtonEventArgs e) =>
        _controller.ToggleKeyboard();

    private void OnTrackpadCardClick(object sender, MouseButtonEventArgs e) =>
        _controller.ToggleTrackpad();

    private void OnPreset30Click(object sender, MouseButtonEventArgs e) =>
        _controller.SelectPreset(DurationPreset.ThirtySeconds);

    private void OnPreset1mClick(object sender, MouseButtonEventArgs e) =>
        _controller.SelectPreset(DurationPreset.OneMinute);

    private void OnPreset2mClick(object sender, MouseButtonEventArgs e) =>
        _controller.SelectPreset(DurationPreset.TwoMinutes);

    private void OnPreset3mClick(object sender, MouseButtonEventArgs e) =>
        _controller.SelectPreset(DurationPreset.ThreeMinutes);

    private void OnPresetCustomClick(object sender, MouseButtonEventArgs e) =>
        _controller.SelectPreset(DurationPreset.Custom);

    private void OnStepMinusDown(object sender, MouseButtonEventArgs e) =>
        StartHoldStep(-1);

    private void OnStepPlusDown(object sender, MouseButtonEventArgs e) =>
        StartHoldStep(1);

    private void OnStepButtonUp(object sender, MouseButtonEventArgs e) =>
        StopHoldStep();

    private void OnStepButtonLeave(object sender, MouseEventArgs e) =>
        StopHoldStep();

    private void StartHoldStep(int direction)
    {
        _holdStepDirection = direction;
        _holdStartedTick = Environment.TickCount64;
        _holdTickCount = 0;
        _controller.StepCustomValue(direction);
        _holdStepTimer.Start();
    }

    private void StopHoldStep()
    {
        _holdStepTimer.Stop();
        _holdStepDirection = 0;
    }

    private void OnCustomValueTextChanged(object sender, TextChangedEventArgs e)
    {
        if (_updatingCustomTextBox)
        {
            return;
        }

        if (int.TryParse(CustomValueTextBox.Text, out int parsed))
        {
            _controller.SetCustomValue(parsed);
        }
        else
        {
            _controller.SetCustomValue(0);
        }
    }

    private void OnUnitSecClick(object sender, MouseButtonEventArgs e) =>
        _controller.ConvertCustomUnit(CustomUnit.Seconds);

    private void OnUnitMinClick(object sender, MouseButtonEventArgs e) =>
        _controller.ConvertCustomUnit(CustomUnit.Minutes);

    private void OnDimToggleClick(object sender, MouseButtonEventArgs e) =>
        _controller.SetDimScreen(!_controller.Config.DimScreen);

    private void OnStartCleaningClick(object sender, RoutedEventArgs e)
    {
        Hide();
        _controller.StartCleaning();
    }

    private void OnStopCleaningClick(object sender, RoutedEventArgs e) =>
        _controller.StopCleaning(playManualFeedback: true);

    private void OnOpenSettingsClick(object sender, MouseButtonEventArgs e)
    {
        _controller.PlayUiTick();
        Hide();
        _openSettingsAction();
    }

    private void OnQuitClick(object sender, MouseButtonEventArgs e) =>
        _quitAction();
}
