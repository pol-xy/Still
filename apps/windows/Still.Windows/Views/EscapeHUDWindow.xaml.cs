using System;
using System.ComponentModel;
using System.Windows;
using Still.Windows.State;

namespace Still.Windows.Views;

public partial class EscapeHUDWindow : Window
{
    private readonly StillController _controller;

    public EscapeHUDWindow(StillController controller)
    {
        InitializeComponent();
        _controller = controller;
        _controller.PropertyChanged += OnControllerPropertyChanged;
        Closed += (_, _) => _controller.PropertyChanged -= OnControllerPropertyChanged;
        UpdateProgress();
    }

    private void OnControllerPropertyChanged(object? sender, PropertyChangedEventArgs e) =>
        UpdateProgress();

    private void UpdateProgress()
    {
        double progress = Math.Clamp(_controller.EscHoldProgress, 0.0, 1.0);
        EscRingArc.Data = ArcGeometryHelper.CreateRingArc(16, 16, 14.5, progress);
        double trackWidth = BarTrack.ActualWidth > 0 ? BarTrack.ActualWidth : 160.0;
        BarFill.Width = Math.Max(6.0, trackWidth * progress);
    }
}
