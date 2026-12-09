using System;
using System.ComponentModel;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Threading;
using Still.Windows.Core;
using Still.Windows.State;

namespace Still.Windows.Views;

public partial class MainWindow : Window
{
    private readonly StillController _controller;
    private readonly Action _openSettingsAction;
    private readonly Action _quitAction;
    private readonly DispatcherTimer _holdStepTimer;
    private int _holdStepDirection;
    private long _holdStartedTick;
    private int _holdTickCount;
    private bool _updatingCustomTextBox;

    private static readonly SolidColorBrush WhiteBrush = new(Colors.White);
    private static readonly SolidColorBrush MutedTextBrush = new(Color.FromArgb(0xAD, 0xFF, 0xFF, 0xFF));
    private static readonly SolidColorBrush CardSelectedBg = new(Color.FromArgb(0x85, 0x3D, 0x4F, 0x63));
    private static readonly SolidColorBrush CardUnselectedBg = new(Color.FromArgb(0x10, 0xFF, 0xFF, 0xFF));
    private static readonly SolidColorBrush CardSelectedBorder = new(Color.FromArgb(0x61, 0x8F, 0xC7, 0xF5));
    private static readonly SolidColorBrush CardUnselectedBorder = new(Color.FromArgb(0x14, 0xFF, 0xFF, 0xFF));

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

    private void OnControllerPropertyChanged(object? sender, PropertyChangedEventArgs e) =>
        RefreshUi();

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
        else
        {
            StatusPillText.Text = "Ready";
            StatusPillText.Foreground = new SolidColorBrush(Color.FromRgb(0x59, 0xE0, 0x8C));
            StatusDot.Fill = new SolidColorBrush(Color.FromRgb(0x59, 0xE0, 0x8C));
            StatusPillBorder.Background = new SolidColorBrush(Color.FromArgb(0x5B, 0x1C, 0x6B, 0x40));
            StatusPillBorder.BorderBrush = new SolidColorBrush(Color.FromArgb(0x59, 0x3D, 0xC7, 0x75));
        }

        InfoButton.Content = _controller.ShowingInlineInfo ? "✕" : "i";

        // View switching
        InlineInfoPanel.Visibility = _controller.ShowingInlineInfo ? Visibility.Visible : Visibility.Collapsed;
        ActiveCleaningPanel.Visibility = (!_controller.ShowingInlineInfo && _controller.IsCleaning)
            ? Visibility.Visible
            : Visibility.Collapsed;
        ReadySetupPanel.Visibility = (!_controller.ShowingInlineInfo && !_controller.IsCleaning)
            ? Visibility.Visible
            : Visibility.Collapsed;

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
            ActiveKeyboardStatusText.Text = cfg.LockKeyboard ? "Keyboard Locked" : "Keyboard Active";
            ActiveTrackpadStatusText.Text = cfg.LockTrackpad ? "Trackpad Locked" : "Trackpad Active";
        }
    }

    private static void ApplyCardVisuals(
        bool selected,
        Border card,
        TextBlock title,
        Border badge,
        TextBlock badgeText)
    {
        card.Background = selected ? CardSelectedBg : CardUnselectedBg;
        card.BorderBrush = selected ? CardSelectedBorder : CardUnselectedBorder;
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

    private void OnToggleInfoClick(object sender, RoutedEventArgs e) =>
        _controller.ShowingInlineInfo = !_controller.ShowingInlineInfo;

    private void OnBackFromInfoClick(object sender, MouseButtonEventArgs e) =>
        _controller.ShowingInlineInfo = false;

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
        _controller.StopCleaning();

    private void OnOpenSettingsClick(object sender, MouseButtonEventArgs e)
    {
        Hide();
        _openSettingsAction();
    }

    private void OnQuitClick(object sender, MouseButtonEventArgs e) =>
        _quitAction();
}
