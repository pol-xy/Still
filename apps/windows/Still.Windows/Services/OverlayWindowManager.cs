using System;
using System.Collections.Generic;
using System.Windows.Interop;
using Microsoft.Win32;
using Still.Windows.State;
using Still.Windows.Views;
using Forms = System.Windows.Forms;

namespace Still.Windows.Services;

public sealed class OverlayWindowManager : IDisposable
{
    private readonly List<OverlayWindow> _windows = new();
    private bool _isCursorHidden;
    private bool _listeningDisplayChanges;
    private StillController? _activeController;

    public bool IsShowing => _windows.Count > 0;

    public void Show(StillController controller)
    {
        Hide();
        _activeController = controller;

        BuildWindows(controller);

        if (controller.Config.LockTrackpad)
        {
            HideCursorIfNeeded();
        }

        if (!_listeningDisplayChanges)
        {
            SystemEvents.DisplaySettingsChanged += OnDisplaySettingsChanged;
            _listeningDisplayChanges = true;
        }
    }

    public void Hide()
    {
        if (_listeningDisplayChanges)
        {
            SystemEvents.DisplaySettingsChanged -= OnDisplaySettingsChanged;
            _listeningDisplayChanges = false;
        }

        RestoreCursorIfNeeded();

        foreach (OverlayWindow window in _windows)
        {
            try
            {
                window.Close();
            }
            catch
            {
                // Ignore already-closed window teardown errors.
            }
        }

        _windows.Clear();
        _activeController = null;
    }

    private void OnDisplaySettingsChanged(object? sender, EventArgs e)
    {
        if (_activeController is not { IsCleaning: true } controller || !controller.Config.DimScreen)
        {
            return;
        }

        foreach (OverlayWindow window in _windows)
        {
            try
            {
                window.Close();
            }
            catch
            {
                // Ignore.
            }
        }

        _windows.Clear();
        BuildWindows(controller);
    }

    private void BuildWindows(StillController controller)
    {
        Forms.Screen[] screens = Forms.Screen.AllScreens;
        foreach (Forms.Screen screen in screens)
        {
            OverlayWindow overlay = new(controller, screen.Primary);
            overlay.Show();

            IntPtr hwnd = new WindowInteropHelper(overlay).Handle;
            Win32Native.ApplyOverlayExtendedStyles(hwnd, clickThrough: controller.Config.LockTrackpad);
            Win32Native.SetWindowPos(
                hwnd,
                Win32Native.HWND_TOPMOST,
                screen.Bounds.X,
                screen.Bounds.Y,
                screen.Bounds.Width,
                screen.Bounds.Height,
                Win32Native.SWP_NOACTIVATE | Win32Native.SWP_SHOWWINDOW);

            _windows.Add(overlay);
        }
    }

    private void HideCursorIfNeeded()
    {
        if (_isCursorHidden)
        {
            return;
        }

        Win32Native.ShowCursor(false);
        _isCursorHidden = true;
    }

    private void RestoreCursorIfNeeded()
    {
        if (!_isCursorHidden)
        {
            return;
        }

        Win32Native.ShowCursor(true);
        _isCursorHidden = false;
    }

    public void Dispose() => Hide();
}
