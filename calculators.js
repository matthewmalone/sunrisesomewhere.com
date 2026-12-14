/* calculators.js – shared calculator list: sidebar calculator menu and the contents page */
(function () {
    /* Titles are plain text (inserted with textContent), so write "&", not "&amp;".
       Fields: page, title, one-line description on the contents page, and its group. Add a calculator by adding a row. */
    var calculators = [
        ['world-meeting-planner.html', 'World Meeting Planner', 'Find a meeting time across time zones, with a world map of day and night.', 'Time Zones'],
        ['time-zone-converter.html', 'Time Zone Converter', 'Convert a time to cities worldwide, with the times side by side, hour by hour.', 'Time Zones'],
        ['jet-lag-planner.html', 'Jet Lag Planner', 'A day-by-day plan of sleep and light to beat jet lag.', 'Time Zones'],
        ['daylight-saving-dates.html', 'Daylight Saving Dates', 'Every country\'s daylight saving clock changes this year in one table.', 'Time Zones'],
        ['world-clock-board.html', 'World Clock Board', 'Big world clocks for a meeting room screen, shaded for day and night.', 'Clocks and Timers'],
        ['event-countdown.html', 'Event Countdown', 'A live countdown to any date, or to the next full moon or solstice.', 'Clocks and Timers'],
        ['stopwatch.html', 'Stopwatch', 'An online stopwatch with laps, lap analysis and several timers at once.', 'Clocks and Timers'],
        ['countdown-timer.html', 'Countdown Timer', 'A countdown timer with an alarm and quick minute buttons.', 'Clocks and Timers'],
        ['interval-timer.html', 'Interval Timer', 'Work and rest rounds for workouts, with Tabata and other sets.', 'Clocks and Timers'],
        ['time-between-dates.html', 'Time Between Dates', 'Days, weeks and months between two dates, with weekdays and weekends.', 'Counting Days'],
        ['add-or-subtract-dates.html', 'Add or Subtract Dates', 'A date plus or minus days, weeks, months, years or business days.', 'Counting Days'],
        ['age-calculator.html', 'Age Calculator', 'Exact age in years, months and days, with the next birthday and milestones.', 'Counting Days'],
        ['working-hours.html', 'Working Hours', 'Working time between two dates, on working days only, less breaks.', 'Counting Days'],
        ['week-number-of-the-year.html', 'Week Number of the Year', 'The ISO week number and day of the year for any date.', 'Counting Days'],
        ['calendar.html', 'Calendar', 'Printable calendars and planners with moon phases, seasons and clock changes.', 'Calendars and Formats'],
        ['calendar-converter.html', 'Calendar Converter', 'Convert dates to Hijri, Hebrew, Chinese, Persian and other calendars.', 'Calendars and Formats'],
        ['financial-year.html', 'Financial Year', 'Financial and tax years and quarters for Australia, the UK, the US and more.', 'Calendars and Formats'],
        ['unix-timestamp-converter.html', 'Unix Timestamp Converter', 'Convert Unix timestamps to dates and back, in seconds or milliseconds.', 'Calendars and Formats'],
        ['sunrise-and-sunset.html', 'Sunrise and Sunset', 'Sunrise, sunset, twilight and day length for any place and date.', 'Sunrise and Light'],
        ['golden-hour.html', 'Golden Hour', 'Golden hour and blue hour times for photographers, with sun directions.', 'Sunrise and Light'],
        ['seasons.html', 'Seasons', 'Equinox and solstice dates, season lengths and day length through the year.', 'Sunrise and Light'],
        ['rainbow-times.html', 'Rainbow Times', 'When a rainbow can appear at your location, and where to look.', 'Sunrise and Light'],
        ['sun-path.html', 'Sun Path', 'The sun\'s angle and direction at any time, with a sun path diagram for every month.', 'Sun Position and Direction'],
        ['magnetic-declination.html', 'Magnetic Declination', 'How far a compass points from true north, at any place and date.', 'Sun Position and Direction'],
        ['shadow-length.html', 'Shadow Length', 'How long a shadow is and which way it points, through the day and year.', 'Sun Position and Direction'],
        ['sundial.html', 'Sundial', 'Sundial hour lines for your latitude, with a dial and gnomon to print.', 'Sun Position and Direction'],
        ['sun-analemma.html', 'Sun Analemma', 'The analemma, sundial time and the equation of time for your location.', 'Sun Position and Direction'],
        ['sun-glare-on-the-road.html', 'Sun Glare on the Road', 'When the low sun lines up with a road you drive, through the year.', 'Sun Position and Direction'],
        ['sun-and-moon-alignment.html', 'Sun and Moon Alignment', 'When the sun or moon rises or sets behind a landmark, for photographers.', 'Sun Position and Direction'],
        ['moon-phases.html', 'Moon Phases', 'Moon phase today, moonrise and moonset, and a moon calendar for any month.', 'The Moon'],
        ['supermoons.html', 'Supermoons', 'Every full moon of the year, with supermoon and micromoon dates.', 'The Moon'],
        ['blue-moons.html', 'Blue Moons', 'The next monthly and seasonal blue moons, with the full moons of each month.', 'The Moon'],
        ['eclipses.html', 'Eclipses', 'Solar and lunar eclipses visible from your location, with times and maps.', 'The Moon'],
        ['stargazing-nights.html', 'Stargazing Nights', 'A dark sky calendar of the best moonless nights for stargazing.', 'Night Sky'],
        ['star-chart.html', 'Star Chart', 'A printable star chart of the night sky for any place and time.', 'Night Sky'],
        ['meteor-showers.html', 'Meteor Showers', 'This year\'s meteor showers, with peak dates and the best time to watch.', 'Night Sky'],
        ['astrophoto-exposure.html', 'Astrophoto Exposure', 'The longest exposure before stars trail, for your camera and lens.', 'Night Sky'],
        ['planet-movements.html', 'Planet Movements', 'Which planets you can see tonight, with rise and set times and coming events.', 'Planets'],
        ['conjunctions.html', 'Conjunctions', 'Planets close together in the sky, and the moon passing the planets.', 'Planets'],
        ['jupiters-moons.html', 'Jupiter\'s Moons', 'Where Jupiter\'s four big moons are tonight, with crossings and shadows.', 'Planets'],
        ['saturns-rings.html', 'Saturn\'s Rings', 'How far Saturn\'s rings are tipped now, and when they turn edge-on.', 'Planets'],
        ['solar-system.html', 'Solar System', 'A map of the planets around the Sun today, with distances and light time.', 'Planets'],
        ['age-on-other-planets.html', 'Age on Other Planets', 'Your age in Mars, Jupiter and other planet years, with each next birthday.', 'Planets'],
        ['weight-on-other-planets.html', 'Weight on Other Planets', 'Your weight on each planet, the Moon and the big moons.', 'Planets'],
        ['launch-to-earth-orbit.html', 'Launch to Earth Orbit', 'Launch a satellite into orbit, with its path over the ground, speed and fuel.', 'Space Travel'],
        ['launch-to-the-planets.html', 'Launch to the Planets', 'When to launch to Mars and the planets, with trip times and speeds.', 'Space Travel'],
        ['lagrange-points.html', 'Lagrange Points', 'Where the Lagrange points are, and the spacecraft that use them.', 'Space Travel'],
        ['mars-meeting-planner.html', 'Mars Meeting Planner', 'Meet a team on Mars, with the light delay and the time on Mars.', 'Space Travel'],
        ['solar-panel-output.html', 'Solar Panel Output', 'The best panel angle for your site, with monthly sun hours and energy.', 'Solar Panels and Homes'],
        ['solar-panel-best-tilt.html', 'Solar Panel Best Tilt', 'The best solar panel tilt for the year, each season or each month.', 'Solar Panels and Homes'],
        ['solar-panel-row-spacing.html', 'Solar Panel Row Spacing', 'Row spacing for solar panels with no shading on the shortest day.', 'Solar Panels and Homes'],
        ['eaves-and-overhangs.html', 'Eaves and Overhangs', 'Eave depth to shade windows in summer and let the winter sun in.', 'Solar Panels and Homes']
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
        'time-between-dates': 'count days duration business weekdays', 'add-or-subtract-dates': 'add subtract plus minus days weeks months date calculator deadline due', 'age-calculator': 'birthday born old', 'working-hours': 'timesheet business hours work calculator',
        'financial-year': 'tax fiscal quarter fy', 'event-countdown': 'countdown count up date', 'stopwatch': 'laps split lap timer race', 'countdown-timer': 'timer alarm kitchen minutes egg', 'interval-timer': 'tabata hiit workout exercise interval rounds', 'week-number-of-the-year': 'week number iso what week day of the year',
        'sunrise-and-sunset': 'dawn dusk daylight twilight times sunset times', 'age-on-other-planets': 'age on other planets mars years jupiter mercury birthday planet age calculator', 'sun-glare-on-the-road': 'sun glare driving road commute low sun blinding direction', 'sun-and-moon-alignment': 'sun moon alignment landmark photography rise set direction bearing azimuth photo planner', 'rainbow-times': 'rainbow when where look 42 degrees sun angle double rainbow', 'sun-analemma': 'solar time apparent mean local equation of time analemma figure eight solar noon sundial', 'sundial': 'sundial hour lines gnomon angle make a sundial template printable school', 'time-zone-converter': 'time zone converter convert time difference meeting planner world clock utc gmt', 'golden-hour': 'blue hour photography photo', 'shadow-length': 'shadow calculator length height tree pole building sun angle measure', 'stargazing-nights': 'dark sky calendar best nights stargazing astronomy new moon milky way darkness astrophotography', 'sun-path': 'diagram chart building house garden architect solar sun angle elevation altitude azimuth position calculator zenith',
        'eaves-and-overhangs': 'eave overhang calculator awning shade window house passive solar', 'moon-phases': 'moonrise moonset lunar libration', 'supermoons': 'full moon micromoon perigee', 'blue-moons': 'blue moon full moon second full moon seasonal',
        'seasons': 'equinox solstice', 'eclipses': 'solar lunar eclipse transit mercury venus', 'planet-movements': 'planets visible tonight venus mars jupiter saturn opposition conjunction',
        'conjunctions': 'conjunction planets close together venus jupiter moon near planet pair', 'jupiters-moons': 'jupiter moons io europa ganymede callisto galilean transit shadow telescope', 'saturns-rings': 'saturn rings tilt edge on cassini division telescope', 'solar-system': 'planets orbit map sun distance au light delay day year season', 'launch-to-the-planets': 'launch windows mission planning rocket launch window mars transfer hohmann porkchop delta v c3 trajectory', 'launch-to-earth-orbit': 'satellite launch satellite orbit launch rocket ground track azimuth inclination leo geo geostationary gps sun synchronous polar iss delta v fuel', 'lagrange-points': 'l1 l2 l3 l4 l5 webb jwst soho telescope halo orbit trojan asteroids space', 'astrophoto-exposure': 'astrophotography night photography milky way camera shutter speed exposure 500 rule npf rule star trails lens tripod', 'weight-on-other-planets': 'weight on mars moon jupiter gravity planet weight calculator scale mass pull jump', 'magnetic-declination': 'magnetic declination variation compass true north magnetic north bearing inclination dip world magnetic model wmm grid', 'star-chart': 'constellations night sky stars milky way sirius bright star rise set', 'meteor-showers': 'shooting stars perseids geminids', 'mars-meeting-planner': 'mars sol rover light delay',
        'solar-panel-output': 'pv energy kwh sun hours', 'solar-panel-best-tilt': 'best panel tilt angle pv', 'solar-panel-row-spacing': 'row spacing solar farm pitch ground cover ratio pv clearance pivot post height slope', 'unix-timestamp-converter': 'epoch seconds developer'
    };
    function words(t) { return (t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
    function matches(text, q) { return words(q).split(' ').every(function (w) { return !w || (' ' + text).indexOf(' ' + w) >= 0; }); }
    function searchBox(id, label) {
        var box = document.createElement('div'), field = document.createElement('div'), input = document.createElement('input'), none = document.createElement('p');
        box.className = 'calc-search'; field.className = 'calc-search-field';
        input.type = 'search'; input.id = id; input.className = 'form-control'; input.placeholder = 'Search'; input.setAttribute('aria-label', label); input.setAttribute('aria-keyshortcuts', '/'); input.autocomplete = 'off';
        none.className = 'small text-body-secondary calc-search-none mb-0 mt-2'; none.textContent = 'Nothing found. Try another word.'; none.hidden = true; none.setAttribute('aria-live', 'polite');
        field.appendChild(input);                                  /* a magnifier on the left, and the / key on the right while the box is empty */
        field.insertAdjacentHTML('afterbegin', '<svg class="calc-search-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="7"/><path d="M21 21l-6 -6"/></svg>');
        field.insertAdjacentHTML('beforeend', '<kbd class="calc-search-key" aria-hidden="true">/</kbd>');
        box.appendChild(field); box.appendChild(none);
        return { box: box, input: input, none: none };
    }
    var current = pageName(location.pathname), currentCalc = -1;
    for (var i = 0; i < calculators.length; i++) {
        if (pageName(calculators[i][0]) === current) { currentCalc = i; }
    }

    function icon(page) {                                         /* a page's line icon, in the text colour */
        var n = PAGE_ICON[page];
        return n ? '<svg class="ss-ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICON_SHAPES[n] + '</svg>' : '';
    }
    function span(className, text) {
        var s = document.createElement('span');
        s.className = className;
        s.textContent = text;
        return s;
    }

    /* ── Sidebar calculator menu ── */
/*ICONS*/
    /* Page icons: Tabler Icons (MIT licence), drawn as lines in the text colour */
    var ICON_SHAPES = {"aperture":"<path d=\"M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0\"/><path d=\"M3.6 15h10.55\"/><path d=\"M6.551 4.938l3.26 10.034\"/><path d=\"M17.032 4.636l-8.535 6.201\"/><path d=\"M20.559 14.51l-8.535 -6.201\"/><path d=\"M12.257 20.916l3.261 -10.034\"/>","arrows-exchange":"<path d=\"M7 10h14l-4 -4\"/><path d=\"M17 14h-14l4 4\"/>","atom-2":"<path d=\"M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0\"/><path d=\"M12 21l0 .01\"/><path d=\"M3 9l0 .01\"/><path d=\"M21 9l0 .01\"/><path d=\"M8 20.1a9 9 0 0 1 -5 -7.1\"/><path d=\"M16 20.1a9 9 0 0 0 5 -7.1\"/><path d=\"M6.2 5a9 9 0 0 1 11.4 0\"/>","bolt":"<path d=\"M13 3l0 7l6 0l-8 11l0 -7l-6 0l8 -11\"/>","briefcase":"<path d=\"M3 7m0 2a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z\"/><path d=\"M8 7v-2a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v2\"/><path d=\"M12 12l0 .01\"/><path d=\"M3 13a20 20 0 0 0 18 0\"/>","cake":"<path d=\"M3 20h18v-8a3 3 0 0 0 -3 -3h-12a3 3 0 0 0 -3 3v8z\"/><path d=\"M3 14.803c.312 .135 .654 .204 1 .197a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1c.35 .007 .692 -.062 1 -.197\"/><path d=\"M12 4l1.465 1.638a2 2 0 1 1 -3.015 .099l1.55 -1.737z\"/>","calendar":"<path d=\"M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12z\"/><path d=\"M16 3v4\"/><path d=\"M8 3v4\"/><path d=\"M4 11h16\"/><path d=\"M11 15h1\"/><path d=\"M12 15v3\"/>","calendar-plus":"<path d=\"M12.5 21h-6.5a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v5\"/><path d=\"M16 3v4\"/><path d=\"M8 3v4\"/><path d=\"M4 11h16\"/><path d=\"M16 19h6\"/><path d=\"M19 16v6\"/>","calendar-stats":"<path d=\"M11.795 21h-6.795a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v4\"/><path d=\"M18 14v4h4\"/><path d=\"M18 18m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0\"/><path d=\"M15 3v4\"/><path d=\"M7 3v4\"/><path d=\"M3 11h16\"/>","calendar-week":"<path d=\"M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12z\"/><path d=\"M16 3v4\"/><path d=\"M8 3v4\"/><path d=\"M4 11h16\"/><path d=\"M8 14v4\"/><path d=\"M12 14v4\"/><path d=\"M16 14v4\"/>","camera":"<path d=\"M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2\"/><path d=\"M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0\"/>","circle-half-2":"<path d=\"M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0\"/><path d=\"M12 3v18\"/><path d=\"M12 14l7 -7\"/><path d=\"M12 19l8.5 -8.5\"/><path d=\"M12 9l4.5 -4.5\"/>","circles":"<path d=\"M12 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0\"/><path d=\"M6.5 17m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0\"/><path d=\"M17.5 17m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0\"/>","clock":"<path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0\"/><path d=\"M12 7v5l3 3\"/>","clock-edit":"<path d=\"M21 12a9 9 0 1 0 -9.972 8.948c.32 .034 .644 .052 .972 .052\"/><path d=\"M12 7v5l2 2\"/><path d=\"M18.42 15.61a2.1 2.1 0 0 1 2.97 2.97l-3.39 3.42h-3v-3l3.42 -3.39z\"/>","clock-hour-4":"<path d=\"M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0\"/><path d=\"M12 12l3 2\"/><path d=\"M12 7v5\"/>","code":"<path d=\"M7 8l-4 4l4 4\"/><path d=\"M17 8l4 4l-4 4\"/><path d=\"M14 4l-4 16\"/>","coin":"<path d=\"M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0\"/><path d=\"M14.8 9a2 2 0 0 0 -1.8 -1h-2a2 2 0 1 0 0 4h2a2 2 0 1 1 0 4h-2a2 2 0 0 1 -1.8 -1\"/><path d=\"M12 7v10\"/>","compass":"<path d=\"M8 16l2 -6l6 -2l-2 6l-6 2\"/><path d=\"M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0\"/><path d=\"M12 3l0 2\"/><path d=\"M12 19l0 2\"/><path d=\"M3 12l2 0\"/><path d=\"M19 12l2 0\"/>","confetti":"<path d=\"M4 5h2\"/><path d=\"M5 4v2\"/><path d=\"M11.5 4l-.5 2\"/><path d=\"M18 5h2\"/><path d=\"M19 4v2\"/><path d=\"M15 9l-1 1\"/><path d=\"M18 13l2 -.5\"/><path d=\"M18 19h2\"/><path d=\"M19 18v2\"/><path d=\"M14 16.518l-6.518 -6.518l-4.39 9.58a1 1 0 0 0 1.329 1.329l9.579 -4.39z\"/>","gift":"<path d=\"M3 8m0 1a1 1 0 0 1 1 -1h16a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1z\"/><path d=\"M12 8l0 13\"/><path d=\"M19 12v7a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-7\"/><path d=\"M7.5 8a2.5 2.5 0 0 1 0 -5a4.8 8 0 0 1 4.5 5a4.8 8 0 0 1 4.5 -5a2.5 2.5 0 0 1 0 5\"/>","home":"<path d=\"M5 12l-2 0l9 -9l9 9l-2 0\"/><path d=\"M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7\"/><path d=\"M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6\"/>","hourglass":"<path d=\"M6.5 7h11\"/><path d=\"M6.5 17h11\"/><path d=\"M6 20v-2a6 6 0 1 1 12 0v2a1 1 0 0 1 -1 1h-10a1 1 0 0 1 -1 -1z\"/><path d=\"M6 4v2a6 6 0 1 0 12 0v-2a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1z\"/>","infinity":"<path d=\"M9.828 9.172a4 4 0 1 0 0 5.656a10 10 0 0 0 2.172 -2.828a10 10 0 0 1 2.172 -2.828a4 4 0 1 1 0 5.656a10 10 0 0 1 -2.172 -2.828a10 10 0 0 0 -2.172 -2.828\"/>","leaf":"<path d=\"M5 21c.5 -4.5 2.5 -8 7 -10\"/><path d=\"M9 18c6.218 0 10.5 -3.288 11 -12v-2h-4.014c-9 0 -11.986 4 -12 9c0 1 0 3 2 5h3z\"/>","meteor":"<path d=\"M21 3l-5 9h5l-6.891 7.086a6.5 6.5 0 1 1 -8.855 -9.506l7.746 -6.58l-1 5l9 -5z\"/><path d=\"M9.5 14.5m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0\"/>","moon":"<path d=\"M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454z\"/>","moon-2":"<path d=\"M16.418 4.157a8 8 0 0 0 0 15.686\"/><path d=\"M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0\"/>","moon-stars":"<path d=\"M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454z\"/><path d=\"M17 4a2 2 0 0 0 2 2a2 2 0 0 0 -2 2a2 2 0 0 0 -2 -2a2 2 0 0 0 2 -2\"/><path d=\"M19 11h2m-1 -1v2\"/>","mountain":"<path d=\"M3 20h18l-6.921 -14.612a2.3 2.3 0 0 0 -4.158 0l-6.921 14.612z\"/><path d=\"M7.5 11l2 2.5l2.5 -2.5l2 3l2.5 -2\"/>","plane-departure":"<path d=\"M14.639 10.258l4.83 -1.294a2 2 0 1 1 1.035 3.863l-14.489 3.883l-4.45 -5.02l2.897 -.776l2.45 1.414l2.897 -.776l-3.743 -6.244l2.898 -.777l5.675 5.727z\"/><path d=\"M3 21h18\"/>","planet":"<path d=\"M18.816 13.58c2.292 2.138 3.546 4 3.092 4.9c-.745 1.46 -5.783 -.259 -11.255 -3.838c-5.47 -3.579 -9.304 -7.664 -8.56 -9.123c.464 -.91 2.926 -.444 5.803 .805\"/><path d=\"M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0\"/>","rainbow":"<path d=\"M22 17c0 -5.523 -4.477 -10 -10 -10s-10 4.477 -10 10\"/><path d=\"M18 17a6 6 0 1 0 -12 0\"/><path d=\"M14 17a2 2 0 1 0 -4 0\"/>","repeat":"<path d=\"M4 12v-3a3 3 0 0 1 3 -3h13m-3 -3l3 3l-3 3\"/><path d=\"M20 12v3a3 3 0 0 1 -3 3h-13m3 3l-3 -3l3 -3\"/>","road":"<path d=\"M4 19l4 -14\"/><path d=\"M16 5l4 14\"/><path d=\"M12 8v-2\"/><path d=\"M12 13v-2\"/><path d=\"M12 18v-2\"/>","rocket":"<path d=\"M4 13a8 8 0 0 1 7 7a6 6 0 0 0 3 -5a9 9 0 0 0 6 -8a3 3 0 0 0 -3 -3a9 9 0 0 0 -8 6a6 6 0 0 0 -5 3\"/><path d=\"M7 14a6 6 0 0 0 -3 6a6 6 0 0 0 6 -3\"/><path d=\"M15 9m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/>","satellite":"<path d=\"M3.707 6.293l2.586 -2.586a1 1 0 0 1 1.414 0l5.586 5.586a1 1 0 0 1 0 1.414l-2.586 2.586a1 1 0 0 1 -1.414 0l-5.586 -5.586a1 1 0 0 1 0 -1.414z\"/><path d=\"M6 10l-3 3l3 3l3 -3\"/><path d=\"M10 6l3 -3l3 3l-3 3\"/><path d=\"M12 12l1.5 1.5\"/><path d=\"M14.5 17a2.5 2.5 0 0 0 2.5 -2.5\"/><path d=\"M15 21a6 6 0 0 0 6 -6\"/>","scale":"<path d=\"M7 20l10 0\"/><path d=\"M6 6l6 -1l6 1\"/><path d=\"M12 3l0 17\"/><path d=\"M9 12l-3 -6l-3 6a3 3 0 0 0 6 0\"/><path d=\"M21 12l-3 -6l-3 6a3 3 0 0 0 6 0\"/>","shadow":"<path d=\"M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0\"/><path d=\"M13 12h5\"/><path d=\"M13 15h4\"/><path d=\"M13 18h1\"/><path d=\"M13 9h4\"/><path d=\"M13 6h1\"/>","solar-panel":"<path d=\"M4.28 14h15.44a1 1 0 0 0 .97 -1.243l-1.5 -6a1 1 0 0 0 -.97 -.757h-12.44a1 1 0 0 0 -.97 .757l-1.5 6a1 1 0 0 0 .97 1.243z\"/><path d=\"M4 10h16\"/><path d=\"M10 6l-1 8\"/><path d=\"M14 6l1 8\"/><path d=\"M12 14v4\"/><path d=\"M7 18h10\"/>","solar-panel-2":"<path d=\"M8 2a4 4 0 1 0 8 0\"/><path d=\"M4 3h1\"/><path d=\"M19 3h1\"/><path d=\"M12 9v1\"/><path d=\"M17.2 7.2l.707 .707\"/><path d=\"M6.8 7.2l-.7 .7\"/><path d=\"M4.28 21h15.44a1 1 0 0 0 .97 -1.243l-1.5 -6a1 1 0 0 0 -.97 -.757h-12.44a1 1 0 0 0 -.97 .757l-1.5 6a1 1 0 0 0 .97 1.243z\"/><path d=\"M4 17h16\"/><path d=\"M10 13l-1 8\"/><path d=\"M14 13l1 8\"/>","sparkles":"<path d=\"M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm0 -12a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm-7 12a6 6 0 0 1 6 -6a6 6 0 0 1 -6 -6a6 6 0 0 1 -6 6a6 6 0 0 1 6 6z\"/>","stars":"<path d=\"M17.8 19.817l-2.172 1.138a.392 .392 0 0 1 -.568 -.41l.415 -2.411l-1.757 -1.707a.389 .389 0 0 1 .217 -.665l2.428 -.352l1.086 -2.193a.392 .392 0 0 1 .702 0l1.086 2.193l2.428 .352a.39 .39 0 0 1 .217 .665l-1.757 1.707l.414 2.41a.39 .39 0 0 1 -.567 .411l-2.172 -1.138z\"/><path d=\"M6.2 19.817l-2.172 1.138a.392 .392 0 0 1 -.568 -.41l.415 -2.411l-1.757 -1.707a.389 .389 0 0 1 .217 -.665l2.428 -.352l1.086 -2.193a.392 .392 0 0 1 .702 0l1.086 2.193l2.428 .352a.39 .39 0 0 1 .217 .665l-1.757 1.707l.414 2.41a.39 .39 0 0 1 -.567 .411l-2.172 -1.138z\"/><path d=\"M12 9.817l-2.172 1.138a.392 .392 0 0 1 -.568 -.41l.415 -2.411l-1.757 -1.707a.389 .389 0 0 1 .217 -.665l2.428 -.352l1.086 -2.193a.392 .392 0 0 1 .702 0l1.086 2.193l2.428 .352a.39 .39 0 0 1 .217 .665l-1.757 1.707l.414 2.41a.39 .39 0 0 1 -.567 .411l-2.172 -1.138z\"/>","stopwatch":"<path d=\"M5 13a7 7 0 1 0 14 0a7 7 0 0 0 -14 0z\"/><path d=\"M14.5 10.5l-2.5 2.5\"/><path d=\"M17 8l1 -1\"/><path d=\"M14 3h-4\"/>","sun":"<path d=\"M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0\"/><path d=\"M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7\"/>","sun-high":"<path d=\"M14.828 14.828a4 4 0 1 0 -5.656 -5.656a4 4 0 0 0 5.656 5.656z\"/><path d=\"M6.343 17.657l-1.414 1.414\"/><path d=\"M6.343 6.343l-1.414 -1.414\"/><path d=\"M17.657 6.343l1.414 -1.414\"/><path d=\"M17.657 17.657l1.414 1.414\"/><path d=\"M4 12h-2\"/><path d=\"M12 4v-2\"/><path d=\"M20 12h2\"/><path d=\"M12 20v2\"/>","sunrise":"<path d=\"M3 17h1m16 0h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7m-9.7 5.7a4 4 0 0 1 8 0\"/><path d=\"M3 21l18 0\"/><path d=\"M12 9v-6l3 3m-6 0l3 -3\"/>","telescope":"<path d=\"M6 21l6 -5l6 5\"/><path d=\"M12 13v8\"/><path d=\"M3.294 13.678l.166 .281c.52 .88 1.624 1.265 2.605 .91l14.242 -5.165a1.023 1.023 0 0 0 .565 -1.456l-2.62 -4.705a1.087 1.087 0 0 0 -1.447 -.42l-.056 .032l-12.694 7.618c-1.02 .613 -1.357 1.897 -.76 2.905z\"/><path d=\"M14 5l3 5.5\"/>","triangle":"<path d=\"M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0z\"/>","users-group":"<path d=\"M10 13a2 2 0 1 0 4 0a2 2 0 0 0 -4 0\"/><path d=\"M8 21v-1a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v1\"/><path d=\"M15 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0\"/><path d=\"M17 10h2a2 2 0 0 1 2 2v1\"/><path d=\"M5 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0\"/><path d=\"M3 13v-1a2 2 0 0 1 2 -2h2\"/>","world":"<path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0\"/><path d=\"M3.6 9h16.8\"/><path d=\"M3.6 15h16.8\"/><path d=\"M11.5 3a17 17 0 0 0 0 18\"/><path d=\"M12.5 3a17 17 0 0 1 0 18\"/>","world-upload":"<path d=\"M21 12a9 9 0 1 0 -9 9\"/><path d=\"M3.6 9h16.8\"/><path d=\"M3.6 15h8.4\"/><path d=\"M11.578 3a17 17 0 0 0 0 18\"/><path d=\"M12.5 3c1.719 2.755 2.5 5.876 2.5 9\"/><path d=\"M18 21v-7m3 3l-3 -3l-3 3\"/>"};
    var PAGE_ICON = {"world-meeting-planner.html":"users-group","time-zone-converter.html":"world","jet-lag-planner.html":"plane-departure","daylight-saving-dates.html":"clock-edit","mars-meeting-planner.html":"satellite","world-clock-board.html":"clock","event-countdown.html":"confetti","stopwatch.html":"stopwatch","countdown-timer.html":"hourglass","interval-timer.html":"repeat","unix-timestamp-converter.html":"code","time-between-dates.html":"calendar-stats","add-or-subtract-dates.html":"calendar-plus","week-number-of-the-year.html":"calendar-week","age-calculator.html":"cake","age-on-other-planets.html":"gift","working-hours.html":"briefcase","financial-year.html":"coin","calendar-converter.html":"arrows-exchange","calendar.html":"calendar","sunrise-and-sunset.html":"sunrise","golden-hour.html":"camera","rainbow-times.html":"rainbow","sun-and-moon-alignment.html":"mountain","sun-glare-on-the-road.html":"road","shadow-length.html":"shadow","sundial.html":"clock-hour-4","sun-analemma.html":"infinity","sun-path.html":"sun-high","seasons.html":"leaf","moon-phases.html":"moon","stargazing-nights.html":"telescope","supermoons.html":"moon-stars","blue-moons.html":"moon-2","eclipses.html":"circle-half-2","planet-movements.html":"sparkles","conjunctions.html":"circles","jupiters-moons.html":"atom-2","saturns-rings.html":"planet","solar-system.html":"sun","lagrange-points.html":"triangle","launch-to-the-planets.html":"rocket","launch-to-earth-orbit.html":"world-upload","star-chart.html":"stars","magnetic-declination.html":"compass","weight-on-other-planets.html":"scale","astrophoto-exposure.html":"aperture","meteor-showers.html":"meteor","solar-panel-output.html":"bolt","solar-panel-best-tilt.html":"solar-panel","solar-panel-row-spacing.html":"solar-panel-2","eaves-and-overhangs.html":"home"};
    /*/ICONS*/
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
            a.insertAdjacentHTML('afterbegin', icon(calc[0]));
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
            li.setAttribute('data-find', words(calc[1] + ' ' + calc[2] + ' ' + (calc[3] || '') + ' ' + (keys[pageName(calc[0])] || '')));
            li.setAttribute('data-name', words(calc[1]));
            var a = document.createElement('a');
            a.href = calc[0];
            a.className = 'd-flex flex-column px-1 py-3 text-body text-decoration-none';
            a.appendChild(span('fw-medium', calc[1]));
            if (calc[2]) { a.appendChild(span('small text-body-secondary', calc[2])); }
            li.appendChild(a);
            index.appendChild(li);
        });
    }
    if (index) {                                                  /* each page's icon beside its name on the contents page */
        Array.prototype.forEach.call(index.querySelectorAll('a[href] .fw-medium'), function (t) { t.insertAdjacentHTML('afterbegin', icon(t.parentNode.getAttribute('href'))); });
    }
})();
