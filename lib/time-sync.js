/**
 * Time synchronization engine for subtitle lookup
 * Uses binary search for O(log n) performance
 */
class TimeSync {
  /**
   * Create a TimeSync instance
   * @param {Array<Object>} subtitles - Array of subtitle objects [{startMs, endMs, text}]
   */
  constructor(subtitles = []) {
    // Sort subtitles by start time
    this.subtitles = subtitles.sort((a, b) => a.startMs - b.startMs);
    this.currentIndex = 0;
    this.lastQueryTime = 0;
  }

  /**
   * Get subtitle at specific time using optimized search
   * @param {number} timeMs - Time in milliseconds
   * @returns {Object|null} Subtitle object or null
   */
  getSubtitleAt(timeMs) {
    if (!this.subtitles || this.subtitles.length === 0) {
      return null;
    }

    // Optimization: Check current subtitle first
    // Often the video time increments sequentially
    if (this.currentIndex < this.subtitles.length) {
      const current = this.subtitles[this.currentIndex];
      if (timeMs >= current.startMs && timeMs < current.endMs) {
        this.lastQueryTime = timeMs;
        return current;
      }
    }

    // Check next subtitle (sequential playback optimization)
    if (this.currentIndex + 1 < this.subtitles.length) {
      const next = this.subtitles[this.currentIndex + 1];
      if (timeMs >= next.startMs && timeMs < next.endMs) {
        this.currentIndex++;
        this.lastQueryTime = timeMs;
        return next;
      }
    }

    // If seeking occurred or sequential check failed, use binary search
    const index = this.binarySearch(timeMs);

    if (index !== -1) {
      this.currentIndex = index;
      this.lastQueryTime = timeMs;
      return this.subtitles[index];
    }

    return null;
  }

  /**
   * Binary search for subtitle at given time
   * @param {number} timeMs - Time in milliseconds
   * @returns {number} Index of subtitle, or -1 if not found
   */
  binarySearch(timeMs) {
    let left = 0;
    let right = this.subtitles.length - 1;

    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const subtitle = this.subtitles[mid];

      if (timeMs >= subtitle.startMs && timeMs < subtitle.endMs) {
        // Found the subtitle
        return mid;
      } else if (timeMs < subtitle.startMs) {
        // Search left half
        right = mid - 1;
      } else {
        // Search right half (timeMs >= subtitle.endMs)
        left = mid + 1;
      }
    }

    return -1;
  }

  /**
   * Get upcoming subtitles for lookahead/preloading
   * @param {number} timeMs - Current time in milliseconds
   * @param {number} lookaheadMs - How far ahead to look (default 5000ms)
   * @returns {Array<Object>} Array of upcoming subtitles
   */
  getUpcomingSubtitles(timeMs, lookaheadMs = 5000) {
    const upcoming = [];
    const endTime = timeMs + lookaheadMs;

    // Start from current index
    let index = this.currentIndex;

    while (index < this.subtitles.length) {
      const subtitle = this.subtitles[index];

      // Stop if subtitle starts beyond lookahead window
      if (subtitle.startMs > endTime) {
        break;
      }

      // Include if subtitle overlaps with lookahead window
      if (subtitle.endMs > timeMs) {
        upcoming.push(subtitle);
      }

      index++;
    }

    return upcoming;
  }

  /**
   * Reset to beginning (useful when video seeks to start)
   */
  reset() {
    this.currentIndex = 0;
    this.lastQueryTime = 0;
  }

  /**
   * Handle seek event - reset index to optimal position
   * @param {number} timeMs - Time seeked to
   */
  handleSeek(timeMs) {
    // Use binary search to find closest subtitle
    const index = this.binarySearch(timeMs);

    if (index !== -1) {
      this.currentIndex = index;
    } else {
      // If no subtitle at exact time, find the next one
      this.currentIndex = this.findNextSubtitleIndex(timeMs);
    }

    this.lastQueryTime = timeMs;
  }

  /**
   * Find index of next subtitle after given time
   * @param {number} timeMs - Time in milliseconds
   * @returns {number} Index of next subtitle
   */
  findNextSubtitleIndex(timeMs) {
    for (let i = 0; i < this.subtitles.length; i++) {
      if (this.subtitles[i].startMs > timeMs) {
        return i;
      }
    }
    return this.subtitles.length - 1;
  }

  /**
   * Update subtitles (when user changes language)
   * @param {Array<Object>} newSubtitles - New subtitle array
   */
  updateSubtitles(newSubtitles) {
    this.subtitles = newSubtitles.sort((a, b) => a.startMs - b.startMs);
    this.reset();
  }

  /**
   * Get total number of subtitles
   * @returns {number} Subtitle count
   */
  getCount() {
    return this.subtitles.length;
  }

  /**
   * Check if subtitles are loaded
   * @returns {boolean} True if subtitles exist
   */
  hasSubtitles() {
    return this.subtitles.length > 0;
  }

  /**
   * Get all subtitles
   * @returns {Array<Object>} All subtitles
   */
  getAllSubtitles() {
    return this.subtitles;
  }
}
