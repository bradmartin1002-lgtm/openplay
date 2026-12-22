import type { CategoryKey, SportKey } from './types';

export const CATEGORIES: { key: CategoryKey; label: string }[] = [
  { key: 'all', label: 'All sports' },
  { key: 'soccer', label: 'Soccer' },
  { key: 'football', label: 'Football' },
  { key: 'basketball', label: 'Basketball' },
  { key: 'hockey', label: 'Hockey' },
  { key: 'baseball', label: 'Baseball' },
  { key: 'volleyball', label: 'Volleyball' },
  { key: 'lacrosse', label: 'Lacrosse' },
  { key: 'tennis', label: 'Tennis' },
  { key: 'golf', label: 'Golf' },
  { key: 'mma', label: 'MMA' },
  { key: 'racing', label: 'Motorsport' },
];

export const SPORT_COLORS: Record<SportKey, string> = {
  soccer: '#c9ff3d',
  football: '#ff9147',
  basketball: '#ffb52e',
  hockey: '#58dcff',
  baseball: '#7aa7ff',
  volleyball: '#ffd166',
  lacrosse: '#8be0c8',
  tennis: '#e8ff4d',
  golf: '#5fe398',
  mma: '#ff5f70',
  racing: '#ff66ad',
};

export const SPORT_LABELS: Record<SportKey, string> = {
  soccer: 'Soccer',
  football: 'Football',
  basketball: 'Basketball',
  hockey: 'Hockey',
  baseball: 'Baseball',
  volleyball: 'Volleyball',
  lacrosse: 'Lacrosse',
  tennis: 'Tennis',
  golf: 'Golf',
  mma: 'MMA',
  racing: 'Motorsport',
};

export const QUICK_SEARCHES = ['College basketball', 'NHL', 'Premier League', 'Lakers'];

// Date of the last manual check of every official channel link in this file.
export const CHANNELS_CHECKED = 'December 2026';

export const TV_LOUNGE = {
  name: 'Red Bull TV',
  eyebrow: 'Free TV lounge',
  tagline: 'Action sports, motorsport and outdoor adventure. Live and free, 24/7.',
  hlsUrl:
    'https://3ea22335.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWdiX1JlZEJ1bGxUVl9ITFM/playlist.m3u8',
  pageUrl: 'https://www.redbull.com/int-en/tv/',
  about:
    'Red Bull TV is an official, ad-supported free channel from Red Bull Media House. It is not the selected match. Use the game windows for fixture-specific viewing options.',
};

export interface FreeTvGuide {
  id: string;
  sport: SportKey;
  title: string;
  tag: string;
  region: string;
  description: string;
  url: string;
  linkLabel: string;
  isLounge?: boolean;
}

export const FREE_TV_GUIDES: FreeTvGuide[] = [
  {
    id: 'pwhl',
    sport: 'hockey',
    title: 'PWHL on PWHL.com & YouTube',
    tag: 'Every game free',
    region: 'Worldwide outside Canada',
    description:
      'Every regular-season game streams free on PWHL.com and the league YouTube channel. In Canada, games are free on YouTube when not on a national partner.',
    url: 'https://www.thepwhl.com/en/where-to-watch',
    linkLabel: 'Open PWHL watch guide',
  },
  {
    id: 'redbull',
    sport: 'racing',
    title: 'Red Bull TV',
    tag: 'Live channel · 24/7',
    region: 'Worldwide',
    description:
      'A free live channel for action sports, motorsport and outdoor adventure. Watch it right here in the OpenPlay TV lounge.',
    url: 'https://www.redbull.com/int-en/tv/',
    linkLabel: 'Watch in the lounge',
    isLounge: true,
  },
  {
    id: 'fifa',
    sport: 'soccer',
    title: 'FIFA+',
    tag: 'Selected matches',
    region: 'Varies by country',
    description:
      'Free football matches, replays and highlights from around the world. Free content changes by region and competition.',
    url: 'https://www.fifa.com/en/watch',
    linkLabel: 'Open FIFA+',
  },
  {
    id: 'uefa',
    sport: 'soccer',
    title: 'UEFA.tv',
    tag: 'Selected matches',
    region: 'Varies by country',
    description:
      'Free live youth, women’s and futsal matches, plus selected replays, highlights and competition draws. Top men’s club matches are not shown live here.',
    url: 'https://www.uefa.tv/schedule',
    linkLabel: 'Open UEFA.tv schedule',
  },
  {
    id: 'nwsl',
    sport: 'soccer',
    title: 'NWSL+',
    tag: 'Free with account',
    region: 'US: select matches · Most other countries: all',
    description:
      'Free NWSL streaming with a free account. In the US it carries select live matches, all replays and highlights from every match. Availability differs by country.',
    url: 'https://plus.nwslsoccer.com/',
    linkLabel: 'Open NWSL+',
  },
  {
    id: 'gleague',
    sport: 'basketball',
    title: 'NBA G League on NBA.com',
    tag: 'Selected games',
    region: 'Selected regions',
    description:
      'G League games not carried by a national partner stream free on NBA.com and the NBA app. No League Pass needed.',
    url: 'https://gleague.nba.com/schedule',
    linkLabel: 'Open G League schedule',
  },
  {
    id: 'mlb',
    sport: 'baseball',
    title: 'MLB.TV free game of the day',
    tag: 'In season',
    region: 'Selected regions',
    description:
      'During the MLB season, MLB.TV offers one free game each day. Blackout rules can apply.',
    url: 'https://www.mlb.com/tv',
    linkLabel: 'Open MLB.TV',
  },
  {
    id: 'bbc',
    sport: 'football',
    title: 'BBC Sport & iPlayer',
    tag: 'Free in the UK',
    region: 'United Kingdom',
    description:
      'Free live coverage of events where the BBC holds the rights, plus highlights and reports. A free BBC account may be needed.',
    url: 'https://www.bbc.co.uk/sport',
    linkLabel: 'Open BBC Sport',
  },
  {
    id: 'cbc',
    sport: 'hockey',
    title: 'CBC Gem & CBC TV',
    tag: 'Free in Canada',
    region: 'Canada',
    description:
      'CBC’s free streaming home for CBC TV, news and sport. Some live games and highlights need a free CBC account or TV provider sign-in.',
    url: 'https://gem.cbc.ca/',
    linkLabel: 'Open CBC Gem',
  },
  {
    id: 'sbs',
    sport: 'soccer',
    title: 'SBS On Demand Sport',
    tag: 'Free in Australia',
    region: 'Australia',
    description:
      'Free sport streams, replays and highlights where SBS holds the rights in Australia. Some streams need a free SBS account.',
    url: 'https://www.sbs.com.au/ondemand/sport',
    linkLabel: 'Open SBS On Demand sport',
  },
];

export const FREE_GUIDE_BY_ID = Object.fromEntries(FREE_TV_GUIDES.map((item) => [item.id, item]));

export const SIDEBAR_FREE_IDS = ['pwhl', 'gleague'];

export interface HighlightsChannel {
  id: string;
  sport: SportKey;
  title: string;
  handle: string;
  tag: string;
  note: string;
  url: string;
}

// Official league and tour YouTube channels for free highlights and clips.
export const HIGHLIGHTS_CHANNELS: HighlightsChannel[] = [
  {
    id: 'nfl',
    sport: 'football',
    title: 'NFL on YouTube',
    handle: '@NFL',
    tag: 'Highlights',
    note: 'Game highlights, recaps and NFL Films stories from the official NFL channel.',
    url: 'https://www.youtube.com/@NFL',
  },
  {
    id: 'nba',
    sport: 'basketball',
    title: 'NBA on YouTube',
    handle: '@NBA',
    tag: 'Highlights',
    note: 'Highlights from every NBA game, plus classic clips and features.',
    url: 'https://www.youtube.com/@NBA',
  },
  {
    id: 'wnba',
    sport: 'basketball',
    title: 'WNBA on YouTube',
    handle: '@WNBA',
    tag: 'Highlights',
    note: 'Game highlights, recaps and player features from the WNBA.',
    url: 'https://www.youtube.com/@WNBA',
  },
  {
    id: 'nhl',
    sport: 'hockey',
    title: 'NHL on YouTube',
    handle: '@NHL',
    tag: 'Highlights',
    note: 'Game highlights, recaps and league features from the NHL.',
    url: 'https://www.youtube.com/@NHL',
  },
  {
    id: 'mlb',
    sport: 'baseball',
    title: 'MLB on YouTube',
    handle: '@MLB',
    tag: 'Highlights',
    note: 'Highlights, big plays and classic moments from Major League Baseball.',
    url: 'https://www.youtube.com/@MLB',
  },
  {
    id: 'pwhl',
    sport: 'hockey',
    title: 'PWHL on YouTube',
    handle: '@thepwhlofficial',
    tag: 'Live · Highlights',
    note: 'Free live games outside Canada, plus highlights and clips from the PWHL.',
    url: 'https://www.youtube.com/@thepwhlofficial',
  },
  {
    id: 'nwsl',
    sport: 'soccer',
    title: 'NWSL on YouTube',
    handle: '@NWSLsoccer',
    tag: 'Highlights · Archive',
    note: 'Highlights, clips and past-season archives. Live games and replays are on NWSL+.',
    url: 'https://www.youtube.com/@NWSLsoccer',
  },
  {
    id: 'uefa',
    sport: 'soccer',
    title: 'UEFA on YouTube',
    handle: '@UEFA',
    tag: 'Highlights',
    note: 'Highlights and classic moments from UEFA club and national competitions.',
    url: 'https://www.youtube.com/@UEFA',
  },
  {
    id: 'premierleague',
    sport: 'soccer',
    title: 'Premier League on YouTube',
    handle: '@premierleague',
    tag: 'Highlights',
    note: 'Official match highlights and top plays from the Premier League.',
    url: 'https://www.youtube.com/@premierleague',
  },
  {
    id: 'atp',
    sport: 'tennis',
    title: 'ATP Tour on YouTube',
    handle: '@ATPTour',
    tag: 'Highlights',
    note: 'Match highlights, best points and classic rallies from the ATP Tour.',
    url: 'https://www.youtube.com/@ATPTour',
  },
  {
    id: 'wta',
    sport: 'tennis',
    title: 'WTA on YouTube',
    handle: '@WTA',
    tag: 'Highlights',
    note: 'Match highlights and best moments from the WTA Tour.',
    url: 'https://www.youtube.com/@WTA',
  },
  {
    id: 'pga',
    sport: 'golf',
    title: 'PGA Tour on YouTube',
    handle: '@PGATOUR',
    tag: 'Highlights',
    note: 'Shot highlights, round recaps and features from the PGA Tour.',
    url: 'https://www.youtube.com/@PGATOUR',
  },
  {
    id: 'lpga',
    sport: 'golf',
    title: 'LPGA on YouTube',
    handle: '@LPGA',
    tag: 'Highlights',
    note: 'Highlights and features from the LPGA Tour.',
    url: 'https://www.youtube.com/@LPGA',
  },
  {
    id: 'ufc',
    sport: 'mma',
    title: 'UFC on YouTube',
    handle: '@UFC',
    tag: 'Highlights',
    note: 'Fight highlights, finishes and previews from the UFC.',
    url: 'https://www.youtube.com/@UFC',
  },
  {
    id: 'f1',
    sport: 'racing',
    title: 'Formula 1 on YouTube',
    handle: '@Formula1',
    tag: 'Highlights',
    note: 'Race highlights, qualifying recaps and features from Formula 1.',
    url: 'https://www.youtube.com/@Formula1',
  },
  {
    id: 'nascar',
    sport: 'racing',
    title: 'NASCAR on YouTube',
    handle: '@NASCAR',
    tag: 'Highlights',
    note: 'Race highlights, recaps and features from NASCAR.',
    url: 'https://www.youtube.com/@NASCAR',
  },
];
