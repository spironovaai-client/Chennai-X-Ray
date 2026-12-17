import { mkdir, mkdtemp, readFile, rename, rm } from "node:fs/promises";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = new URL("../static/video/", import.meta.url);
const fps = 30;
const exportScale = 1.5;
const duration = 3.2;

const scenes = [
  {
    name: "home-intro", width: 1280, height: 720, vanWidth: 278, title: "wide", tiltLimit: 6,
    route: "M212 552 C330 552 385 520 491 524 S629 553 741 543",
    house: [800, 221, 1.04], glow: [1000, 423, 320],
  },
  {
    name: "home-intro-mobile", width: 720, height: 540, vanWidth: 138, title: "compact", tiltLimit: 3,
    route: "M201 466 C240 466 247 444 277 442 S309 435 326 420",
    house: [365, 249, .54], glow: [480, 352, 165],
  },
].filter((scene) => !process.argv.includes("--mobile") || scene.name === "home-intro-mobile");

const [van, font] = await Promise.all([
  readFile(new URL("../static/images/branding/intro-van-hd.png", import.meta.url)),
  readFile(new URL("../static/fonts/plus-jakarta-sans.woff2", import.meta.url)),
]);
const vanUrl = `data:image/png;base64,${van.toString("base64")}`;
const fontUrl = `data:font/woff2;base64,${font.toString("base64")}`;

async function measureVan(browser) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(async (url) => {
      const image = new Image();
      image.src = url;
      await image.decode();

      const width = image.naturalWidth;
      const height = image.naturalHeight;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0);
      const { data } = ctx.getImageData(0, 0, width, height);
      let left = width;
      let top = height;
      let right = -1;
      let bottom = -1;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          if (data[(y * width + x) * 4 + 3] < 24) continue;
          left = Math.min(left, x);
          top = Math.min(top, y);
          right = Math.max(right, x);
          bottom = Math.max(bottom, y);
        }
      }

      if (right < 0 || (left === 0 && top === 0 && right === width - 1 && bottom === height - 1)) {
        throw new Error("The intro van artwork needs a visible cutout with transparent margins.");
      }

      const x = Math.max(0, left - 5);
      const y = Math.max(0, top - 5);
      const trimWidth = Math.min(width, right + 6) - x;
      const trimHeight = Math.min(height, bottom + 6) - y;
      return { width, height, trimWidth, trimHeight, viewBox: [x, y, trimWidth, trimHeight].join(" ") };
    }, vanUrl);
  } finally {
    await page.close();
  }
}

function renderHouse([x, y, scale]) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse cx="193" cy="307" rx="182" ry="27" fill="#0c436b" opacity=".55"/>
    <ellipse cx="193" cy="306" rx="126" ry="12" fill="#041a31" opacity=".65"/>
    <path d="M41 298h310" stroke="#3cb8e7" stroke-linecap="round" opacity=".42"/>
    <path d="M112 299H46l19-15h77m72 15h68l42-20h-80" fill="none" stroke="#69b8d9" stroke-width="2" opacity=".48"/>
    <g stroke="#49a9c9" stroke-width="2" stroke-linejoin="round">
      <path d="M29 298v-49m-11 21 11 8 9-13" fill="none"/>
      <path d="M14 245q2-27 15-37 16 10 18 36 2 13-17 17-18-3-16-16Z" fill="url(#tree)"/>
      <path d="M355 298v-63m-14 31 14 9 13-15" fill="none"/>
      <path d="M338 233q2-27 17-40 17 11 20 40 1 15-20 18-19-3-17-18Z" fill="url(#tree)"/>
    </g>
    <path d="M88 285 262 284l65-24v14l-65 24H86z" fill="#2e7799"/>
    <path d="M90 285h171l65-25H151z" fill="#84cbe6"/>
    <path d="M255 143 320 121v139l-65 24Z" fill="url(#side)" stroke="#0b4873" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M96 151 173 73l82 65v146H96Z" fill="url(#facade)" stroke="#0b4e7a" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M170 72 229 46l112 83-69 25Z" fill="url(#roof)" stroke="#7ce4ff" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M78 149 172 61l103 87-8 13-94-78-87 81Z" fill="url(#trim)" stroke="#91e8ff" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M202 81 252 65m-18 42 51-18m-18 42 51-18" stroke="#8fe3ff" opacity=".28"/>
    <path d="M104 275h144m-142-104h139m-130 8v85m108-85v85" fill="none" stroke="#5699be" stroke-width="1.5" opacity=".38"/>
    <path d="M152 141h42" stroke="#5faccb" stroke-width="5" stroke-linecap="round"/>
    <path d="M155 281v-80q0-9 9-9h23q9 0 9 9v80Z" fill="#0c4673" stroke="#4d9bc7" stroke-width="2.5"/>
    <path d="M160 197h31v29h-31z" fill="url(#glass)"/>
    <path d="M164 202h23v17h-23z" fill="#ffd990" opacity="0" class="window-light"/>
    <circle cx="188" cy="245" r="2.5" fill="#9bdef5"/>
    <path d="M114 190h28v45h-28Zm96 0h28v45h-28Zm63-17 31-11v42l-31 11Z" fill="url(#glass)" stroke="#124e78" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M117 193h22v39h-22Zm96 0h22v39h-22Zm63-18 25-9v36l-25 9Z" fill="url(#window)" opacity="0" class="window-light"/>
    <path d="M128 191v43m-13-22h26m83-21v43m-13-22h26m51-44v42m-14-17 29-10" stroke="#164e75" stroke-width="2"/>
    <path d="M150 285h54l-4 5h-55z" fill="#c4eafd"/>
    <path d="M144 291h58l-5 6h-58z" fill="#74b4d7"/>
    <circle id="porch-glow" cx="177" cy="215" r="104" fill="url(#arrival)" opacity="0"/>
    <g id="arrival-mark" transform="translate(173 20)">
      <circle r="24" fill="#082e55" stroke="#6acbe9" stroke-width="1.5"/>
      <path d="M0 10s8-5.8 8-10.3a8 8 0 0 0-16 0C-8 4.2 0 10 0 10Z" fill="none" stroke="#a5edff" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cy="-1" r="2.5" fill="#a5edff"/>
      <circle id="arrival-ring" r="24" fill="none" stroke="#99ebff" stroke-width="1.5" opacity="0"/>
    </g>
  </g>`;
}

function sceneMarkup(layout, art) {
  const { width, height, vanWidth, route, house, glow, title } = layout;
  const mid = width / 2;
  const [glowX, glowY, glowSize] = glow;
  const vanHeight = vanWidth * art.trimHeight / art.trimWidth;
  const titleMarkup = title === "wide"
    ? `<text x="${mid}" y="132" text-anchor="middle" font-size="57">Digital X-rays.<tspan fill="#9ce8ff"> Right at home.</tspan></text>`
    : `<text x="${mid}" y="106" text-anchor="middle" font-size="48">Digital X-rays.</text>
       <text x="${mid}" y="160" text-anchor="middle" font-size="48" fill="#9ce8ff">Right at home.</text>`;
  return `<!doctype html><meta charset="utf-8">
    <style>
      @font-face { font-family: Jakarta; src: url(${fontUrl}); font-weight: 200 800; }
      html, body { margin: 0; overflow: hidden; background: #061832; }
      svg { display: block; }
      text { font-family: Jakarta, sans-serif; font-weight: 800; letter-spacing: -.028em; word-spacing: .035em; }
    </style>
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="sky" gradientUnits="userSpaceOnUse" cx="${glowX}" cy="${glowY}" r="${glowSize * 1.55}">
          <stop stop-color="#105584"/><stop offset=".53" stop-color="#0a3358"/><stop offset="1" stop-color="#061832" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="arrival">
          <stop stop-color="#ffc980" stop-opacity=".54"/><stop offset=".56" stop-color="#ffc980" stop-opacity=".13"/><stop offset="1" stop-color="#ffc980" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="facade" x2=".07" y2="1"><stop stop-color="#e4f6ff"/><stop offset="1" stop-color="#73b6dd"/></linearGradient>
        <linearGradient id="side" x2="1" y2="1"><stop stop-color="#58b4dc"/><stop offset="1" stop-color="#27699b"/></linearGradient>
        <linearGradient id="roof" x2="1" y2="1"><stop stop-color="#2aa5ce"/><stop offset="1" stop-color="#0a4a80"/></linearGradient>
        <linearGradient id="trim" x2=".35" y2="1"><stop stop-color="#66c9ed"/><stop offset="1" stop-color="#207ab9"/></linearGradient>
        <linearGradient id="glass" x2="1" y2="1"><stop stop-color="#477a9f"/><stop offset="1" stop-color="#174a75"/></linearGradient>
        <linearGradient id="window" x2=".33" y2="1"><stop stop-color="#fff1c6"/><stop offset="1" stop-color="#ffc372"/></linearGradient>
        <linearGradient id="tree" x2="1" y2="1"><stop stop-color="#24a9b3"/><stop offset="1" stop-color="#176586"/></linearGradient>
        <linearGradient id="road" x2="1" y2="0"><stop stop-color="#3298c3"/><stop offset="1" stop-color="#8ce7ff"/></linearGradient>
        <pattern id="grid" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#9ee6fa" opacity=".16"/></pattern>
        <radialGradient id="gridMask" gradientUnits="userSpaceOnUse" cx="${glowX}" cy="${glowY}" r="${glowSize * 1.5}"><stop stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
        <mask id="gridFade"><path d="M0 0H${width}V${height}H0Z" fill="url(#gridMask)"/></mask>
      </defs>
      <path d="M0 0H${width}V${height}H0Z" fill="#061832"/>
      <path d="M0 0H${width}V${height}H0Z" fill="url(#sky)"/>
      <path d="M0 0H${width}V${height}H0Z" fill="url(#grid)" mask="url(#gridFade)"/>
      <g fill="none" stroke="#87dcf9" stroke-width="1" opacity=".14">
        <circle cx="${glowX}" cy="${glowY}" r="${glowSize * .61}"/>
        <circle cx="${glowX}" cy="${glowY}" r="${glowSize * .75}"/>
        <circle cx="${glowX}" cy="${glowY}" r="${glowSize * .89}"/>
      </g>
      <g fill="#fff">${titleMarkup}</g>
      <path id="route" d="${route}" fill="none" stroke="#2a5e80" stroke-width="14" stroke-linecap="round" opacity=".53"/>
      <path d="${route}" fill="none" stroke="#77c6ed" stroke-width="1.5" stroke-dasharray="4 11" stroke-linecap="round"/>
      <path id="route-progress" d="${route}" fill="none" stroke="url(#road)" stroke-width="3.5" stroke-linecap="round"/>
      ${renderHouse(house)}
      <g id="van-position">
        <ellipse cx="0" cy="2" rx="${vanWidth * .44}" ry="6" fill="#03162d" opacity=".64"/>
        <g id="van-body">
          <svg x="${-vanWidth / 2}" y="${-vanHeight + 2}" width="${vanWidth}" height="${vanHeight}" viewBox="${art.viewBox}" overflow="hidden">
            <image width="${art.width}" height="${art.height}" href="${vanUrl}"/>
          </svg>
        </g>
      </g>
    </svg>`;
}

async function renderVideo(browser, scene, art, staging) {
  const page = await browser.newPage({
    viewport: { width: scene.width, height: scene.height },
    deviceScaleFactor: exportScale,
  });
  const target = fileURLToPath(new URL(`${scene.name}.mp4`, staging));
  const poster = fileURLToPath(new URL(`${scene.name}.webp`, staging));
  try {
    await page.setContent(sceneMarkup(scene, art));
    await page.evaluate(async (tiltLimit) => {
      await document.fonts.ready;
      const route = document.querySelector("#route");
      const trail = document.querySelector("#route-progress");
      const van = document.querySelector("#van-position");
      const vanBody = document.querySelector("#van-body");
      const lights = document.querySelectorAll(".window-light, #porch-glow");
      const ring = document.querySelector("#arrival-ring");
      const length = route.getTotalLength();
      const clamp = (value) => Math.max(0, Math.min(1, value));
      const ease = (value) => value * value * (3 - 2 * value);
      trail.setAttribute("stroke-dasharray", length);

      window.drawFrame = (time) => {
        const travel = ease(clamp((time - .16) / 2.12));
        const distance = travel * length;
        const point = route.getPointAtLength(distance);
        const ahead = route.getPointAtLength(Math.min(distance + 8, length));
        const grade = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI;
        const tilt = Math.max(-tiltLimit, Math.min(tiltLimit, grade)) * Math.sin(travel * Math.PI);
        van.setAttribute("transform", `translate(${point.x} ${point.y})`);
        vanBody.setAttribute("transform", `rotate(${tilt})`);
        trail.setAttribute("stroke-dashoffset", length * (1 - travel));

        const arrival = ease(clamp((time - 2.05) / .56));
        for (const light of lights) light.setAttribute("opacity", String(arrival));
        const ripple = clamp((time - 2.15) / .85);
        ring.setAttribute("r", String(24 + ripple * 23));
        ring.setAttribute("opacity", String(.76 * Math.sin(Math.PI * ripple)));
      };
    }, scene.tiltLimit);

    const ffmpeg = spawn("ffmpeg", [
      "-hide_banner", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(fps),
      "-vcodec", "mjpeg", "-i", "pipe:0", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "25",
      "-pix_fmt", "yuv420p", "-movflags", "+faststart", target,
    ], { cwd: root, stdio: ["pipe", "ignore", "inherit"] });
    const done = once(ffmpeg, "exit");
    ffmpeg.stdin.on("error", () => {});
    try {
      for (let frame = 0; frame < duration * fps; frame += 1) {
        await page.evaluate((time) => window.drawFrame(time), frame / fps);
        const image = await page.screenshot({ type: "jpeg", quality: 94 });
        if (!ffmpeg.stdin.write(image)) await Promise.race([once(ffmpeg.stdin, "drain"), done]);
      }
    } finally {
      ffmpeg.stdin.end();
    }
    const [code] = await done;
    if (code !== 0) throw new Error(`ffmpeg failed to encode ${scene.name}`);
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", target, "-frames:v", "1", "-vf", `scale=${scene.width}:-1:flags=lanczos`, "-c:v", "libwebp", "-quality", "78", poster]);
    console.log(`Rendered ${scene.name} (${scene.width * exportScale}×${scene.height * exportScale})`);
  } finally {
    await page.close();
  }
}

await mkdir(output, { recursive: true });
const directory = await mkdtemp(fileURLToPath(new URL(".intro-", output)));
const staging = pathToFileURL(`${directory}/`);
try {
  const browser = await chromium.launch();
  try {
    const art = await measureVan(browser);
    for (const scene of scenes) await renderVideo(browser, scene, art, staging);
  } finally {
    await browser.close();
  }

  for (const { name } of scenes) {
    for (const extension of ["mp4", "webp"]) {
      const file = `${name}.${extension}`;
      await rename(new URL(file, staging), new URL(file, output));
    }
  }
} finally {
  await rm(staging, { recursive: true, force: true });
}
