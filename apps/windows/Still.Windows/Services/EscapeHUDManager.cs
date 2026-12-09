using System;
using System.Windows;
using System.Windows.Interop;
using Still.Windows.State;
using Still.Windows.Views;

namespace Still.Windows.Services;

public sealed class EscapeHUDManager : IDisposable
{
    private EscapeHUDWindow? _window;

    public void ShowOrUpdate(StillController controller)
    {
        if (_window is null)
        {
            _window = new EscapeHUDWindow(controller);
            _window.Show();

            IntPtr hwnd = new WindowInteropHelper(_window).Handle;
            Win32Native.ApplyOverlayExtendedStyles(hwnd, clickThrough: true);
        }

        PositionHud();
    }

    public void Hide()
    {
        if (_window is null)
        {
            return;
        }

        try
        {
            _window.Close();
        }
        catch
        {
            // Ignore.
        }

        _window = null;
    }

    private void PositionHud()
    {
        if (_window is null)
        {
            return;
        }

        Rect workArea = SystemParameters.WorkArea;
        _window.Left = workArea.Left + (workArea.Width - _window.Width) / 2.0;
        _window.Top = workArea.Bottom - _window.Height - 56.0;
    }

    public void Dispose() => Hide();
}
