# Third-party assets

The following dependencies are included locally so the app can run without
loading JavaScript, model files, or fonts from external CDNs.

| Asset | Version | License | License text |
|---|---:|---|---|
| [three.js](https://www.npmjs.com/package/three) | 0.147.0 | MIT | [vendor/three/LICENSE](vendor/three/LICENSE) |
| [MediaPipe Hands](https://www.npmjs.com/package/@mediapipe/hands) | 0.4.1675469240 | Apache-2.0 | [vendor/mediapipe/hands/LICENSE](vendor/mediapipe/hands/LICENSE) |
| [Cinzel](https://www.npmjs.com/package/@fontsource/cinzel) | 5.3.0 | SIL OFL 1.1 | [vendor/fonts/cinzel/LICENSE](vendor/fonts/cinzel/LICENSE) |
| [Playfair Display](https://www.npmjs.com/package/@fontsource/playfair-display) | 5.3.0 | SIL OFL 1.1 | [vendor/fonts/playfair-display/LICENSE](vendor/fonts/playfair-display/LICENSE) |

JavaScript and font files were selected from the published npm packages at
the versions above. The MediaPipe package declares `Apache-2.0` in its
`package.json`; its local `LICENSE` is the standard Apache License 2.0 text.
