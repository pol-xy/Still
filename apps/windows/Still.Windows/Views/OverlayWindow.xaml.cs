using System;
using System.ComponentModel;
using System.Windows;
using System.Windows.Media;
using Still.Windows.State;

namespace Still.Windows.Views;

public partial class OverlayWindow : Window
{
    private readonly StillController _controller;
    private readonly bool _isPrimaryDisplay;
    private int _lastSeenPulseToken;

    public OverlayWindow(StillController controller, bool isPrimaryDisplay)
    {
        InitializeComponent();
        _controller = controller;
        _isPrimaryDisplay = isPrimaryDisplay;

        PrimaryControlsPanel.Visibility = isPrimaryDisplay ? Visibility.Visible : Visibility.Collapsed;
        SecondaryCaption.Visibility = isPrimaryDisplay ? Visibility.Collapsed : Visibility.Visible;

        _controller.PropertyChanged += OnControllerPropertyChanged;
        Closed += (_, _) => _controller.PropertyChanged -= OnControllerPropertyChanged;

        RefreshOverlayState();
    }

    private void OnControllerPropertyChanged(object? sender, PropertyChangedEventArgs e)
    {
        if (_isPrimaryDisplay && e.PropertyName == nameof(StillController.ShieldPulseToken))
        {
            if (_controller.ShieldPulseToken > 0 && _controller.ShieldPulseToken != _lastSeenPulseToken)
            {
                _lastSeenPulseToken = _controller.ShieldPulseToken;
                MainWindow.TriggerShieldPulse(OverlayShieldPulseEllipse, OverlayShieldPulseScale);
            }
        }

        RefreshOverlayState();
    }

    private void RefreshOverlayState()
    {
        bool shouldDim = _controller.Config.DimScreen && _controller.IsCleaning;
        RootBackdropGrid.Background = shouldDim
            ? new SolidColorBrush(Color.FromArgb(0xF7, 0x00, 0x00, 0x00))
            : Brushes.Transparent;

        if (!_isPrimaryDisplay)
        {
            CenterCardBorder.Visibility = Visibility.Collapsed;
            OverlayCelebrationCard.Visibility = Visibility.Collapsed;
            SecondaryCaption.Visibility = shouldDim ? Visibility.Visible : Visibility.Collapsed;
            return;
        }

        if (_controller.ShowingCompletionCelebration)
        {
            CenterCardBorder.Visibility = Visibility.Collapsed;
            OverlayCelebrationCard.Visibility = Visibility.Visible;
            OverlayCelebrationBlockedText.Text = MainWindow.FormatBlockedLabel(
                _controller.LastCompletedBlockedCount,
                activeMode: false);
            return;
        }

        OverlayCelebrationCard.Visibility = Visibility.Collapsed;
        CenterCardBorder.Visibility = _controller.IsCleaning ? Visibility.Visible : Visibility.Collapsed;

        if (_controller.Config.DimScreen)
        {
            CenterCardBorder.Background = Brushes.Transparent;
            CenterCardBorder.BorderBrush = Brushes.Transparent;
            CenterCardBorder.BorderThickness = new Thickness(0);
            CenterCardBorder.Padding = new Thickness(0);
        }
        else
        {
            CenterCardBorder.Background = new SolidColorBrush(Color.FromArgb(0xEB, 0x11, 0x18, 0x22));
            CenterCardBorder.BorderBrush = new SolidColorBrush(Color.FromArgb(0x26, 0xFF, 0xFF, 0xFF));
            CenterCardBorder.BorderThickness = new Thickness(1);
            CenterCardBorder.Padding = new Thickness(28);
        }

        CountdownText.Text = _controller.RingCountdownLabel;
        CountdownArcPath.Data = ArcGeometryHelper.CreateRingArc(78, 78, 75.5, _controller.CountdownFractionRemaining);

        int blocked = _controller.BlockedInputCount;
        OverlayBlockedText.Text = blocked <= 0
            ? "🛡 Input shield active"
            : (blocked == 1 ? "🛡 1 input blocked" : $"🛡 {blocked} inputs blocked");
        OverlayBlockedText.Foreground = blocked > 0
            ? new SolidColorBrush(Color.FromArgb(0xB2, 0xFF, 0xFF, 0xFF))
            : new SolidColorBrush(Color.FromArgb(0x61, 0xFF, 0xFF, 0xFF));
        OverlayBlockedPillBorder.BorderBrush = blocked > 0
            ? new SolidColorBrush(Color.FromArgb(0x3D, 0xA5, 0xD8, 0xFF))
            : new SolidColorBrush(Color.FromArgb(0x14, 0xFF, 0xFF, 0xFF));

        StopCleaningButton.Visibility = _controller.Config.LockTrackpad
            ? Visibility.Collapsed
            : Visibility.Visible;

        if (_controller.IsHoldingEsc)
        {
            EscPromptText.Text = "Keep holding Esc to unlock…";
            EscPromptText.Foreground = new SolidColorBrush(Color.FromRgb(0xA5, 0xD8, 0xFF));
            EscProgressFill.Width = Math.Max(8.0, 168.0 * _controller.EscHoldProgress);
        }
        else
        {
            EscPromptText.Text = "Hold Esc for 3s to unlock";
            EscPromptText.Foreground = new SolidColorBrush(Color.FromArgb(0x6B, 0xFF, 0xFF, 0xFF));
            EscProgressFill.Width = 0.0;
        }
    }

    private void OnStopCleaningClick(object sender, RoutedEventArgs e) =>
        _controller.StopCleaning(playManualFeedback: true);
}

internal static class ArcGeometryHelper
{
    public static Geometry CreateRingArc(double cx, double cy, double radius, double fraction)
    {
        double clamped = Math.Clamp(fraction, 0.0, 0.9999);
        if (clamped <= 0.001)
        {
            return Geometry.Empty;
        }

        double startAngleRad = -Math.PI / 2.0;
        double endAngleRad = startAngleRad + (clamped * 2.0 * Math.PI);

        Point start = new(
            cx + radius * Math.Cos(startAngleRad),
            cy + radius * Math.Sin(startAngleRad));
        Point end = new(
            cx + radius * Math.Cos(endAngleRad),
            cy + radius * Math.Sin(endAngleRad));

        bool isLargeArc = clamped > 0.5;

        StreamGeometry geom = new();
        using (StreamGeometryContext ctx = geom.Open())
        {
            ctx.BeginFigure(start, isFilled: false, isClosed: false);
            ctx.ArcTo(
                end,
                new Size(radius, radius),
                rotationAngle: 0,
                isLargeArc: isLargeArc,
                sweepDirection: SweepDirection.Clockwise,
                isStroked: true,
                isSmoothJoin: false);
        }

        geom.Freeze();
        return geom;
    }
}
