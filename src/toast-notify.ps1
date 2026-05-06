$ErrorActionPreference = 'SilentlyContinue'

$raw = ''
$piped = @($input)
if ($piped) {
    $raw = $piped -join "`n"
} else {
    try {
        if ([Console]::IsInputRedirected) {
            $stream = [Console]::OpenStandardInput()
            $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::UTF8)
            $raw = $reader.ReadToEnd()
            $reader.Close()
        } else { exit 0 }
    } catch { exit 0 }
}

if (-not $raw) { exit 0 }

try {
    $data = $raw | ConvertFrom-Json
} catch { exit 0 }

$event = $data.hook_event_name
$title = ''
$body = ''

switch ($event) {
    'Stop' {
        $title = 'Claude Code - Session Complete'
        $msg = if ($data.last_assistant_message) { $data.last_assistant_message } else { 'Task finished.' }
        if ($msg.Length -gt 300) { $msg = $msg.Substring(0, 300) + '...' }
        $body = $msg
    }
    'StopFailure' {
        $err = if ($data.error) { $data.error } else { 'unknown' }
        $title = "Claude Code - Error: $err"
        $detail = if ($data.error_details) { $data.error_details }
                   elseif ($data.last_assistant_message) { $data.last_assistant_message }
                   else { 'Check the terminal for details.' }
        if ($detail.Length -gt 300) { $detail = $detail.Substring(0, 300) + '...' }
        $body = $detail
    }
    'Notification' {
        $ntype = if ($data.notification_type) { $data.notification_type } else { 'info' }
        $title = if ($data.title) { "Claude Code - $($data.title)" } else { "Claude Code - $ntype" }
        $msg = if ($data.message) { $data.message } else { '' }
        if ($msg.Length -gt 300) { $msg = $msg.Substring(0, 300) + '...' }
        $body = $msg
    }
    default { exit 0 }
}

if (-not $title) { exit 0 }

[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
[Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom, ContentType = WindowsRuntime] | Out-Null

$appId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'

$escTitle = [System.Security.SecurityElement]::Escape($title)
$escBody = [System.Security.SecurityElement]::Escape($body)

$xml = @"
<toast>
  <visual>
    <binding template="ToastGeneric">
      <text>$escTitle</text>
      <text>$escBody</text>
    </binding>
  </visual>
  <audio silent="false"/>
</toast>
"@

$toastXml = New-Object Windows.Data.Xml.Dom.XmlDocument
$toastXml.LoadXml($xml)

$toast = [Windows.UI.Notifications.ToastNotification]::new($toastXml)
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($appId).Show($toast)
