/**
 * Subtitle Renderer - Renders dual subtitle overlays on video
 */
class SubtitleRenderer {
  constructor(videoElement, playerContainer) {
    this.video = videoElement;
    this.playerContainer = playerContainer;
    this.container = null;
    this.topElement = null;
    this.bottomElement = null;
    this.topSync = null;
    this.bottomSync = null;
    this.updateInterval = null;
    this.isEnabled = true;
    this.lastUpdateTime = 0;

    this.initialize();
  }

  /**
   * Initialize renderer
   */
  initialize() {
    // Create overlay container
    this.createOverlayContainer();

    // Setup time update listener
    this.setupTimeUpdateListener();

    // Handle fullscreen changes
    this.handleFullscreenChanges();

    // Handle theater mode changes
    this.handleTheaterModeChanges();

    console.log('[DualSubs] Subtitle renderer initialized');
  }

  /**
   * Create overlay container and subtitle elements
   */
  createOverlayContainer() {
    // Remove existing container if any
    const existing = this.playerContainer.querySelector('.dual-subtitle-overlay');

    if (existing) {
      existing.remove();
    }

    // Create main container
    this.container = document.createElement('div');
    this.container.className = 'dual-subtitle-overlay';

    // Create top subtitle element
    this.topElement = document.createElement('div');
    this.topElement.className = 'dual-sub-top';
    this.topElement.style.opacity = '0';

    // Create bottom subtitle element
    this.bottomElement = document.createElement('div');
    this.bottomElement.className = 'dual-sub-bottom';
    this.bottomElement.style.opacity = '0';

    // Append to container
    this.container.appendChild(this.topElement);
    this.container.appendChild(this.bottomElement);

    // Inject into player
    this.playerContainer.appendChild(this.container);
  }

  /**
   * Setup time update listener for subtitle synchronization
   */
  setupTimeUpdateListener() {
    let lastTime = -1;

    // Use requestAnimationFrame for smoother updates
    const update = () => {
      if (!this.video || this.video.paused) {
        this.updateInterval = requestAnimationFrame(update);
        return;
      }

      const currentTime = this.video.currentTime * 1000; // Convert to milliseconds

      // Throttle updates to every ~100ms
      if (Math.abs(currentTime - lastTime) > 100 || currentTime < lastTime) {
        lastTime = currentTime;
        this.updateSubtitles(currentTime);
      }

      this.updateInterval = requestAnimationFrame(update);
    };

    this.updateInterval = requestAnimationFrame(update);

    // Also update on timeupdate event (backup)
    this.video.addEventListener('timeupdate', () => {
      const currentTime = this.video.currentTime * 1000;
      this.updateSubtitles(currentTime);
    });
  }

  /**
   * Update subtitle display at current time
   * @param {number} timeMs - Current time in milliseconds
   */
  updateSubtitles(timeMs) {
    if (!this.isEnabled) {
      return;
    }

    // Update top subtitle
    if (this.topSync && this.topSync.hasSubtitles()) {
      const topSub = this.topSync.getSubtitleAt(timeMs);
      this.updateSubtitleElement(this.topElement, topSub);
    }

    // Update bottom subtitle
    if (this.bottomSync && this.bottomSync.hasSubtitles()) {
      const bottomSub = this.bottomSync.getSubtitleAt(timeMs);
      this.updateSubtitleElement(this.bottomElement, bottomSub);
    }

    this.lastUpdateTime = timeMs;
  }

  /**
   * Update individual subtitle element
   * @param {HTMLElement} element - Subtitle element
   * @param {Object|null} subtitle - Subtitle object or null
   */
  updateSubtitleElement(element, subtitle) {
    if (subtitle && subtitle.text) {
      // Show subtitle with fade in
      if (element.textContent !== subtitle.text) {
        element.textContent = subtitle.text;
        element.style.opacity = '1';
      }
    } else {
      // Hide subtitle with fade out
      if (element.style.opacity !== '0') {
        element.style.opacity = '0';
        // Clear text after fade out
        setTimeout(() => {
          if (element.style.opacity === '0') {
            element.textContent = '';
          }
        }, 200);
      }
    }
  }

  /**
   * Set top subtitle track
   * @param {Array<Object>} subtitles - Array of subtitle objects
   */
  setTopTrack(subtitles) {
    if (!subtitles || subtitles.length === 0) {
      this.topSync = null;
      this.topElement.textContent = '';
      this.topElement.style.opacity = '0';
      console.log('[DualSubs] Top track cleared');
      return;
    }

    this.topSync = new TimeSync(subtitles);
    console.log('[DualSubs] Top track set with', subtitles.length, 'subtitles');
  }

  /**
   * Set bottom subtitle track
   * @param {Array<Object>} subtitles - Array of subtitle objects
   */
  setBottomTrack(subtitles) {
    if (!subtitles || subtitles.length === 0) {
      this.bottomSync = null;
      this.bottomElement.textContent = '';
      this.bottomElement.style.opacity = '0';
      console.log('[DualSubs] Bottom track cleared');
      return;
    }

    this.bottomSync = new TimeSync(subtitles);
    console.log('[DualSubs] Bottom track set with', subtitles.length, 'subtitles');
  }

  /**
   * Handle video seeking
   * @param {number} timeMs - Time seeked to in milliseconds
   */
  handleSeek(timeMs) {
    if (this.topSync) {
      this.topSync.handleSeek(timeMs);
    }

    if (this.bottomSync) {
      this.bottomSync.handleSeek(timeMs);
    }

    // Update immediately
    this.updateSubtitles(timeMs);
  }

  /**
   * Handle fullscreen changes
   */
  handleFullscreenChanges() {
    document.addEventListener('fullscreenchange', () => {
      this.adjustSubtitleSizes();
    });

    // Also check for YouTube's fullscreen class
    const observer = new MutationObserver(() => {
      this.adjustSubtitleSizes();
    });

    observer.observe(this.playerContainer, {
      attributes: true,
      attributeFilter: ['class']
    });
  }

  /**
   * Handle theater mode changes
   */
  handleTheaterModeChanges() {
    const observer = new MutationObserver(() => {
      this.adjustSubtitleSizes();
    });

    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['class']
    });
  }

  /**
   * Adjust subtitle sizes based on player mode
   */
  adjustSubtitleSizes() {
    const isFullscreen = document.fullscreenElement === this.playerContainer ||
      this.playerContainer.classList.contains('ytp-fullscreen');

    const isTheater = document.body.classList.contains('theater-mode') ||
      this.playerContainer.classList.contains('ytp-big-mode');

    // Adjust font size based on mode
    let fontSize = '1.5em';

    if (isFullscreen) {
      fontSize = '2.5em';
    } else if (isTheater) {
      fontSize = '2em';
    }

    this.topElement.style.fontSize = fontSize;
    this.bottomElement.style.fontSize = fontSize;
  }

  /**
   * Enable subtitle display
   */
  enable() {
    this.isEnabled = true;
    this.container.style.display = 'block';
    console.log('[DualSubs] Renderer enabled');
  }

  /**
   * Disable subtitle display
   */
  disable() {
    this.isEnabled = false;
    this.container.style.display = 'none';
    console.log('[DualSubs] Renderer disabled');
  }

  /**
   * Toggle subtitle display
   */
  toggle() {
    if (this.isEnabled) {
      this.disable();
    } else {
      this.enable();
    }
  }

  /**
   * Clean up renderer
   */
  destroy() {
    if (this.updateInterval) {
      cancelAnimationFrame(this.updateInterval);
    }

    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }

    console.log('[DualSubs] Renderer destroyed');
  }
}
