// ==UserScript==
// @name         Florr.io - Compass Line Drawer
// @namespace    http://tampermonkey.net/
// @version      2026-12-04
// @description  try to take over the world!
// @author       somebigballs
// @match        https://florr.io/*
// @grant        unsafeWindow
// ==/UserScript==

(function() {
    'use strict';

/*==========================================================================================================================================================================================================*/

    let wait = async (ms) => {
        await new Promise(res => setTimeout(res, ms));
    }

/*==========================================================================================================================================================================================================*/

    const SMOOTHING = 0.04;
    let smoothedEX = undefined;
    let smoothedEY = undefined;

    async function displayExtrapolatedLine() {
        if (view == undefined || compassCtx == undefined || hTransformation == undefined || vTransformation == undefined) {
            await wait(250);
            return requestAnimationFrame(displayExtrapolatedLine);
        }

        updateCanvasVars();
        ctx.clearRect(0, 0, innerWidth, innerHeight);

        const { screenX, screenY } = await getScreenCoords();
        const angle = getCompassAngle();

        if (isNaN(angle)) {
            smoothedEX = undefined;
            smoothedEY = undefined;
            requestAnimationFrame(displayExtrapolatedLine); // compass not active rn
            return;
        }

        const { ex, ey } = getExtrapolatedCoords(screenX, screenY, angle, 1000);

        smoothCoords(ex, ey);
        drawCircle(screenX, screenY);
        drawLine(screenX, screenY, smoothedEX, smoothedEY);
        requestAnimationFrame(displayExtrapolatedLine);
    }

    requestAnimationFrame(displayExtrapolatedLine);

    function getExtrapolatedCoords(x, y, angle, distance) {
        const radians = angle * Math.PI / 180;
        const dx = Math.cos(radians) * distance;
        const dy = Math.sin(radians) * distance;

        return { ex: x + dx, ey: y - dy };
    }

    function smoothCoords(x, y) {
        if (smoothedEX == undefined) smoothedEX = x;
        if (smoothedEY == undefined) smoothedEY = y;

        smoothedEX += (x - smoothedEX) * SMOOTHING;
        smoothedEY += (y - smoothedEY) * SMOOTHING;
    }

/*==========================================================================================================================================================================================================*/

    const RADIUS = 21;
    let hTransformation = undefined;
    let vTransformation = undefined;
    let compassCtx = undefined;

    function getCompassAngle() {
        const cx = parseInt(hTransformation);
        const cy = parseInt(vTransformation);
        const needlePixels = getNeedlePixels(cx, cy);
        const { centroidX, centroidY } = getCentroid(needlePixels);
        const dx = centroidX - cx;
        const dy = cy - centroidY;
        const angle = Math.atan2(dy, dx) * (180 / Math.PI); // rad -> deg

        return angle;
    }

    function getNeedlePixels(cx, cy) {
        if (isNaN(cx) || isNaN(cy)) return [];

        const x0 = cx - RADIUS;
        const y0 = cy - RADIUS;
        const width = RADIUS * 2;
        const height = RADIUS * 2;
        const data = compassCtx.getImageData(x0, y0, width, height).data;
        const needlePixels = [];
        let str = '';

        for (let i = 0; i < width; i++) {
            for (let j = 0; j < height; j++) {
                const index = (j * width + i) * 4;
                const r = data[index];
                const g = data[index + 1];
                const b = data[index + 2];

                if (r == 231 && g == 76 && b == 60) {
                    const x = x0 + i + 0.5;
                    const y = y0 + j + 0.5;

                    needlePixels.push({ x: x, y: y });
                    str += `(${x}, ${y})\n`;
                }
            }
        }

        return needlePixels;
    }

    function getCentroid(pixels) {
        if (pixels.length == 0) return {};

        let sumX = 0;
        let sumY = 0;

        for (let i = 0; i < pixels.length; i++) {
            const pixel = pixels[i];

            sumX += pixel.x;
            sumY += pixel.y;
        }

        const centroid = { centroidX: sumX / pixels.length, centroidY: sumY / pixels.length };
        return centroid;
    }

/*==========================================================================================================================================================================================================*/

    let foundPlayerCoordAddress = false;
    let playerCoordAddress = undefined; // will change every build
    let playerX = undefined;
    let playerY = undefined;
    let canvasWidth = undefined;
    let canvasHeight = undefined;
    let Module = undefined;
    let HEAPU8 = undefined;
    let view = undefined;
    let mapTransforms = {
        a: undefined,
        b: undefined,
        c: undefined,
        d: undefined,
        e: undefined,
        f: undefined
    };

    (async function instantiateModule() {
        Module = unsafeWindow.Module;

        if (Module.calledRun != true) {
            await wait(250);
            return instantiateModule();
        } else {
            HEAPU8 = Module.HEAPU8;
            view = new DataView(HEAPU8.buffer);
        }
    })();

    function convertCoordsF2S(florrX, florrY, a, b, c, d, e, f) {
        const canvasX = a * florrX + e;
        const canvasY = d * florrY + f;
        const screenX = canvasX * ((innerWidth) / canvasWidth);
        const screenY = canvasY * (innerHeight / canvasHeight);
        return { screenX: screenX, screenY: screenY };
    }

    async function getScreenCoords() {
        if (view == undefined) {
            await wait(250);
            return getScreenCoords();
        }

        const screenCoords = convertCoordsF2S(playerX, playerY, mapTransforms.a, mapTransforms.b, mapTransforms.c, mapTransforms.d, mapTransforms.e, mapTransforms.f);
        return screenCoords;
    }

/*==========================================================================================================================================================================================================*/

    const _arc = CanvasRenderingContext2D.prototype.arc;
    let flag = false;
    let lastX = undefined;
    let lastY = undefined;

    CanvasRenderingContext2D.prototype.arc = function(x, y, radius, start, end, ccw) {
        // pyramid defogger
        if (x == 16384 && y == 32128 && unsafeWindow._defog == true) {
            y /= 2;
            radius = 25000;
        }

        // first one is any major biome/ah, second one is sew (smaller map, small radius)
        if (Math.abs(radius - 639.5199584960938) < 0.1 || Math.abs(radius - 576.9600219726562) < 0.1) {
            if (flag == true) {
                flag = false;
                playerX = lastX;
                playerY = lastY;
            }

            const transformations = this.getTransform();

            mapTransforms.a = transformations.a;
            mapTransforms.b = transformations.b;
            mapTransforms.c = transformations.c;
            mapTransforms.d = transformations.d;
            mapTransforms.e = transformations.e;
            mapTransforms.f = transformations.f;
            lastX = x;
            lastY = y;
        }

        if (x == 0 && y == 0 && radius == 11) {
            const transformations = this.getTransform();

            hTransformation = transformations.e;
            vTransformation = transformations.f;
            compassCtx = this;
        }

        return _arc.call(this, x, y, radius, start, end, ccw);
    }

    const _fill = CanvasRenderingContext2D.prototype.fill;

    CanvasRenderingContext2D.prototype.fill = function(...args) {
        // #ffe763 is hex for the player dot on map
        if (this.fillStyle === '#ffe763') flag = true;
        return _fill.call(this, ...args);
    };

/*==========================================================================================================================================================================================================*/

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.pointerEvents = 'none';
    document.body.appendChild(canvas);

    function updateCanvasVars() {
        const width = Math.round(innerWidth * devicePixelRatio);
        const height = Math.round(innerHeight * devicePixelRatio);

        if (canvas.width != width || canvas.height != height) {
            canvas.width = width;
            canvas.height = height;
            ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
            ctx.strokeStyle = 'blue';
        }

        canvasWidth = canvas.width;
        canvasHeight = canvas.height;
    }

    function drawCircle(x, y, radius = 5) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.stroke();
    }

    function drawLine(x1, y1, x2, y2) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }
})();