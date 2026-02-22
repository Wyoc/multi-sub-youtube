/**
 * Storage wrapper for browser.storage API
 * Provides abstraction for storing user preferences and caption cache
 */
class Storage {
  /**
   * Get value from storage
   * @param {string} key - Storage key
   * @param {*} defaultValue - Default value if key doesn't exist
   * @returns {Promise<*>} Stored value or default
   */
  static async get(key, defaultValue = null) {
    try {
      const result = await browser.storage.sync.get(key);
      return result[key] !== undefined ? result[key] : defaultValue;
    } catch (error) {
      console.error(`Storage.get error for key "${key}":`, error);
      return defaultValue;
    }
  }

  /**
   * Set value in storage
   * @param {string} key - Storage key
   * @param {*} value - Value to store
   * @returns {Promise<void>}
   */
  static async set(key, value) {
    try {
      await browser.storage.sync.set({ [key]: value });
    } catch (error) {
      console.error(`Storage.set error for key "${key}":`, error);
    }
  }

  /**
   * Get cached caption data
   * @param {string} videoId - YouTube video ID
   * @param {string} langCode - Language code
   * @returns {Promise<Object|null>} Cached caption data or null
   */
  static async getCachedCaption(videoId, langCode) {
    const cacheKey = `caption_${videoId}_${langCode}`;
    const cached = await browser.storage.local.get(cacheKey);

    if (!cached[cacheKey]) {
      return null;
    }

    const { data, timestamp } = cached[cacheKey];
    const now = Date.now();
    const TTL = 24 * 60 * 60 * 1000; // 24 hours

    // Check if cache is still valid
    if (now - timestamp > TTL) {
      await browser.storage.local.remove(cacheKey);
      return null;
    }

    return data;
  }

  /**
   * Set cached caption data
   * @param {string} videoId - YouTube video ID
   * @param {string} langCode - Language code
   * @param {Object} data - Caption data to cache
   * @returns {Promise<void>}
   */
  static async setCachedCaption(videoId, langCode, data) {
    const cacheKey = `caption_${videoId}_${langCode}`;
    try {
      await browser.storage.local.set({
        [cacheKey]: {
          data,
          timestamp: Date.now()
        }
      });
    } catch (error) {
      console.error(`Failed to cache caption for ${videoId}/${langCode}:`, error);
    }
  }

  /**
   * Get user language preferences
   * @returns {Promise<Object>} Language preferences {topLang, bottomLang, enabled}
   */
  static async getLanguagePreferences() {
    return await this.get('language-preferences', {
      topLang: null,
      bottomLang: null,
      enabled: true
    });
  }

  /**
   * Set user language preferences
   * @param {Object} preferences - Language preferences
   * @returns {Promise<void>}
   */
  static async setLanguagePreferences(preferences) {
    await this.set('language-preferences', preferences);
  }

  /**
   * Clear all cached captions
   * @returns {Promise<void>}
   */
  static async clearCaptionCache() {
    const allData = await browser.storage.local.get(null);
    const captionKeys = Object.keys(allData).filter(key => key.startsWith('caption_'));

    if (captionKeys.length > 0) {
      await browser.storage.local.remove(captionKeys);
    }
  }
}
