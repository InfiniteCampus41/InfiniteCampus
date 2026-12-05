let rightFtMsg = `Pissing Off Your Teachers Since 2024`;
let leftFtMsg = `Made With All The Love We Are Legally Allowed To Give!`;
const frameToday = new Date();
const month = frameToday.getMonth() + 1;
const day = frameToday.getDate();
const isSecondSundayOfMay =
    month === 5 &&
    frameToday.getDay() === 0 &&
    day >= 8 &&
    day <= 14;
const isThirdSundayOfJune =
    month === 6 &&
    frameToday.getDay() === 0 &&
    day >= 15 &&
    day <= 21;
if (isSecondSundayOfMay) {
    leftFtMsg = `Made With Motherly Love`;
} else if (isThirdSundayOfJune) {
    leftFtMsg = `Made With Fatherly Love`;
} else if (month === 1 && day === 1) {
    rightFtMsg = `New Year, Same Chaos Since 2024`;
    leftFtMsg = `Starting The Year Questionably!`;
} else if (month === 2 && day === 14) {
    rightFtMsg = `Spreading Love (And Mild Annoyance) Since 2024`;
    leftFtMsg = `Made With Slightly Extra Love Today`;
} else if (month === 4 && day === 1) {
    rightFtMsg = `April Fools!`;
    leftFtMsg = `This Website Will Shut Down For Good In A Month`;
} else if (month === 7 && day === 4) {
    rightFtMsg = `Independently Annoying Since 2024`;
    leftFtMsg = `Red, White, And Playing Games At School`;
} else if (month === 10 && day === 31) {
    rightFtMsg = `Scaring Teachers Since 2024`;
    leftFtMsg = `Powered By Sugar And Bad Decisions`;
} else if (month === 11 && day >= 22 && day <= 28 && frameToday.getDay() === 4) {
    rightFtMsg = `Thankful For Chaos Since 2024`;
    leftFtMsg = `Stuffed With Code And Regret`;
} else if (month === 12 && day === 25) {
    rightFtMsg = `Sleighing Teachers Since 2024`;
    leftFtMsg = `Made With Festive Mischief`;
}
const V2_BANNER_KEY = "v2BannerDismissed";
const V2_BANNER_LINK = "InfiniteArticles.html?slug=7";
let v2BannerDismissed = false;
try {
    v2BannerDismissed = localStorage.getItem(V2_BANNER_KEY) === "true";
} catch (e) {}
const bannerHTML = v2BannerDismissed ? "" : `
    <div id="v2-banner" role="region" aria-label="Announcement">
        <a id="v2-banner-link" href="${V2_BANNER_LINK}">
            <span>V2 Is Coming Soon! Click To Read More</span>
        </a>
        <button id="v2-banner-close" type="button" aria-label="Dismiss banner">
            <i class="ic ic-x-lg"></i>
        </button>
    </div>
`;
const headerHTML = `
    <header id="site-header" class="themed">
        <div id="header-left">
            <div id="weatherContainer">
                <div id="global-text">
                    <span id="weather">
                    </span>
                    <button class="darkbuttons"id="toggle">
                        °C
                    </button>
                </div>
            </div>
        </div>
        <div id="header-center">
            <a href="index.html">
                <img src="/res/logo.png" id="logo">
            </a>
        </div>
        <div id="header-right">
            <button id="mobileMenuBtn" class="mobile-menu-btn">
                <i class="ic ic-list">
                </i>
            </button>
            <div id="desktopNav">
                <div class="dropdown-wrap">
                    <button id="abtToggle" class="dropdown-toggle">
                        About
                    </button>
                    <div class="dropdown themed" id="abtDropdown">
                        <a href='InfiniteAbouts.html'>
                            About Us
                        </a>
                        <a href='InfinitePolicies.html'>
                            Privacy Policy
                        </a>
                        <a href='InfiniteTerms.html'>
                            Terms
                        </a>
                    </div>
                </div>
                <a href="InfiniteApps.html">
                    Apps
                </a>
                <a href="InfiniteChatters.html">
                    Chat
                </a>
                <div class="dropdown-wrap">
                    <button id="helpToggle" class="dropdown-toggle">
                        Help / Support
                    </button>
                    <div class="dropdown themed" id="helpDropdown">
                        <a href='InfiniteApps.html?question=true'>
                            FAQ
                        </a>
                        <a href='InfiniteEmbeds.html?choice=5'>
                            Report A Bug
                        </a>
                        <a href='InfiniteApps.html?mirror=true'>
                            Mirror Links
                        </a>
                    </div>
                </div>
                <a href="InfiniteGamers.html">
                    Games
                </a>
                <a href="InfinitePartners.html">
                    Partners
                </a>
                <div class="dropdown-wrap">
                    <button id="updateToggle" class="dropdown-toggle">
                        Updates
                    </button>
                    <div class="dropdown themed" id="updateDropdown">
                        <a href='InfiniteArticles.html'>
                            News
                        </a>
                        <a href="InfiniteUpdaters.html">
                            Updates
                        </a>
                        <a href="InfiniteUpdaters.html?future=true">
                            Future Updates
                        </a>
                    </div>
                </div>
                <a href='InfiniteApps.html?website=true'>
                    Download
                </a>
                <a class="contactme" href="InfiniteContacts.html">
                    Contact Me
                </a>
            </div>
        </div>
        <div id="snowContainer">
        </div>
    </header>
    ${bannerHTML}
    <div id="mobileSidePanel" class="themed">
        <div id="mobileSidePanelHeader">
            <a id="lgbtn" href="index.html">
                <img src="/res/logo.png" id="sidebarLogo">
            </a>
            <button id="closeMobilePanel" class="darkbuttons">
                <i class="ic ic-x-lg">
                </i>
            </button>
        </div>
        <a href="InfiniteAbouts.html" class="darkbuttons">
            About
        </a>
        <a href="InfiniteApps.html" class="darkbuttons">
            Apps
        </a>
        <a href="InfiniteChatters.html" class="darkbuttons">
            Chat
        </a>
        <a href="InfiniteApps.html?question=true" class="darkbuttons">
            FAQ
        </a>
        <a href="InfiniteEmbeds.html?choice=5" class="darkbuttons">
            Report A Bug
        </a>
        <a href="InfiniteApps.html?mirror=true" class="darkbuttons">
            Mirror Links
        </a>
        <a href="InfiniteGamers.html" class="darkbuttons">
            Games
        </a>
        <a href="InfinitePartners.html" class="darkbuttons">
            Partners
        </a>
        <a href="InfiniteArticles.html" class="darkbuttons">
            News
        </a>
        <a href="InfiniteUpdaters.html" class="darkbuttons">
            Updates
        </a>
        <a href="InfiniteUpdaters.html?future=true" class="darkbuttons">
            Future Updates
        </a>
        <a href="InfiniteApps.html?website=true" class="darkbuttons">
            Download
        </a>
        <a href="InfiniteContacts.html" class="darkbuttons">
            Contact Me
        </a>
        <a href="InfinitePolicies.html" class="darkbuttons">
            Privacy Policy
        </a>
        <a href="InfiniteTerms.html" class="darkbuttons">
            Terms
        </a>
    </div>
    <footer id="site-footer" class="themed">
        <span>
            ${leftFtMsg}
        </span>
        <span>
            ${rightFtMsg}
        </span>
    </footer>
`;
document.addEventListener("DOMContentLoaded", () => {
    const headerWrapper = document.createElement("div");
    headerWrapper.innerHTML = headerHTML;
    document.body.insertBefore(headerWrapper, document.body.firstChild);
    const snowContainer = document.getElementById("snowContainer");
    function calculateFlakeCount() {
        const width = window.innerWidth;
        if (width < 500) return 8;
        if (width < 800) return 15;
        return 40;
    }
    function applyDiscordLink() {
        let discordLink = document.getElementById("discordLink");
        let discordBtn = document.getElementById("discordBtn");
        if (discordLink) {
            discordLink.innerText = i;
        }
        if (discordBtn) {
            discordBtn.href = i;
        }
        let hostlink = document.getElementById("hostname");
        if (hostlink) {
            hostlink.innerText = window.location.origin;
        }
    }
    applyDiscordLink();
    const THEME_PARTICLES = {
        wtr: { iconClass: "ic ic-snow", colors: ["white", "#e0f7ff", "#cfe8ff"], label: "Toggle Snow" },
        cms: { iconClass: "ic ic-snow", colors: ["white", "#e0f7ff", "#cfe8ff"], label: "Toggle Snow" },
        lve: { iconClass: "ic ic-heart-fill", colors: ["red", "#ff4d6d", "#ff8fa3"], label: "Toggle Hearts" },
        hwn: { iconClass: "ic ic-pumpkin", colors: ["orange", "#ff7518", "#cc5500"], label: "Toggle Pumpkins" },
        tky: { iconClass: "ic ic-leaf-fill", colors: ["yellow", "#d4a017", "#b7410e"], label: "Toggle Leaves" }
    };
    function getMonthFallbackThemeKey() {
        const monthIndex = new Date().getMonth();
        if (monthIndex === 0) return "wtr";
        if (monthIndex === 1) return "lve";
        if (monthIndex === 8) return "tky";
        if (monthIndex === 9) return "hwn";
        if (monthIndex === 10) return "tky";
        if (monthIndex === 11) return "cms";
        return null;
    }
    function getActiveThemeKey() {
        const storedTheme = localStorage.getItem("useGradient");
        if (storedTheme) {
            return THEME_PARTICLES[storedTheme] ? storedTheme : null;
        }
        return getMonthFallbackThemeKey();
    }
    function getActiveParticleConfig() {
        const key = getActiveThemeKey();
        return key ? THEME_PARTICLES[key] : null;
    }
    function createSnowflakes() {
        snowContainer.innerHTML = "";
        const count = calculateFlakeCount();
        const flakes = [];
        for (let i = 0; i < count; i++) {
            const flake = document.createElement("div");
            flake.className = "snowflake";
            snowContainer.appendChild(flake);
            flakes.push(flake);
        }
        return flakes;
    }
    let snowflakes = createSnowflakes();
    const toggleBtn = document.getElementById("toggleSnowBtn");
    function adjustSnowflakeCount() {
        const width = window.innerWidth;
        let maxFlakes;
        if (width < 500) {
            maxFlakes = 8;
        } else if (width < 800) {
            maxFlakes = 15;
        } else {
            maxFlakes = snowflakes.length;
        }
        snowflakes.forEach((flake, index) => {
            if (index < maxFlakes) {
                flake.style.display = "";
            } else {
                flake.style.display = "none";
            }
        });
    }
    adjustSnowflakeCount();
    window.addEventListener("resize", adjustSnowflakeCount);
    function getContainerWidth() {
        const header = document.getElementById("site-header");
        const width = header ? header.clientWidth : snowContainer.clientWidth;
        return width || snowContainer.clientWidth || window.innerWidth;
    }
    let containerWidth = getContainerWidth();
    function updateSnowflakePositions() {
        const spacing = containerWidth / snowflakes.length;
        snowflakes.forEach((flake, index) => {
            flake.startX = spacing * index + spacing / 2;
        });
    }
    updateSnowflakePositions();
    function startSnow() {
        snowContainer.style.display = "block";
        containerWidth = getContainerWidth();
        updateSnowflakePositions();
        snowflakes.forEach(flake => flake.start && flake.start());
    }
    function stopSnow() {
        snowContainer.style.display = "none";
        snowflakes.forEach(flake => flake.stop && flake.stop());
    }
    let snowEnabled = localStorage.getItem("snowEnabled") === "true";
    if (localStorage.getItem("snowEnabled") === null) {
        snowEnabled = true;
        localStorage.setItem("snowEnabled", "true");
    }
    if (snowEnabled) {
        startSnow();
    } else {
        stopSnow();
    }
    function waitForToggleSnowBtn(callback) {
        const existing = document.getElementById("toggleSnowBtn");
        if (existing) {
            callback(existing);
            return;
        }
        const observer = new MutationObserver(() => {
            const btn = document.getElementById("toggleSnowBtn");
            if (btn) {
                observer.disconnect();
                callback(btn);
            }
        });
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }
    function updateToggleButton(toggleBtn) {
        const config = getActiveParticleConfig();
        if (!config) {
            toggleBtn.style.display = 'none';
        } else {
            toggleBtn.style.display = '';
            toggleBtn.textContent = config.label;
        }
    }
    waitForToggleSnowBtn((toggleBtn) => {
        updateToggleButton(toggleBtn);
        toggleBtn.addEventListener("click", () => {
            snowEnabled = !snowEnabled;
            localStorage.setItem("snowEnabled", snowEnabled.toString());
            snowEnabled ? startSnow() : stopSnow();
        });
    });
    function initSnowflakeAnimations() {
        const config = getActiveParticleConfig();
        snowflakes.forEach((flake) => {
            flake.style.display = "";
            if (!config) {
                flake.style.display = "none";
                return;
            }
            const flakeColor = config.colors[Math.floor(Math.random() * config.colors.length)];
            flake.innerHTML = `<i class="${config.iconClass}" style="color:${flakeColor}"></i>`;
            if (flake.stop) flake.stop();
            let y = Math.random() * 60;
            let swayOffset = Math.random() * Math.PI * 2;
            let running = false;
            const size = 3 + Math.random() * 4;
            const startX = flake.startX;
            const swayAmplitude = 5 + Math.random() * 5;
            const speedY = 0.3 + Math.random() * 0.4;
            const swaySpeed = 0.02 + Math.random() * 0.02;
            flake.style.width = `${size}px`;
            flake.style.height = `${size}px`;
            function animate() {
                if (!running) return;
                y += speedY;
                if (y > 60) y = -10;
                const x = startX + Math.sin(swayOffset) * swayAmplitude;
                swayOffset += swaySpeed;
                flake.style.transform =
                    `translate(${x}px, ${y}px) rotate(${y * 4}deg)`;
                requestAnimationFrame(animate);
            }
            flake.start = () => {
                if (!running) {
                    running = true;
                    animate();
                }
            };
            flake.stop = () => {
                running = false;
            };
            if (snowEnabled) flake.start();
        });
    }
    initSnowflakeAnimations();
    window.addEventListener("resize", () => {
        containerWidth = getContainerWidth();
        snowflakes = createSnowflakes();
        updateSnowflakePositions();
        initSnowflakeAnimations();
        if (snowEnabled) {
            snowflakes.forEach(flake => flake.start && flake.start());
        }
    });
    let lastThemeKey = getActiveThemeKey();
    function refreshParticleTheme() {
        const newKey = getActiveThemeKey();
        if (newKey === lastThemeKey) return;
        lastThemeKey = newKey;
        initSnowflakeAnimations();
        if (snowEnabled) {
            snowflakes.forEach(flake => flake.start && flake.start());
        }
        const btn = document.getElementById("toggleSnowBtn");
        if (btn) updateToggleButton(btn);
    }
    document.addEventListener("themeChanged", refreshParticleTheme);
    window.addEventListener("storage", (e) => {
        if (e.key === "useGradient") refreshParticleTheme();
    });
    let pausedForVisibility = false;
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            if (snowEnabled) {
                snowflakes.forEach(flake => flake.stop && flake.stop());
                pausedForVisibility = true;
            }
        } else if (pausedForVisibility) {
            pausedForVisibility = false;
            if (snowEnabled) {
                snowflakes.forEach(flake => flake.start && flake.start());
            }
        }
    });
    const helpToggle = document.getElementById('helpToggle');
    const helpDropdown = document.getElementById('helpDropdown');
    const abtToggle = document.getElementById('abtToggle');
    const abtDropdown = document.getElementById('abtDropdown');
    const updateToggle = document.getElementById('updateToggle');
    const updateDropdown = document.getElementById('updateDropdown');
    function resyncThemedDropdown(dropdownEl) {
        if (
            typeof lastAppliedThemeKey !== 'undefined' &&
            lastAppliedThemeKey === 'rgb' &&
            typeof applySyncedRgbAnimation === 'function'
        ) {
            applySyncedRgbAnimation(dropdownEl);
        }
    }
    helpToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpening = helpDropdown.style.display !== 'flex';
        helpDropdown.style.display = isOpening ? 'flex' : 'none';
        updateDropdown.style.display = 'none';
        abtDropdown.style.display = 'none';
        if (isOpening) resyncThemedDropdown(helpDropdown);
    });
    abtToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpening = abtDropdown.style.display !== 'flex';
        abtDropdown.style.display = isOpening ? 'flex' : 'none';
        updateDropdown.style.display = 'none';
        helpDropdown.style.display = 'none';
        if (isOpening) resyncThemedDropdown(abtDropdown);
    });
    updateToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpening = updateDropdown.style.display !== 'flex';
        updateDropdown.style.display = isOpening ? 'flex' : 'none';
        abtDropdown.style.display = 'none';
        helpDropdown.style.display = 'none';
        if (isOpening) resyncThemedDropdown(updateDropdown);
    });
    document.addEventListener('click', (e) => {
        if (!helpDropdown.contains(e.target) && !helpToggle.contains(e.target)) {
            helpDropdown.style.display = 'none';
        }
        if (!abtDropdown.contains(e.target) && !abtToggle.contains(e.target)) {
            abtDropdown.style.display = 'none';
        }
        if (!updateDropdown.contains(e.target) && !updateToggle.contains(e.target)) {
            updateDropdown.style.display = 'none';
        }
    });
    const mobileBtn = document.getElementById("mobileMenuBtn");
    const mobilePanel = document.getElementById("mobileSidePanel");
    const closeMobile = document.getElementById("closeMobilePanel");
    const overlay = document.createElement("div");
    overlay.id = "mobileOverlay";
    document.body.appendChild(overlay);
    overlay.addEventListener("click", () => {
        mobilePanel.style.right = "-100%";
        overlay.style.display = "none";
    });
    mobileBtn.addEventListener("click", () => {
        mobilePanel.style.right = "0";
        overlay.style.display = "block";
    });
    closeMobile.addEventListener("click", () => {
        mobilePanel.style.right = "-100%";
        overlay.style.display = 'none';
    });
    function updateHeaderFooterHeights() {
        const header = document.getElementById("site-header");
        const footer = document.getElementById("site-footer");
        const banner = document.getElementById("v2-banner");
        if (!header || !footer) return;
        const navHeight = header.offsetHeight;
        const bannerHeight = banner ? banner.offsetHeight : 0;
        const footerHeight = footer.offsetHeight;
        document.documentElement.style.setProperty("--navHeight", navHeight + "px");
        document.documentElement.style.setProperty("--bannerHeight", bannerHeight + "px");
        document.documentElement.style.setProperty(
            "--headerHeight",
            (navHeight + bannerHeight) + "px"
        );
        document.documentElement.style.setProperty(
            "--footerHeight",
            footerHeight + "px"
        );
    }
    updateHeaderFooterHeights();
    window.addEventListener("resize", updateHeaderFooterHeights);
    const v2Banner = document.getElementById("v2-banner");
    const v2Close = document.getElementById("v2-banner-close");
    if (v2Banner && v2Close) {
        v2Close.addEventListener("click", () => {
            v2Banner.remove();
            try {
                localStorage.setItem(V2_BANNER_KEY, "true");
            } catch (e) {}
            updateHeaderFooterHeights();
        });
    }
    appendToMain();
});
function appendToMain() {
    const excludedPages = [
        "/InfiniteChatters.html",
        "/InfiniteEmbeds.html",
        "/InfiniteGamers.html",
        "/InfiniteBrowsers.html",
        "/InfiniteDonaters.html",
        "/InfiniteProxies.html",
        "/InfiniteOldProxies.html",
        "/InfiniteAccounts.html",
        "/InfiniteAdmins.html",
        "/InfiniteArchives.html",
        "/InfinitePolicies.html",
        "/InfiniteTerms.html",
        "/InfiniteAis.html",
        "/InfiniteApps.html?listen=true",
        "/InfiniteApps.html?player=true",
        "/InfiniteLegacyGames.html"
    ];
    const currentPage = window.location.pathname + window.location.search;
    if (excludedPages.some(page => currentPage.includes(page))) {
        return;
    }
    const main = document.querySelector("main");
    if (!main) return;
    const homeTarget = Array.from(main.children).find(
        (el) => el.classList && el.classList.contains("ic-home") && el.style.display !== "none"
    );
    const insertTarget = homeTarget || main;
    const extraHTML = `
        <br>
        <br>
        <center>
            <div id="donation-auto-msg" style="display: flex;background: var(--ic-panel);padding: 20px;border-radius:12px;width:fit-content;border:1px solid var(--ic-border)">
                <div class="ic-app-icon cat-legacy">
                    <i class="ic ic-heart-fill">
                    </i>
                </div>
                <div style="display: flex;flex-direction: column;justify-content:center;align-items:center;">
                    <p class="btxt" style="margin-left: 10px;">
                        Infinite Campus Is A Free Service, But It Isn't Free To Run. If You Would Like To Support Us, Consider Donating
                    </p>
                    <a href="InfiniteDonaters.html" class="ic-accent-bg button" style="margin-left: 10px;width:fit-content;">
                        <i class="ic ic-heart-fill">
                        </i>
                        Donate
                    </a>
                </div>
            </div>
            <br>
            <p class="btxt">
                All New Updates Are On The Updates Page
                <br>
                Also Join The
                <a href="${i}" class="discord" target="_blank">
                    Discord
                </a>
                ${i}
            </p>
            <br>
            <br>
            <br>
        </center>
    `;
    insertTarget.insertAdjacentHTML("beforeend", extraHTML);
}
const isChattersPage = window.location.pathname
    .toLowerCase()
    .includes("infinitechatters.html");
if (!isChattersPage) {
    const LOADER_CONFIG = {
        mode: "auto",
    };
    let loadingScreensDisabled = false;
    loadingScreensDisabled = localStorage.getItem("loadingScreensDisabled") === "true";
    const loader = document.createElement("div");
    loader.id = "planet-loader";
    loader.innerHTML = `
        <div class="planet-wrapper">
            <div class="ring ring1"></div>
            <div class="ring ring2"></div>
            <div class="ring ring3"></div>
            <div class="letter">C</div>
        </div>
        <div id="loader-maint-content" style="display:none; flex-direction:column; align-items:center; margin-top:20px;">
            <div id="loader-maint-message" style="margin-bottom:15px; font-size:18px; text-align:center;"></div>
            <a href="https://status.infinitecampus.xyz" id="loader-maint-btn" class="discord">Check Statuses</a>
        </div>
        <div id="loader-slow-msg">
            <div id="loader-slow-second-msg">Taking Longer Than Usual<br><small>The Site May Be Under Heavy Load.</small></div>
            <a href="https://status.infinitecampus.xyz" class="discord" style="font-size:13px; margin-top:8px;">Check Statuses</a>
            <div id="loader-disable-row">
                <span id="loader-disable-label">Disable Loading Screens</span>
                <label class="switch" id="loader-disable-switch">
                    <input type="checkbox" id="loader-disable-checkbox" ${loadingScreensDisabled ? "checked" : ""}>
                    <span class="slider"></span>
                </label>
            </div>
        </div>
    `;
    if (!loadingScreensDisabled) {
        document.body.prepend(loader);
    }
    const maintContent = loader.querySelector("#loader-maint-content");
    const maintMessage = loader.querySelector("#loader-maint-message");
    const maintBtn = loader.querySelector("#loader-maint-btn");
    const slowMsg = loader.querySelector("#loader-slow-msg");
    const disableCheckbox = loader.querySelector("#loader-disable-checkbox");
    disableCheckbox.addEventListener("change", () => {
        loadingScreensDisabled = disableCheckbox.checked;
        localStorage.setItem("loadingScreensDisabled", loadingScreensDisabled.toString());
        if (loadingScreensDisabled) {
            hideLoader();
            hidePxyLoader();
        }
    });
    let isLoaded = false;
    let slowTimer = null;
    function showSlowMsg() {
        slowMsg.classList.add("visible");
    }
    function hideSlowMsg() {
        slowMsg.classList.remove("visible");
    }
    function startSlowTimer() {
        clearTimeout(slowTimer);
        slowTimer = setTimeout(() => {
            if (!isLoaded) {
                showSlowMsg();
            }
        }, 5000);
    }
    function cancelSlowTimer() {
        clearTimeout(slowTimer);
        hideSlowMsg();
    }
    function showLoader() {
        if (loadingScreensDisabled) return;
        loader.style.display = "flex";
        loader.style.flexDirection = "column";
        loader.style.opacity = "1";
        loader.style.color = "white";
        loader.style.top = "var(--headerHeight)";
    }
    function hideLoader() {
        cancelSlowTimer();
        loader.style.opacity = "0";
        loader.style.top = "var(--headerHeight)";
        setTimeout(() => {
            loader.style.display = "none";
        }, 600);
    }
    function showPxyLoader() {
        if (loadingScreensDisabled) return;
        if (!document.getElementById("planet-loader")) {
            document.body.prepend(loader);
        }
        loader.style.display = "flex";
        loader.style.top = "134.8px";
        loader.style.opacity = "1";
        startSlowTimer();
    }
    function hidePxyLoader() {
        cancelSlowTimer();
        loader.style.opacity = "0";
        loader.style.top = "var(--headerHeight)";
        setTimeout(() => {
            loader.style.display = "none";
        }, 600);
    }
    let bypassLoader = false;
    function applyLoaderMode(mode, message = "") {
        LOADER_CONFIG.mode = mode || "auto";
        if ((loadingScreensDisabled || bypassLoader) && (mode === "maint" || mode === "infinite" || mode === "time")) {
            hideLoader();
            return;
        }
        if (mode === "maint") {
            showLoader();
            maintContent.style.display = "flex";
            maintMessage.textContent = message || "Maintenance Mode Enabled";
        }
        else if (mode === "infinite") {
            maintContent.style.display = "none";
            showLoader();
        }
        else if (mode === "time") {
            maintContent.style.display = "none";
            showLoader();
            setTimeout(hideLoader, 3000);
        }
        else if (mode === "auto") {
            if (isLoaded) {
                hideLoader();
            } else {
                maintContent.style.display = "none";
                if (!loadingScreensDisabled) {
                    showLoader();
                    startSlowTimer();
                }
            }
        }
    }
    applyLoaderMode("auto");
    window.addEventListener("load", () => {
        isLoaded = true;
        if (LOADER_CONFIG.mode === "auto") {
            hideLoader();
        }
    });
    window.showLoader = showLoader;
    window.hideLoader = hideLoader;
    window.showPxyLoader = showPxyLoader;
    window.hidePxyLoader = hidePxyLoader;
}