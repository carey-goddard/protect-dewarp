
 // ==UserScript==
 // @name         UniFi Protect ONVIF Dewarp
 // @namespace    gbs.protect
 // @version      0.2.0
 // @description  Enable native dewarping for third-party fisheye cameras
 // @author       Goddard Business Solutions
 // @match        https://10.0.0.1/*protect*
 // @match        https://unifi.ui.com/*protect*
 // @match        https://*.id.ui.direct/*protect*
 // @run-at       document-start
 // @grant        none
 // ==/UserScript==

(function () {
    'use strict';

    // ==========================================
    // Configuration
    // ==========================================

    const MODELS = [
        // Hikvision 3 MP
        'DS-2CD2935FWD',
        'DS-2CD6332FWD',

        // Hikvision 5 MP
        'DS-2CD2955FWD',
        'DS-2CD2955G0',
        'DS-2CD3956G2',

        // Hikvision 6 MP
        'DS-2CD6362F',
        'DS-2CD6365G0',
        'DS-2CD6365G1',
        'DS-2CD6W65G1',
        'DS-2XM6365G0',

        // Hikvision 9 MP
        'DS-2CD6395G2',

        // Hikvision 12 MP
        'DS-2CD63C2F',
        'DS-2CD63C5G0',
        'DS-2CD63C5G1',
        'DS-2XM63C5G0',

        // Hikvision 16 MP
        'DS-2CD63165G1',
        'DS-2CD63165G2'
    ];

    const MOUNT_POSITION = 'ceiling';
    const MOUNT_POSITIONS = ['ceiling', 'wall', 'desk'];
    const LOG_PREFIX = '[Protect Dewarp]';

    // ==========================================
    // Camera detection
    // ==========================================

    function isFisheyeCamera(camera) {
        const type = (camera?.type ?? '').toUpperCase();

        return MODELS.some(model => type.includes(model));
    }

    function isBootstrap(url) {
        return String(url).includes(
            '/proxy/protect/api/bootstrap'
        );
    }

    // ==========================================
    // Camera capability patch
    // ==========================================

    function patchCamera(camera) {
        if (!isFisheyeCamera(camera)) return false;
        if (!camera.featureFlags) return false;

        const flags = camera.featureFlags;

        const needsPatch =
            flags.hasFisheye !== true ||
            flags.isPtz !== false ||
            !flags.mountPositions?.includes(MOUNT_POSITION) ||
            (
                camera.ispSettings &&
                camera.ispSettings.mountPosition !== MOUNT_POSITION
            );

        if (!needsPatch) return false;

        flags.hasFisheye = true;
        flags.isPtz = false;
        flags.mountPositions = [...MOUNT_POSITIONS];

        if (camera.ispSettings) {
            camera.ispSettings.mountPosition = MOUNT_POSITION;
        }

        console.info(
            LOG_PREFIX,
            'Patched:',
            camera.name || camera.type
        );

        return true;
    }

    function patch(data) {
        if (!Array.isArray(data?.cameras)) return data;

        for (const camera of data.cameras) {
            patchCamera(camera);
        }

        return data;
    }

    // ==========================================
    // Local Protect: Fetch interception
    // ==========================================

    const originalFetch = window.fetch;

    window.fetch = async function (...args) {
        const response = await originalFetch.apply(this, args);
        const url = args[0]?.url ?? args[0];

        if (!isBootstrap(url) || !response.ok) {
            return response;
        }

        try {
            const data = patch(await response.clone().json());
            const headers = new Headers(response.headers);

            headers.delete('content-length');
            headers.delete('content-encoding');

            return new Response(JSON.stringify(data), {
                status: response.status,
                statusText: response.statusText,
                headers
            });
        } catch (error) {
            console.warn(
                LOG_PREFIX,
                'Fetch patch failed',
                error
            );

            return response;
        }
    };

    // ==========================================
    // Local Protect: XMLHttpRequest interception
    // ==========================================

    const originalOpen = XMLHttpRequest.prototype.open;

    XMLHttpRequest.prototype.open = function (
        method,
        url,
        ...args
    ) {
        if (isBootstrap(url)) {
            for (const property of ['responseText', 'response']) {
                const descriptor = Object.getOwnPropertyDescriptor(
                    XMLHttpRequest.prototype,
                    property
                );

                if (!descriptor?.get) continue;

                Object.defineProperty(this, property, {
                    configurable: true,

                    get() {
                        const original = descriptor.get.call(this);

                        if (this.readyState !== 4) {
                            return original;
                        }

                        try {
                            if (typeof original === 'string') {
                                return JSON.stringify(
                                    patch(JSON.parse(original))
                                );
                            }

                            if (
                                original &&
                                typeof original === 'object'
                            ) {
                                return patch(original);
                            }
                        } catch {
                            return original;
                        }

                        return original;
                    }
                });
            }
        }

        return originalOpen.call(this, method, url, ...args);
    };

    // ==========================================
    // Remote Protect: React component hook
    // ==========================================

    const hookedPrototypes = new WeakSet();

    function installReactHook() {
        const visited = new Set();

        for (const el of document.querySelectorAll('*')) {
            const key = Object.keys(el).find(k =>
                k.startsWith('__reactFiber$')
            );

            if (!key) continue;

            let fiber = el[key];

            while (fiber && !visited.has(fiber)) {
                visited.add(fiber);

                const instance = fiber.stateNode;

                if (
                    typeof instance?.renderSnapshot === 'function' &&
                    typeof instance?.renderCameraContent === 'function' &&
                    typeof instance?.saveDewarpState === 'function'
                ) {
                    const proto = instance.constructor.prototype;

                    if (hookedPrototypes.has(proto)) {
                        return true;
                    }

                    const original = proto.renderSnapshot;

                    proto.renderSnapshot = function (
                        camera,
                        ...args
                    ) {
                        try {
                            patchCamera(camera);
                        } catch (error) {
                            console.warn(
                                LOG_PREFIX,
                                'React patch failed',
                                error
                            );
                        }

                        return original.call(
                            this,
                            camera,
                            ...args
                        );
                    };

                    hookedPrototypes.add(proto);

                    console.info(
                        LOG_PREFIX,
                        'React hook installed',
                        instance.constructor.name
                    );

                    instance.forceUpdate?.();

                    return true;
                }

                fiber = fiber.return;
            }
        }

        return false;
    }

    // ==========================================
    // Initialization
    // ==========================================

    const discoveryTimer = setInterval(() => {
        if (installReactHook()) {
            clearInterval(discoveryTimer);
        }
    }, 1000);

    console.info(
        LOG_PREFIX,
        'Interceptor installed (v0.2.0)'
    );

})();
