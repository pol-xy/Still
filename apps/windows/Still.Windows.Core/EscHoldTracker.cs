namespace Still.Windows.Core;

/// <summary>
/// Key-repeat-independent 3-second Esc hold state machine.
/// Tracks physical key-down state internally because Win32 KBDLLHOOKSTRUCT does not expose a repeat bit.
/// </summary>
public sealed class EscHoldTracker
{
    private readonly Func<double> _nowSeconds;
    private double? _holdStartTime;

    public double HoldDurationSeconds { get; }
    public bool IsHolding { get; private set; }
    public double Progress { get; private set; }

    public event Action<double, bool>? ProgressChanged;
    public event Action? UnlockTriggered;

    public EscHoldTracker(double holdDurationSeconds = 3.0, Func<double>? nowSeconds = null)
    {
        HoldDurationSeconds = Math.Max(0.1, holdDurationSeconds);
        _nowSeconds = nowSeconds ?? (() => Environment.TickCount64 / 1000.0);
    }

    /// <summary>
    /// Processes a physical or repeated Esc key-down. Returns true if this event was an autorepeat while already holding.
    /// </summary>
    public bool HandleEscapeKeyDown()
    {
        if (IsHolding)
        {
            return true; // Autorepeat — ignore without resetting hold start timestamp.
        }

        IsHolding = true;
        _holdStartTime = _nowSeconds();
        Progress = 0.0;
        ProgressChanged?.Invoke(0.0, true);
        return false;
    }

    public void HandleEscapeKeyUp()
    {
        if (!IsHolding)
        {
            return;
        }

        Reset(notify: true);
    }

    public void EvaluateProgress()
    {
        if (!IsHolding || _holdStartTime is null)
        {
            return;
        }

        double elapsed = Math.Max(0.0, _nowSeconds() - _holdStartTime.Value);
        double clamped = Math.Min(1.0, elapsed / HoldDurationSeconds);
        Progress = clamped;

        if (elapsed >= HoldDurationSeconds)
        {
            Reset(notify: true);
            UnlockTriggered?.Invoke();
        }
        else
        {
            ProgressChanged?.Invoke(clamped, true);
        }
    }

    public void Reset(bool notify = true)
    {
        bool wasHolding = IsHolding;
        IsHolding = false;
        _holdStartTime = null;
        Progress = 0.0;

        if (notify && wasHolding)
        {
            ProgressChanged?.Invoke(0.0, false);
        }
    }
}
