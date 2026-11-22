import {Config} from '@remotion/cli/config';
import {existsSync} from 'node:fs';

// Cross-platform Chromium auto-detection (Linux cloud / macOS / Windows).
// Override explicitly via FACTORY_BROWSER env var if needed.
function detectBrowser(): string | undefined {
  if (process.env.FACTORY_BROWSER && existsSync(process.env.FACTORY_BROWSER)) {
    return process.env.FACTORY_BROWSER;
  }
  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        ]
      : process.platform === 'darwin'
        ? [
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            '/Applications/Chromium.app/Contents/MacOS/Chromium',
          ]
        : [
            '/usr/bin/chromium',
            '/usr/bin/chromium-browser',
            '/usr/bin/google-chrome',
            '/usr/bin/google-chrome-stable',
          ];

  return candidates.find((p) => existsSync(p));
}

const browser = detectBrowser();
if (browser) {
  Config.setBrowserExecutable(browser);
}

// Default to 2 workers to prevent headless Chromium tab deadlocks on long renders; override via RENDER_CONCURRENCY.
Config.setConcurrency(Number(process.env.RENDER_CONCURRENCY) || 2);
