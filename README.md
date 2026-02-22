# YouTube Dual Subtitles

A Firefox extension that displays two subtitle languages simultaneously on YouTube videos - one at the top and one at the bottom of the video player.

## Features

- **Dual Language Display**: Show two different subtitle languages at the same time
- **Customizable Selection**: Choose which languages to display via intuitive UI controls
- **Auto-Generated Support**: Works with both manual and auto-generated captions
- **Seamless Integration**: Controls integrated into YouTube's native player interface
- **Smart Caching**: Captions are cached for better performance
- **Fullscreen Support**: Subtitles automatically adjust for fullscreen and theater mode

## Installation

### Firefox

1. Open Firefox and navigate to `about:debugging`
2. Click "This Firefox" in the left sidebar
3. Click "Load Temporary Add-on"
4. Navigate to the `multi-sub-plugin` directory
5. Select the `manifest.json` file

The extension will now be loaded and active on all YouTube pages.

### For Permanent Installation

To make the extension permanent (not just temporary):

1. Package the extension as a ZIP file:
   ```bash
   cd multi-sub-plugin
   zip -r ../dual-subtitles.zip *
   ```

2. Sign the extension:
   - Go to [Firefox Add-ons Developer Hub](https://addons.mozilla.org/developers/)
   - Sign in with your Firefox account
   - Submit the ZIP file for signing
   - Download the signed XPI file

3. Install the signed extension:
   - Open `about:addons` in Firefox
   - Click the gear icon → "Install Add-on From File"
   - Select the signed XPI file

## Usage

1. **Open a YouTube video** with available captions

2. **Click the dual subtitles button** in the player controls (looks like two CC icons stacked)

3. **Select languages**:
   - Choose a language for the top subtitle
   - Choose a language for the bottom subtitle
   - Toggle the extension on/off as needed

4. **Watch the video** with both languages displayed simultaneously

## How It Works

### Architecture

The extension consists of several components:

- **YouTube Observer** (`content/youtube-observer.js`): Detects video loads and SPA navigation
- **Caption Manager** (`content/caption-manager.js`): Fetches caption data from YouTube's API
- **Caption Parser** (`lib/caption-parser.js`): Parses JSON3, WebVTT, and SRV3 caption formats
- **Time Sync** (`lib/time-sync.js`): Efficiently synchronizes subtitles using binary search
- **Subtitle Renderer** (`content/subtitle-renderer.js`): Renders dual subtitle overlays
- **UI Controller** (`content/ui-controller.js`): Manages the language selector interface
- **Storage** (`lib/storage.js`): Handles user preferences and caption caching

### Caption Sources

The extension extracts caption data from:
1. YouTube's `ytInitialPlayerResponse` object
2. YouTube's player API
3. Direct caption track URLs with JSON3 format

### Performance

- **Binary search** for O(log n) subtitle lookup
- **Caption caching** with 24-hour TTL
- **RequestAnimationFrame** for smooth subtitle updates
- **Throttled updates** to ~100ms intervals

## File Structure

```
multi-sub-plugin/
├── manifest.json                      # Extension manifest (MV3)
├── icons/                             # Extension icons
│   ├── icon-16.png
│   ├── icon-48.png
│   └── icon-128.png
├── background/
│   └── service-worker.js             # Background service worker
├── content/
│   ├── content-script.js             # Main orchestrator
│   ├── youtube-observer.js           # Video detection
│   ├── caption-manager.js            # Caption fetching
│   ├── subtitle-renderer.js          # Subtitle rendering
│   ├── ui-controller.js              # UI controls
│   └── styles.css                    # Subtitle styles
└── lib/
    ├── caption-parser.js             # Format parsers
    ├── time-sync.js                  # Synchronization
    └── storage.js                    # Storage wrapper
```

## Troubleshooting

### No Captions Available
- Some videos don't have captions enabled
- Try a different video with known captions

### Subtitles Not Appearing
- Check if the extension is enabled in the settings modal
- Verify that captions are selected (not "None")
- Try refreshing the page

### Subtitle Timing Issues
- Captions should sync automatically
- If you experience issues, try seeking in the video to reset synchronization

### Controls Not Visible
- The dual subtitles button appears in the player controls (top right area)
- Try entering fullscreen mode and exiting to trigger a UI refresh

## Development

### Prerequisites
- Firefox 109+ (for Manifest V3 support)
- Node.js and npm (optional, for development tools)

### Testing
1. Load the extension as a temporary add-on
2. Open a YouTube video with multiple caption languages
3. Test language switching, fullscreen mode, and seeking

### Debugging
- Open Firefox Developer Tools (F12)
- Check the Console tab for `[DualSubs]` log messages
- Inspect the subtitle overlay elements in the Inspector

## Browser Compatibility

- **Firefox**: 109+ (Manifest V3)
- **Chrome/Edge**: Can be ported by updating manifest.json to use `chrome` API namespace

## Privacy

This extension:
- Does NOT collect any user data
- Does NOT send data to external servers
- Only stores user language preferences locally
- Only accesses YouTube pages (no other websites)

## License

MIT License - Feel free to modify and distribute

## Contributing

Contributions are welcome! Areas for improvement:
- Cross-browser compatibility (Chrome, Edge)
- Additional subtitle styling options
- Keyboard shortcuts
- Timing offset controls
- Export merged subtitles feature

## Credits

Created using:
- Firefox WebExtension APIs
- YouTube's caption API
- Manifest V3 architecture
