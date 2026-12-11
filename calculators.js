/* calculators.js – shared calculator list: sidebar calculator menu and the contents page */
(function () {
    /* Titles are plain text (inserted with textContent), so write "&", not "&amp;".
       Fields: page, title, one-line description on the contents page, and its group. Add a calculator by adding a row. */
    var calculators = [
        ['world-meeting-planner.html', 'World Meeting Planner', 'Find a meeting time across time zones, with a world map of day and night.', 'Time Zones'],
        ['time-zone-converter.html', 'Time Zone Converter', 'Convert a time to cities worldwide, with an hour-by-hour meeting planner.', 'Time Zones'],
        ['jet-lag-planner.html', 'Jet Lag Planner', 'A day-by-day plan of sleep and light to beat jet lag.', 'Time Zones'],
        ['daylight-saving-dates.html', 'Daylight Saving Dates', 'Every country\'s daylight saving clock changes this year in one table.', 'Time Zones'],
        ['mars-meeting-planner.html', 'Mars Meeting Planner', 'Meet a team on Mars, with the light delay and the time on Mars.', 'Time Zones'],
        ['world-clock-board.html', 'World Clock Board', 'Big world clocks for a meeting room screen, shaded for day and night.', 'Clocks and Timers'],
        ['event-countdown.html', 'Event Countdown', 'A live countdown to any date, or to the next full moon or solstice.', 'Clocks and Timers'],
        ['stopwatch.html', 'Stopwatch', 'An online stopwatch with laps, lap analysis and several timers at once.', 'Clocks and Timers'],
        ['countdown-timer.html', 'Countdown Timer', 'A countdown timer with an alarm and quick minute buttons.', 'Clocks and Timers'],
        ['interval-timer.html', 'Interval Timer', 'Work and rest rounds for workouts, with Tabata and other sets.', 'Clocks and Timers'],
        ['unix-timestamp-converter.html', 'Unix Timestamp Converter', 'Convert Unix timestamps to dates and back, in seconds or milliseconds.', 'Clocks and Timers'],
        ['time-between-dates.html', 'Time Between Dates', 'Days, weeks and months between dates, and adding or subtracting time.', 'Dates and Calendars'],
        ['week-number-of-the-year.html', 'Week Number of the Year', 'The ISO week number and day of the year for any date.', 'Dates and Calendars'],
        ['age-calculator.html', 'Age Calculator', 'Exact age in years, months and days, with the next birthday and milestones.', 'Dates and Calendars'],
        ['age-on-other-planets.html', 'Age on Other Planets', 'Your age in Mars, Jupiter and other planet years, with each next birthday.', 'Dates and Calendars'],
        ['working-hours.html', 'Working Hours', 'Working time between two dates, on working days only, less breaks.', 'Dates and Calendars'],
        ['financial-year.html', 'Financial Year', 'Financial and tax years and quarters for Australia, the UK, the US and more.', 'Dates and Calendars'],
        ['calendar-converter.html', 'Calendar Converter', 'Convert dates to Hijri, Hebrew, Chinese, Persian and other calendars.', 'Dates and Calendars'],
        ['calendar.html', 'Calendar', 'Printable calendars and planners with moon phases, seasons and clock changes.', 'Dates and Calendars'],
        ['sunrise-and-sunset.html', 'Sunrise and Sunset', 'Sunrise, sunset, twilight and day length for any place and date.', 'Sun'],
        ['golden-hour.html', 'Golden Hour', 'Golden hour and blue hour times for photographers, with sun directions.', 'Sun'],
        ['rainbow-times.html', 'Rainbow Times', 'When a rainbow can appear at your location, and where to look.', 'Sun'],
        ['sun-and-moon-alignment.html', 'Sun and Moon Alignment', 'When the sun or moon rises or sets behind a landmark, for photographers.', 'Sun'],
        ['sun-glare-on-the-road.html', 'Sun Glare on the Road', 'When the low sun lines up with a road you drive, through the year.', 'Sun'],
        ['shadow-length.html', 'Shadow Length', 'How long a shadow is and which way it points, through the day and year.', 'Sun'],
        ['sundial.html', 'Sundial', 'Sundial hour lines for your latitude, with a dial and gnomon to print.', 'Sun'],
        ['sun-analemma.html', 'Sun Analemma', 'The analemma, sundial time and the equation of time for your location.', 'Sun'],
        ['sun-path.html', 'Sun Path', 'The sun\'s angle and direction at any time, with a sun path diagram for every month.', 'Sun'],
        ['seasons.html', 'Seasons', 'Equinox and solstice dates, season lengths and day length through the year.', 'Sun'],
        ['moon-phases.html', 'Moon Phases', 'Moon phase today, moonrise and moonset, and a moon calendar for any month.', 'Moon and Sky'],
        ['stargazing-nights.html', 'Stargazing Nights', 'A dark sky calendar of the best moonless nights for stargazing.', 'Moon and Sky'],
        ['supermoons.html', 'Supermoons', 'Every full moon of the year, with supermoon and micromoon dates.', 'Moon and Sky'],
        ['blue-moons.html', 'Blue Moons', 'The next monthly and seasonal blue moons, with the full moons of each month.', 'Moon and Sky'],
        ['eclipses.html', 'Eclipses', 'Solar and lunar eclipses visible from your location, with times and maps.', 'Moon and Sky'],
        ['planet-movements.html', 'Planet Movements', 'Which planets you can see tonight, with rise and set times and coming events.', 'Moon and Sky'],
        ['conjunctions.html', 'Conjunctions', 'Planets close together in the sky, and the moon passing the planets.', 'Moon and Sky'],
        ['jupiters-moons.html', 'Jupiter\'s Moons', 'Where Jupiter\'s four big moons are tonight, with crossings and shadows.', 'Moon and Sky'],
        ['saturns-rings.html', 'Saturn\'s Rings', 'How far Saturn\'s rings are tipped now, and when they turn edge-on.', 'Moon and Sky'],
        ['solar-system.html', 'Solar System', 'A map of the planets around the Sun today, with distances and light time.', 'Moon and Sky'],
        ['lagrange-points.html', 'Lagrange Points', 'Where the Lagrange points are, and the spacecraft that use them.', 'Moon and Sky'],
        ['launch-windows.html', 'Launch Windows', 'When to launch to Mars and the planets, with trip times and speeds.', 'Moon and Sky'],
        ['star-chart.html', 'Star Chart', 'A printable star chart of the night sky for any place and time.', 'Moon and Sky'],
        ['meteor-showers.html', 'Meteor Showers', 'This year\'s meteor showers, with peak dates and the best time to watch.', 'Moon and Sky'],
        ['solar-panel-output.html', 'Solar Panel Output', 'The best panel angle for your site, with monthly sun hours and energy.', 'Solar and Building'],
        ['solar-panel-best-tilt.html', 'Solar Panel Best Tilt', 'The best solar panel tilt for the year, each season or each month.', 'Solar and Building'],
        ['solar-panel-row-spacing.html', 'Solar Panel Row Spacing', 'Row spacing for solar panels with no shading on the shortest day.', 'Solar and Building'],
        ['eaves-and-overhangs.html', 'Eaves and Overhangs', 'Eave depth to shade windows in summer and let the winter sun in.', 'Solar and Building']
    ];

    /* "page.html", "page" (clean URLs) and "/" all resolve sensibly */
    function pageName(path) {
        var name = path.split('/').pop() || 'index';
        return name.replace(/\.html?$/i, '') || 'index';
    }
    /* Extra words that find a page in the search box, beyond its title, description and group */
    var keys = {
        'world-meeting-planner': 'time zone call schedule', 'world-clock-board': 'time zone office clocks screen', 'jet-lag-planner': 'travel flight sleep',
        'daylight-saving-dates': 'dst clock change summer time', 'calendar': 'printable pdf planner year', 'calendar-converter': 'islamic hijri hebrew jewish chinese persian lunar',
        'time-between-dates': 'count days duration business weekdays', 'age-calculator': 'birthday born old', 'working-hours': 'timesheet business hours work calculator',
        'financial-year': 'tax fiscal quarter fy', 'event-countdown': 'countdown count up date', 'stopwatch': 'laps split lap timer race', 'countdown-timer': 'timer alarm kitchen minutes egg', 'interval-timer': 'tabata hiit workout exercise interval rounds', 'week-number-of-the-year': 'week number iso what week day of the year',
        'sunrise-and-sunset': 'dawn dusk daylight twilight', 'age-on-other-planets': 'age on other planets mars years jupiter mercury birthday planet age calculator', 'sun-glare-on-the-road': 'sun glare driving road commute low sun blinding direction', 'sun-and-moon-alignment': 'sun moon alignment landmark photography rise set direction bearing azimuth photo planner', 'rainbow-times': 'rainbow when where look 42 degrees sun angle double rainbow', 'sun-analemma': 'solar time apparent mean local equation of time analemma figure eight solar noon sundial', 'sundial': 'sundial hour lines gnomon angle make a sundial template printable school', 'time-zone-converter': 'time zone converter convert time difference meeting planner world clock utc gmt', 'golden-hour': 'blue hour photography photo', 'shadow-length': 'shadow calculator length height tree pole building sun angle measure', 'stargazing-nights': 'dark sky calendar best nights stargazing astronomy new moon milky way darkness astrophotography', 'sun-path': 'diagram chart building house garden architect solar sun angle elevation altitude azimuth position calculator zenith',
        'eaves-and-overhangs': 'eave overhang calculator awning shade window house passive solar', 'moon-phases': 'moonrise moonset lunar libration', 'supermoons': 'full moon micromoon perigee', 'blue-moons': 'blue moon full moon second full moon seasonal',
        'seasons': 'equinox solstice', 'eclipses': 'solar lunar eclipse transit mercury venus', 'planet-movements': 'planets visible tonight venus mars jupiter saturn opposition conjunction',
        'conjunctions': 'conjunction planets close together venus jupiter moon near planet pair', 'jupiters-moons': 'jupiter moons io europa ganymede callisto galilean transit shadow telescope', 'saturns-rings': 'saturn rings tilt edge on cassini division telescope', 'solar-system': 'planets orbit map sun distance au light delay day year season', 'launch-windows': 'mission planning rocket launch window mars transfer hohmann porkchop delta v c3 trajectory', 'lagrange-points': 'l1 l2 l3 l4 l5 webb jwst soho telescope halo orbit trojan asteroids space', 'star-chart': 'constellations night sky stars milky way sirius bright star rise set', 'meteor-showers': 'shooting stars perseids geminids', 'mars-meeting-planner': 'mars sol rover light delay',
        'solar-panel-output': 'pv energy kwh sun hours', 'solar-panel-best-tilt': 'best panel tilt angle pv', 'solar-panel-row-spacing': 'row spacing solar farm pitch ground cover ratio pv clearance pivot post height slope', 'unix-timestamp-converter': 'epoch seconds developer'
    };
    function words(t) { return (t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
    function matches(text, q) { return words(q).split(' ').every(function (w) { return !w || (' ' + text).indexOf(' ' + w) >= 0; }); }
    function searchBox(id, label) {
        var box = document.createElement('div'), input = document.createElement('input'), none = document.createElement('p');
        box.className = 'calc-search';
        input.type = 'search'; input.id = id; input.className = 'form-control'; input.placeholder = 'Search'; input.setAttribute('aria-label', label); input.autocomplete = 'off';
        none.className = 'small text-body-secondary calc-search-none mb-0 mt-2'; none.textContent = 'No calculators match.'; none.hidden = true; none.setAttribute('aria-live', 'polite');
        box.appendChild(input); box.appendChild(none);
        return { box: box, input: input, none: none };
    }
    var current = pageName(location.pathname), currentCalc = -1;
    for (var i = 0; i < calculators.length; i++) {
        if (pageName(calculators[i][0]) === current) { currentCalc = i; }
    }

    function span(className, text) {
        var s = document.createElement('span');
        s.className = className;
        s.textContent = text;
        return s;
    }

    /* ── Sidebar calculator menu ── */
    var menu = document.getElementById('calcMenu');
    if (menu) {
        var ms = searchBox('menuSearch', 'Search calculators');
        ms.box.classList.add('calc-search-menu');
        menu.appendChild(ms.box);
        calculators.forEach(function (calc, i) {
            if (calc[3] && (!i || calculators[i - 1][3] !== calc[3])) { menu.appendChild(span('chapter-group', calc[3])); }   /* a small heading for each group */
            var a = document.createElement('a');
            a.href = calc[0];
            a.textContent = calc[1];
            if (i === currentCalc) {
                a.className = 'chapter-active';
                a.setAttribute('aria-current', 'page');
            }
            a.setAttribute('data-find', words(calc[1] + ' ' + calc[2] + ' ' + (keys[pageName(calc[0])] || '')));
            menu.appendChild(a);
        });
        ms.input.addEventListener('input', function () {                       /* show only the matching calculators, and their group headings */
            var q = ms.input.value, shown = 0, group = null, groupHits = 0;
            function closeGroup() { if (group) { group.hidden = !groupHits; } }
            Array.prototype.forEach.call(menu.children, function (el) {
                if (el.classList.contains('chapter-group')) { closeGroup(); group = el; groupHits = 0; return; }
                if (el.tagName !== 'A') { return; }
                var hit = matches(el.getAttribute('data-find'), q);
                el.hidden = !hit; if (hit) { shown++; groupHits++; }
            });
            closeGroup();
            ms.none.hidden = shown > 0;
        });
        /* Open the side bar at this page: its group heading at the top, so the next group is a short scroll away */
        (function () {
            var bar = document.getElementById('sidebar'), on = menu.querySelector('a.chapter-active');
            if (!bar || !on) { return; }
            var head = on.previousElementSibling;
            while (head && !head.classList.contains('chapter-group')) { head = head.previousElementSibling; }
            function place() {
                var b = bar.getBoundingClientRect(), r = on.getBoundingClientRect();
                if (!b.height || (r.top >= b.top + 8 && r.bottom <= b.bottom - 8)) { return; }   /* already in view: leave it */
                var h = (head || on).getBoundingClientRect();
                bar.scrollTop += h.top - b.top - 12;
                r = on.getBoundingClientRect();
                if (r.bottom > b.bottom - 8) { bar.scrollTop += r.bottom - b.bottom + 24; }   /* a long group: keep this page in view */
            }
            place();
            window.addEventListener('load', place);
        })();
        ms.input.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter') { return; }
            var first = menu.querySelector('a:not([hidden])');
            if (first && ms.input.value.trim()) { e.preventDefault(); location.href = first.getAttribute('href'); }
        });
    }

    /* ── Contents list on the landing page ──
       index.html carries the list as static links (for search engines and no-script readers);
       it is only built here if the page has none. */
    var index = document.getElementById('calcIndex');
    if (index && !index.children.length) {
        calculators.forEach(function (calc) {
            var li = document.createElement('li');
            li.className = 'list-group-item list-group-item-action p-0';
            var a = document.createElement('a');
            a.href = calc[0];
            a.className = 'd-flex flex-column px-1 py-3 text-body text-decoration-none';
            a.appendChild(span('fw-medium', calc[1]));
            if (calc[2]) { a.appendChild(span('small text-body-secondary', calc[2])); }
            li.appendChild(a);
            index.appendChild(li);
        });
    }
})();
