using System;
using System.Collections.Generic;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Media.Animation;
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
        Hide(animated: false);
        _activeController = controller;

        BuildWindows(controller, fadeIn: true);

        if (controller.Config.DimScreen && controller.Config.LockTrackpad)
        {
            HideCursorIfNeeded();
        }

        if (!_listeningDisplayChanges)
        {
            SystemEvents.DisplaySettingsChanged += OnDisplaySettingsChanged;
            _listeningDisplayChanges = true;
        }
    }

    public void EnterPassThroughCelebrationMode()
    {
        RestoreCursorIfNeeded();
        foreach (OverlayWindow window in _windows)
        {
            try
            {
                IntPtr hwnd = new WindowInteropHelper(window).Handle;
                Win32Native.ApplyOverlayExtendedStyles(hwnd, clickThrough: true);
            }
            catch
            {
                // Ignore window handle races.
            }
        }
    }

    public void Hide(bool animated = true)
    {
        if (_listeningDisplayChanges)
        {
            SystemEvents.DisplaySettingsChanged -= OnDisplaySettingsChanged;
            _listeningDisplayChanges = false;
        }

        RestoreCursorIfNeeded();
        _activeController = null;

        if (_windows.Count == 0)
        {
            return;
        }

        List<OverlayWindow> closingWindows = new(_windows);
        _windows.Clear();

        if (!animated || !SystemParameters.ClientAreaAnimation)
        {
            CloseWindowsImmediately(closingWindows);
            return;
        }

        foreach (OverlayWindow window in closingWindows)
        {
            try
            {
                IntPtr hwnd = new WindowInteropHelper(window).Handle;
                Win32Native.ApplyOverlayExtendedStyles(hwnd, clickThrough: true);

                DoubleAnimation fadeOut = new(0.0, TimeSpan.FromMilliseconds(260))
                {
                    EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut }
                };
                OverlayWindow captured = window;
                fadeOut.Completed += (_, _) =>
                {
                    try
                    {
                        captured.Close();
                    }
                    catch
                    {
                        // Ignore already-closed window teardown errors.
                    }
                };
                window.BeginAnimation(UIElement.OpacityProperty, fadeOut);
            }
            catch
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
        }
    }

    private static void CloseWindowsImmediately(IEnumerable<OverlayWindow> windows)
    {
        foreach (OverlayWindow window in windows)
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
    }

    private void OnDisplaySettingsChanged(object? sender, EventArgs e)
    {
        if (_activeController is not { } controller ||
            (!controller.IsCleaning && !controller.ShowingCompletionCelebration))
        {
            return;
        }

        CloseWindowsImmediately(_windows);
        _windows.Clear();
        BuildWindows(controller, fadeIn: false);
    }

    private void BuildWindows(StillController controller, bool fadeIn)
    {
        bool shouldAnimateIn = fadeIn && SystemParameters.ClientAreaAnimation;
        Forms.Screen[] screens = Forms.Screen.AllScreens;
        foreach (Forms.Screen screen in screens)
        {
            OverlayWindow overlay = new(controller, screen.Primary)
            {
                Opacity = shouldAnimateIn ? 0.0 : 1.0
            };
            overlay.Show();

            IntPtr hwnd = new WindowInteropHelper(overlay).Handle;
            bool clickThrough = controller.ShowingCompletionCelebration || controller.Config.LockTrackpad;
            Win32Native.ApplyOverlayExtendedStyles(hwnd, clickThrough: clickThrough);
            Win32Native.SetWindowPos(
                hwnd,
                Win32Native.HWND_TOPMOST,
                screen.Bounds.X,
                screen.Bounds.Y,
                screen.Bounds.Width,
                screen.Bounds.Height,
                Win32Native.SWP_NOACTIVATE | Win32Native.SWP_SHOWWINDOW);

            if (shouldAnimateIn)
            {
                DoubleAnimation anim = new(0.0, 1.0, TimeSpan.FromMilliseconds(240))
                {
                    EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut }
                };
                overlay.BeginAnimation(UIElement.OpacityProperty, anim);
            }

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

    public void Dispose() => Hide(animated: false);
}
