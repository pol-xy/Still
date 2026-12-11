using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using Forms = System.Windows.Forms;

namespace Still.Windows.Services;

public sealed class TrayIconService : IDisposable
{
    private readonly Forms.NotifyIcon _notifyIcon;
    private readonly Forms.ToolStripMenuItem _startCleaningItem;
    private readonly Forms.ToolStripMenuItem _stopCleaningItem;

    public event Action? TogglePopoverRequested;
    public event Action? StartCleaningRequested;
    public event Action? StopCleaningRequested;
    public event Action? OpenSettingsRequested;
    public event Action? QuitRequested;

    public TrayIconService()
    {
        Forms.ContextMenuStrip menu = new();

        Forms.ToolStripMenuItem openItem = new("Open Still");
        openItem.Click += (_, _) => TogglePopoverRequested?.Invoke();

        _startCleaningItem = new Forms.ToolStripMenuItem("Start Cleaning");
        _startCleaningItem.Click += (_, _) => StartCleaningRequested?.Invoke();

        _stopCleaningItem = new Forms.ToolStripMenuItem("Stop Cleaning")
        {
            Visible = false
        };
        _stopCleaningItem.Click += (_, _) => StopCleaningRequested?.Invoke();

        Forms.ToolStripMenuItem settingsItem = new("Settings...");
        settingsItem.Click += (_, _) => OpenSettingsRequested?.Invoke();

        Forms.ToolStripMenuItem quitItem = new("Quit Still");
        quitItem.Click += (_, _) => QuitRequested?.Invoke();

        menu.Items.Add(openItem);
        menu.Items.Add(_startCleaningItem);
        menu.Items.Add(_stopCleaningItem);
        menu.Items.Add(new Forms.ToolStripSeparator());
        menu.Items.Add(settingsItem);
        menu.Items.Add(quitItem);

        _notifyIcon = new Forms.NotifyIcon
        {
            Icon = LoadEmbeddedIcon("Still.Windows.Assets.still-tray-icon.ico") ?? SystemIcons.Application,
            Text = "Still — Ready",
            ContextMenuStrip = menu,
            Visible = true
        };

        _notifyIcon.MouseClick += (_, e) =>
        {
            if (e.Button == Forms.MouseButtons.Left)
            {
                TogglePopoverRequested?.Invoke();
            }
        };
    }

    public void UpdateState(bool isCleaning, bool isCelebrating, string countdownLabel)
    {
        _startCleaningItem.Visible = !isCleaning;
        _stopCleaningItem.Visible = isCleaning;

        string text = isCleaning
            ? $"Still — Cleaning ({countdownLabel})"
            : (isCelebrating ? "Still — All Clean ✓" : "Still — Ready");

        // NotifyIcon.Text max length is 63 chars on Win32
        _notifyIcon.Text = text.Length > 63 ? text[..63] : text;
    }

    private static Icon? LoadEmbeddedIcon(string resourceName)
    {
        try
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            using Stream? stream = asm.GetManifestResourceStream(resourceName);
            return stream is not null ? new Icon(stream) : null;
        }
        catch
        {
            return null;
        }
    }

    public void Dispose()
    {
        _notifyIcon.Visible = false;
        _notifyIcon.Dispose();
    }
}
