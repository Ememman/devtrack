import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

export interface ForegroundWindowInfo {
  appName: string;
  executableName: string;
  windowTitle: string;
  workspaceName?: string;
  spotifyRunningInBackground: boolean;
}

const WIN32_FOREGROUND_SCRIPT = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class DevTrackWin32 {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
}
"@
$hwnd = [DevTrackWin32]::GetForegroundWindow()
$sb = New-Object System.Text.StringBuilder 512
[void][DevTrackWin32]::GetWindowText($hwnd, $sb, $sb.Capacity)
$pidOut = 0
[void][DevTrackWin32]::GetWindowThreadProcessId($hwnd, [ref]$pidOut)
$proc = Get-Process -Id $pidOut -ErrorAction SilentlyContinue
$spotifyBg = (Get-Process -Name "Spotify" -ErrorAction SilentlyContinue) -ne $null
[PSCustomObject]@{
  processName = if ($proc) { $proc.ProcessName } else { "unknown" }
  executableName = if ($proc) { "$($proc.ProcessName).exe" } else { "unknown.exe" }
  windowTitle = $sb.ToString()
  spotifyRunning = [bool]$spotifyBg
} | ConvertTo-Json -Compress
`;

const APP_DISPLAY_NAMES: Record<string, string> = {
  'code.exe': 'Visual Studio Code',
  'spotify.exe': 'Spotify',
  'discord.exe': 'Discord',
  'chrome.exe': 'Google Chrome',
  'msedge.exe': 'Microsoft Edge',
  'firefox.exe': 'Firefox',
  'windowsterminal.exe': 'Windows Terminal',
  'devenv.exe': 'Visual Studio',
  'webstorm64.exe': 'WebStorm',
  'postman.exe': 'Postman',
  'figma.exe': 'Figma',
  'notion.exe': 'Notion',
  'githubdesktop.exe': 'GitHub Desktop',
};

export async function detectWindowsForegroundApp(): Promise<ForegroundWindowInfo | null> {
  if (process.platform !== 'win32') {
    return null;
  }

  try {
    const { stdout } = await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', WIN32_FOREGROUND_SCRIPT],
      { timeout: 3000, windowsHide: true },
    );

    const parsed = JSON.parse(stdout.trim()) as {
      processName: string;
      executableName: string;
      windowTitle: string;
      spotifyRunning: boolean;
    };

    const exeLower = parsed.executableName.toLowerCase();
    const appName = APP_DISPLAY_NAMES[exeLower] ?? parsed.processName;

    // Extract VS Code workspace name from standard title format "<file> - <workspace> - Visual Studio Code"
    let workspaceName: string | undefined;
    if (exeLower === 'code.exe' && parsed.windowTitle) {
      const parts = parsed.windowTitle.split(' - ');
      if (parts.length >= 3) {
        workspaceName = parts[parts.length - 2]?.trim();
      }
    }

    return {
      appName,
      executableName: exeLower,
      windowTitle: parsed.windowTitle,
      workspaceName,
      spotifyRunningInBackground: parsed.spotifyRunning && exeLower !== 'spotify.exe',
    };
  } catch {
    return null;
  }
}
