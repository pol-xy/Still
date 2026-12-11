using System;
using System.Windows.Interop;

namespace Still.Windows.Services;

/// <summary>
/// Registers the optional system-wide Ctrl+Alt+L Quick-Lock hotkey via Win32 RegisterHotKey.
/// </summary>
public sealed class GlobalShortcutService : IDisposable
{
    public const string DisplayShortcut = "Ctrl+Alt+L";

    private const int HotKeyId = 0x5354;
    private const int WmHotKey = 0x0312;
    private const uint ModAlt = 0x0001;
    private const uint ModControl = 0x0002;
    private const uint ModNoRepeat = 0x4000;
    private const uint VkL = 0x4C;

    private HwndSource? _hwndSource;
    private bool _registered;

    public event Action? Triggered;

    public void SetEnabled(bool enabled)
    {
        if (enabled)
        {
            RegisterIfNeeded();
        }
        else
        {
            Unregister();
        }
    }

    private void RegisterIfNeeded()
    {
        if (_registered)
        {
            return;
        }

        try
        {
            if (_hwndSource is null)
            {
                HwndSourceParameters parameters = new("StillGlobalShortcutSink")
                {
                    Width = 0,
                    Height = 0,
                    WindowStyle = 0
                };
                _hwndSource = new HwndSource(parameters);
                _hwndSource.AddHook(WndProc);
            }

            if (_hwndSource.Handle != IntPtr.Zero)
            {
                _registered = Win32Native.RegisterHotKey(
                    _hwndSource.Handle,
                    HotKeyId,
                    ModControl | ModAlt | ModNoRepeat,
                    VkL);
            }
        }
        catch
        {
            _registered = false;
        }
    }

    public void Unregister()
    {
        if (_registered && _hwndSource is { Handle: var handle } && handle != IntPtr.Zero)
        {
            try
            {
                Win32Native.UnregisterHotKey(handle, HotKeyId);
            }
            catch
            {
                // Ignore teardown race.
            }
        }

        _registered = false;
    }

    private IntPtr WndProc(IntPtr hwnd, int msg, IntPtr wParam, IntPtr lParam, ref bool handled)
    {
        if (msg == WmHotKey && wParam.ToInt32() == HotKeyId)
        {
            handled = true;
            Triggered?.Invoke();
        }

        return IntPtr.Zero;
    }

    public void Dispose()
    {
        Unregister();
        if (_hwndSource is not null)
        {
            _hwndSource.RemoveHook(WndProc);
            _hwndSource.Dispose();
            _hwndSource = null;
        }
    }
}
