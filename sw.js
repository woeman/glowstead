// Offline support: keep a copy of the game's files so it opens without a connection.
const CACHE = 'glowstead-v1.15.0';
const FILES = [
  './', 'index.html', 'style.css', 'ui-polish.css', 'tutorial.css', 'lessons-early.css', 'lessons-late.css', 'town.css', 'works.css', 'weeks.css', 'areas.css', 'js/areas.js', 'js/areas-data.js', 'js/areas-state.js', 'js/areas-ui.js', 'js/paper-areas.js', 'js/stories/further.js', 'js/world/gums.js', 'js/world/areas/index.js', 'js/world/areas/kit.js', 'js/world/areas/plants.js', 'js/world/areas/creek.js', 'js/world/areas/mine.js', 'js/world/areas/lake.js', 'art/areas/creek.jpg', 'art/areas/mine.jpg', 'art/areas/lake.jpg', 'js/calendar.js', 'js/weeks.js', 'js/weeks-ui.js', 'js/weeks/guests.js', 'js/weeks/odd.js', 'js/weeks/parcels.js', 'js/weeks/show.js', 'js/world/visitors.js', 'js/world/oddsky.js', 'js/town.js', 'js/town-state.js', 'js/town-ui.js', 'js/works.js', 'js/works-ui.js', 'js/idle.js', 'js/shed-quiz.js', 'js/story.js', 'js/story-ui.js', 'js/order-lines.js', 'js/stories/index.js', 'js/stories/nell.js', 'js/stories/first.js', 'js/stories/later.js', 'art/tex/sm/paper.jpg', 'js/crops-more.js', 'js/meals.js', 'js/strays.js', 'js/almanac.js', 'js/almanac-ui.js', 'js/crop-art.js', 'js/sfx.js', 'js/world/town.js', 'art/nell-portrait.jpg', 'art/models/farmer.glb', 'js/lesson.js', 'js/lessons.js', 'js/lesson-kit.js', 'js/tutorial-system.js', 'js/tutorial-banks.js', 'js/tutorial-rates.js', 'js/tutorial-time.js', 'js/tutorial-compound.js', 'js/lesson-bits.js', 'js/tutorial-bonds.js', 'js/tutorial-shares.js', 'js/tutorial-watchdogs.js', 'js/tutorial-super.js', 'js/tutorial-credit.js', 'js/tutorial-risk.js', 'manifest.webmanifest',
  'js/main.js', 'js/music.js', 'js/state.js', 'js/study.js', 'js/economy.js', 'js/gazette-lines.js', 'js/gazette-greening.js', 'js/world/pond.js', 'js/world/tracks.js', 'js/world/dinghy.js', 'js/farmland.js', 'js/farmland-data.js', 'js/farmland-7.js', 'js/world/lanes.js', 'js/crops.js', 'js/crop-cards.js', 'js/scene3d.js',
  'js/world/util.js', 'js/world/textures.js', 'js/world/sky.js', 'js/world/ground.js',
  'js/world/mabel.js', 'js/world/beds.js', 'js/world/buildings.js', 'js/world/characters.js',
  'js/world/homestead.js', 'js/world/distance.js', 'js/weather.js',
  'vendor/three.module.min.js', 'vendor/addons/controls/OrbitControls.js',
  'vendor/addons/objects/Sky.js', 'vendor/addons/utils/BufferGeometryUtils.js',
  'vendor/addons/postprocessing/EffectComposer.js', 'vendor/addons/postprocessing/RenderPass.js', 'vendor/addons/postprocessing/UnrealBloomPass.js',
  'vendor/addons/postprocessing/OutputPass.js', 'vendor/addons/postprocessing/ShaderPass.js', 'vendor/addons/postprocessing/MaskPass.js', 'vendor/addons/postprocessing/Pass.js',
  'vendor/addons/shaders/CopyShader.js', 'vendor/addons/shaders/LuminosityHighPassShader.js', 'vendor/addons/shaders/OutputShader.js', 'js/world/post.js', 'js/world/junk.js', 'js/world/posters.js', 'js/gags.js', 'js/paper.js', 'js/paper-util.js', 'js/paper-shout.js', 'js/paper-hours.js', 'js/paper-post.js', 'js/paper-farm.js', 'js/more-courier.js', 'js/more-shout.js', 'js/more-hours.js', 'js/world/diner.js', 'js/world/quality.js', 'js/world/yard.js', 'js/world/garden.js', 'js/world/phototex.js', 'js/world/sculpt.js', 'js/world/meshy.js', 'art/models/models.json', 'vendor/addons/loaders/GLTFLoader.js',
  'vendor/fonts/saira-stencil.woff2', 'vendor/fonts/share-tech-mono.woff2', 'vendor/fonts/barlow-cond-500.woff2', 'vendor/fonts/barlow-cond-700.woff2', 'vendor/fonts/oldstandard.woff2', 'vendor/fonts/oldstandard-bold.woff2', 'vendor/fonts/oldstandard-italic.woff2', 'vendor/fonts/unifraktur.woff2', 'vendor/fonts/special-elite.woff2', 'vendor/fonts/limelight.woff2', 'vendor/fonts/poiret-one.woff2',
  'art/ads/southern-shade.jpg', 'art/ads/cockys-pies.jpg', 'art/ads/harbour-glimpses.jpg', 'art/ads/mallee-flywire.jpg', 'art/ads/sunland-plaza.jpg', 'art/ads/long-paddock-mobile.jpg', 'art/ads/magpie-mutual.jpg', 'art/ads/border-fry.jpg', 'art/ads/nullarbor-bullet.jpg', 'art/ads/barra-box.jpg',
  'art/crops/sparkbeet.jpg', 'art/crops/duskspud.jpg', 'art/crops/lantern.jpg', 'art/crops/wheat.jpg', 'art/crops/sherbetpea.jpg', 'art/crops/prize.jpg', 'art/crops/miragemelon.jpg', 'art/crops/embercorn.jpg', 'art/crops/frostradish.jpg',
  'art/map/stage-1.jpg', 'art/map/stage-2.jpg', 'art/map/stage-3.jpg', 'art/map/stage-4.jpg',
  'art/tex/wear.jpg', 'art/tex/paper.jpg', 'art/tex/paper-grey.jpg',
  'icons/favicon-32.png', 'icons/favicon-48.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/monochrome-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Network first, so updates arrive straight away; fall back to the saved copy offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).pathname.includes('/music/')) return; // songs stream from the network and aren't stored
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});
