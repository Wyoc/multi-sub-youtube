/**
 * Caption parser for multiple subtitle formats
 * Supports JSON3 (primary), WebVTT, and SRV3 (XML) formats
 */
class CaptionParser {
  /**
   * Parse caption data based on format
   * @param {string} data - Raw caption data
   * @param {string} format - Format type ('json3', 'vtt', 'srv3')
   * @returns {Array<Object>} Normalized subtitle array [{startMs, endMs, text}]
   */
  static parse(data, format = 'json3') {
    try {
      switch (format) {
        case 'json3':
          return this.parseJSON3(data);
        case 'vtt':
          return this.parseVTT(data);
        case 'srv3':
          return this.parseSRV3(data);
        default:
          console.error(`Unknown caption format: ${format}`);
          return [];
      }
    } catch (error) {
      console.error(`Caption parsing error (${format}):`, error);
      return [];
    }
  }

  /**
   * Parse JSON3 format (YouTube's structured JSON format)
   * @param {string|Object} data - JSON3 data
   * @returns {Array<Object>} Normalized subtitles
   */
  static parseJSON3(data) {
    const jsonData = typeof data === 'string' ? JSON.parse(data) : data;

    if (!jsonData.events || !Array.isArray(jsonData.events)) {
      console.error('Invalid JSON3 format: missing events array');
      return [];
    }

    const subtitles = [];

    for (const event of jsonData.events) {
      // Skip events without segments (e.g., timing markers)
      if (!event.segs || event.segs.length === 0) {
        continue;
      }

      const startMs = event.tStartMs || 0;
      const durationMs = event.dDurationMs || 0;
      const endMs = startMs + durationMs;

      // Combine all text segments
      const text = event.segs
        .map(seg => seg.utf8 || '')
        .join('')
        .trim();

      if (text) {
        subtitles.push({
          startMs,
          endMs,
          text: this.decodeHTMLEntities(text)
        });
      }
    }

    return subtitles;
  }

  /**
   * Parse WebVTT format
   * @param {string} data - VTT data
   * @returns {Array<Object>} Normalized subtitles
   */
  static parseVTT(data) {
    const subtitles = [];
    const lines = data.split('\n');
    let i = 0;

    // Skip WEBVTT header
    while (i < lines.length && !lines[i].includes('-->')) {
      i++;
    }

    while (i < lines.length) {
      const line = lines[i].trim();

      // Look for timestamp line (e.g., "00:00:01.000 --> 00:00:03.500")
      if (line.includes('-->')) {
        const [startStr, endStr] = line.split('-->').map(s => s.trim());
        const startMs = this.parseVTTTimestamp(startStr);
        const endMs = this.parseVTTTimestamp(endStr);

        // Collect subtitle text (may span multiple lines)
        const textLines = [];
        i++;
        while (i < lines.length && lines[i].trim() !== '') {
          textLines.push(lines[i].trim());
          i++;
        }

        const text = textLines.join(' ').trim();
        if (text) {
          subtitles.push({
            startMs,
            endMs,
            text: this.stripVTTTags(this.decodeHTMLEntities(text))
          });
        }
      }

      i++;
    }

    return subtitles;
  }

  /**
   * Parse SRV3 format (YouTube's XML format)
   * @param {string} data - XML data
   * @returns {Array<Object>} Normalized subtitles
   */
  static parseSRV3(data) {
    const subtitles = [];
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(data, 'text/xml');

    const textElements = xmlDoc.getElementsByTagName('text');

    for (const element of textElements) {
      const startMs = parseFloat(element.getAttribute('start')) * 1000 || 0;
      const durationSec = parseFloat(element.getAttribute('dur')) || 0;
      const endMs = startMs + (durationSec * 1000);
      const text = element.textContent.trim();

      if (text) {
        subtitles.push({
          startMs,
          endMs,
          text: this.decodeHTMLEntities(text)
        });
      }
    }

    return subtitles;
  }

  /**
   * Parse VTT timestamp to milliseconds
   * @param {string} timestamp - VTT timestamp (e.g., "00:01:23.456" or "01:23.456")
   * @returns {number} Milliseconds
   */
  static parseVTTTimestamp(timestamp) {
    const parts = timestamp.split(':');
    let hours = 0, minutes = 0, seconds = 0;

    if (parts.length === 3) {
      // Format: HH:MM:SS.mmm
      hours = parseInt(parts[0], 10);
      minutes = parseInt(parts[1], 10);
      seconds = parseFloat(parts[2]);
    } else if (parts.length === 2) {
      // Format: MM:SS.mmm
      minutes = parseInt(parts[0], 10);
      seconds = parseFloat(parts[1]);
    } else {
      // Format: SS.mmm
      seconds = parseFloat(parts[0]);
    }

    return (hours * 3600 + minutes * 60 + seconds) * 1000;
  }

  /**
   * Strip VTT formatting tags (e.g., <c>, <v>, <i>, <b>)
   * @param {string} text - Text with VTT tags
   * @returns {string} Clean text
   */
  static stripVTTTags(text) {
    return text.replace(/<[^>]+>/g, '');
  }

  /**
   * Decode HTML entities in subtitle text
   * @param {string} text - Text with HTML entities
   * @returns {string} Decoded text
   */
  static decodeHTMLEntities(text) {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
  }

  /**
   * Auto-detect caption format from data
   * @param {string} data - Caption data
   * @returns {string} Detected format ('json3', 'vtt', 'srv3')
   */
  static detectFormat(data) {
    const trimmed = data.trim();

    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      return 'json3';
    } else if (trimmed.startsWith('WEBVTT')) {
      return 'vtt';
    } else if (trimmed.startsWith('<?xml') || trimmed.includes('<transcript')) {
      return 'srv3';
    }

    // Default to json3
    return 'json3';
  }
}
