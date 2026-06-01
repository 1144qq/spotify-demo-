export const PLAYLIST_INFO = {
  title: "Türkçe & Global Hitler",
  description: "En çok dinlenen popüler şarkılar ve kampüs modun.",
  coverUrl: "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=600&auto=format&fit=crop",
  followers: "124.942 Takipçi"
};

export const TRACKS = [
  {
    id: '1',
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    artwork: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=600&auto=format&fit=crop',
    duration: 30000, // Varsayılan 30s, yüklendiğinde güncellenir
    isPodcast: false,
    lyrics: [
      { time: 0, text: "🎵 (Blinding Lights Koro Girişi)" },
      { time: 3000, text: "I said, ooh, I'm blinded by the lights" },
      { time: 8000, text: "No, I can't sleep until I feel your touch" },
      { time: 13000, text: "I said, ooh, I'm drowning in the night" },
      { time: 18000, text: "Oh, when I'm like this, you're the one I trust" },
      { time: 23000, text: "Let me go, I'm blinded by the lights..." },
      { time: 27000, text: "No, I can't sleep until I feel your touch!" }
    ]
  },
  {
    id: '2',
    title: 'Shape of You',
    artist: 'Ed Sheeran',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    artwork: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=600&auto=format&fit=crop',
    duration: 30000,
    isPodcast: false,
    lyrics: [
      { time: 0, text: "🎵 (Shape of You Koro Girişi)" },
      { time: 3000, text: "I'm in love with the shape of you" },
      { time: 6000, text: "We push and pull like a magnet do" },
      { time: 9000, text: "Although my heart is falling too" },
      { time: 12000, text: "I'm in love with your body" },
      { time: 15000, text: "And last night you were in my room" },
      { time: 18000, text: "And now my bedsheets smell like you" },
      { time: 21000, text: "Every day discovering something brand new" },
      { time: 25000, text: "I'm in love with your body..." }
    ]
  },
  {
    id: '3',
    title: 'Starboy',
    artist: 'The Weeknd',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    artwork: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=600&auto=format&fit=crop',
    duration: 30000,
    isPodcast: false,
    lyrics: [
      { time: 0, text: "🎵 (Starboy Koro Girişi)" },
      { time: 2000, text: "House so empty, need a centerpiece" },
      { time: 5000, text: "Twenty thousand dollars table cut from ebony" },
      { time: 9000, text: "Cut that trophy girls, now she's table hopping" },
      { time: 12000, text: "Out of blue, yeah, she's pop-popping" },
      { time: 15000, text: "Main bitch out your league, too, side bitch out of league" },
      { time: 18000, text: "House so empty, need a centerpiece" },
      { time: 21000, text: "Look what you've done..." },
      { time: 24000, text: "I'm a motherfuckin' starboy!" },
      { time: 27000, text: "Look what you've done..." }
    ]
  },
  {
    id: '4',
    title: 'Bad Guy',
    artist: 'Billie Eilish',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
    artwork: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?q=80&w=600&auto=format&fit=crop',
    duration: 30000,
    isPodcast: false,
    lyrics: [
      { time: 0, text: "🎵 (Bad Guy Koro Girişi)" },
      { time: 2000, text: "So you're a tough guy" },
      { time: 4000, text: "Like it really rough guy" },
      { time: 6000, text: "Just can't get enough guy" },
      { time: 8000, text: "Chest always so puffed guy" },
      { time: 10000, text: "I'm that bad type" },
      { time: 12000, text: "Make your mama sad type" },
      { time: 14000, text: "Make your girlfriend mad tight" },
      { time: 16000, text: "Might seduce your dad type" },
      { time: 18000, text: "I'm the bad guy..." },
      { time: 20000, text: "Duh!" },
      { time: 22000, text: "🎵 (Synth Solo Kapanış)" }
    ]
  }
];

export const PODCASTS = [
  {
    id: 'p1',
    title: 'Kendine İyi Bak',
    artist: 'Beyhan Budak',
    desc: 'Zihinsel yükleri hafifletmek ve kendini keşfetmek üzerine.',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
    artwork: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?q=80&w=300&auto=format&fit=crop',
    duration: 30000,
    isPodcast: true,
    lyrics: [
      { time: 0, text: "🎙️ Hoş geldiniz. Kendine İyi Bak podcast serisindesiniz." },
      { time: 3000, text: "Bugün zihnimizi yoran düşüncelerden ve onlardan arınma yollarından bahsedeceğiz." },
      { time: 8000, text: "Hayatımızdaki pek çok yükü aslında kendi kendimize oluşturuyoruz." },
      { time: 13000, text: "Kendinize şefkat göstermek, başarısızlıklarınızı kabul etmekle başlar." },
      { time: 18000, text: "Derin bir nefes alın ve kendinize bugün iyi davranacağınıza söz verin." },
      { time: 24000, text: "Dinlediğiniz için teşekkürler, kendinize iyi bakın." }
    ]
  },
  {
    id: 'p2',
    title: 'Fularsız Entellik',
    artist: 'Immanuel Tolstoyevski',
    desc: 'Bilim, felsefe ve popüler kültür üzerine ironik tartışmalar.',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
    artwork: 'https://images.unsplash.com/photo-1593642530284-3759cf2aebd3?q=80&w=300&auto=format&fit=crop',
    duration: 30000,
    isPodcast: true,
    lyrics: [
      { time: 0, text: "🎙️ Selamlar, Fularsız Entellik'e hoş geldiniz." },
      { time: 3000, text: "Bugün yapay zeka ve insan bilincinin geleceğini sorguluyoruz." },
      { time: 7000, text: "Yapay zeka gerçekten sanatı ve müziği ele geçirecek mi?" },
      { time: 12000, text: "Yoksa sadece bizlerin birer kopyasını mı üretiyor?" },
      { time: 17000, text: "Fikirlerinizi yorumlarda paylaşmayı unutmayın. Keyifli dinlemeler." }
    ]
  }
];
