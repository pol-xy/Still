using System;
using System.Threading;
using System.Windows;
using Microsoft.Win32;
using Still.Windows.Services;
using Still.Windows.State;
using Still.Windows.Views;

namespace Still.Windows;

public partial class App : Application
{
    private const string SingleInstanceMutexName = @"Local\StillCleaningUtility.SingleInstance";
    private const string ShowPopoverEventName = @"Local\StillCleaningUtility.ShowPopover";

    private Mutex? _singleInstanceMutex;
    private EventWaitHandle? _showPopoverWaitHandle;
    private RegisteredWaitHandle? _registeredWakeWait;

    private StillController? _controller;
    private TrayIconService? _trayService;
    private MainWindow? _popoverWindow;
    private SettingsWindow? _settingsWindow;

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);

        _singleInstanceMutex = new Mutex(initiallyOwned: true, SingleInstanceMutexName, out bool createdNew);
        if (!createdNew)
        {
            // Signal the already-running instance to show its popover, then exit cleanly.
            try
            {
                using EventWaitHandle existing = EventWaitHandle.OpenExisting(ShowPopoverEventName);
                existing.Set();
            }
            catch
            {
                // Ignore if event handle isn't ready yet.
            }

            Shutdown();
            return;
        }

        _showPopoverWaitHandle = new EventWaitHandle(false, EventResetMode.AutoReset, ShowPopoverEventName);
        _registeredWakeWait = ThreadPool.RegisterWaitForSingleObject(
            _showPopoverWaitHandle,
            (_, _) => Dispatcher.Invoke(ShowPopover),
            state: null,
            millisecondsTimeOutInterval: -1,
            executeOnlyOnce: false);

        _controller = new StillController();
        _popoverWindow = new MainWindow(_controller, OpenSettingsWindow, QuitApplication);
        _trayService = new TrayIconService();

        _trayService.TogglePopoverRequested += TogglePopover;
        _trayService.StartCleaningRequested += () =>
        {
            _popoverWindow?.Hide();
            _controller.StartCleaning();
        };
        _trayService.StopCleaningRequested += () => _controller.StopCleaning(playManualFeedback: true);
        _trayService.OpenSettingsRequested += OpenSettingsWindow;
        _trayService.QuitRequested += QuitApplication;

        _controller.StateSummaryChanged += () =>
            _trayService.UpdateState(
                _controller.IsCleaning,
                _controller.ShowingCompletionCelebration,
                _controller.TrayCountdownLabel);

        SystemEvents.PowerModeChanged += OnPowerModeChanged;
        SystemEvents.SessionSwitch += OnSessionSwitch;

        // Show the popover on initial launch so first-time users immediately see where Still lives.
        ShowPopover();
    }

    private void TogglePopover()
    {
        if (_popoverWindow is null)
        {
            return;
        }

        if (_popoverWindow.IsVisible)
        {
            _popoverWindow.Hide();
        }
        else
        {
            _popoverWindow.ShowAboveTaskbar();
        }
    }

    private void ShowPopover() =>
        _popoverWindow?.ShowAboveTaskbar();

    private void OpenSettingsWindow()
    {
        if (_controller is null)
        {
            return;
        }

        if (_settingsWindow is { IsLoaded: true })
        {
            _settingsWindow.Activate();
            return;
        }

        _settingsWindow = new SettingsWindow(_controller);
        _settingsWindow.Closed += (_, _) => _settingsWindow = null;
        _settingsWindow.Show();
        _settingsWindow.Activate();
    }

    private void OnPowerModeChanged(object sender, PowerModeChangedEventArgs e)
    {
        if (e.Mode == PowerModes.Suspend)
        {
            Dispatcher.Invoke(() => _controller?.StopCleaning());
        }
    }

    private void OnSessionSwitch(object sender, SessionSwitchEventArgs e)
    {
        if (e.Reason == SessionSwitchReason.SessionLock)
        {
            Dispatcher.Invoke(() => _controller?.StopCleaning());
        }
    }

    private void QuitApplication()
    {
        Shutdown();
    }

    protected override void OnExit(ExitEventArgs e)
    {
        SystemEvents.PowerModeChanged -= OnPowerModeChanged;
        SystemEvents.SessionSwitch -= OnSessionSwitch;

        _registeredWakeWait?.Unregister(null);
        _showPopoverWaitHandle?.Dispose();

        _controller?.Dispose();
        _trayService?.Dispose();

        if (_singleInstanceMutex is not null)
        {
            try
            {
                _singleInstanceMutex.ReleaseMutex();
            }
            catch
            {
                // Ignore if not owned on early shutdown.
            }

            _singleInstanceMutex.Dispose();
        }

        base.OnExit(e);
    }
}
