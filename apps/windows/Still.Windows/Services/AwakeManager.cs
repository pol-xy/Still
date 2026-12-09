namespace Still.Windows.Services;

public sealed class AwakeManager
{
    public bool IsKeepingAwake { get; private set; }

    public void BeginKeepingAwake()
    {
        if (IsKeepingAwake)
        {
            return;
        }

        Win32Native.SetThreadExecutionState(
            Win32Native.ES_CONTINUOUS |
            Win32Native.ES_DISPLAY_REQUIRED |
            Win32Native.ES_SYSTEM_REQUIRED);
        IsKeepingAwake = true;
    }

    public void EndKeepingAwake()
    {
        if (!IsKeepingAwake)
        {
            return;
        }

        Win32Native.SetThreadExecutionState(Win32Native.ES_CONTINUOUS);
        IsKeepingAwake = false;
    }
}
