
# ImageForge ⚡

A free, open-source image converter and optimizer built with Next.js.

Convert images into modern WebP and AVIF formats directly in your browser.

## Features

- WebP and AVIF conversion
- Batch image processing
- Adjustable image quality
- Image previews
- Before and after file-size comparison
- Individual image downloads
- ZIP downloads
- Browser-based processing
- Responsive interface
- Dark and light themes
- No registration required

## Tech Stack

- Next.js
- JavaScript
- Tailwind CSS
- JSZip
- HTML Canvas API

## Installation

Clone the repository:

```bash
git clone https://github.com/awais4212/image_foged.git
cd image_format_converter
```

Install dependencies:

```bash
npm install
```

Run locally:

```bash
npm run dev
```

Open http://localhost:3000.

## How It Works

ImageForge uses browser-native image decoding and encoding APIs.

Images are processed locally on the user's device. They are not uploaded to an ImageForge server.

## Supported Output Formats

- WebP
- AVIF

Encoding support depends on the user's browser.

## License

MIT License.
