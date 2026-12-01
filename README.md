# Frontr

A static site with a hand-curated reel of X posts.

Featured Picks combines manually added posts with 50 archived creative coding sketches from [Tsubuyaki](https://tsubuyaki.art/). The seed selection and small preview images are sourced from [this archive revision](https://github.com/SomethingSillyStupid/tsubuyaki-processing-archive/tree/e8553fb12d93cfbc68590bf1d48fcf6d86532939/site). Sketch titles are Frontr descriptions. Each entry credits the artist and links to their X post and playable sketch. “Free to view” describes archive access. Originals contains the ten labeled prototype examples.

## Add a post

Prepend an object to the JSON array in `data/posts.json`. The only required field is `url`, the shared x.com or twitter.com status link. Keep one entry per status ID. Manual picks appear first and take precedence over archive entries with the same status ID. Optional fields include `title`, `category`, and a verified `price` label.

Use `author` for a verified display name and `note` for an editorial note when available. With a handle in the URL, the card can display it directly. For a project image, place a permitted image in `media/` and set both `image` (its relative path) and `alt` (a description). Omit unavailable details. Commit the manifest and any new media together.

## Preview and deployment

Run `python3 -m http.server 8000` from this directory and open http://localhost:8000. For Vercel, import this repository using the Other framework preset, with the repository root as the project root and no build command. The site reads the static JSON alongside the HTML. Once the Git integration is connected, pushes to the production branch trigger a deployment.

## Public repository

Only commit material intended for public release. Keep credentials, private notes, local environment files, and Vercel project state outside Git. Review staged files and image metadata before pushing.
