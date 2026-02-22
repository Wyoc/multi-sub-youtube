/**
 * YouTube Observer - Detects video loads and SPA navigation
 * Handles YouTube's single-page application architecture
 */
class YouTubeObserver {
  constructor() {
    this.currentVideoId = null;
    this.listeners = {};
    this.observer = null;
    this.urlCheckInterval = null;
  }

  /**
   * Start observing YouTube page for video changes
   */
  start() {
    // Wait for page to be ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.initialize());
    } else {
      this.initialize();
    }
  }

  /**
   * Initialize observers
   */
  initialize() {
    console.log('[DualSubs] YouTube observer starting...');

    // Check for initial video
    this.checkForVideo();

    // Watch for URL changes (SPA navigation)
    this.watchURLChanges();

    // Watch for DOM changes (video player injection)
    this.watchDOMChanges();

    // Watch for player state changes
    this.watchPlayerState();
  }

  /**
   * Check if there's a video on the current page
   */
  checkForVideo() {
    const videoId = this.extractVideoId();

    if (videoId && videoId !== this.currentVideoId) {
      this.currentVideoId = videoId;
      console.log('[DualSubs] Video detected:', videoId);

      // Wait for player to be ready
      this.waitForPlayer(videoId);
    }
  }

  /**
   * Extract video ID from URL
   * @returns {string|null} Video ID or null
   */
  extractVideoId() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('v');
  }

  /**
   * Wait for video player to be ready
   * @param {string} videoId - YouTube video ID
   */
  waitForPlayer(videoId) {
    const maxAttempts = 50;
    let attempts = 0;

    const checkPlayer = () => {
      attempts++;

      const videoElement = document.querySelector('video');
      const playerContainer = document.querySelector('#movie_player');

      if (videoElement && playerContainer) {
        console.log('[DualSubs] Player ready for video:', videoId);
        this.emit('video-ready', {
          videoId,
          videoElement,
          playerContainer
        });
        return;
      }

      if (attempts < maxAttempts) {
        setTimeout(checkPlayer, 100);
      } else {
        console.error('[DualSubs] Timeout waiting for player');
      }
    };

    checkPlayer();
  }

  /**
   * Watch for URL changes (SPA navigation)
   */
  watchURLChanges() {
    let lastUrl = window.location.href;

    // Check URL every 500ms
    this.urlCheckInterval = setInterval(() => {
      const currentUrl = window.location.href;

      if (currentUrl !== lastUrl) {
        lastUrl = currentUrl;
        console.log('[DualSubs] URL changed:', currentUrl);

        // Check for new video
        const newVideoId = this.extractVideoId();

        if (newVideoId && newVideoId !== this.currentVideoId) {
          this.emit('video-changed', { oldVideoId: this.currentVideoId, newVideoId });
          this.currentVideoId = newVideoId;
          this.waitForPlayer(newVideoId);
        }
      }
    }, 500);

    // Also listen to pushState/replaceState
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = (...args) => {
      originalPushState.apply(history, args);
      setTimeout(() => this.checkForVideo(), 100);
    };

    history.replaceState = (...args) => {
      originalReplaceState.apply(history, args);
      setTimeout(() => this.checkForVideo(), 100);
    };

    // Listen to popstate (back/forward navigation)
    window.addEventListener('popstate', () => {
      setTimeout(() => this.checkForVideo(), 100);
    });
  }

  /**
   * Watch for DOM changes (player injection/changes)
   */
  watchDOMChanges() {
    this.observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        // Check if movie_player was added
        if (mutation.addedNodes.length > 0) {
          for (const node of mutation.addedNodes) {
            if (node.id === 'movie_player' || (node.querySelector && node.querySelector('#movie_player'))) {
              console.log('[DualSubs] Player container added to DOM');
              setTimeout(() => this.checkForVideo(), 100);
              return;
            }
          }
        }
      }
    });

    // Observe the entire body for changes
    this.observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /**
   * Watch for player state changes
   */
  watchPlayerState() {
    // Re-check when video element changes
    setInterval(() => {
      const videoElement = document.querySelector('video');

      if (videoElement && !videoElement._dualSubsAttached) {
        videoElement._dualSubsAttached = true;

        // Emit player-ready when video element is found
        this.emit('player-ready', { videoElement });

        // Listen to video events
        videoElement.addEventListener('seeked', () => {
          this.emit('video-seeked', { currentTime: videoElement.currentTime * 1000 });
        });

        videoElement.addEventListener('seeking', () => {
          this.emit('video-seeking', { currentTime: videoElement.currentTime * 1000 });
        });

        videoElement.addEventListener('play', () => {
          this.emit('video-play');
        });

        videoElement.addEventListener('pause', () => {
          this.emit('video-pause');
        });

        videoElement.addEventListener('ended', () => {
          this.emit('video-ended');
        });
      }
    }, 1000);
  }

  /**
   * Register event listener
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   */
  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  /**
   * Emit event to all listeners
   * @param {string} event - Event name
   * @param {*} data - Event data
   */
  emit(event, data) {
    if (this.listeners[event]) {
      for (const callback of this.listeners[event]) {
        try {
          callback(data);
        } catch (error) {
          console.error(`[DualSubs] Error in ${event} listener:`, error);
        }
      }
    }
  }

  /**
   * Stop observing
   */
  stop() {
    if (this.observer) {
      this.observer.disconnect();
    }

    if (this.urlCheckInterval) {
      clearInterval(this.urlCheckInterval);
    }
  }
}
