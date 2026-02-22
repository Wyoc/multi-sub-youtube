/**
 * Main Content Script - Orchestrates dual subtitle functionality
 */
(async function() {
  console.log('[DualSubs] Extension loaded');

  let currentVideoId = null;
  let captionManager = null;
  let subtitleRenderer = null;
  let uiController = null;
  let observer = null;

  /**
   * Initialize dual subtitles for a video
   * @param {Object} data - Video data {videoId, videoElement, playerContainer}
   */
  async function initializeDualSubtitles(data) {
    const { videoId, videoElement, playerContainer } = data;

    console.log('[DualSubs] Initializing for video:', videoId);

    // Clean up previous instance if exists
    cleanup();

    currentVideoId = videoId;

    try {
      // 1. Create caption manager
      captionManager = new CaptionManager(videoId);

      // 2. Get available caption tracks
      const availableTracks = await captionManager.getAvailableTracks();

      if (!availableTracks || availableTracks.length === 0) {
        console.log('[DualSubs] No captions available for this video');
        showNoCaptionsMessage(playerContainer);
        return;
      }

      console.log('[DualSubs] Found', availableTracks.length, 'caption tracks');

      // 3. Load user preferences
      const prefs = await Storage.getLanguagePreferences();

      // Determine which languages to load
      let topLang = prefs.topLang;
      let bottomLang = prefs.bottomLang;

      // If no preferences, use smart defaults
      if (!topLang) {
        topLang = captionManager.getDefaultLanguage();
      }

      if (!bottomLang) {
        // Try to find a second language
        const secondTrack = availableTracks.find(t => t.languageCode !== topLang);
        bottomLang = secondTrack ? secondTrack.languageCode : topLang;
      }

      // Validate that languages exist in available tracks
      if (!captionManager.getTrackInfo(topLang)) {
        topLang = captionManager.getDefaultLanguage();
      }

      if (!captionManager.getTrackInfo(bottomLang)) {
        bottomLang = topLang;
      }

      // 4. Fetch both caption tracks in parallel
      console.log('[DualSubs] Fetching captions:', topLang, bottomLang);

      const [topCaptions, bottomCaptions] = await Promise.all([
        captionManager.fetchAndParse(topLang),
        captionManager.fetchAndParse(bottomLang)
      ]);

      // 5. Initialize subtitle renderer
      subtitleRenderer = new SubtitleRenderer(videoElement, playerContainer);

      if (topCaptions && topCaptions.length > 0) {
        subtitleRenderer.setTopTrack(topCaptions);
      }

      if (bottomCaptions && bottomCaptions.length > 0) {
        subtitleRenderer.setBottomTrack(bottomCaptions);
      }

      // 6. Initialize UI controller
      uiController = new UIController(availableTracks, playerContainer);

      // Handle language changes from UI
      uiController.on('language-change', async ({ position, languageCode }) => {
        console.log('[DualSubs] Language changed:', position, languageCode);

        if (!languageCode) {
          // Clear subtitle track
          if (position === 'top') {
            subtitleRenderer.setTopTrack([]);
          } else {
            subtitleRenderer.setBottomTrack([]);
          }
          return;
        }

        // Fetch new captions
        const newCaptions = await captionManager.fetchAndParse(languageCode);

        if (newCaptions && newCaptions.length > 0) {
          if (position === 'top') {
            subtitleRenderer.setTopTrack(newCaptions);
          } else {
            subtitleRenderer.setBottomTrack(newCaptions);
          }
        }
      });

      // Handle enable/disable toggle
      uiController.on('enabled-change', ({ enabled }) => {
        console.log('[DualSubs] Enabled changed:', enabled);

        if (enabled) {
          subtitleRenderer.enable();
        } else {
          subtitleRenderer.disable();
        }
      });

      // 7. Apply enabled state from preferences
      if (prefs.enabled === false) {
        subtitleRenderer.disable();
      }

      console.log('[DualSubs] Initialization complete');

    } catch (error) {
      console.error('[DualSubs] Initialization error:', error);
    }
  }

  /**
   * Handle video change
   * @param {Object} data - Change data {oldVideoId, newVideoId}
   */
  function handleVideoChange(data) {
    console.log('[DualSubs] Video changed from', data.oldVideoId, 'to', data.newVideoId);

    // The observer will emit video-ready event for the new video
    // which will trigger initializeDualSubtitles
  }

  /**
   * Handle video seeking
   * @param {Object} data - Seek data {currentTime}
   */
  function handleVideoSeeked(data) {
    if (subtitleRenderer) {
      subtitleRenderer.handleSeek(data.currentTime);
    }
  }

  /**
   * Show "No Captions Available" message
   * @param {HTMLElement} playerContainer - Player container element
   */
  function showNoCaptionsMessage(playerContainer) {
    // Remove existing message
    const existing = playerContainer.querySelector('.dual-subs-no-captions');

    if (existing) {
      existing.remove();
    }

    // Create message
    const message = document.createElement('div');
    message.className = 'dual-subs-no-captions';
    message.textContent = 'No captions available for this video';

    playerContainer.appendChild(message);

    // Auto-remove after 3 seconds
    setTimeout(() => {
      if (message.parentNode) {
        message.parentNode.removeChild(message);
      }
    }, 3000);
  }

  /**
   * Clean up current instance
   */
  function cleanup() {
    if (subtitleRenderer) {
      subtitleRenderer.destroy();
      subtitleRenderer = null;
    }

    if (uiController) {
      uiController.destroy();
      uiController = null;
    }

    captionManager = null;
  }

  /**
   * Start the extension
   */
  function start() {
    // Create YouTube observer
    observer = new YouTubeObserver();

    // Listen for video ready event
    observer.on('video-ready', initializeDualSubtitles);

    // Listen for video change event
    observer.on('video-changed', handleVideoChange);

    // Listen for video seek event
    observer.on('video-seeked', handleVideoSeeked);

    // Start observing
    observer.start();

    console.log('[DualSubs] Observer started');
  }

  // Start the extension
  start();

})();
