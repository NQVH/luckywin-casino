/* ===== LuckyWin - Bắn cá: provider game list, splash screen & demo fish game ===== */
(function () {
  'use strict';

  const modalLayer = document.getElementById('fishProviderModal');
  const splashLayer = document.getElementById('fishSplash');
  const playLayer = document.getElementById('fishPlay');
  if (!modalLayer || !splashLayer || !playLayer) return;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------- Provider & game catalog ---------- */
  const PALETTES = [
    ['#1d4ed8', '#172554'], ['#b45309', '#7c2d12'], ['#7e22ce', '#3b0764'], ['#be123c', '#6b0f2a'],
    ['#0f766e', '#083344'], ['#c2410c', '#7c2d12'], ['#4338ca', '#1e1b4b'], ['#0e7490', '#164e63'],
    ['#15803d', '#052e16'], ['#a21caf', '#4a044e'], ['#0369a1', '#082f49'], ['#be185d', '#500724']
  ];
  const TAGLINES = [
    'Săn cá đổi thưởng cực đã — thưởng 500x!',
    'Bắn cá đỉnh cao — thưởng 800x!',
    'Kho báu đại dương — thưởng 1000x!',
    'Bắn cá thả ga — thưởng 600x!',
    'Săn boss biển sâu — thưởng 1200x!'
  ];

  function autoGames(entries) {
    return entries.map(([name, emoji, tagline], i) => {
      const pal = PALETTES[i % PALETTES.length];
      const shortName = name.split(/\s+/).slice(0, 2).join(' ');
      return {
        name,
        emoji,
        tagline: tagline || TAGLINES[i % TAGLINES.length],
        prize: shortName + ' Prize',
        g1: pal[0],
        g2: pal[1],
        gold: /gold|golden|fortune|king|royal|jackpot/i.test(name)
      };
    });
  }

  const PROVIDERS = {
    jili: {
      name: "JILI FISH",
      games: [
        { name: "Dinosaur Tycoon", icon: "/assets/fish/games/jili/01-dinosaur-tycoon.webp", emoji: "🦖", tagline: "T-Rex vàng Tiền thưởng 1500x!", prize: "Golden T-Rex Prize", g1: "#1f7a45", g2: "#0a3524", gold: true },
        { name: "Dinosaur Tycoon II", icon: "/assets/fish/games/jili/02-dinosaur-tycoon-ii.webp", emoji: "🦕", tagline: "Khủng long bùng nổ — Tiền thưởng 1000x!", prize: "Dino King Prize", g1: "#0f766e", g2: "#0b3b3a", gold: true },
        { name: "Fortune King Jackpot", icon: "/assets/fish/games/jili/03-fortune-king-jackpot.webp", emoji: "👑", tagline: "Vua tài lộc — Jackpot cực khủng!", prize: "Fortune King Prize", g1: "#b45309", g2: "#7c2d12", gold: true },
        { name: "Royal Fishing", icon: "/assets/fish/games/jili/04-royal-fishing.webp", emoji: "🐠", tagline: "Săn cá hoàng gia — thưởng tới 800x!", prize: "Royal Prize", g1: "#1d4ed8", g2: "#172554", gold: true },
        { name: "All-star Fishing", icon: "/assets/fish/games/jili/05-all-star-fishing.webp", emoji: "🌟", tagline: "Bắn cá siêu sao — thưởng 600x!", prize: "All-star Prize", g1: "#7e22ce", g2: "#3b0764", gold: false },
        { name: "Bombing Fishing", icon: "/assets/fish/games/jili/06-bombing-fishing.webp", emoji: "💣", tagline: "Ngư lôi hủy diệt — thưởng 500x!", prize: "Bomb Prize", g1: "#be123c", g2: "#6b0f2a", gold: false },
        { name: "Ocean King Jackpot", icon: "/assets/fish/games/jili/07-ocean-king-jackpot.webp", emoji: "🐳", tagline: "Chúa tể đại dương — Jackpot 2000x!", prize: "Ocean King Prize", g1: "#0e7490", g2: "#164e63", gold: true },
        { name: "JackPot Fishing", icon: "/assets/fish/games/jili/08-jackpot-fishing.webp", emoji: "🎰", tagline: "Vòng quay Jackpot — trúng lớn mỗi ngày!", prize: "Jackpot Prize", g1: "#4338ca", g2: "#1e1b4b", gold: true },
        { name: "Dragon Fortune", icon: "/assets/fish/games/jili/09-dragon-fortune.webp", emoji: "🐉", tagline: "Rồng vàng xuất hiện — thưởng 1200x!", prize: "Dragon Prize", g1: "#c2410c", g2: "#7c2d12", gold: true },
        { name: "Boom Legend", icon: "/assets/fish/games/jili/10-boom-legend.webp", emoji: "💥", tagline: "Huyền thoại nổ hũ — thưởng 900x!", prize: "Boom Prize", g1: "#a21caf", g2: "#4a044e", gold: false },
        { name: "Mega Fishing", icon: "/assets/fish/games/jili/11-mega-fishing.webp", emoji: "🦈", tagline: "Cá mập khổng lồ — thưởng 700x!", prize: "Mega Prize", g1: "#0369a1", g2: "#082f49", gold: false },
        { name: "Happy Fishing", icon: "/assets/fish/games/jili/12-happy-fishing.webp", emoji: "🐡", tagline: "Bắn cá vui nhộn — thưởng 400x!", prize: "Happy Prize", g1: "#be185d", g2: "#500724", gold: false },
      ]
    },
    tp: {
      name: "TP BẮN CÁ",
      bossEmoji: "🎣",
      games: [
        { name: "Cat Fishing", icon: "/assets/fish/games/tp/01-cat-fishing.webp", emoji: "🎣", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Cat Fishing Prize", g1: "#1d4ed8", g2: "#172554", gold: false },
        { name: "Ninja Fishing", icon: "/assets/fish/games/tp/02-ninja-fishing.webp", emoji: "🐟", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Ninja Fishing Prize", g1: "#b45309", g2: "#7c2d12", gold: false },
        { name: "Big Hammer", icon: "/assets/fish/games/tp/03-big-hammer.webp", emoji: "🦈", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Big Hammer Prize", g1: "#7e22ce", g2: "#3b0764", gold: false },
        { name: "Fish Feeder", icon: "/assets/fish/games/tp/04-fish-feeder.webp", emoji: "🐡", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Fish Feeder Prize", g1: "#be123c", g2: "#6b0f2a", gold: false },
        { name: "Twoyeah Jackpot Fishing", icon: "/assets/fish/games/tp/05-twoyeah-jackpot-fishing.webp", emoji: "🐙", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Twoyeah Jackpot Prize", g1: "#0f766e", g2: "#083344", gold: true },
        { name: "Fortune Fishing", icon: "/assets/fish/games/tp/06-fortune-fishing.webp", emoji: "🦑", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Fortune Fishing Prize", g1: "#c2410c", g2: "#7c2d12", gold: true },
        { name: "Make a Killing Fishing", icon: "/assets/fish/games/tp/07-make-a-killing-fishing.webp", emoji: "🐬", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Make a Prize", g1: "#4338ca", g2: "#1e1b4b", gold: false },
        { name: "Ace Fishing", icon: "/assets/fish/games/tp/08-ace-fishing.webp", emoji: "🦀", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Ace Fishing Prize", g1: "#0e7490", g2: "#164e63", gold: false },
        { name: "Pirates Fishing", icon: "/assets/fish/games/tp/09-pirates-fishing.webp", emoji: "🎣", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Pirates Fishing Prize", g1: "#15803d", g2: "#052e16", gold: false },
        { name: "Insect Master", icon: "/assets/fish/games/tp/10-insect-master.webp", emoji: "🐟", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Insect Master Prize", g1: "#a21caf", g2: "#4a044e", gold: false },
        { name: "Dragon Zuma", icon: "/assets/fish/games/tp/11-dragon-zuma.webp", emoji: "🦈", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Dragon Zuma Prize", g1: "#0369a1", g2: "#082f49", gold: true },
        { name: "Zuma's Honor", icon: "/assets/fish/games/tp/12-zuma-s-honor.webp", emoji: "🐡", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Zuma's Honor Prize", g1: "#be185d", g2: "#500724", gold: false },
        { name: "Chill Fishing", icon: "/assets/fish/games/tp/13-chill-fishing.webp", emoji: "🐙", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Chill Fishing Prize", g1: "#1d4ed8", g2: "#172554", gold: false },
        { name: "LongYa Fishing", icon: "/assets/fish/games/tp/14-longya-fishing.webp", emoji: "🦑", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "LongYa Fishing Prize", g1: "#b45309", g2: "#7c2d12", gold: false },
        { name: "Captain Fishing", icon: "/assets/fish/games/tp/15-captain-fishing.webp", emoji: "🐬", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Captain Fishing Prize", g1: "#7e22ce", g2: "#3b0764", gold: false },
        { name: "Split Fishing", icon: "/assets/fish/games/tp/16-split-fishing.webp", emoji: "🦀", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Split Fishing Prize", g1: "#be123c", g2: "#6b0f2a", gold: false },
        { name: "Rich Fishing", icon: "/assets/fish/games/tp/17-rich-fishing.webp", emoji: "🎣", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Rich Fishing Prize", g1: "#0f766e", g2: "#083344", gold: false },
        { name: "Fishing Tycoon", icon: "/assets/fish/games/tp/18-fishing-tycoon.webp", emoji: "🐟", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Fishing Tycoon Prize", g1: "#c2410c", g2: "#7c2d12", gold: false },
        { name: "King Fishing", icon: "/assets/fish/games/tp/19-king-fishing.webp", emoji: "🦈", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "King Fishing Prize", g1: "#4338ca", g2: "#1e1b4b", gold: true },
        { name: "Twoyeah Fishing", icon: "/assets/fish/games/tp/20-twoyeah-fishing.webp", emoji: "🐡", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Twoyeah Fishing Prize", g1: "#0e7490", g2: "#164e63", gold: false },
        { name: "Ocean Lord", icon: "/assets/fish/games/tp/21-ocean-lord.webp", emoji: "🐙", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Ocean Lord Prize", g1: "#15803d", g2: "#052e16", gold: false },
        { name: "Let's Shoot", icon: "/assets/fish/games/tp/22-let-s-shoot.webp", emoji: "🦑", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Let's Shoot Prize", g1: "#a21caf", g2: "#4a044e", gold: false },
        { name: "3 Gods Fishing", icon: "/assets/fish/games/tp/23-3-gods-fishing.webp", emoji: "🐬", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "3 Gods Prize", g1: "#0369a1", g2: "#082f49", gold: false },
        { name: "Dino Hunter", icon: "/assets/fish/games/tp/24-dino-hunter.webp", emoji: "🦀", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Dino Hunter Prize", g1: "#be185d", g2: "#500724", gold: false },
        { name: "Plants vs. Dinos", icon: "/assets/fish/games/tp/25-plants-vs-dinos.webp", emoji: "🎣", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Plants vs. Prize", g1: "#1d4ed8", g2: "#172554", gold: false },
        { name: "Demon Conquered", icon: "/assets/fish/games/tp/26-demon-conquered.webp", emoji: "🐟", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Demon Conquered Prize", g1: "#b45309", g2: "#7c2d12", gold: false },
        { name: "Gods Slash Fish", icon: "/assets/fish/games/tp/27-gods-slash-fish.webp", emoji: "🦈", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Gods Slash Prize", g1: "#7e22ce", g2: "#3b0764", gold: false },
        { name: "Bingo Fishing", icon: "/assets/fish/games/tp/28-bingo-fishing.webp", emoji: "🐡", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Bingo Fishing Prize", g1: "#be123c", g2: "#6b0f2a", gold: false },
      ]
    },
    cq9: {
      name: "CQ9 FISH",
      bossEmoji: "🐉",
      games: [
        { name: "Paradise", icon: "/assets/fish/games/cq9/01-paradise.webp", emoji: "🐉", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Paradise Prize", g1: "#1d4ed8", g2: "#172554", gold: false },
        { name: "Oneshot Fishing", icon: "/assets/fish/games/cq9/02-oneshot-fishing.webp", emoji: "🐟", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Oneshot Fishing Prize", g1: "#b45309", g2: "#7c2d12", gold: false },
        { name: "LuckyFishing", icon: "/assets/fish/games/cq9/03-luckyfishing.webp", emoji: "🦈", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "LuckyFishing Prize", g1: "#7e22ce", g2: "#3b0764", gold: false },
        { name: "Hero Fishing", icon: "/assets/fish/games/cq9/04-hero-fishing.webp", emoji: "🐠", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Hero Fishing Prize", g1: "#be123c", g2: "#6b0f2a", gold: false },
      ]
    },
    bbin: {
      name: "BBIN",
      bossEmoji: "🦈",
      games: [
        { name: "Fishing Master", icon: "/assets/fish/games/bbin/01-fishing-master.webp", emoji: "🦈", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Fishing Master Prize", g1: "#1d4ed8", g2: "#172554", gold: false },
        { name: "RichOcean", icon: "/assets/fish/games/bbin/02-richocean.webp", emoji: "🐟", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "RichOcean Prize", g1: "#b45309", g2: "#7c2d12", gold: false },
      ]
    },
    ka: {
      name: "KA BẮN CÁ",
      bossEmoji: "🐲",
      games: [
        { name: "Truyền thuyết về Khỉ", icon: "/assets/fish/games/ka/01-truyen-thuyet-ve-khi.webp", emoji: "🐲", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Truyền thuyết Prize", g1: "#1d4ed8", g2: "#172554", gold: false },
        { name: "Rồng vàng", icon: "/assets/fish/games/ka/02-rong-vang.webp", emoji: "🐟", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Rồng vàng Prize", g1: "#b45309", g2: "#7c2d12", gold: true },
        { name: "Ngư dân KA", icon: "/assets/fish/games/ka/03-ngu-dan-ka.webp", emoji: "🦈", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Ngư dân Prize", g1: "#7e22ce", g2: "#3b0764", gold: false },
        { name: "Đại dương Huyền bí", icon: "/assets/fish/games/ka/04-dai-duong-huyen-bi.webp", emoji: "🐙", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Đại dương Prize", g1: "#be123c", g2: "#6b0f2a", gold: false },
        { name: "Kẻ hủy diệt quái vật", icon: "/assets/fish/games/ka/05-ke-huy-diet-quai-vat.webp", emoji: "🦀", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Kẻ hủy Prize", g1: "#0f766e", g2: "#083344", gold: false },
        { name: "Yêu Tinh và Động Vật", icon: "/assets/fish/games/ka/06-yeu-tinh-va-dong-vat.webp", emoji: "🐡", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Yêu Tinh Prize", g1: "#c2410c", g2: "#7c2d12", gold: false },
        { name: "Thợ săn tiền thưởng thiên hạ", icon: "/assets/fish/games/ka/07-tho-san-tien-thuong-thien-ha.webp", emoji: "🦑", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Thợ săn Prize", g1: "#4338ca", g2: "#1e1b4b", gold: false },
        { name: "Anh hùng săn", icon: "/assets/fish/games/ka/08-anh-hung-san.webp", emoji: "🐬", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Anh hùng Prize", g1: "#0e7490", g2: "#164e63", gold: false },
        { name: "Dragon City", icon: "/assets/fish/games/ka/09-dragon-city.webp", emoji: "🐲", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Dragon City Prize", g1: "#15803d", g2: "#052e16", gold: true },
        { name: "Biển bị nguyền rủa", icon: "/assets/fish/games/ka/10-bien-bi-nguyen-rua.webp", emoji: "🐟", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Biển bị Prize", g1: "#a21caf", g2: "#4a044e", gold: false },
        { name: "Tấn công vào Cua", icon: "/assets/fish/games/ka/11-tan-cong-vao-cua.webp", emoji: "🦈", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Tấn công Prize", g1: "#0369a1", g2: "#082f49", gold: false },
        { name: "Cá Mập Đối Cthulhu", icon: "/assets/fish/games/ka/12-ca-map-doi-cthulhu.webp", emoji: "🐙", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Cá Mập Prize", g1: "#be185d", g2: "#500724", gold: false },
        { name: "Cai Shen Dao", icon: "/assets/fish/games/ka/13-cai-shen-dao.webp", emoji: "🦀", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Cai Shen Prize", g1: "#1d4ed8", g2: "#172554", gold: false },
        { name: "Cuộc Chiến Robot", icon: "/assets/fish/games/ka/14-cuoc-chien-robot.webp", emoji: "🐡", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Cuộc Chiến Prize", g1: "#b45309", g2: "#7c2d12", gold: false },
        { name: "Rồng bùng nổ", icon: "/assets/fish/games/ka/15-rong-bung-no.webp", emoji: "🦑", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Rồng bùng Prize", g1: "#7e22ce", g2: "#3b0764", gold: false },
        { name: "Đánh Chim Tàu Cướp Biển", icon: "/assets/fish/games/ka/16-danh-chim-tau-cuop-bien.webp", emoji: "🐬", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Đánh Chim Prize", g1: "#be123c", g2: "#6b0f2a", gold: false },
        { name: "Onmyoji", icon: "/assets/fish/games/ka/17-onmyoji.webp", emoji: "🐲", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Onmyoji Prize", g1: "#0f766e", g2: "#083344", gold: false },
        { name: "Quái vật sâu thẳm", icon: "/assets/fish/games/ka/18-quai-vat-sau-tham.webp", emoji: "🐟", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Quái vật Prize", g1: "#c2410c", g2: "#7c2d12", gold: false },
        { name: "Thế Giới của Vua Lùn", icon: "/assets/fish/games/ka/19-the-gioi-cua-vua-lun.webp", emoji: "🦈", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Thế Giới Prize", g1: "#4338ca", g2: "#1e1b4b", gold: true },
        { name: "Thủ Đá Thú", icon: "/assets/fish/games/ka/20-thu-da-thu.webp", emoji: "🐙", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Thủ Đá Prize", g1: "#0e7490", g2: "#164e63", gold: false },
        { name: "Người Sưu Tầm Quái Vật", icon: "/assets/fish/games/ka/21-nguoi-suu-tam-quai-vat.webp", emoji: "🦀", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Người Sưu Prize", g1: "#15803d", g2: "#052e16", gold: false },
        { name: "Nông Trại Động Vật Vui Vẻ", icon: "/assets/fish/games/ka/22-nong-trai-dong-vat-vui-ve.webp", emoji: "🐡", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Nông Trại Prize", g1: "#a21caf", g2: "#4a044e", gold: false },
        { name: "Người Giết Calo", icon: "/assets/fish/games/ka/23-nguoi-giet-calo.webp", emoji: "🦑", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Người Giết Prize", g1: "#0369a1", g2: "#082f49", gold: false },
        { name: "Câu cá động vật", icon: "/assets/fish/games/ka/24-cau-ca-dong-vat.webp", emoji: "🐬", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Câu cá Prize", g1: "#be185d", g2: "#500724", gold: false },
        { name: "Khu Vực Cấm Bay", icon: "/assets/fish/games/ka/25-khu-vuc-cam-bay.webp", emoji: "🐲", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Khu Vực Prize", g1: "#1d4ed8", g2: "#172554", gold: false },
        { name: "Trận chiến dưới biển", icon: "/assets/fish/games/ka/26-tran-chien-duoi-bien.webp", emoji: "🐟", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Trận chiến Prize", g1: "#b45309", g2: "#7c2d12", gold: false },
        { name: "Huyền thoại Erlang", icon: "/assets/fish/games/ka/27-huyen-thoai-erlang.webp", emoji: "🦈", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Huyền thoại Prize", g1: "#7e22ce", g2: "#3b0764", gold: false },
        { name: "Trận Chiến Poseidon", icon: "/assets/fish/games/ka/28-tran-chien-poseidon.webp", emoji: "🐙", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Trận Chiến Prize", g1: "#be123c", g2: "#6b0f2a", gold: false },
        { name: "Lực lượng rồng", icon: "/assets/fish/games/ka/29-luc-luong-rong.webp", emoji: "🦀", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Lực lượng Prize", g1: "#0f766e", g2: "#083344", gold: false },
        { name: "Phù Thuỷ Phép Thuật", icon: "/assets/fish/games/ka/30-phu-thuy-phep-thuat.webp", emoji: "🐡", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Phù Thuỷ Prize", g1: "#c2410c", g2: "#7c2d12", gold: false },
        { name: "Phù Thuỷ Tinh Nghịch", icon: "/assets/fish/games/ka/31-phu-thuy-tinh-nghich.webp", emoji: "🦑", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Phù Thuỷ Prize", g1: "#4338ca", g2: "#1e1b4b", gold: false },
        { name: "Săn Chòm Sao", icon: "/assets/fish/games/ka/32-san-chom-sao.webp", emoji: "🐬", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Săn Chòm Prize", g1: "#0e7490", g2: "#164e63", gold: false },
        { name: "Vua bạch tuộc", icon: "/assets/fish/games/ka/33-vua-bach-tuoc.webp", emoji: "🐲", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Vua bạch Prize", g1: "#15803d", g2: "#052e16", gold: true },
        { name: "Cua Vàng", icon: "/assets/fish/games/ka/34-cua-vang.webp", emoji: "🐟", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Cua Vàng Prize", g1: "#a21caf", g2: "#4a044e", gold: false },
        { name: "Chó phép thuật Go Go", icon: "/assets/fish/games/ka/35-cho-phep-thuat-go-go.webp", emoji: "🦈", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Chó phép Prize", g1: "#0369a1", g2: "#082f49", gold: false },
        { name: "Thợ Săn Shenron", icon: "/assets/fish/games/ka/36-tho-san-shenron.webp", emoji: "🐙", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Thợ Săn Prize", g1: "#be185d", g2: "#500724", gold: false },
        { name: "Sự Mê Mệt sau Bữa Ăn", icon: "/assets/fish/games/ka/37-su-me-met-sau-bua-an.webp", emoji: "🦀", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Sự Mê Prize", g1: "#1d4ed8", g2: "#172554", gold: false },
        { name: "Rồng Ba Đầu", icon: "/assets/fish/games/ka/38-rong-ba-dau.webp", emoji: "🐡", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Rồng Ba Prize", g1: "#b45309", g2: "#7c2d12", gold: false },
        { name: "Cuộc thám hiểm câu cá", icon: "/assets/fish/games/ka/39-cuoc-tham-hiem-cau-ca.webp", emoji: "🦑", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Cuộc thám Prize", g1: "#7e22ce", g2: "#3b0764", gold: false },
        { name: "Truyền thuyết Bạch tuộc", icon: "/assets/fish/games/ka/40-truyen-thuyet-bach-tuoc.webp", emoji: "🐬", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Truyền thuyết Prize", g1: "#be123c", g2: "#6b0f2a", gold: false },
        { name: "Chúa Tể Sâu Thẳm", icon: "/assets/fish/games/ka/41-chua-te-sau-tham.webp", emoji: "🐲", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Chúa Tể Prize", g1: "#0f766e", g2: "#083344", gold: false },
        { name: "Đi Đi Câu Cá", icon: "/assets/fish/games/ka/42-di-di-cau-ca.webp", emoji: "🐟", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Đi Đi Prize", g1: "#c2410c", g2: "#7c2d12", gold: false },
        { name: "Bắn bong bóng", icon: "/assets/fish/games/ka/43-ban-bong-bong.webp", emoji: "🦈", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Bắn bong Prize", g1: "#4338ca", g2: "#1e1b4b", gold: false },
        { name: "Gà Xác Sống", icon: "/assets/fish/games/ka/44-ga-xac-song.webp", emoji: "🐙", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Gà Xác Prize", g1: "#0e7490", g2: "#164e63", gold: false },
        { name: "Người săn tiền cá", icon: "/assets/fish/games/ka/45-nguoi-san-tien-ca.webp", emoji: "🦀", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Người săn Prize", g1: "#15803d", g2: "#052e16", gold: false },
        { name: "Cá Heo Bom", icon: "/assets/fish/games/ka/46-ca-heo-bom.webp", emoji: "🐡", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "Cá Heo Prize", g1: "#a21caf", g2: "#4a044e", gold: false },
        { name: "Truyền Thuyết Nàng Tiên Cá", icon: "/assets/fish/games/ka/47-truyen-thuyet-nang-tien-ca.webp", emoji: "🦑", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "Truyền Thuyết Prize", g1: "#0369a1", g2: "#082f49", gold: false },
        { name: "Thợ Săn Thức Ăn Vui Vẻ", icon: "/assets/fish/games/ka/48-tho-san-thuc-an-vui-ve.webp", emoji: "🐬", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "Thợ Săn Prize", g1: "#be185d", g2: "#500724", gold: false },
        { name: "Tiệc Cá KA", icon: "/assets/fish/games/ka/49-tiec-ca-ka.webp", emoji: "🐲", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "Tiệc Cá Prize", g1: "#1d4ed8", g2: "#172554", gold: false },
        { name: "Đặc Vụ Đặc Biệt", icon: "/assets/fish/games/ka/50-dac-vu-dac-biet.webp", emoji: "🐟", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "Đặc Vụ Prize", g1: "#b45309", g2: "#7c2d12", gold: false },
      ]
    },
    fc: {
      name: "FC FISH",
      bossEmoji: "🦈",
      games: [
        { name: "MONKEY KING FISHING", icon: "/assets/fish/games/fc/01-monkey-king-fishing.webp", emoji: "🦈", tagline: "Săn cá đổi thưởng cực đã — thưởng 500x!", prize: "MONKEY KING Prize", g1: "#1d4ed8", g2: "#172554", gold: true },
        { name: "GODS FORTUNE FISHING", icon: "/assets/fish/games/fc/02-gods-fortune-fishing.webp", emoji: "🐟", tagline: "Bắn cá đỉnh cao — thưởng 800x!", prize: "GODS FORTUNE Prize", g1: "#b45309", g2: "#7c2d12", gold: true },
        { name: "BAO CHUAN FISHING", icon: "/assets/fish/games/fc/03-bao-chuan-fishing.webp", emoji: "🐠", tagline: "Kho báu đại dương — thưởng 1000x!", prize: "BAO CHUAN Prize", g1: "#7e22ce", g2: "#3b0764", gold: false },
        { name: "FIERCE FISHING", icon: "/assets/fish/games/fc/04-fierce-fishing.webp", emoji: "🐡", tagline: "Bắn cá thả ga — thưởng 600x!", prize: "FIERCE FISHING Prize", g1: "#be123c", g2: "#6b0f2a", gold: false },
        { name: "FA CHAI FISHING", icon: "/assets/fish/games/fc/05-fa-chai-fishing.webp", emoji: "🐙", tagline: "Săn boss biển sâu — thưởng 1200x!", prize: "FA CHAI Prize", g1: "#0f766e", g2: "#083344", gold: false },
      ]
    },
    funta: {
      name: 'FUNTA FISH',
      games: autoGames([
        ['Fishing Joy', '🎣', 'Bắn cá vui vẻ — thưởng 600x!'],
        ['Dragon Fishing', '🐉', 'Rồng săn cá — thưởng 1200x!'],
        ['Golden Shark', '🦈', 'Cá mập vàng — thưởng 1000x!'],
        ['Happy Ocean', '🐠', 'Đại dương vui nhộn — thưởng 500x!'],
        ['Lucky Sea', '🍀', 'Biển may mắn — thưởng 700x!'],
        ['Coral Treasure', '🪸', 'San hô kho báu — thưởng 800x!'],
        ['Puffer King', '🐡', 'Vua cá nóc — thưởng 900x!'],
        ['Mermaid Legend', '🧜', 'Truyền thuyết tiên cá — thưởng 1500x!']
      ])
    },
    jdb: {
      name: 'JDB FISH',
      games: autoGames([
        ['Fishing Treasure', '💎', 'Kho báu biển cả — thưởng 1000x!'],
        ['Deep Sea King', '🌊', 'Vua biển sâu — thưởng 1200x!'],
        ['Golden Dragon', '🐲', 'Rồng vàng bắn cá — thưởng 1500x!'],
        ['Ocean Hunter', '🦈', 'Thợ săn đại dương — thưởng 900x!'],
        ['Lucky Crab', '🦀', 'Cua may mắn — thưởng 500x!'],
        ['Coral Fishing', '🪸', 'Câu cá san hô — thưởng 600x!'],
        ['Sea Dragon', '🐉', 'Hải long — thưởng 800x!'],
        ['Pearl Diver', '🦪', 'Thợ lặn ngọc trai — thưởng 700x!']
      ])
    },
  };

  /* ---------- Layer state ---------- */
  const SKIP_KEY = 'lw_fish_skip_splash';
  let providerKey = null;
  let splashState = null;
  let lastTrigger = null;

  function getSkip() {
    try { return localStorage.getItem(SKIP_KEY) === '1'; } catch (_) { return false; }
  }
  function setSkip(val) {
    try { localStorage.setItem(SKIP_KEY, val ? '1' : '0'); } catch (_) { /* ignore */ }
  }
  function updateLock() {
    const isOpen = !modalLayer.hidden || !splashLayer.hidden || !playLayer.hidden;
    document.body.classList.toggle('fish-lock', isOpen);
  }

  /* ---------- Provider modal ---------- */
  function openProvider(key) {
    const prov = PROVIDERS[key];
    if (!prov) return;
    providerKey = key;
    modalLayer.innerHTML =
      '<div class="fish-provider-backdrop" data-provider-close></div>' +
      '<div class="fish-provider-card" role="dialog" aria-modal="true" aria-labelledby="fishProviderTitle">' +
        '<div class="fish-provider-head">' +
          '<h3 id="fishProviderTitle">' + esc(prov.name) + '</h3>' +
          '<button class="fish-provider-close" type="button" data-provider-close aria-label="Đóng">×</button>' +
        '</div>' +
        '<div class="fish-provider-grid">' +
          prov.games.map((g, i) =>
            '<button class="fish-game-card" type="button" data-fish-game="' + i + '">' +
              '<span class="fish-game-ico' + (g.icon ? ' has-icon' : '') + '" style="--g1:' + g.g1 + ';--g2:' + g.g2 + '" aria-hidden="true">' +
                (g.icon ? '<img src="' + g.icon + '" alt="" width="52" height="52" loading="lazy">' : g.emoji) +
              '</span>' +
              '<strong>' + esc(g.name) + '</strong>' +
            '</button>'
          ).join('') +
        '</div>' +
      '</div>';
    modalLayer.hidden = false;
    updateLock();
    const closeBtn = modalLayer.querySelector('.fish-provider-close');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeProvider() {
    modalLayer.hidden = true;
    modalLayer.innerHTML = '';
    updateLock();
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      try { lastTrigger.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
    }
  }

  modalLayer.addEventListener('click', (e) => {
    if (e.target.closest('[data-provider-close]')) {
      closeProvider();
      return;
    }
    const card = e.target.closest('[data-fish-game]');
    if (!card || !providerKey) return;
    const idx = Number(card.dataset.fishGame);
    if (getSkip()) {
      modalLayer.hidden = true;
      modalLayer.innerHTML = '';
      startFishGame(providerKey, idx);
    } else {
      openSplash(providerKey, idx);
    }
  });

  /* ---------- Splash / loading screen ---------- */
  const DIGITS = ['8', '8', '8', '8', '8', '8', '.', '0', '0'];
  const COIN_SPOTS = [
    [-4, 14, 32, -16, 0.2], [9, -6, 30, 14, 0.6], [84, -6, 34, 18, 0.4],
    [97, 32, 30, -20, 0.9], [104, 62, 32, 12, 0.1], [88, 90, 36, -14, 0.7], [58, 99, 30, 8, 1.3],
    [16, 96, 34, -18, 0.5], [2, 70, 30, 16, 1.0], [-2, 42, 28, -10, 1.5],
    [94, 8, 24, 12, 1.2], [76, 16, 24, 10, 0.3], [6, 56, 24, 20, 0.2], [70, 84, 22, -22, 1.4],
    [28, 8, 20, -12, 1.2], [12, 84, 22, 18, 0.8]
  ];

  function sceneCoins() {
    return COIN_SPOTS.map(([x, y, s, r, d]) =>
      '<i class="fish-coin" style="left:' + x + '%;top:' + y + '%;--s:' + s + ';--r:' + r + 'deg;--d:' + d + 's">★</i>'
    ).join('');
  }

  function scenePile() {
    let out = '';
    for (let i = 0; i < 18; i++) {
      const left = (i * 5.8 + Math.sin(i * 2.1) * 3).toFixed(1);
      const bottom = (Math.abs(Math.sin(i * 1.7)) * 15).toFixed(1);
      const size = 16 + (i % 4) * 7;
      out += '<i style="left:' + left + '%;bottom:' + bottom + '%;--ps:' + size + 'px"></i>';
    }
    return out;
  }

  function titleHtml(name) {
    const words = name.trim().split(/\s+/);
    let lines;
    if (words.length <= 2) lines = words;
    else if (words.length === 3) lines = [words[0], words.slice(1).join(' ')];
    else {
      const mid = Math.ceil(words.length / 2);
      lines = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
    }
    return lines.map((line) => '<span>' + esc(line) + '</span>').join('');
  }

  function splashHtml(prov, idx) {
    const g = prov.games[idx];
    const digits = DIGITS.map((d) => (d === '.' ? '<i>.</i>' : '<span>' + d + '</span>')).join('');
    return (
      '<div class="fish-splash-inner">' +
        '<button class="fish-splash-back" type="button" data-splash-back>‹ Danh sách game</button>' +
        '<button class="fish-splash-close" type="button" data-splash-close aria-label="Đóng">✕</button>' +
        '<h2 class="fish-splash-title">' + titleHtml(g.name) + '</h2>' +
        '<div class="fish-splash-stage">' +
          '<button class="fish-splash-arrow prev" type="button" data-splash-prev aria-label="Game trước">' +
            '<svg viewBox="0 0 24 36" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 4 6 18l13 14"/></svg>' +
          '</button>' +
          '<div class="fish-splash-preview">' +
            '<div class="fish-splash-scene" style="--pv1:' + g.g1 + ';--pv2:' + g.g2 + '">' +
              '<span class="fish-scene-kicker">01 Stage <span>▾</span></span>' +
              (g.icon
                ? '<img class="fish-scene-icon' + (g.gold ? ' is-gold' : '') + '" src="' + g.icon + '" alt="" width="120" height="120">'
                : '<span class="fish-scene-emoji' + (g.gold ? ' is-gold' : '') + '">' + g.emoji + '</span>') +
              '<span class="fish-scene-side" aria-hidden="true"><span>🎯</span><span>🪓</span><span>⚡</span><span>🛡️</span></span>' +
              '<div class="fish-scene-prize">' + esc(g.prize) + '</div>' +
              '<div class="fish-scene-digits">' + digits + '</div>' +
              '<div class="fish-scene-pile" aria-hidden="true">' + scenePile() + '</div>' +
            '</div>' +
            '<div class="fish-coin-layer" aria-hidden="true">' + sceneCoins() + '</div>' +
          '</div>' +
          '<button class="fish-splash-arrow next" type="button" data-splash-next aria-label="Game sau">' +
            '<svg viewBox="0 0 24 36" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 4 13 14L5 32"/></svg>' +
          '</button>' +
        '</div>' +
        '<p class="fish-splash-tagline">' + esc(g.tagline) + '</p>' +
        '<div class="fish-splash-count">' + (idx + 1) + ' / ' + prov.games.length + '</div>' +
        '<div class="fish-splash-actions">' +
          '<button class="fish-splash-continue" type="button" data-splash-continue>Tiếp tục</button>' +
          '<label class="fish-splash-skip">' +
            '<input type="checkbox" id="fishSkipSplash"' + (getSkip() ? ' checked' : '') + '>' +
            '<span>Không hiển thị lần sau</span>' +
          '</label>' +
        '</div>' +
      '</div>'
    );
  }

  function renderSplash() {
    if (!splashState) return;
    const prov = PROVIDERS[splashState.key];
    splashLayer.innerHTML = splashHtml(prov, splashState.idx);
  }

  function openSplash(key, idx) {
    const prov = PROVIDERS[key];
    if (!prov) return;
    providerKey = key;
    splashState = { key, idx: ((idx % prov.games.length) + prov.games.length) % prov.games.length };
    renderSplash();
    modalLayer.hidden = true;
    splashLayer.hidden = false;
    updateLock();
    const cont = splashLayer.querySelector('[data-splash-continue]');
    if (cont) cont.focus({ preventScroll: true });
  }

  function stepSplash(delta) {
    if (!splashState) return;
    const total = PROVIDERS[splashState.key].games.length;
    splashState.idx = (splashState.idx + delta + total) % total;
    renderSplash();
    const btn = splashLayer.querySelector(delta < 0 ? '[data-splash-prev]' : '[data-splash-next]');
    if (btn) btn.focus({ preventScroll: true });
  }

  function backToProvider() {
    const key = splashState ? splashState.key : providerKey;
    splashLayer.hidden = true;
    splashLayer.innerHTML = '';
    splashState = null;
    openProvider(key);
  }

  function closeSplashAll() {
    splashLayer.hidden = true;
    splashLayer.innerHTML = '';
    splashState = null;
    modalLayer.hidden = true;
    modalLayer.innerHTML = '';
    updateLock();
  }

  function continueFromSplash() {
    if (!splashState) return;
    const { key, idx } = splashState;
    splashLayer.hidden = true;
    splashLayer.innerHTML = '';
    modalLayer.hidden = true;
    modalLayer.innerHTML = '';
    splashState = null;
    startFishGame(key, idx);
  }

  splashLayer.addEventListener('click', (e) => {
    if (e.target.closest('[data-splash-back]')) { backToProvider(); return; }
    if (e.target.closest('[data-splash-close]')) { closeSplashAll(); return; }
    if (e.target.closest('[data-splash-prev]')) { stepSplash(-1); return; }
    if (e.target.closest('[data-splash-next]')) { stepSplash(1); return; }
    if (e.target.closest('[data-splash-continue]')) { continueFromSplash(); return; }
  });
  splashLayer.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'fishSkipSplash') setSkip(e.target.checked);
  });

  document.addEventListener('keydown', (e) => {
    if (!splashLayer.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); backToProvider(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepSplash(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepSplash(1); }
      return;
    }
    if (!modalLayer.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeProvider(); }
      return;
    }
    if (!playLayer.hidden) {
      if (e.key === 'Escape') {
        e.preventDefault();
        stopFishGame();
      } else if (e.code === 'Space') {
        e.preventDefault();
        activateSkill();
      } else if (e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        toggleAutoFire();
      } else if (e.key >= '1' && e.key <= '4') {
        e.preventDefault();
        setBetLevel(Number(e.key) - 1);
      }
    }
  });

  /* ---------- Trigger wiring (dropdown + homepage lobby) ---------- */
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-fish-provider]');
    if (!trigger) return;
    const key = trigger.dataset.fishProvider;
    if (!PROVIDERS[key]) return;
    e.preventDefault();
    lastTrigger = trigger;
    openProvider(key);
  });

  /* ---------- Playable demo fish game ---------- */
  const canvas = document.getElementById('fishCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const hudCoins = document.getElementById('fishHudCoins');
  const hudCatch = document.getElementById('fishHudCatch');
  const hudCombo = document.getElementById('fishHudCombo');
  const hudComboWrap = document.getElementById('fishHudComboWrap');
  const hudTitle = document.getElementById('fishHudTitle');
  const hudEmoji = document.getElementById('fishHudEmoji');
  const hudStage = document.getElementById('fishHudStage');
  const hudBest = document.getElementById('fishHudBest');
  const hudExit = document.getElementById('fishHudExit');
  const hudAuto = document.getElementById('fishHudAuto');
  const hudSound = document.getElementById('fishHudSound');
  const stageFill = document.getElementById('fishStageFill');
  const stageLabel = document.getElementById('fishStageLabel');
  const stageBanner = document.getElementById('fishStageBanner');
  const stageBannerTitle = document.getElementById('fishStageBannerTitle');
  const stageBannerSub = document.getElementById('fishStageBannerSub');
  const betGroup = document.getElementById('fishBetGroup');
  const skillBtn = document.getElementById('fishSkillBtn');
  const skillPct = document.getElementById('fishSkillPct');
  const refill = document.getElementById('fishRefill');
  const refillBtn = document.getElementById('fishRefillBtn');
  const refillTitle = document.getElementById('fishRefillTitle');
  const refillText = document.getElementById('fishRefillText');
  const hudWallet = document.getElementById('fishHudWallet');
  const hint = document.getElementById('fishPlayHint');
  const skillRail = document.getElementById('fishSkillRail');
  const railFreeze = document.getElementById('fishRailFreeze');
  const railHammer = document.getElementById('fishRailHammer');
  const railStorm = document.getElementById('fishRailStorm');
  const railAuto = document.getElementById('fishRailAuto');
  const freezeSub = document.getElementById('fishFreezeSub');
  const hammerSub = document.getElementById('fishHammerSub');
  const stormSub = document.getElementById('fishStormSub');
  const autoSub = document.getElementById('fishAutoSub');
  if (!canvas || !ctx) return;

  const START_COINS = 10000;
  const BETS = [
    { cost: 100, mult: 1, label: 'x1' },
    { cost: 300, mult: 3, label: 'x3' },
    { cost: 500, mult: 5, label: 'x5' },
    { cost: 1000, mult: 10, label: 'x10' }
  ];
  const FISH_TYPES = [
    { emoji: '🐠', r: 19, speed: [55, 90], reward: 100, weight: 20 },
    { emoji: '🐟', r: 17, speed: [70, 110], reward: 100, weight: 20 },
    { emoji: '🐡', r: 23, speed: [35, 55], reward: 300, weight: 14 },
    { emoji: '🦀', r: 22, speed: [30, 46], reward: 300, weight: 12 },
    { emoji: '🦑', r: 24, speed: [38, 58], reward: 500, weight: 10 },
    { emoji: '🐙', r: 26, speed: [28, 44], reward: 600, weight: 8 },
    { emoji: '🐢', r: 26, speed: [24, 38], reward: 700, weight: 6 },
    { emoji: '🐬', r: 30, speed: [48, 70], reward: 900, weight: 5 },
    { emoji: '🦈', r: 34, speed: [42, 62], reward: 1500, weight: 4 },
    { emoji: '🐳', r: 42, speed: [20, 34], reward: 2500, weight: 2.5 }
  ];
  const FISH_WEIGHT_TOTAL = FISH_TYPES.reduce((s, f) => s + f.weight, 0);
  const DINO_TYPES = [
    { emoji: '🦎', r: 21, speed: [55, 85], reward: 150, weight: 18, filter: 'sepia(1) saturate(5) hue-rotate(-35deg) brightness(0.95)' },
    { emoji: '🦎', r: 22, speed: [50, 80], reward: 180, weight: 14, filter: 'sepia(1) saturate(3.2) hue-rotate(125deg) brightness(1)' },
    { emoji: '🐢', r: 26, speed: [34, 52], reward: 350, weight: 14, filter: 'sepia(0.85) saturate(2.8) hue-rotate(120deg) brightness(0.98)' },
    { emoji: '🦕', r: 31, speed: [26, 42], reward: 600, weight: 10, filter: 'sepia(0.9) saturate(2.6) hue-rotate(65deg) brightness(0.95)' },
    { emoji: '🦕', r: 34, speed: [22, 36], reward: 800, weight: 7, filter: 'sepia(0.85) saturate(2.8) hue-rotate(135deg) brightness(1)' },
    { emoji: '🦅', r: 27, speed: [70, 100], reward: 500, weight: 9, filter: 'sepia(0.8) saturate(2.4) hue-rotate(-10deg) brightness(0.95)' },
    { emoji: '🥚', r: 15, speed: [40, 65], reward: 120, weight: 12, filter: 'sepia(0.85) saturate(1.3) brightness(0.92)' },
    { emoji: '🦖', r: 38, speed: [45, 65], reward: 1400, weight: 4, filter: 'sepia(0.45) hue-rotate(55deg) saturate(1.9) brightness(1)' }
  ];
  const DINO_WEIGHT_TOTAL = DINO_TYPES.reduce((s, f) => s + f.weight, 0);
  const CART_MULTS = [
    { v: 2, w: 22 }, { v: 3, w: 20 }, { v: 5, w: 18 }, { v: 8, w: 14 },
    { v: 10, w: 11 }, { v: 20, w: 8 }, { v: 50, w: 5 }, { v: 208, w: 2 }
  ];
  const CART_WEIGHT_TOTAL = CART_MULTS.reduce((s, c) => s + c.w, 0);
  const BULLET_COLORS = [
    { core: '#ffffff', mid: '#7dd3fc', outer: '#0284c7', glow: '#38bdf8' },
    { core: '#ffffff', mid: '#86efac', outer: '#15803d', glow: '#4ade80' },
    { core: '#fff7c2', mid: '#fde047', outer: '#d97706', glow: '#fbbf24' },
    { core: '#ffffff', mid: '#fdba74', outer: '#dc2626', glow: '#fb923c' }
  ];

  let game = { key: null, idx: 0 };
  let theme = { g1: '#1f7a45', g2: '#0a3524', bossEmoji: '🦖' };
  let running = false;
  let rafId = 0;
  let lastTs = 0;
  let viewW = 0;
  let viewH = 0;
  let dpr = 1;
  let coins = START_COINS;
  let walletMode = false;
  let pendingDelta = 0;
  let syncTimer = 0;
  let syncSending = false;
  let startToken = 0;
  let caught = 0;
  let shots = 0;
  let stage = 1;
  let stageTarget = 8;
  let stageKills = 0;
  let totalWon = 0;
  let best = 0;
  let betLevel = 0;
  let combo = 0;
  let comboTimer = 0;
  let energy = 0;
  let autoFire = false;
  let soundOn = true;
  let fishes = [];
  let bullets = [];
  let particles = [];
  let floats = [];
  let bubbles = [];
  let shockwaves = [];
  let aim = { x: 0, y: 0 };
  let cannon = { x: 0, y: 0 };
  let pointerDown = false;
  let lastShotAt = 0;
  let spawnTimer = 0;
  let bossTimer = 4.5;
  let elapsed = 0;
  let shakeTime = 0;
  let shakePower = 0;
  let bannerTimer = 0;
  let hintTimer = 0;
  let audioCtx = null;
  let dinoMode = false;
  let ally = { x: 0, y: 0, angle: -Math.PI / 2, cd: 1.2 };
  let allyBullets = [];
  let cartTimer = 6;
  let freezeTime = 0;
  let freezeCd = 0;
  let hammerCd = 0;
  let hammerFx = [];

  try {
    soundOn = localStorage.getItem('lw_fish_sound') !== '0';
  } catch (_) { /* ignore */ }

  function playTone(freq, dur, type, vol, toFreq) {
    if (!soundOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (toFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, toFreq), now + dur);
      gain.gain.setValueAtTime(vol || 0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (_) { /* ignore */ }
  }
  const sfx = {
    shoot: () => playTone(680, 0.07, 'triangle', 0.06, 240),
    catch: () => playTone(760, 0.12, 'sine', 0.055, 1320),
    bossHit: () => playTone(190, 0.06, 'square', 0.03, 120),
    bossDown: () => {
      playTone(140, 0.45, 'sawtooth', 0.07, 720);
      playTone(720, 0.5, 'triangle', 0.045, 160);
    },
    bossIn: () => playTone(150, 0.35, 'sawtooth', 0.055, 70),
    stageUp: () => {
      playTone(523, 0.12, 'triangle', 0.055, 660);
      setTimeout(() => playTone(784, 0.14, 'triangle', 0.055, 988), 110);
      setTimeout(() => playTone(1046, 0.2, 'sine', 0.055, 1318), 230);
    },
    skill: () => {
      playTone(220, 0.5, 'sawtooth', 0.07, 1400);
      playTone(80, 0.45, 'sine', 0.09, 40);
    },
    click: () => playTone(520, 0.05, 'square', 0.022, 620),
    error: () => playTone(160, 0.18, 'square', 0.035, 110)
  };

  function fmt(n) {
    return Math.round(n).toLocaleString('vi-VN');
  }
  function currentBet() {
    return BETS[betLevel] || BETS[0];
  }
  function lwUser() {
    return (window.LW && window.LW.user) || null;
  }
  function applyCoins(delta) {
    coins = Math.max(0, coins + delta);
    if (walletMode) {
      pendingDelta += delta;
      scheduleWalletSync();
    }
  }
  function scheduleWalletSync() {
    if (!walletMode || syncTimer) return;
    syncTimer = window.setTimeout(() => {
      syncTimer = 0;
      flushWalletSync(false);
    }, 850);
  }
  async function flushWalletSync(keepalive) {
    if (!walletMode || !lwUser()) return;
    if (syncSending) {
      if (!keepalive) scheduleWalletSync();
      return;
    }
    const delta = Math.round(pendingDelta);
    if (!delta) return;
    pendingDelta -= delta;
    syncSending = true;
    try {
      const res = await fetch('/api/fish/sync', {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: !!keepalive,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'sync failed');
      if (data.balance != null && window.LW && window.LW.applyUser) {
        const cur = lwUser();
        if (cur) window.LW.applyUser(Object.assign({}, cur, { balance: data.balance }));
      }
      const applied = Number(data.applied != null ? data.applied : delta);
      if (applied !== delta) {
        coins = Math.max(0, coins + (applied - delta));
        updateHud();
        if (running && coins < BETS[0].cost) showRefill();
      }
    } catch (_) {
      pendingDelta += delta;
      if (!keepalive) scheduleWalletSync();
    } finally {
      syncSending = false;
      if (pendingDelta && !keepalive) scheduleWalletSync();
    }
  }
  function comboMult() {
    return 1 + Math.min(Math.max(combo - 1, 0), 10) * 0.1;
  }
  function bestKey() {
    return 'lw_fish_best_' + game.key + '_' + game.idx;
  }
  function readBest() {
    try { return Number(localStorage.getItem(bestKey()) || 0) || 0; } catch (_) { return 0; }
  }
  function writeBest() {
    if (totalWon > best) {
      best = totalWon;
      try { localStorage.setItem(bestKey(), String(best)); } catch (_) { /* ignore */ }
    }
  }

  function syncBetUI() {
    if (!betGroup) return;
    betGroup.querySelectorAll('.fish-bet-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.bet) === betLevel);
    });
  }
  function syncAutoUI() {
    if (hudAuto) {
      hudAuto.classList.toggle('active', autoFire);
      hudAuto.setAttribute('aria-pressed', String(autoFire));
    }
    if (railAuto) {
      railAuto.classList.toggle('active', autoFire);
      railAuto.setAttribute('aria-pressed', String(autoFire));
    }
    if (autoSub) autoSub.textContent = autoFire ? 'Bật' : 'Tắt';
  }
  function syncSoundUI() {
    if (hudSound) {
      hudSound.textContent = soundOn ? '🔊' : '🔇';
      hudSound.setAttribute('aria-pressed', String(soundOn));
    }
  }
  function updateSkillUI() {
    if (!skillBtn) return;
    const pct = Math.max(0, Math.min(100, energy));
    if (skillPct) skillPct.textContent = Math.floor(pct) + '%';
    skillBtn.classList.toggle('ready', pct >= 100);
    skillBtn.style.setProperty('--charge', pct + '%');
  }
  function updateHud() {
    if (hudCoins) hudCoins.textContent = fmt(coins);
    if (hudCatch) hudCatch.textContent = fmt(caught);
    if (hudCombo) hudCombo.textContent = 'x' + (Math.round(comboMult() * 10) / 10);
    if (hudComboWrap) hudComboWrap.classList.toggle('hot', combo >= 3);
    if (hudStage) hudStage.textContent = 'Màn ' + stage;
    if (hudBest) hudBest.textContent = 'Kỷ lục ' + fmt(best);
    if (stageLabel) stageLabel.textContent = 'Màn ' + stage + ' · ' + Math.min(stageKills, stageTarget) + '/' + stageTarget;
    if (stageFill) stageFill.style.width = Math.min(100, (stageKills / stageTarget) * 100) + '%';
    updateSkillUI();
    updateRailUI();
  }
  function updateRailUI() {
    if (!skillRail || skillRail.hidden) return;
    if (railFreeze) {
      railFreeze.classList.toggle('cooling', freezeCd > 0);
      const txt = freezeTime > 0 ? Math.ceil(freezeTime) + 's' : freezeCd > 0 ? Math.ceil(freezeCd) + 's' : 'Sẵn sàng';
      if (freezeSub && freezeSub.textContent !== txt) freezeSub.textContent = txt;
    }
    if (railHammer) {
      railHammer.classList.toggle('cooling', hammerCd > 0);
      const txt = hammerCd > 0 ? Math.ceil(hammerCd) + 's' : 'Sẵn sàng';
      if (hammerSub && hammerSub.textContent !== txt) hammerSub.textContent = txt;
    }
    if (railStorm) {
      railStorm.classList.toggle('ready', energy >= 100);
      const txt = Math.floor(Math.max(0, Math.min(100, energy))) + '%';
      if (stormSub && stormSub.textContent !== txt) stormSub.textContent = txt;
    }
    if (railAuto) {
      railAuto.classList.toggle('active', autoFire);
      if (autoSub) {
        const txt = autoFire ? 'Bật' : 'Tắt';
        if (autoSub.textContent !== txt) autoSub.textContent = txt;
      }
    }
  }
  function showBanner(title, sub, tone) {
    if (!stageBanner) return;
    if (stageBannerTitle) stageBannerTitle.textContent = title;
    if (stageBannerSub) stageBannerSub.textContent = sub || '';
    stageBanner.classList.remove('show', 'clear', 'danger');
    void stageBanner.offsetWidth;
    if (tone) stageBanner.classList.add(tone);
    stageBanner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => stageBanner.classList.remove('show'), 2000);
  }
  function shade(hex, factor) {
    const num = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.round(((num >> 16) & 255) * factor));
    const g = Math.min(255, Math.round(((num >> 8) & 255) * factor));
    const b = Math.min(255, Math.round((num & 255) * factor));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function setBetLevel(index) {
    const i = Math.max(0, Math.min(BETS.length - 1, index));
    if (i === betLevel) return;
    betLevel = i;
    syncBetUI();
    sfx.click();
  }
  function toggleAutoFire() {
    if (!running) return;
    autoFire = !autoFire;
    syncAutoUI();
    sfx.click();
  }
  function toggleSound() {
    soundOn = !soundOn;
    try { localStorage.setItem('lw_fish_sound', soundOn ? '1' : '0'); } catch (_) { /* ignore */ }
    syncSoundUI();
    if (soundOn) sfx.click();
  }

  function initBubbles() {
    bubbles = [];
    const count = Math.round(Math.min(30, Math.max(12, viewW / 55)));
    for (let i = 0; i < count; i++) {
      bubbles.push({
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        r: 2 + Math.random() * 7,
        speed: 12 + Math.random() * 26,
        wobble: Math.random() * Math.PI * 2,
        alpha: 0.08 + Math.random() * 0.22
      });
    }
  }

  function resizeCanvas() {
    const rect = playLayer.getBoundingClientRect();
    viewW = Math.max(300, rect.width || window.innerWidth);
    viewH = Math.max(320, rect.height || window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cannon.x = viewW / 2;
    cannon.y = viewH - Math.max(66, Math.min(92, viewH * 0.11));
    positionAlly();
    if (!aim.x || !aim.y) {
      aim.x = viewW / 2;
      aim.y = viewH * 0.42;
    }
    aim.x = Math.min(viewW, Math.max(0, aim.x));
    aim.y = Math.min(viewH, Math.max(0, aim.y));
    if (!bubbles.length) initBubbles();
  }

  function positionAlly() {
    ally.x = viewW - (viewW < 640 ? 58 : Math.max(86, Math.min(120, viewW * 0.09)));
    ally.y = viewH - Math.max(76, Math.min(102, viewH * 0.12));
  }

  function pickFishType() {
    const pool = dinoMode ? DINO_TYPES : FISH_TYPES;
    const total = dinoMode ? DINO_WEIGHT_TOTAL : FISH_WEIGHT_TOTAL;
    let r = Math.random() * total;
    for (const f of pool) {
      r -= f.weight;
      if (r <= 0) return f;
    }
    return pool[0];
  }

  function spawnFish(forceBoss) {
    const boss = !!forceBoss;
    let def;
    if (boss) {
      const hp = 20 + stage * 8;
      def = { emoji: theme.bossEmoji || game.emoji || '🦖', r: Math.min(50, Math.max(36, viewW * 0.046)), speed: [24, 36], reward: 3000, boss: true, hp, maxHp: hp };
    } else {
      def = pickFishType();
    }
    const dir = Math.random() < 0.5 ? 1 : -1;
    const margin = def.r + 24;
    const x = dir > 0 ? -margin : viewW + margin;
    const topPad = viewW < 640 ? 142 : 108;
    const baseY = boss
      ? Math.max(topPad + 100, viewH * 0.3) + Math.random() * Math.max(60, viewH * 0.18)
      : topPad + Math.random() * Math.max(60, viewH * 0.48);
    const speed = def.speed[0] + Math.random() * (def.speed[1] - def.speed[0]);
    fishes.push({
      x,
      baseY,
      y: baseY,
      dir,
      speed,
      emoji: def.emoji,
      r: def.r,
      reward: def.reward,
      filter: def.filter || '',
      boss: !!def.boss,
      hp: def.hp || 0,
      maxHp: def.maxHp || 0,
      wobble: 0.9 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
      born: 0
    });
  }

  function spawnCrystal() {
    if (fishes.some((f) => f.crystal)) return;
    let r = Math.random() * CART_WEIGHT_TOTAL;
    let mult = 2;
    for (const c of CART_MULTS) {
      r -= c.w;
      if (r <= 0) { mult = c.v; break; }
    }
    const dir = Math.random() < 0.5 ? 1 : -1;
    const x = dir > 0 ? -84 : viewW + 84;
    const topPad = viewW < 640 ? 175 : 132;
    const baseY = topPad + 60 + Math.random() * Math.max(50, viewH * 0.18);
    fishes.push({
      x,
      baseY,
      y: baseY,
      dir,
      speed: 34 + Math.random() * 12,
      emoji: '💎',
      r: 42,
      reward: 0,
      boss: false,
      crystal: true,
      mult,
      hp: 0,
      maxHp: 0,
      wobble: 1.1 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      born: 0
    });
  }

  function collectCrystal(f, index, fromAlly) {
    fishes.splice(index, 1);
    const bonus = Math.round(f.mult * currentBet().cost * (fromAlly ? 0.5 : 1));
    applyCoins(bonus);
    totalWon += bonus;
    caught += 1;
    stageKills += 2;
    energy = Math.min(100, energy + (fromAlly ? 8 : 15));
    sfx.bossDown();
    shakeTime = 0.4;
    shakePower = fromAlly ? 8 : 12;
    shockwaves.push({ r: 14, life: 0.5, max: 0.5, color: '#c084fc' });
    spawnBurst(f.x, f.y, fromAlly ? 14 : 26, '#c084fc', 240);
    spawnBurst(f.x, f.y, fromAlly ? 8 : 14, '#22d3ee', 180);
    pushFloat({
      x: viewW / 2,
      y: viewH * 0.3,
      text: '💎 ' + f.mult + 'x  +' + fmt(bonus),
      life: 1.5,
      max: 1.5,
      color: '#fde047',
      big: true
    });
    writeBest();
    updateHud();
  }

  function clampAngle(a) {
    const min = -Math.PI + 0.30;
    const max = -0.30;
    return Math.max(min, Math.min(max, a));
  }
  function currentAngle() {
    return clampAngle(Math.atan2(aim.y - (cannon.y - 16), aim.x - cannon.x));
  }
  function muzzle(angle) {
    return { x: cannon.x + Math.cos(angle) * 54, y: cannon.y - 16 + Math.sin(angle) * 54 };
  }

  function showRefill() {
    pointerDown = false;
    autoFire = false;
    syncAutoUI();
    if (refillTitle) refillTitle.textContent = walletMode ? 'Hết số dư demo!' : 'Hết xu demo!';
    if (refillText) {
      refillText.textContent = walletMode
        ? 'Số dư demo của bạn không đủ để bắn tiếp. Vui lòng nạp thêm coin demo hoặc liên hệ admin.'
        : 'Bạn đã bắn hết 10.000 xu demo.';
    }
    if (refillBtn) refillBtn.textContent = walletMode ? 'Về trang tài khoản' : 'Chơi lại · Nhận 10.000 xu';
    if (refill.hidden) refill.hidden = false;
  }

  function pushFloat(item) {
    floats.push(item);
    if (floats.length > 26) floats.shift();
  }

  function spawnBurst(x, y, count, color, speed) {
    const colors = [color || '#fde047', '#ffffff', '#fbbf24', '#fde047'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * (speed || 180);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.35,
        max: 0.8,
        size: 1.6 + Math.random() * 3,
        color: colors[i % colors.length]
      });
    }
  }

  function fire(now) {
    if (!running) return;
    if (coins < BETS[0].cost) {
      showRefill();
      return;
    }
    if (coins < currentBet().cost) {
      let idx = BETS.length - 1;
      while (idx > 0 && BETS[idx].cost > coins) idx--;
      betLevel = idx;
      syncBetUI();
    }
    if (now - lastShotAt < 160) return;
    lastShotAt = now;
    const bet = currentBet();
    applyCoins(-bet.cost);
    shots += 1;
    updateHud();
    const ang = currentAngle();
    const m = muzzle(ang);
    bullets.push({ x: m.x, y: m.y, vx: Math.cos(ang) * 920, vy: Math.sin(ang) * 920, trail: [], level: betLevel, r: 5.5 + betLevel * 1.3 });
    sfx.shoot();
    const bc = BULLET_COLORS[betLevel];
    for (let i = 0; i < 6; i++) {
      const a = ang + (Math.random() - 0.5) * 0.9;
      particles.push({
        x: m.x,
        y: m.y,
        vx: Math.cos(a) * (90 + Math.random() * 150),
        vy: Math.sin(a) * (90 + Math.random() * 150),
        life: 0.22,
        max: 0.22,
        size: 2 + Math.random() * 2,
        color: bc.mid
      });
    }
  }

  function catchFish(f, index, fromSkill, fromAlly) {
    fishes.splice(index, 1);
    const mult = currentBet().mult;
    const stageFactor = 1 + (stage - 1) * 0.1;
    const reward = Math.round(f.reward * mult * stageFactor * (fromAlly ? 0.7 : 1));
    if (!fromAlly) {
      if (comboTimer > 0) combo += 1; else combo = 1;
      comboTimer = 2.4;
    }
    const bonus = fromAlly ? 0 : Math.round(reward * (comboMult() - 1));
    const total = reward + bonus;
    applyCoins(total);
    totalWon += total;
    caught += 1;
    if (f.boss) {
      stageKills += 3;
      if (!fromAlly) energy = Math.min(100, energy + 25);
      sfx.bossDown();
      shakeTime = 0.5;
      shakePower = 16;
      shockwaves.push({ r: 14, life: 0.55, max: 0.55, color: '#fde047' });
      spawnBurst(f.x, f.y, 34, '#fde047', 260);
      pushFloat({
        x: Math.min(viewW - 70, Math.max(70, f.x)),
        y: f.y - 18,
        text: '+' + fmt(total),
        life: 1.35,
        max: 1.35,
        color: '#fde047',
        big: true
      });
    } else {
      stageKills += 1;
      if (!fromSkill && !fromAlly) energy = Math.min(100, energy + 4);
      sfx.catch();
      spawnBurst(f.x, f.y, fromSkill ? 5 : 10, fromAlly ? '#fdba74' : '#fde047');
      if (!fromSkill) {
        pushFloat({
          x: Math.min(viewW - 44, Math.max(44, f.x)),
          y: f.y - 8,
          text: '+' + fmt(total),
          life: 1.0,
          max: 1.0,
          color: fromAlly ? '#fdba74' : '#fef08a'
        });
        if (bonus > 0) {
          pushFloat({
            x: Math.min(viewW - 56, Math.max(56, f.x + 26)),
            y: f.y - 34,
            text: 'COMBO +' + fmt(bonus),
            life: 0.9,
            max: 0.9,
            color: '#f9a8d4'
          });
        }
      }
    }
    writeBest();
    updateHud();
  }

  function hitTarget(f, idx, fromAlly) {
    if (f.boss && f.hp > 0) {
      const dmg = fromAlly ? 1 : 1 + betLevel;
      f.hp -= dmg;
      if (!fromAlly) energy = Math.min(100, energy + 2);
      spawnBurst(f.x, f.y - 6, 5, '#fbbf24', 130);
      pushFloat({
        x: f.x + (Math.random() - 0.5) * 52,
        y: f.y - f.r * 0.4,
        text: '-' + dmg,
        life: 0.5,
        max: 0.5,
        color: fromAlly ? '#fdba74' : '#fca5a5'
      });
      sfx.bossHit();
      if (f.hp <= 0) catchFish(f, idx, false, fromAlly);
      else updateSkillUI();
    } else {
      catchFish(f, idx, false, fromAlly);
    }
  }

  function useFreeze() {
    if (!running || !dinoMode) return;
    if (freezeCd > 0) { sfx.error(); return; }
    freezeTime = 3;
    freezeCd = 12;
    playTone(820, 0.35, 'sine', 0.055, 1700);
    pushFloat({ x: viewW / 2, y: viewH * 0.22, text: '❄️ KHÓA MỤC TIÊU!', life: 1.15, max: 1.15, color: '#bae6fd', big: true });
    updateRailUI();
  }

  function useHammer() {
    if (!running || !dinoMode) return;
    if (hammerCd > 0) { sfx.error(); return; }
    let target = null;
    for (const f of fishes) {
      if (f.crystal) continue;
      if (f.x < -f.r || f.x > viewW + f.r) continue;
      if (f.boss) { target = f; break; }
      if (!target || f.reward > target.reward) target = f;
    }
    if (!target) { sfx.error(); return; }
    hammerCd = 8;
    hammerFx.push({ x: target.x, y: target.y, t: 0, max: 0.5 });
    playTone(120, 0.28, 'square', 0.06, 60);
    shakeTime = 0.3;
    shakePower = 8;
    const idx = fishes.indexOf(target);
    if (idx >= 0) {
      if (target.boss) {
        const dmg = 18 + stage * 3;
        target.hp -= dmg;
        spawnBurst(target.x, target.y, 16, '#fde047', 200);
        if (target.hp <= 0) catchFish(target, idx);
        else pushFloat({ x: target.x, y: target.y - target.r * 0.4, text: '-' + dmg, life: 0.8, max: 0.8, color: '#fca5a5' });
      } else {
        catchFish(target, idx);
      }
    }
    updateRailUI();
  }

  function updateAlly(dt) {
    if (!dinoMode || !running) return;
    ally.cd -= dt;
    if (ally.cd > 0) return;
    let target = null;
    let bestD = Infinity;
    for (const f of fishes) {
      if (f.x < -30 || f.x > viewW + 30) continue;
      const dx = f.x - ally.x;
      const dy = f.y - (ally.y - 12);
      if (dy > -24) continue;
      const d = dx * dx + dy * dy;
      const weight = f.crystal ? d * 0.4 : f.boss ? d * 0.5 : d;
      if (weight < bestD) { bestD = weight; target = f; }
    }
    if (!target) { ally.cd = 0.3; return; }
    const ang = Math.atan2(target.y - (ally.y - 12), target.x - ally.x);
    ally.angle = ang;
    const mx = ally.x + Math.cos(ang) * 34;
    const my = ally.y - 12 + Math.sin(ang) * 34;
    allyBullets.push({ x: mx, y: my, vx: Math.cos(ang) * 780, vy: Math.sin(ang) * 780, r: 4.5, trail: [] });
    playTone(460, 0.05, 'triangle', 0.018, 260);
    ally.cd = 1.1 + Math.random() * 0.5;
  }

  function activateSkill() {
    if (!running || playLayer.hidden) return;
    if (energy < 100) {
      sfx.error();
      return;
    }
    energy = 0;
    updateSkillUI();
    sfx.skill();
    shakeTime = 0.55;
    shakePower = 14;
    shockwaves.push({ r: 10, life: 0.7, max: 0.7, color: '#fde047' });
    const coinsBefore = coins;
    const bossIdx = fishes.findIndex((f) => f.boss);
    if (bossIdx >= 0) {
      const boss = fishes[bossIdx];
      const dmg = 16 + stage * 3;
      boss.hp -= dmg;
      spawnBurst(boss.x, boss.y, 20, '#fde047', 220);
      if (boss.hp <= 0) {
        catchFish(boss, bossIdx);
      } else {
        pushFloat({ x: boss.x, y: boss.y - boss.r * 0.4, text: '-' + dmg, life: 0.8, max: 0.8, color: '#fca5a5' });
      }
    }
    for (let i = fishes.length - 1; i >= 0; i--) {
      const f = fishes[i];
      if (f && !f.boss) catchFish(f, i, true);
    }
    const skillGain = coins - coinsBefore;
    if (skillGain > 0) {
      pushFloat({
        x: viewW / 2,
        y: viewH * 0.42,
        text: '+' + fmt(skillGain),
        life: 1.5,
        max: 1.5,
        color: '#fde047',
        big: true
      });
    }
    updateHud();
  }

  function stageNext() {
    const bonus = Math.round(400 * currentBet().mult * stage);
    applyCoins(bonus);
    totalWon += bonus;
    writeBest();
    const prev = stage;
    stage += 1;
    stageKills = 0;
    stageTarget = 6 + stage * 2;
    bossTimer = Math.min(bossTimer > 0 ? bossTimer : 2.5, 2.5);
    sfx.stageUp();
    shakeTime = 0.25;
    shakePower = 6;
    showBanner('MÀN ' + prev + ' HOÀN THÀNH!', '+' + fmt(bonus) + ' xu thưởng màn · Chuyển sang màn ' + stage, 'clear');
    const rain = ['#fde047', '#fbbf24', '#fff7c2'];
    for (let i = 0; i < 30; i++) {
      particles.push({
        x: Math.random() * viewW,
        y: -10 - Math.random() * 70,
        vx: (Math.random() - 0.5) * 80,
        vy: 120 + Math.random() * 160,
        life: 1.4,
        max: 1.4,
        size: 2 + Math.random() * 3,
        color: rain[i % rain.length]
      });
    }
    updateHud();
  }

  function autoAim() {
    let target = null;
    let bestScore = Infinity;
    for (const f of fishes) {
      const dx = f.x - cannon.x;
      const dy = f.y - (cannon.y - 16);
      if (dy > -36) continue;
      const d = dx * dx + dy * dy;
      const weight = f.crystal ? d * 0.35 : f.boss ? d * 0.45 : d;
      if (weight < bestScore) {
        bestScore = weight;
        target = f;
      }
    }
    if (target) {
      aim.x = target.x;
      aim.y = target.y;
    }
  }

  function update(dt, now) {
    elapsed += dt;
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        combo = 0;
        updateHud();
      }
    }
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (dinoMode) {
      if (freezeCd > 0) freezeCd = Math.max(0, freezeCd - dt);
      if (hammerCd > 0) hammerCd = Math.max(0, hammerCd - dt);
      if (freezeTime > 0) freezeTime = Math.max(0, freezeTime - dt);
      for (let i = hammerFx.length - 1; i >= 0; i--) {
        hammerFx[i].t += dt;
        if (hammerFx[i].t >= hammerFx[i].max) hammerFx.splice(i, 1);
      }
      cartTimer -= dt;
      if (cartTimer <= 0 && !fishes.some((f) => f.crystal)) {
        spawnCrystal();
        cartTimer = 14 + Math.random() * 8;
      }
      if (freezeTime <= 0) updateAlly(dt);
      updateRailUI();
    }
    if (pointerDown) fire(now);
    if (autoFire) {
      autoAim();
      fire(now);
    }

    for (const b of bubbles) {
      b.y -= b.speed * dt;
      b.x += Math.sin(elapsed * 1.2 + b.wobble) * 8 * dt;
      if (b.y < -20) {
        b.y = viewH + 20;
        b.x = Math.random() * viewW;
      }
    }

    spawnTimer -= dt;
    if (spawnTimer <= 0 && fishes.length < 17) {
      spawnFish(false);
      spawnTimer = Math.max(0.22, 0.42 - stage * 0.015) + Math.random() * 0.42;
    }
    bossTimer -= dt;
    if (bossTimer <= 0 && !fishes.some((f) => f.boss)) {
      spawnFish(true);
      bossTimer = 20 + Math.random() * 8;
      showBanner(
        dinoMode ? '🦖 BOSS KHỦNG LONG!' : '👑 BOSS XUẤT HIỆN!',
        dinoMode ? 'Hạ gục T-Rex vàng để nhận thưởng lớn!' : 'Hạ gục boss để nhận thưởng lớn!',
        'danger'
      );
      sfx.bossIn();
    }

    if (freezeTime <= 0) {
      for (let i = fishes.length - 1; i >= 0; i--) {
        const f = fishes[i];
        f.x += f.dir * f.speed * dt;
        f.phase += dt * f.wobble;
        f.y = f.baseY + Math.sin(f.phase) * 14;
        f.born += dt;
        if ((f.dir > 0 && f.x > viewW + f.r + 40) || (f.dir < 0 && f.x < -f.r - 40)) {
          fishes.splice(i, 1);
        }
      }
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 6) b.trail.shift();
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -30 || b.x > viewW + 30 || b.y < -30 || b.y > viewH + 30) {
        bullets.splice(i, 1);
        continue;
      }
      let hit = false;
      for (let j = fishes.length - 1; j >= 0; j--) {
        const f = fishes[j];
        const dx = f.x - b.x;
        const dy = f.y - b.y;
        const rr = f.r * 0.84 + (b.r || 5.5);
        if (dx * dx + dy * dy <= rr * rr) {
          if (f.crystal) collectCrystal(f, j, false);
          else hitTarget(f, j);
          hit = true;
          break;
        }
      }
      if (hit) bullets.splice(i, 1);
    }

    for (let i = allyBullets.length - 1; i >= 0; i--) {
      const b = allyBullets[i];
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 5) b.trail.shift();
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -30 || b.x > viewW + 30 || b.y < -30 || b.y > viewH + 30) {
        allyBullets.splice(i, 1);
        continue;
      }
      let hit = false;
      for (let j = fishes.length - 1; j >= 0; j--) {
        const f = fishes[j];
        const dx = f.x - b.x;
        const dy = f.y - b.y;
        const rr = f.r * 0.84 + b.r;
        if (dx * dx + dy * dy <= rr * rr) {
          if (f.crystal) collectCrystal(f, j, true);
          else hitTarget(f, j, true);
          hit = true;
          break;
        }
      }
      if (hit) allyBullets.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy = p.vy * 0.96 + 120 * dt;
    }

    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life -= dt;
      if (f.life <= 0) { floats.splice(i, 1); continue; }
      f.y -= 46 * dt;
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.life -= dt;
      s.r += dt * Math.max(viewW, viewH) * 1.15;
      if (s.life <= 0) shockwaves.splice(i, 1);
    }

    if (stageKills >= stageTarget) stageNext();
  }

  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, viewH);
    g.addColorStop(0, '#031633');
    g.addColorStop(0.45, shade(theme.g2, 0.6));
    g.addColorStop(1, theme.g1);
    ctx.fillStyle = g;
    ctx.fillRect(-40, -40, viewW + 80, viewH + 80);

    ctx.save();
    ctx.globalAlpha = 0.1;
    for (let i = 0; i < 3; i++) {
      const bx = viewW * (0.25 + i * 0.25) + Math.sin(elapsed * 0.3 + i) * 30;
      ctx.beginPath();
      ctx.moveTo(bx - 30, 0);
      ctx.lineTo(bx + 30, 0);
      ctx.lineTo(bx + 130, viewH * 0.8);
      ctx.lineTo(bx - 130, viewH * 0.8);
      ctx.closePath();
      ctx.fillStyle = '#93c5fd';
      ctx.fill();
    }
    ctx.restore();

    const sand = ctx.createLinearGradient(0, viewH - 120, 0, viewH);
    sand.addColorStop(0, 'rgba(2, 12, 30, 0)');
    sand.addColorStop(1, 'rgba(2, 10, 24, 0.85)');
    ctx.fillStyle = sand;
    ctx.fillRect(-40, viewH - 120, viewW + 80, 160);

    ctx.save();
    ctx.fillStyle = 'rgba(6, 78, 59, 0.45)';
    for (let i = 0; i < 7; i++) {
      const sx = (i / 6) * viewW + (i % 2 ? 18 : -10);
      const sway = Math.sin(elapsed * 1.1 + i) * 14;
      ctx.beginPath();
      ctx.moveTo(sx - 14, viewH);
      ctx.quadraticCurveTo(sx - 6 + sway, viewH - 55, sx + sway, viewH - 108 - (i % 3) * 14);
      ctx.quadraticCurveTo(sx + 8 + sway, viewH - 55, sx + 16, viewH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    for (const b of bubbles) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(186, 230, 253, ' + b.alpha + ')';
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, ' + (b.alpha + 0.12) + ')';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawDinoBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, viewH);
    g.addColorStop(0, '#7ec8e3');
    g.addColorStop(0.12, '#8fd3c0');
    g.addColorStop(0.24, '#3f8f5c');
    g.addColorStop(0.55, '#246b46');
    g.addColorStop(1, '#123f2b');
    ctx.fillStyle = g;
    ctx.fillRect(-40, -40, viewW + 80, viewH + 80);

    ctx.save();
    ctx.fillStyle = 'rgba(30, 80, 60, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-40, viewH * 0.27);
    for (let i = 0; i <= 6; i++) {
      const x = -40 + (viewW + 80) * (i / 6);
      const h = viewH * (0.15 + 0.06 * Math.sin(i * 1.7 + 0.6));
      ctx.quadraticCurveTo(x - (viewW + 80) / 12, h, x, viewH * 0.27);
    }
    ctx.lineTo(viewW + 40, viewH * 0.45);
    ctx.lineTo(-40, viewH * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    const rock = ctx.createLinearGradient(0, 0, 0, viewH * 0.55);
    rock.addColorStop(0, '#8b9995');
    rock.addColorStop(1, '#414d4a');
    ctx.fillStyle = rock;
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.lineTo(viewW * 0.13, 0);
    ctx.lineTo(viewW * 0.17, viewH * 0.14);
    ctx.lineTo(viewW * 0.09, viewH * 0.25);
    ctx.lineTo(viewW * 0.12, viewH * 0.42);
    ctx.lineTo(viewW * 0.04, viewH * 0.52);
    ctx.lineTo(-40, viewH * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(viewW + 40, 0);
    ctx.lineTo(viewW * 0.87, 0);
    ctx.lineTo(viewW * 0.82, viewH * 0.13);
    ctx.lineTo(viewW * 0.9, viewH * 0.24);
    ctx.lineTo(viewW * 0.85, viewH * 0.4);
    ctx.lineTo(viewW * 0.94, viewH * 0.5);
    ctx.lineTo(viewW + 40, viewH * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(viewW * 0.08, viewH * 0.06);
    ctx.lineTo(viewW * 0.12, viewH * 0.22);
    ctx.lineTo(viewW * 0.07, viewH * 0.36);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(viewW * 0.93, viewH * 0.05);
    ctx.lineTo(viewW * 0.88, viewH * 0.2);
    ctx.lineTo(viewW * 0.92, viewH * 0.34);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    for (let i = 0; i < 7; i++) {
      const x = viewW * (0.08 + i * 0.14) + Math.sin(i * 2.3) * 22;
      const baseY = viewH * 0.24 + (i % 2) * 24;
      const r = 26 + (i % 3) * 9;
      ctx.fillStyle = '#5b3a21';
      ctx.fillRect(x - 6, baseY, 12, 70);
      ctx.fillStyle = i % 2 ? '#2f8a4c' : '#3b9b57';
      ctx.beginPath();
      ctx.arc(x, baseY - 6, r, 0, Math.PI * 2);
      ctx.arc(x - r * 0.75, baseY + 12, r * 0.7, 0, Math.PI * 2);
      ctx.arc(x + r * 0.75, baseY + 12, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.beginPath();
      ctx.arc(x - r * 0.25, baseY - r * 0.35, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.fillStyle = 'rgba(120, 96, 52, 0.32)';
    const patches = [[0.25, 0.62, 90, 24], [0.72, 0.58, 110, 26], [0.5, 0.82, 120, 28], [0.86, 0.78, 70, 20], [0.12, 0.8, 76, 22]];
    for (const [px, py, rx, ry] of patches) {
      ctx.beginPath();
      ctx.ellipse(viewW * px, viewH * py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.fillStyle = 'rgba(10, 46, 28, 0.9)';
    for (let i = 0; i < 12; i++) {
      const gx = (i / 11) * viewW + (i % 2 ? 12 : -12);
      const gr = 18 + (i % 3) * 8;
      ctx.beginPath();
      ctx.ellipse(gx, viewH + 4, gr * 1.6, gr, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    for (const b of bubbles) {
      const fy = ((b.y + elapsed * 12) % viewH);
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(elapsed * 2 + b.wobble);
      ctx.fillStyle = b.r > 5 ? '#fde68a' : '#bbf7d0';
      ctx.beginPath();
      ctx.arc(b.x, fy, Math.max(1.5, b.r * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const vg = ctx.createRadialGradient(viewW / 2, viewH * 0.5, Math.min(viewW, viewH) * 0.32, viewW / 2, viewH * 0.5, Math.max(viewW, viewH) * 0.72);
    vg.addColorStop(0, 'rgba(2, 10, 20, 0)');
    vg.addColorStop(1, 'rgba(2, 10, 20, 0.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(-40, -40, viewW + 80, viewH + 80);
  }

  function drawCrystalCart(f) {
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5 + f.phase);
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.25 * pulse;
    const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 68);
    aura.addColorStop(0, 'rgba(216, 180, 254, 0.85)');
    aura.addColorStop(0.55, 'rgba(139, 92, 246, 0.35)');
    aura.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    function gem(cx, cy, w, h, c1, c2) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - h / 2);
      ctx.lineTo(cx + w / 2, cy - h * 0.14);
      ctx.lineTo(cx + w * 0.3, cy + h / 2);
      ctx.lineTo(cx - w * 0.3, cy + h / 2);
      ctx.lineTo(cx - w / 2, cy - h * 0.14);
      ctx.closePath();
      const gr = ctx.createLinearGradient(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
      gr.addColorStop(0, c1);
      gr.addColorStop(1, c2);
      ctx.fillStyle = gr;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - h / 2);
      ctx.lineTo(cx - w * 0.16, cy - h * 0.1);
      ctx.lineTo(cx + w * 0.04, cy + h * 0.2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.save();
    ctx.shadowColor = 'rgba(192, 132, 252, 0.8)';
    ctx.shadowBlur = 18;
    gem(-22, 2, 20, 34, '#67e8f9', '#0ea5e9');
    gem(22, 0, 22, 38, '#f0abfc', '#a855f7');
    gem(0, -10, 30, 52, '#e9d5ff', '#7c3aed');
    gem(-7, 14, 16, 26, '#a5f3fc', '#22d3ee');
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    const wood = ctx.createLinearGradient(0, 8, 0, 40);
    wood.addColorStop(0, '#b45309');
    wood.addColorStop(1, '#6b3410');
    ctx.fillStyle = wood;
    roundRectPath(-34, 12, 68, 30, 7);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    roundRectPath(-34, 12, 68, 30, 7);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-34, 23);
    ctx.lineTo(34, 23);
    ctx.moveTo(-34, 33);
    ctx.lineTo(34, 33);
    ctx.stroke();
    for (const wx of [-21, 21]) {
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(wx, 44, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(wx, 44, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) {
      const a = elapsed * 2.2 + i * 1.3 + f.phase;
      const r = 40 + (i % 2) * 18;
      ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(a * 2));
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a * 1.3) * 28 - 4, 2 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const badge = f.mult + 'x';
    ctx.save();
    ctx.font = '900 19px "Arial Black", system-ui, sans-serif';
    const tw = ctx.measureText(badge).width;
    const bw = Math.max(60, tw + 22);
    const bh = 30;
    const bx = -bw / 2;
    const by = -64 + Math.sin(elapsed * 4 + f.phase) * 3;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    const bg = ctx.createLinearGradient(0, by, 0, by + bh);
    bg.addColorStop(0, '#ef4444');
    bg.addColorStop(1, '#991b1b');
    ctx.fillStyle = bg;
    roundRectPath(bx, by, bw, bh, 7);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    roundRectPath(bx, by, bw, bh, 7);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, 0, by + bh / 2 + 1);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = 2;
    for (const rx of [-18, 0, 18]) {
      ctx.beginPath();
      ctx.moveTo(rx, by - 2);
      ctx.lineTo(rx + rx * 0.4, by - 18 - Math.abs(rx) * 0.2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawAllyCannon() {
    if (!dinoMode) return;
    const bx = ally.x;
    const by = ally.y;
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = 'rgba(2, 8, 23, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.rotate(ally.angle + Math.PI / 2);
    const bg = ctx.createLinearGradient(-8, 0, 8, 0);
    bg.addColorStop(0, '#9a3412');
    bg.addColorStop(0.45, '#fdba74');
    bg.addColorStop(1, '#7c2d12');
    ctx.fillStyle = bg;
    roundRectPath(-8, -48, 16, 50, 6);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    roundRectPath(-10, -54, 20, 11, 5);
    ctx.fill();
    ctx.restore();
    const cg = ctx.createRadialGradient(-6, -22, 3, 0, -12, 26);
    cg.addColorStop(0, '#fdba74');
    cg.addColorStop(0.5, '#ea580c');
    cg.addColorStop(1, '#7c2d12');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, -12, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fde047';
    ctx.stroke();
    ctx.fillStyle = 'rgba(2, 8, 23, 0.85)';
    ctx.beginPath();
    ctx.arc(0, -12, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowBlur = 4;
    ctx.fillText('Đồng đội', 0, 34);
    ctx.restore();
  }

  function drawAllyBullets() {
    for (const b of allyBullets) {
      if (b.trail.length > 1) {
        ctx.save();
        for (let i = 1; i < b.trail.length; i++) {
          const p = b.trail[i];
          ctx.globalAlpha = (i / b.trail.length) * 0.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.2 + i * 0.6, 0, Math.PI * 2);
          ctx.fillStyle = '#fb923c';
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.shadowColor = '#fb923c';
      ctx.shadowBlur = 12;
      const g = ctx.createRadialGradient(b.x - 1.5, b.y - 1.5, 0.5, b.x, b.y, 5);
      g.addColorStop(0, '#fff7ed');
      g.addColorStop(0.5, '#fdba74');
      g.addColorStop(1, '#ea580c');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawHammerFx() {
    for (const h of hammerFx) {
      const p = Math.min(1, h.t / h.max);
      const y = h.y - 150 * (1 - Math.min(1, p * 2.2));
      ctx.save();
      ctx.globalAlpha = p > 0.85 ? Math.max(0, (1 - p) / 0.15) : 1;
      ctx.translate(h.x, y);
      ctx.rotate(-0.7 + p * 2.4);
      ctx.font = '56px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('⚒️', 0, 0);
      ctx.restore();
    }
  }

  function roundRectPath(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawShockwaves() {
    for (const s of shockwaves) {
      const t = Math.max(0, s.life / s.max);
      ctx.save();
      ctx.globalAlpha = t * 0.7;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3 + 10 * t;
      ctx.beginPath();
      ctx.ellipse(viewW / 2, viewH * 0.55, s.r, s.r * 0.66, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawFish(f) {
    ctx.save();
    ctx.translate(f.x, f.y);
    if (f.dir > 0) ctx.scale(-1, 1);
    ctx.globalAlpha = 1;
    if (f.boss) {
      ctx.shadowColor = 'rgba(250, 204, 21, 0.85)';
      ctx.shadowBlur = 20;
      ctx.filter = 'sepia(0.55) saturate(2.4) hue-rotate(-10deg) brightness(1.08)';
    } else if (f.filter) {
      ctx.filter = f.filter;
    }
    ctx.font = Math.round(f.r * 2.5) + 'px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(f.emoji, 0, 0);
    ctx.restore();
    if (f.boss) {
      const bw = Math.max(78, f.r * 2.5);
      const bh = 8;
      const bx = f.x - bw / 2;
      const by = f.y - f.r - 22;
      const ratio = Math.max(0, Math.min(1, f.hp / (f.maxHp || 1)));
      ctx.save();
      ctx.fillStyle = 'rgba(2, 8, 23, 0.78)';
      roundRectPath(bx - 3, by - 3, bw + 6, bh + 6, 6);
      ctx.fill();
      const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      g.addColorStop(0, '#ef4444');
      g.addColorStop(0.55, '#f97316');
      g.addColorStop(1, '#fde047');
      ctx.fillStyle = g;
      roundRectPath(bx, by, Math.max(4, bw * ratio), bh, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.8)';
      ctx.lineWidth = 1.5;
      roundRectPath(bx - 3, by - 3, bw + 6, bh + 6, 6);
      ctx.stroke();
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(253, 224, 71, 0.95)';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 4;
      ctx.fillText('BOSS ' + Math.max(0, Math.ceil(f.hp)) + '/' + f.maxHp, f.x, by - 6);
      const mult = currentBet().mult;
      const stageFactor = 1 + (stage - 1) * 0.1;
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(253, 224, 71, 0.95)';
      ctx.fillText('+' + fmt(Math.round(f.reward * mult * stageFactor)) + ' xu', f.x, f.y + f.r + 18);
      ctx.restore();
    }
  }

  function drawBullets() {
    for (const b of bullets) {
      const bc = BULLET_COLORS[b.level || 0] || BULLET_COLORS[0];
      const radius = b.r || 5.5;
      if (b.trail.length > 1) {
        ctx.save();
        for (let i = 1; i < b.trail.length; i++) {
          const p = b.trail[i];
          ctx.globalAlpha = (i / b.trail.length) * 0.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.5 + i * 0.7, 0, Math.PI * 2);
          ctx.fillStyle = bc.glow;
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.shadowColor = bc.glow;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
      const bg = ctx.createRadialGradient(b.x - 2, b.y - 2, 1, b.x, b.y, radius + 0.5);
      bg.addColorStop(0, bc.core);
      bg.addColorStop(0.45, bc.mid);
      bg.addColorStop(1, bc.outer);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCannon() {
    const ang = currentAngle();
    const bx = cannon.x;
    const by = cannon.y;

    ctx.save();
    ctx.setLineDash([5, 9]);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx + Math.cos(ang) * 62, by - 16 + Math.sin(ang) * 62);
    ctx.lineTo(bx + Math.cos(ang) * 190, by - 16 + Math.sin(ang) * 190);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = 'rgba(2, 8, 23, 0.65)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 46, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(ang + Math.PI / 2);
    const bg = ctx.createLinearGradient(-11, 0, 11, 0);
    bg.addColorStop(0, '#64748b');
    bg.addColorStop(0.35, '#e2e8f0');
    bg.addColorStop(0.65, '#94a3b8');
    bg.addColorStop(1, '#334155');
    ctx.fillStyle = bg;
    roundRectPath(-11, -66, 22, 68, 8);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    roundRectPath(-14, -74, 28, 14, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.fillRect(-11, -44, 22, 5);
    ctx.restore();

    const cg = ctx.createRadialGradient(-10, -26, 4, 0, -16, 36);
    cg.addColorStop(0, '#7dd3fc');
    cg.addColorStop(0.45, '#2563eb');
    cg.addColorStop(1, '#0b1f5c');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, -16, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -16, 20, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(2, 8, 23, 0.85)';
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -16, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, viewW, viewH);
    ctx.save();
    if (shakeTime > 0) {
      const amp = shakePower * (shakeTime / 0.5);
      ctx.translate((Math.random() - 0.5) * amp * 2, (Math.random() - 0.5) * amp * 2);
    }
    if (dinoMode) drawDinoBackground();
    else drawBackground();
    drawShockwaves();
    for (const f of fishes) {
      if (f.crystal) drawCrystalCart(f);
      else drawFish(f);
    }
    drawBullets();
    drawAllyBullets();
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawAllyCannon();
    drawCannon();
    drawHammerFx();
    for (const f of floats) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life / (f.max * 0.6));
      ctx.font = (f.big ? '900 30px' : '900 22px') + ' system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(69, 26, 3, 0.9)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
    if (freezeTime > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(125, 211, 252, 0.10)';
      ctx.fillRect(-40, -40, viewW + 80, viewH + 80);
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.7)';
      ctx.lineWidth = 2;
      for (const f of fishes) {
        if (f.x < -f.r || f.x > viewW + f.r) continue;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r + 8, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function loop(ts) {
    if (!running) return;
    const now = ts || performance.now();
    if (!lastTs) lastTs = now;
    let rawDt = (now - lastTs) / 1000;
    lastTs = now;
    if (rawDt > 0.25) rawDt = 0.25;
    if (rawDt < 0) rawDt = 0;
    const steps = Math.max(1, Math.ceil(rawDt / 0.05));
    const stepDt = rawDt / steps;
    for (let s = 0; s < steps; s++) update(stepDt, now);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function resetRoundState(startCoins) {
    if (typeof startCoins === 'number' && Number.isFinite(startCoins)) {
      coins = Math.max(0, Math.round(startCoins));
    } else if (walletMode) {
      coins = Math.max(0, Math.round(Number(lwUser() && lwUser().balance) || 0));
    } else {
      coins = START_COINS;
    }
    pendingDelta = 0;
    if (hudWallet) hudWallet.textContent = walletMode ? 'Ví demo' : 'Chơi thử';
    caught = 0;
    shots = 0;
    stage = 1;
    stageTarget = 8;
    stageKills = 0;
    totalWon = 0;
    betLevel = 0;
    syncBetUI();
    combo = 0;
    comboTimer = 0;
    energy = 0;
    autoFire = false;
    syncAutoUI();
    fishes = [];
    bullets = [];
    particles = [];
    floats = [];
    shockwaves = [];
    bubbles = [];
    allyBullets = [];
    hammerFx = [];
    freezeTime = 0;
    freezeCd = 0;
    hammerCd = 0;
    cartTimer = 6;
    ally.cd = 1.0;
    ally.angle = -Math.PI / 2;
    positionAlly();
    pointerDown = false;
    lastShotAt = 0;
    spawnTimer = 0.3;
    bossTimer = 4.5;
    elapsed = 0;
    lastTs = 0;
    shakeTime = 0;
    refill.hidden = true;
    initBubbles();
    for (let i = 0; i < 7; i++) {
      spawnFish(false);
      const f = fishes[fishes.length - 1];
      if (f) f.x = viewW * 0.1 + Math.random() * viewW * 0.8;
    }
    updateHud();
    showBanner('MÀN 1', dinoMode ? 'Sẵn sàng săn khủng long!' : 'Sẵn sàng bắn cá!', null);
  }

  async function startFishGame(key, idx) {
    const prov = PROVIDERS[key];
    if (!prov) return;
    const gi = prov.games[idx] ? idx : 0;
    const g = prov.games[gi];
    const token = ++startToken;
    walletMode = !!lwUser();
    let startCoins = START_COINS;
    if (walletMode) {
      await flushWalletSync(true);
      if (token !== startToken) return;
      try {
        const fresh = await window.LW.refreshUser();
        if (fresh) startCoins = Math.max(0, Math.round(Number(fresh.balance) || 0));
      } catch (_) {
        startCoins = Math.max(0, Math.round(Number(lwUser() && lwUser().balance) || 0));
      }
      if (token !== startToken) return;
    }
    game = { key, idx: gi };
    theme = { g1: g.g1, g2: g.g2, bossEmoji: prov.bossEmoji || g.emoji || '🦖' };
    dinoMode = key === 'jili' && (gi === 0 || gi === 1);
    playLayer.classList.toggle('is-dino', dinoMode);
    if (skillRail) skillRail.hidden = !dinoMode;
    hudTitle.textContent = g.name;
    hudEmoji.textContent = prov.bossEmoji || g.emoji || '🎣';
    if (hint) {
      hint.textContent = dinoMode
        ? 'Giữ để bắn · Space sấm sét · 1-4 mức bắn · Khóa / Búa / Tự động bên phải'
        : 'Di chuyển chuột để ngắm · Giữ để bắn · Space kỹ năng';
    }
    best = readBest();
    try { soundOn = localStorage.getItem('lw_fish_sound') !== '0'; } catch (_) { soundOn = true; }
    syncSoundUI();
    playLayer.hidden = false;
    updateLock();
    resizeCanvas();
    resetRoundState(walletMode ? startCoins : START_COINS);
    running = true;
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
    clearTimeout(hintTimer);
    hint.classList.remove('fade');
    hintTimer = setTimeout(() => hint.classList.add('fade'), 4600);
    if (window.LW && window.LW.toast) {
      if (walletMode) window.LW.toast('Đã kết nối số dư demo: ' + fmt(startCoins) + 'đ', 'success');
      else window.LW.toast('Chơi thử 10.000 xu · Đăng nhập để dùng số dư demo', 'info');
    }
    if (coins < BETS[0].cost) showRefill();
  }

  function stopFishGame() {
    startToken += 1;
    if (walletMode && pendingDelta) flushWalletSync(true);
    writeBest();
    running = false;
    cancelAnimationFrame(rafId);
    clearTimeout(hintTimer);
    clearTimeout(bannerTimer);
    pointerDown = false;
    autoFire = false;
    playLayer.hidden = true;
    refill.hidden = true;
    if (stageBanner) stageBanner.classList.remove('show');
    updateLock();
  }

  function pointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  canvas.addEventListener('pointermove', (e) => {
    if (playLayer.hidden) return;
    const p = pointerPos(e);
    aim.x = p.x;
    aim.y = p.y;
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (playLayer.hidden) return;
    e.preventDefault();
    const p = pointerPos(e);
    aim.x = p.x;
    aim.y = p.y;
    pointerDown = true;
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    }
    fire(performance.now());
  });
  const endPointer = () => { pointerDown = false; };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', endPointer);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('resize', () => {
    if (!playLayer.hidden) resizeCanvas();
  });

  if (hudExit) hudExit.addEventListener('click', stopFishGame);
  if (hudAuto) hudAuto.addEventListener('click', toggleAutoFire);
  if (hudSound) hudSound.addEventListener('click', toggleSound);
  if (skillBtn) skillBtn.addEventListener('click', activateSkill);
  if (railFreeze) railFreeze.addEventListener('click', useFreeze);
  if (railHammer) railHammer.addEventListener('click', useHammer);
  if (railStorm) railStorm.addEventListener('click', activateSkill);
  if (railAuto) railAuto.addEventListener('click', toggleAutoFire);
  if (betGroup) {
    betGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.fish-bet-btn');
      if (!btn) return;
      setBetLevel(Number(btn.dataset.bet));
    });
  }
  if (refillBtn) {
    refillBtn.addEventListener('click', () => {
      if (walletMode) {
        if (pendingDelta) flushWalletSync(true);
        window.location.href = '/account';
        return;
      }
      resetRoundState(START_COINS);
    });
  }
  window.addEventListener('pagehide', () => {
    if (walletMode && pendingDelta) flushWalletSync(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && walletMode && pendingDelta) flushWalletSync(true);
  });
})();
