/**
 * Minimal headless Clerk stub for Expo Go when clerk.native.js crashes Hermes.
 * Replaced via metro for @clerk/clerk-js on native.
 */
class Clerk {
  constructor(publishableKey) {
    this.publishableKey = publishableKey;
    this.loaded = false;
    this.session = null;
    this.user = null;
    this.client = null;
  }

  async load() {
    this.loaded = true;
    return this;
  }

  async addListener() {
    return () => {};
  }

  on() {
    return () => {};
  }

  off() {}

  async signOut() {
    this.session = null;
    this.user = null;
  }
}

module.exports = { Clerk };
module.exports.Clerk = Clerk;
module.exports.default = { Clerk };
