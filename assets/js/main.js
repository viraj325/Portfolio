const themeToggle = document.getElementById('themeToggle');
        const heroTerminalCTA = document.getElementById('heroTerminalCTA');
        const terminalClose = document.getElementById('terminalClose');
        const terminalOverlay = document.getElementById('terminalOverlay');
        const terminalWindow = terminalOverlay.querySelector('.terminal-window');
        const terminalBackground = document.querySelectorAll('.content, .control-bar');
        const terminalBody = document.getElementById('terminalBody');
        const typedText = document.getElementById('typedText');
        const cursor = document.getElementById('cursor');
        const nfcCard = document.getElementById('nfcCard');
        const body = document.body;
        const heroQuote = document.getElementById('heroQuote');

        let currentCommand = '';

        const savedTheme = localStorage.getItem('theme') || 'light';
        body.setAttribute('data-theme', savedTheme);

        for (const disclosure of document.querySelectorAll('[data-product-disclosure]')) {
            const summary = disclosure.querySelector(':scope > summary');
            const content = disclosure.querySelector(':scope > .product-disclosure-content');
            if (!content.getAnimations) continue;

            disclosure.classList.add('is-enhanced');
            disclosure.classList.toggle('is-expanded', disclosure.open);
            let revision = 0;
            summary.addEventListener('click', event => {
                event.preventDefault();
                const transitionRevision = ++revision;
                const opening = !disclosure.classList.contains('is-expanded');
                if (!disclosure.open) {
                    disclosure.open = true;
                    // Give the browser the collapsed layout before expanding the grid row.
                    content.getBoundingClientRect();
                }

                disclosure.classList.toggle('is-expanded', opening);
                content.inert = !opening;
                if (opening) return;

                Promise.allSettled(content.getAnimations().map(animation => animation.finished)).then(() => {
                    if (transitionRevision === revision) disclosure.open = false;
                });
            });
        }

        for (const overview of document.querySelectorAll('.product-overview')) {
            const toggle = overview.querySelector('.product-overview-toggle');
            const label = toggle.querySelector('span');
            const product = overview.closest('.timeline-content').querySelector('.timeline-title').textContent;
            overview.classList.add('is-enhanced');
            toggle.setAttribute('aria-label', `Read more about ${product}`);
            toggle.hidden = false;
            toggle.addEventListener('click', () => {
                const expanded = toggle.getAttribute('aria-expanded') === 'false';
                const action = expanded ? 'Read less' : 'Read more';
                toggle.setAttribute('aria-expanded', String(expanded));
                toggle.setAttribute('aria-label', `${action} about ${product}`);
                label.textContent = action;
            });
        }

        const collaborationForm = document.getElementById('collaborationForm');
        const contactEmail = document.querySelector('.contact-item[href^="mailto:"]');
        if (collaborationForm && contactEmail) {
            const message = collaborationForm.elements.namedItem('message');
            message.addEventListener('input', () => message.setCustomValidity(''));
            collaborationForm.addEventListener('submit', event => {
                event.preventDefault();
                const draft = message.value.trim();
                if (!draft) {
                    message.setCustomValidity('Write a message before sending.');
                    message.reportValidity();
                    return;
                }

                const subject = encodeURIComponent('Portfolio collaboration');
                const body = encodeURIComponent(draft.replace(/\r?\n/g, '\r\n'));
                window.location.href = `${contactEmail.href}?subject=${subject}&body=${body}`;
            });
            collaborationForm.hidden = false;
        }

        const travelMore = document.getElementById('travelMore');
        const extraTravelPlaces = document.querySelectorAll('#travelPlaces [data-travel-extra]');
        if (travelMore && extraTravelPlaces.length) {
            const travelMoreLabel = travelMore.querySelector('.travel-more-label');
            const extraPlaces = extraTravelPlaces.length;
            travelMore.hidden = false;
            travelMore.addEventListener('click', () => {
                const expanded = travelMore.getAttribute('aria-expanded') === 'false';
                travelMore.setAttribute('aria-expanded', String(expanded));
                travelMoreLabel.textContent = expanded ? 'Show less' : `Show ${extraPlaces} more`;
                for (const place of extraTravelPlaces) place.toggleAttribute('hidden', !expanded);
            });
        }

        const travelMapControls = document.querySelector('.travel-map-controls');
        const travelGlobeToggle = document.querySelector('.travel-globe-toggle');
        if (travelMapControls) {
            const signatureSwitch = document.getElementById('travelMapSignature');
            const mapStack = document.querySelector('.travel-map-stack');
            const signatureMap = document.getElementById('travelSignatureMap');
            const dottedMap = document.getElementById('travelDottedMap');
            const globePanel = document.getElementById('travelAnimatedGlobe');
            let showGlobe = false;
            let startGlobe;
            let setGlobeActive;
            const syncMap = () => {
                const flatMap = signatureSwitch.checked ? signatureMap : dottedMap;
                const activePanel = showGlobe ? globePanel : flatMap;
                for (const panel of mapStack.children) panel.inert = panel !== activePanel;
                travelGlobeToggle.setAttribute('aria-pressed', String(showGlobe));
                setGlobeActive?.(showGlobe);
                if (showGlobe && !startGlobe) {
                    const status = globePanel.querySelector('.travel-globe-status');
                    status.textContent = 'Loading globe…';
                    status.hidden = false;
                    startGlobe = import('./travel-globe.js?v=smooth-place-chips')
                        .then(({ createTravelGlobe }) => createTravelGlobe(globePanel, dottedMap))
                        .then(setActive => {
                            setGlobeActive = setActive;
                            status.hidden = true;
                            setActive(!globePanel.inert);
                        })
                        .catch(() => {
                            status.textContent = 'Globe could not load. Select another map and try again.';
                            startGlobe = null;
                        });
                }
            };
            signatureSwitch.addEventListener('change', () => {
                showGlobe = false;
                syncMap();
            });
            travelGlobeToggle.addEventListener('click', () => {
                showGlobe = !showGlobe;
                signatureSwitch.checked = false;
                syncMap();
            });
            syncMap();
            travelMapControls.hidden = false;
        }

        const travelPinLabel = document.querySelector('.travel-pin-label');
        if (travelPinLabel) {
            let activePin;
            const hidePinLabel = () => {
                activePin?.classList.remove('is-active');
                activePin = null;
                travelPinLabel.classList.remove('is-open');
            };
            const positionPinLabel = () => {
                if (!activePin) return;
                const mapPanel = travelPinLabel.parentElement;
                const map = mapPanel.getBoundingClientRect();
                const pin = activePin.getBoundingClientRect();
                const halfLabel = travelPinLabel.offsetWidth / 2;
                travelPinLabel.style.setProperty('--pin-start-x', pin.width / travelPinLabel.offsetWidth);
                travelPinLabel.style.setProperty('--pin-start-y', pin.height / travelPinLabel.offsetHeight);
                const x = pin.left + pin.width / 2 - map.left - mapPanel.clientLeft;
                travelPinLabel.style.left = `${Math.max(halfLabel, Math.min(x, map.width - halfLabel))}px`;
                travelPinLabel.style.top = `${pin.top + pin.height / 2 - map.top - mapPanel.clientTop}px`;
            };
            for (const pin of document.querySelectorAll('.travel-map-pins circle')) {
                const show = () => {
                    if (activePin === pin) return;
                    hidePinLabel();
                    activePin = pin;
                    pin.classList.add('is-active');
                    travelPinLabel.textContent = pin.getAttribute('aria-label');
                    positionPinLabel();
                    travelPinLabel.classList.add('is-open');
                };
                const hide = () => { if (activePin === pin) hidePinLabel(); };
                pin.addEventListener('pointerenter', show);
                pin.addEventListener('pointerleave', () => { if (document.activeElement !== pin) hide(); });
                pin.addEventListener('focus', show);
                pin.addEventListener('blur', hide);
                pin.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
            }
            window.addEventListener('resize', positionPinLabel);
            travelMore?.addEventListener('click', hidePinLabel);
            travelMapControls?.addEventListener('change', hidePinLabel);
            travelGlobeToggle?.addEventListener('click', hidePinLabel);
        }

        const quotes = [
            { text: 'We used to look up and wonder at our place in the stars.', author: 'Cooper, Interstellar' },
            { text: 'We accept the reality of the world with which we’re presented.', author: 'Christof, The Truman Show' },
            { text: 'The eternal silence of these infinite spaces frightens me.', author: 'Blaise Pascal, Pensées' },
            { text: 'And if thou gaze long into an abyss, the abyss will also gaze into thee.', author: 'Friedrich Nietzsche, Beyond Good and Evil' }
        ];

        if (heroQuote) {
            const selected = quotes[Math.floor(Math.random() * quotes.length)];
            const quoteText = heroQuote.querySelector('.quote-text');
            const quoteAuthor = heroQuote.querySelector('.quote-author');
            if (quoteText) quoteText.textContent = selected.text;
            if (quoteAuthor) quoteAuthor.textContent = `— ${selected.author}`;
        }

        const companyMarketData = [
            {
                name: 'Wells Fargo',
                status: 'Public',
                symbol: 'WFC',
                ticker: 'NYSE: WFC',
                price: null,
                priceDate: null,
                note: 'Financial services and enterprise banking workflows.'
            },
            {
                name: 'NetJets',
                status: 'Private',
                symbol: 'BRK-B',
                ticker: 'NYSE: BRK.B (Berkshire Hathaway, parent company)',
                price: null,
                priceDate: null,
                note: 'Private subsidiary of Berkshire Hathaway; BRK.B shown as parent market proxy.'
            },
            {
                name: 'JPMorganChase',
                status: 'Public',
                symbol: 'JPM',
                ticker: 'NYSE: JPM',
                price: null,
                priceDate: null,
                note: 'Banking product infrastructure, compliance tooling, and delivery coordination.'
            }
        ];

        async function loadMonthlyQuotes() {
            try {
                const response = await fetch('assets/data/stock-quotes.json', { cache: 'no-store' });
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const snapshot = await response.json();
                if (!Array.isArray(snapshot.quotes)) throw new Error('Invalid quote snapshot');
                for (const company of companyMarketData) {
                    const quote = snapshot.quotes.find(item => item.symbol === company.symbol);
                    if (!quote || !Number.isFinite(quote.price) || quote.price <= 0 ||
                        !Number.isFinite(Date.parse(quote.asOf)) || !['up', 'down', 'unchanged'].includes(quote.direction)) {
                        throw new Error(`Invalid quote for ${company.symbol}`);
                    }
                }
                for (const quote of snapshot.quotes) {
                    const company = companyMarketData.find(item => item.symbol === quote.symbol);
                    if (!company) continue;
                    const date = new Intl.DateTimeFormat('en-US', {
                        month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York'
                    }).format(new Date(quote.asOf));
                    const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(quote.price);
                    company.price = price;
                    company.priceDate = `as of ${date} · monthly snapshot`;
                    const label = quote.symbol === 'BRK-B' ? 'BRK.B' : quote.symbol;
                    document.querySelectorAll(`[data-stock-symbol="${quote.symbol}"]`).forEach(node => {
                        const icon = node.querySelector('.stock-icon');
                        icon.textContent = { up: '▲', down: '▼', unchanged: '•' }[quote.direction];
                        icon.classList.toggle('up', quote.direction === 'up');
                        icon.classList.toggle('down', quote.direction === 'down');
                        node.querySelector('.stock-value').textContent = `${label} · ${price}`;
                        node.setAttribute('aria-label', `${label}, ${price}, ${quote.direction} versus previous close, as of ${date}, monthly snapshot`);
                        node.title = `Monthly snapshot from ${snapshot.source || 'market data'} · Quote time: ${quote.asOf}`;
                    });
                    document.querySelectorAll(`[data-quote-date="${quote.symbol}"]`).forEach(node => {
                        node.textContent = `As of ${date}`;
                    });
                }
            } catch (error) {
                document.querySelectorAll('[data-stock-symbol]').forEach(node => {
                    const label = node.dataset.stockSymbol === 'BRK-B' ? 'BRK.B' : node.dataset.stockSymbol;
                    node.querySelector('.stock-value').textContent = `${label} · Unavailable`;
                    node.setAttribute('aria-label', `${label} quote unavailable`);
                });
                console.info('Monthly quote snapshot unavailable.', error);
            }
        }

        window.portfolioMarketData = companyMarketData;
        const monthlyQuotePromise = loadMonthlyQuotes();

        if (nfcCard) {
            const query = window.location.search.slice(1);
            const hasCardQuery = new URLSearchParams(window.location.search).has('card') ||
                query.split(/[&=]/).includes('card');

            if (hasCardQuery) {
                nfcCard.hidden = false;
                nfcCard.closest('.hero')?.classList.add('has-nfc-card');
            }
        }

        function terminalProducts() {
            return Array.from(document.querySelectorAll('#products .timeline-content'), card => ({
                name: card.querySelector('.timeline-title').textContent.trim(),
                description: card.querySelector('.timeline-description').textContent.trim().replace(/\s+/g, ' '),
                href: card.querySelector('.product-link').getAttribute('href')
            }));
        }

        const terminalCommands = {
            help: () => {
                printLines([
                    'Available commands:',
                    '<span class="tag">help</span> Show this command list',
                    '<span class="tag">about</span> Learn about my work and background',
                    '<span class="tag">contact</span> Show contact links',
                    '<span class="tag">products</span> Describe current active applications',
                    '<span class="tag">companies</span> Show company descriptions, sourced metrics, and websites',
                    '<span class="tag">stocks</span> Show public/private company ticker data',
                    '<span class="tag">experience</span> Show employment history and dates',
                    '<span class="tag">news</span> Read company milestones from my employment periods',
                    '<span class="tag">timeline</span> Show all career events in chronological order',
                    '<span class="tag">updates</span> Show monthly overview sync and stock snapshot dates',
                    '<span class="tag">xbox</span> Show my Xbox gamer tag and profile',
                    '<span class="tag">traveling</span> Show destinations and map views',
                    '<span class="tag">version</span> Show last updated and build information',
                    '<span class="tag">open &lt;site&gt;</span> Open products, travel, collaborate, news, timeline, or a contact link',
                    '<span class="tag">theme &lt;mode&gt;</span> Switch theme (light, dark)',
                    '<span class="tag">resume</span> Request a resume summary',
                    '<span class="tag">clear</span> Clear terminal output',
                    '<span class="tag">close</span> Exit terminal mode'
                ]);
            },
            about: () => {
                printLines([
                    'I am Viraj Patel, a Senior Software Engineer building mobile-first applications.',
                    'This portfolio collects my applications, career milestones, and travels.',
                    'Try `products`, `timeline`, or `traveling` to explore.'
                ]);
            },
            contact: () => {
                printLines([
                    'Contact information:',
                    '  Email: virajpatel325@gmail.com',
                    '  GitHub: https://github.com/viraj325',
                    '  LinkedIn: https://www.linkedin.com/in/viraj-patel-b9baa3143/',
                    '  Xbox: viraj325 — https://www.xbox.com/play/user/viraj325',
                    '  Use `open collaborate` to write a quick email draft from the portfolio.'
                ]);
            },
            products: () => {
                printLines([
                    'Application products:',
                    ...terminalProducts().map(({ name, description, href }) =>
                        `  • <a href="${terminalText(href)}" target="_blank" rel="noopener noreferrer">${terminalText(name)}</a> — ${terminalText(description)}`),
                    'Use `open products` to view the product deck and expand each overview.'
                ]);
            },
            resume: () => printCareerHistory(true),
            experience: () => printCareerHistory(),
            news: () => printCareerNews(),
            timeline: () => printEntireCareerTimeline(),
            updates: () => printDataUpdates(),
            xbox: () => {
                printLines([
                    'Xbox gamer tag: viraj325',
                    'Profile: https://www.xbox.com/play/user/viraj325',
                    'Use `open xbox` to visit my profile.'
                ]);
            },
            companies: () => printCompanyOverviews(),
            stocks: () => {
                printCompanyData('Company market data:');
            },
            traveling: () => {
                const destinations = document.querySelectorAll('#travelPlaces span.travel-place');
                printLines([
                    `Traveling — ${destinations.length} destinations:`,
                    '  Signature: the glowing outline map.',
                    '  Dotted: the flat map with destination pins and regional highlights.',
                    '  Dotted Globe: a draggable, rotating globe with destination labels.',
                    'Use `open travel` to see the photo-stamp timeline.'
                ]);
            },
            version: () => {
                const updated = document.querySelector('.last-updated time')?.textContent.trim();
                printLines([
                    'Portfolio CLI v1.5.0',
                    ...(updated ? [`Last updated: ${terminalText(updated)}`] : []),
                    'Build: amber terminal, expandable product deck, photo-stamp timeline, and rotating dotted globe.',
                    'Use `updates` for company overview and stock snapshot dates.'
                ]);
            },
            clear: () => {
                terminalBody.innerHTML = '';
            }
        };

        // The page and terminal share the same editable career/news data and date filtering.
        let careerDataPromise;
        function loadCareerData() {
            if (!careerDataPromise) {
                careerDataPromise = Promise.all([
                    fetch('assets/data/company-news.json', { cache: 'no-store' }).then(response => {
                        if (!response.ok) throw new Error(`HTTP ${response.status}`);
                        return response.json();
                    }),
                    import('./company-news.js?v=journey-5'),
                    import('./terminal-company-data.js?v=2026-11-25')
                ]).then(async ([raw, helpers, formatters]) => {
                    let data = helpers.validateData(raw);
                    let overviewsAvailable = false;
                    try {
                        const response = await fetch('assets/data/company-overviews.json', { cache: 'no-store' });
                        if (!response.ok) throw new Error(`HTTP ${response.status}`);
                        data = helpers.validateData(helpers.mergeOverviews(data, await response.json()));
                        overviewsAvailable = true;
                    } catch { /* Curated company figures remain available when the monthly snapshot cannot load. */ }
                    return { data, helpers, formatters, overviewsAvailable };
                })
                    .catch(error => { careerDataPromise = null; throw error; });
            }
            return careerDataPromise;
        }

        function terminalText(value) {
            return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
        }

        function careerDate(value) {
            return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
                .format(new Date(`${value.length === 7 ? value + '-01' : value}T00:00:00Z`));
        }

        async function printCareerHistory(resume = false) {
            try {
                const { data } = await loadCareerData();
                const lines = [resume ? 'Resume summary — Viraj Patel, Senior Software Engineer:' : 'Employment history:'];
                for (const company of data.companies) {
                    const period = `${careerDate(company.employment.start)} — ${company.employment.end ? careerDate(company.employment.end) : 'Present'}`;
                    lines.push(`  • ${terminalText(company.name)}: ${period}`);
                }
                if (resume) lines.push(`  Products: ${terminalProducts().map(({ name }) => terminalText(name)).join(', ')}.`, '  Full resume available upon request via email or LinkedIn.');
                lines.push('Use `timeline` for the full career journey, `companies` for current overviews, or `open timeline` for the curved pathway.');
                printLines(lines);
            } catch (error) {
                printLines(['Career history is unavailable. Please try again or use `open news`.']);
            }
        }

        async function printCareerNews() {
            try {
                const { data, helpers } = await loadCareerData();
                const lines = ['Company news during my employment (oldest first per company):'];
                for (const company of data.companies) {
                    lines.push('', terminalText(company.name));
                    const events = helpers.timelineEvents(company);
                    if (!events.length) lines.push('  No milestones added for this chapter yet.');
                    for (const event of events) {
                        lines.push(`  • ${terminalText(event.date)} — ${terminalText(event.title)}`,
                            `    ${terminalText(event.description)}`,
                            `    Source: <a href="${terminalText(event.url)}" target="_blank" rel="noopener noreferrer">${terminalText(event.source)} ↗</a>`);
                    }
                }
                lines.push('', 'Use `open timeline` for the scroll-drawn pathway, or `open news` and select a company for its overview and TradingView chart.', 'This is a curated history, updated by hand.');
                printLines(lines);
            } catch (error) {
                printLines(['Company news is unavailable. Please try again or use `open news`.']);
            }
        }

        async function printCompanyOverviews() {
            try {
                const { data, formatters, overviewsAvailable } = await loadCareerData();
                printLines(formatters.companyOverviewLines(data, overviewsAvailable));
            } catch {
                printLines(['Company overviews are unavailable. Please try again or use `open news`.']);
            }
        }

        async function printEntireCareerTimeline() {
            try {
                const { data, helpers, formatters } = await loadCareerData();
                printLines(formatters.careerTimelineLines(helpers.entireTimeline(data.companies)));
            } catch {
                printLines(['Career timeline is unavailable. Please try again or use `open timeline`.']);
            }
        }

        async function printDataUpdates() {
            try {
                const { data, formatters, overviewsAvailable } = await loadCareerData();
                await monthlyQuotePromise;
                printLines(formatters.companyUpdateLines(data, companyMarketData, overviewsAvailable));
            } catch {
                printLines(['Update status is unavailable. Please try again or use `open news`.']);
            }
        }

        async function printCompanyData(title) {
            await monthlyQuotePromise;
            const lines = [title];

            (window.portfolioMarketData || companyMarketData).forEach((company) => {
                const marketLine = company.price
                    ? `${company.status} — ${company.ticker} — ${company.price} (${company.priceDate})`
                    : `${company.status} — ${company.ticker}`;

                lines.push(`  • ${company.name}: ${marketLine}`);
                lines.push(`    ${company.note}`);
            });

            lines.push('Prices are monthly snapshots, not live quotes. Each price includes its quote date.', 'Use `open news` for company profiles, metrics, and charts.');
            printLines(lines);
        }

        const commandPatterns = {
            theme: (value) => {
                const normalized = value.trim().toLowerCase();
                if (normalized === 'dark' || normalized === 'light') {
                    setTheme(normalized);
                    printLines([`Theme switched to ${normalized}.`]);
                } else {
                    printLines([`Unknown theme: ${terminalText(value)}`, 'Use `theme &lt;mode&gt;` with light or dark.']);
                }
            },
            open: (value) => {
                const normalized = value.trim().toLowerCase();
                const urls = {
                    linkedin: 'https://www.linkedin.com/in/viraj-patel-b9baa3143/',
                    github: 'https://github.com/viraj325',
                    xbox: 'https://www.xbox.com/play/user/viraj325',
                    news: 'company-news/index.html',
                    timeline: 'company-news/index.html',
                    products: '#products',
                    travel: 'travel/index.html',
                    collaborate: '#collaborate',
                    email: 'mailto:virajpatel325@gmail.com',
                    appstore: 'https://apps.apple.com/us/app/seed-venture-beyond/id6443686127',
                    'app store': 'https://apps.apple.com/us/app/seed-venture-beyond/id6443686127',
                    presence: 'presence-app/index.html',
                    seed: 'seed/index.html',
                    ghost: 'ghost-finance-terminal/index.html',
                    loop: 'https://www.loopsafety.online',
                    mail: 'mailto:virajpatel325@gmail.com'
                };

                if (Object.hasOwn(urls, normalized)) {
                    window.open(urls[normalized], '_blank', 'noopener,noreferrer');
                    printLines([`Opening ${normalized} in new tab...`]);
                } else {
                    printLines([`Unknown link: ${terminalText(value)}`, `Available: ${Object.keys(urls).join(', ')}`]);
                }
            }
        };

        function setTheme(themeName) {
            body.setAttribute('data-theme', themeName);
            localStorage.setItem('theme', themeName);
            window.__drawTravelMap?.();
        }

        function printLine(text, className = '') {
            const line = document.createElement('div');
            line.className = `terminal-line ${className}`.trim();
            line.innerHTML = text;
            terminalBody.appendChild(line);
            terminalBody.scrollTop = terminalBody.scrollHeight;
        }

        function printLines(lines, delay = 50) {
            if (lines.length === 0) return;

            let index = 0;
            const printNext = () => {
                if (index < lines.length) {
                    printLine(lines[index]);
                    index++;
                    setTimeout(printNext, delay);
                }
            };
            printNext();
        }

        let terminalTransition = 0;

        function runTerminalTransition(phase, animationName, complete) {
            const revision = ++terminalTransition;
            terminalOverlay.classList.remove('is-booting', 'is-powering-off');
            terminalOverlay.classList.add(phase);
            const animation = terminalWindow.getAnimations?.().find(item => item.animationName === animationName);
            const finish = () => {
                if (revision !== terminalTransition) return;
                terminalOverlay.classList.remove(phase);
                complete();
            };
            if (animation) animation.finished.then(finish, finish);
            else finish();
        }

        function openTerminal() {
            if (!terminalOverlay.classList.contains('hidden')) return;
            body.classList.add('terminal-open');
            for (const element of terminalBackground) element.inert = true;
            terminalWindow.inert = true;
            terminalOverlay.classList.remove('hidden');
            terminalOverlay.setAttribute('aria-hidden', 'false');
            runTerminalTransition('is-booting', 'terminal-boot', () => {
                terminalWindow.inert = false;
                if (window.innerWidth > 640) terminalInput?.focus({ preventScroll: true });
                else terminalClose.focus({ preventScroll: true });
                if (!terminalBody.innerHTML.trim()) {
                    printLines([
                        '<span class="terminal-command">viraj@portfolio:~$ whoami</span>',
                        'Viraj Patel · Senior Software Engineer',
                        '',
                        '<span class="terminal-command">viraj@portfolio:~$ ls</span>',
                        '<span class="tag">products</span> <span class="tag">timeline</span> <span class="tag">traveling</span> <span class="tag">contact</span>',
                        '',
                        'Type <span class="tag">help</span> for all commands.'
                    ]);
                }
            });
        }

        function closeTerminal() {
            if (terminalOverlay.classList.contains('hidden') || terminalOverlay.classList.contains('is-powering-off')) return;
            const clip = getComputedStyle(terminalWindow).clipPath;
            terminalWindow.style.setProperty('--terminal-off-clip', clip === 'none' ? 'inset(0)' : clip);
            body.classList.add('terminal-shutting-down');
            terminalWindow.inert = true;
            terminalOverlay.setAttribute('aria-hidden', 'true');
            runTerminalTransition('is-powering-off', 'terminal-power-off', () => {
                terminalOverlay.classList.add('hidden');
                terminalWindow.style.removeProperty('--terminal-off-clip');
                body.classList.remove('terminal-open', 'terminal-shutting-down');
                for (const element of terminalBackground) element.inert = false;
                heroTerminalCTA?.focus({ preventScroll: true });
            });
        }

        function handleCommand(command) {
            const trimmed = command.trim();
            if (!trimmed) {
                printLine(`viraj@portfolio:~$ `, 'terminal-command');
                return;
            }

            printLine(`viraj@portfolio:~$ ${terminalText(trimmed)}`, 'terminal-command');

            const normalized = trimmed.toLowerCase();
            if (Object.hasOwn(terminalCommands, normalized)) {
                terminalCommands[normalized]();
                return;
            }

            const [base, ...args] = normalized.split(' ');
            if (Object.hasOwn(commandPatterns, base)) {
                commandPatterns[base](args.join(' '));
                return;
            }

            if (normalized === 'close' || normalized === 'exit') {
                closeTerminal();
                return;
            }

            printLines([
                `Command not found: ${terminalText(trimmed)}`,
                'Type `help` for a list of valid commands.'
            ]);
        }

        function updateTypedText() {
            typedText.textContent = currentCommand;
        }

        function clearInput() {
            currentCommand = '';
            typedText.textContent = '';
            const terminalInput = document.getElementById('terminalInput');
            if (terminalInput) terminalInput.value = '';
        }

        themeToggle.addEventListener('click', () => {
            const currentTheme = body.getAttribute('data-theme');
            const nextTheme = currentTheme === 'light' ? 'dark' : 'light';
            setTheme(nextTheme);
        });

        if (heroTerminalCTA) {
            heroTerminalCTA.addEventListener('click', openTerminal);
        }

        terminalClose.addEventListener('click', closeTerminal);

        const inputRow = document.querySelector('.input-row');
        const terminalInput = document.getElementById('terminalInput');

        if (inputRow && terminalInput) {
            inputRow.addEventListener('click', () => {
                terminalInput.focus({ preventScroll: true });
            });

            terminalInput.addEventListener('input', (event) => {
                currentCommand = event.target.value;
                updateTypedText();
            });

            terminalInput.addEventListener('keydown', (event) => {
                if (event.key === 'Enter') {
                    event.preventDefault();
                    handleCommand(currentCommand);
                    clearInput();
                    terminalInput.value = '';
                }
            });
        }

        function handleKeyDown(event) {
            if (terminalOverlay.classList.contains('hidden') || terminalWindow.inert) return;
            if (event.target.closest?.('input, button, a') || event.ctrlKey || event.metaKey || event.altKey) return;

            if (event.key === 'Enter') {
                event.preventDefault();
                const command = currentCommand;
                clearInput();
                handleCommand(command);
            } else if (event.key === 'Backspace') {
                event.preventDefault();
                currentCommand = currentCommand.slice(0, -1);
                updateTypedText();
            } else if (event.key.length === 1) {
                event.preventDefault();
                currentCommand += event.key;
                updateTypedText();
            }
        }

        document.addEventListener('keydown', handleKeyDown);

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !terminalOverlay.classList.contains('hidden')) {
                closeTerminal();
            } else if (event.key.toLowerCase() === 't' && event.ctrlKey) {
                event.preventDefault();
                if (terminalOverlay.classList.contains('hidden')) {
                    openTerminal();
                } else {
                    closeTerminal();
                }
            }
        });

        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });

        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }
            });
        }, observerOptions);

        document.querySelectorAll('.section, .hero').forEach(section => {
            section.style.opacity = '0';
            section.style.transform = 'translateY(20px)';
            section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
            observer.observe(section);
        });

        document.querySelector('.hero').style.opacity = '1';
        document.querySelector('.hero').style.transform = 'translateY(0)';
