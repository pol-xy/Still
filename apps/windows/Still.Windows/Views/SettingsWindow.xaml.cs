using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Interop;
using Still.Windows.Core;
using Still.Windows.Services;
using Still.Windows.State;

namespace Still.Windows.Views;

public partial class SettingsWindow : Window
{
    private readonly StillController _controller;
    private bool _initializing = true;

    private sealed record StartupOptionItem(StartupDurationPreference Value, string Label)
    {
        public override string ToString() => Label;
    }

    public SettingsWindow(StillController controller)
    {
        InitializeComponent();
        _controller = controller;

        SourceInitialized += (_, _) =>
        {
            IntPtr hwnd = new WindowInteropHelper(this).Handle;
            Win32Native.ApplyRoundedDarkBackdrop(hwnd);
        };

        LaunchAtStartupCheckBox.IsChecked = StartupManager.IsEnabled();
        SoundEffectsCheckBox.IsChecked = _controller.SoundEnabled;
        GlobalShortcutCheckBox.IsChecked = _controller.GlobalShortcutEnabled;

        foreach (StartupDurationPreference pref in Enum.GetValues<StartupDurationPreference>())
        {
            StartupOptionItem item = new(pref, pref.ToDisplayName());
            StartupDurationCombo.Items.Add(item);
            if (pref == _controller.StartupDurationPreference)
            {
                StartupDurationCombo.SelectedItem = item;
            }
        }

        _initializing = false;
    }

    private void OnLaunchAtStartupChanged(object sender, RoutedEventArgs e)
    {
        if (_initializing)
        {
            return;
        }

        bool target = LaunchAtStartupCheckBox.IsChecked == true;
        if (!StartupManager.SetEnabled(target, out string? error))
        {
            _initializing = true;
            LaunchAtStartupCheckBox.IsChecked = StartupManager.IsEnabled();
            _initializing = false;

            StartupErrorText.Text = error ?? "Could not update Windows Startup entry.";
            StartupErrorText.Visibility = Visibility.Visible;
        }
        else
        {
            StartupErrorText.Visibility = Visibility.Collapsed;
        }
    }

    private void OnStartupDurationChanged(object sender, SelectionChangedEventArgs e)
    {
        if (_initializing)
        {
            return;
        }

        if (StartupDurationCombo.SelectedItem is StartupOptionItem item)
        {
            _controller.StartupDurationPreference = item.Value;
        }
    }

    private void OnSoundEffectsChanged(object sender, RoutedEventArgs e)
    {
        if (_initializing)
        {
            return;
        }

        bool enabled = SoundEffectsCheckBox.IsChecked == true;
        _controller.SoundEnabled = enabled;
        if (enabled)
        {
            _controller.PlayUiTick();
        }
    }

    private void OnGlobalShortcutChanged(object sender, RoutedEventArgs e)
    {
        if (_initializing)
        {
            return;
        }

        _controller.GlobalShortcutEnabled = GlobalShortcutCheckBox.IsChecked == true;
    }
}
