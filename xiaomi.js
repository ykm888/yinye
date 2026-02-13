"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = require("axios");
const cheerio_1 = require("cheerio");

const searchRows = 20;

axios_1.default.defaults.timeout = 10000;

async function searchBase(query, page, type) {
  const headers = {
    Accept: "application/json, text/javascript, */*; q=0.01",
    "Accept-Encoding": "gzip, deflate, br",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8,en-GB;q=0.7,en-US;q=0.6",
    Connection: "keep-alive",
    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
    Host: "m.music.migu.cn",
    Referer: `https://m.music.migu.cn/v3/search?keyword=${encodeURIComponent(query)}`,
    "Sec-Fetch-Dest": "empty",
    "Sec-Fetch-Mode": "cors",
    "Sec-Fetch-Site": "same-origin",
    "User-Agent": "Mozilla/5.0 (Linux; Android 6.0.1; Moto G (4)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/89.0.4389.114 Mobile Safari/537.36 Edg/89.0.774.68",
    "X-Requested-With": "XMLHttpRequest",
  };
  const params = {
    keyword: query,
    type,
    pgc: page,
    rows: searchRows,
  };
  const data = await axios_1.default.get("https://m.music.migu.cn/migu/remoting/scr_search_tag", {
    headers,
    params,
  });
  return data.data;
}

function musicCanPlayFilter(_) {
  return _.mp3 || _.listenUrl || _.lisQq || _.lisCr;
}

async function searchMusic(query, page) {
  const data = await searchBase(query, page, 2);
  const musics = data.musics.map((_) => ({
    id: _.id,
    artwork: _.cover?.startsWith("//") ? `https:${_.cover}` : _.cover,
    title: _.songName,
    artist: _.artist,
    album: _.albumName,
    url: musicCanPlayFilter(_),
    copyrightId: _.copyrightId,
    singerId: _.singerId,
  }));
  return {
    isEnd: +data.pageNo * searchRows >= data.pgt,
    data: musics,
  };
}

async function searchAlbum(query, page) {
  const data = await searchBase(query, page, 4);
  const albums = data.albums.map((_) => ({
    id: _.id,
    artwork: _.albumPicL?.startsWith("//") ? `https:${_.albumPicL}` : _.albumPicL,
    title: _.title,
    date: _.publishDate,
    artist: (_.singer || []).map((s) => s.name).join(","),
    singer: _.singer,
    fullSongTotal: _.fullSongTotal,
  }));
  return {
    isEnd: +data.pageNo * searchRows >= data.pgt,
    data: albums,
  };
}

async function searchArtist(query, page) {
  const data = await searchBase(query, page, 1);
  const artists = data.artists.map((result) => ({
    name: result.title,
    id: result.id,
    avatar: result.artistPicL?.startsWith("//") ? `https:${result.artistPicL}` : result.artistPicL,
    worksNum: result.songNum,
  }));
  return {
    isEnd: +data.pageNo * searchRows >= data.pgt,
    data: artists,
  };
}

async function searchMusicSheet(query, page) {
  const data = await searchBase(query, page, 6);
  const musicsheet = data.songLists.map((result) => ({
    title: result.name,
    id: result.id,
    artist: result.userName,
    artwork: result.img?.startsWith("//") ? `https:${result.img}` : result.img,
    description: result.intro,
    worksNum: result.musicNum,
    playCount: result.playNum,
  }));
  return {
    isEnd: +data.pageNo * searchRows >= data.pgt,
    data: musicsheet,
  };
}

async function searchLyric(query, page) {
  const data = await searchBase(query, page, 7);
  const lyrics = data.songs.map((result) => ({
    title: result.title,
    id: result.id,
    artist: result.artist,
    artwork: result.cover?.startsWith("//") ? `https:${result.cover}` : result.cover,
    lrc: result.lyrics,
    album: result.albumName,
    copyrightId: result.copyrightId,
  }));
  return {
    isEnd: +data.pageNo * searchRows >= data.pgt,
    data: lyrics,
  };
}

async function getArtistAlbumWorks(artistItem, page) {
  const headers = {
    accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9",
    "accept-encoding": "gzip, deflate, br",
    "accept-language": "zh-CN,zh;q=0.9,en;q=0.8,en-GB;q=0.7,en-US;q=0.6",
    connection: "keep-alive",
    host: "m.music.migu.cn",
    referer: "https://m.music.migu.cn",
    "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0.0.0 Safari/537.36",
    "Cache-Control": "max-age=0",
  };
  const html = (await axios_1.default.get(`https://m.music.migu.cn/v3/music/artist/${artistItem.id}/album?page=${page}`, {
    headers,
  })).data;
  const $ = (0, cheerio_1.load)(html);
  const rawAlbums = $("div.artist-album-list").find("li");
  const albums = [];
  for (let i = 0; i < rawAlbums.length; ++i) {
    const al = $(rawAlbums[i]);
    const artwork = al.find(".thumb-img").attr("data-original");
    albums.push({
      id: al.find(".album-play").attr("data-id"),
      title: al.find(".album-name").text().trim(),
      artwork: artwork?.startsWith("//") ? `https:${artwork}` : artwork,
      date: al.find(".publish-date").text().trim() || "",
      artist: artistItem.name,
    });
  }
  return {
    isEnd: $(".pagination-next").hasClass("disabled"),
    data: albums,
  };
}

async function getArtistWorks(artistItem, page, type) {
  if (type === "music") {
    const headers = {
      Accept: "application/json, text/javascript, */*; q=0.01",
      "Accept-Encoding": "gzip, deflate, br",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8,en-GB;q=0.7,en-US;q=0.6",
      Connection: "keep-alive",
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      Host: "m.music.migu.cn",
      Referer: `https://m.music.migu.cn/migu/l/?s=149&p=163&c=5123&j=l&id=${artistItem.id}`,
      "Sec-Fetch-Dest": "empty",
      "Sec-Fetch-Mode": "cors",
      "Sec-Fetch-Site": "same-origin",
      "User-Agent": "Mozilla/5.0 (Linux; Android 6.0.1; Moto G (4)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/89.0.4389.114 Mobile Safari/537.36 Edg/89.0.774.68",
      "X-Requested-With": "XMLHttpRequest",
    };
    const musicList = (await axios_1.default.get("https://m.music.migu.cn/migu/remoting/cms_artist_song_list_tag", {
      headers,
      params: {
        artistId: artistItem.id,
        pageSize: 20,
        pageNo: page - 1,
      },
    })).data || {};
    return {
      data: (musicList.result?.results || []).map((_) => ({
        id: _.songId,
        artwork: _.picL?.startsWith("//") ? `https:${_.picL}` : _.picL,
        title: _.songName,
        artist: (_.singerName || []).join(", "),
        album: _.albumName,
        url: musicCanPlayFilter(_),
        rawLrc: _.lyricLrc,
        copyrightId: _.copyrightId,
        singerId: _.singerId,
      })),
    };
  } else if (type === "album") {
    return getArtistAlbumWorks(artistItem, page);
  }
  return { data: [] };
}

async function getLyric(musicItem) {
  const headers = {
    Accept: "application/json, text/javascript, */*; q=0.01",
    "Accept-Encoding": "gzip, deflate, br",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8,en-GB;q=0.7,en-US;q=0.6",
    Connection: "keep-alive",
    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
    Host: "m.music.migu.cn",
    Referer: `https://m.music.migu.cn/migu/l/?s=149&p=163&c=5200&j=l&id=${musicItem.copyrightId}`,
    "Sec-Fetch-Dest": "empty",
    "Sec-Fetch-Mode": "cors",
    "Sec-Fetch-Site": "same-origin",
    "User-Agent": "Mozilla/5.0 (Linux; Android 6.0.1; Moto G (4)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/89.0.4389.114 Mobile Safari/537.36 Edg/89.0.774.68",
    "X-Requested-With": "XMLHttpRequest",
  };
  const result = (await axios_1.default.get("https://m.music.migu.cn/migu/remoting/cms_detail_tag", {
    headers,
    params: { cpid: musicItem.copyrightId },
  })).data;
  return {
    rawLrc: result.data?.lyricLrc || "",
  };
}

async function getMusicSheetInfo(sheet, page) {
  const res = (await axios_1.default.get("https://m.music.migu.cn/migumusic/h5/playlist/songsInfo", {
    params: {
      playlistId: sheet.id,
      pageNo: page,
      pageSize: 30,
    },
    headers: {
      Host: "m.music.migu.cn",
      Referer: "https://m.music.migu.cn/v4/music/playlist/",
      "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0.3 Mobile/15E148 Safari/604.1 Edg/113.0.0.0",
    },
  })).data.data;
  if (!res) {
    return { isEnd: true, musicList: [] };
  }
  const isEnd = res.total < 30;
  return {
    isEnd,
    musicList: (res.items || [])
      .filter((item) => item?.fullSong?.vipFlag === 0)
      .map((_) => ({
        id: _.id,
        artwork: _.mediumPic?.startsWith("//") ? `https:${_.mediumPic}` : _.mediumPic,
        title: _.name,
        artist: _.singers?.map(s => s.name).join(", ") || "",
        album: _.album?.albumName || "",
        copyrightId: _.copyrightId,
        singerId: _.singers?.[0]?.id,
      })),
  };
}

async function importMusicSheet(urlLike) {
  let id;
  if (!id) {
    id = (urlLike.match(/https?:\/\/music\.migu\.cn\/v3\/(?:my|music)\/playlist\/([0-9]+)/) || [])[1];
  }
  if (!id) {
    id = (urlLike.match(/https?:\/\/h5\.nf\.migu\.cn\/app\/v4\/p\/share\/playlist\/index.html\?.*id=([0-9]+)/) || [])[1];
  }
  if (!id) {
    id = (urlLike.match(/^\s*(\d+)\s*$/))?.[1];
  }
  if (!id) {
    const tempUrl = (urlLike.match(/(https?:\/\/c\.migu\.cn\/[\S]+)\?/))?.[1];
    if (tempUrl) {
      try {
        const request = (await axios_1.default.get(tempUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36 Edg/109.0.1518.61",
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9",
            host: "c.migu.cn",
          },
          validateStatus(status) {
            return (status >= 200 && status < 300) || status === 403;
          },
        })).request;
        const realpath = request.path || request.responseURL;
        if (realpath) {
          id = (realpath.ma
