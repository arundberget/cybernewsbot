# UC Merced Cybersecurity Club - Discord News Bot

This bot was created by Aaron Rundberget for the **UC Merced Cybersecurity Club** to automatically share the latest cybersecurity news directly in the Discord server.
It keeps members up to date on current events, threats, and research without needing to leave the chat.

---

## What It Does
- **Fetches Cybersecurity News**
  Pulls articles from trusted RSS feeds like *The Hacker News* (more feeds can be added as needed).

- **Posts on a Schedule**
  Shares a fresh article every day at **8:00 AM** to keep the community informed.

- **No Duplicate Posts**
  Tracks what's already been posted so the same article never appears twice.

- **Clean, Informative Embeds**
  Each article is posted as a Discord embed including:
  - Title
  - Short summary
  - Link to the full article
  - Publication date
  - Source name and icon
  - Images (when available - usually available when using *The Hacker News*)

---

## Future Possibilities
- Allowing officers to manage feeds with simple commands

---

## Project Info
- **Made for:** UC Merced Cybersecurity Club
- **Purpose:** Streamline cybersecurity news sharing in our Discord community
- **Tech Stack:** Node.js, Discord.js, PostgreSQL, RSS Parser, Node-Cron
