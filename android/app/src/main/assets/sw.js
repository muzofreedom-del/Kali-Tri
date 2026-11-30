/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-7e5eb42b'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "029027cef536000b6ef75edf7f78108d"
  }, {
    "url": "pwa-512x512.png",
    "revision": "09b58947875dc054cc3e6eff5411c4ea"
  }, {
    "url": "pwa-192x192.png",
    "revision": "d868287a1a9046050bfea4cc3b1dd61c"
  }, {
    "url": "index.html",
    "revision": "bb5fe9bbb782aab66448b38252d0cf8f"
  }, {
    "url": "icon.svg",
    "revision": "ea532cb3464beca81b67ecdbf17dcd10"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "38c3e5446b14128c326987073d7cd42d"
  }, {
    "url": "src/assets/images/kali_wallpaper_topo_1796032646144.jpg",
    "revision": "2f99ec0e2844fee277252f7aba4a5d7a"
  }, {
    "url": "src/assets/images/kali_wallpaper_dragon_1796032646310.jpg",
    "revision": "d51d06730b0412e94ac3845e62b1f605"
  }, {
    "url": "src/assets/images/kali_avatar_dragon_1796032645600.jpg",
    "revision": "0536b6a019679c38089e176b11a9c99e"
  }, {
    "url": "assets/index-DsT6WG15.js",
    "revision": null
  }, {
    "url": "assets/index-DAfV4-yu.css",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_20261130-113820_e7942545.png",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "38c3e5446b14128c326987073d7cd42d"
  }, {
    "url": "icon.svg",
    "revision": "ea532cb3464beca81b67ecdbf17dcd10"
  }, {
    "url": "pwa-192x192.png",
    "revision": "d868287a1a9046050bfea4cc3b1dd61c"
  }, {
    "url": "pwa-512x512.png",
    "revision": "09b58947875dc054cc3e6eff5411c4ea"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "029027cef536000b6ef75edf7f78108d"
  }, {
    "url": "manifest.webmanifest",
    "revision": "87e9f71bb373b44d02e62848dee53f1d"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));

}));
