import { ArchetypeResult, QuotientId, QuotientMeta } from '../types/game';

export const QUOTIENT_ORDER: QuotientId[] = ['IQ', 'AQ', 'SQ', 'MQ', 'EQ', 'PQ', 'TQ'];

export const QUOTIENT_META: Record<QuotientId, QuotientMeta> = {
  IQ: {
    id: 'IQ',
    name: 'Intelektual',
    englishRef: 'Intelligence Quotient',
    shortDesc: 'Penaakulan logik, pola numerikal, dan penyelesaian masalah abstrak.',
    accentColor: '#6EA8D9',
    adviceHigh: 'Keupayaan analisis anda sangat tajam. Salurkan kelebihan ini kepada masalah sistemik yang belum selesai.',
    adviceLow: 'Latih minda melalui teka-teki logik harian, anggaran mental pantas, dan pecahkan masalah besar kepada langkah kecil.',
  },
  AQ: {
    id: 'AQ',
    name: 'Ketabahan',
    englishRef: 'Adversity Quotient',
    shortDesc: 'Daya tahan bangkit semula daripada kegagalan, tekanan, dan gangguan luar.',
    accentColor: '#E07A5F',
    adviceHigh: 'Anda tidak mudah patah semangat apabila diganggu atau gagal. Jadilah penenang apabila pasukan berdepan krisis.',
    adviceLow: 'Apabila menemui kegagalan, anggap ia data eksperimen. Cuba ulang cabaran sukar berbanding terus melangkau.',
  },
  SQ: {
    id: 'SQ',
    name: 'Spiritual',
    englishRef: 'Spiritual Quotient',
    shortDesc: 'Kesedaran kendiri, makna hidup, kebijaksanaan, dan keseimbangan batin.',
    accentColor: '#9B89C7',
    adviceHigh: 'Anda mempunyai kompas makna yang jelas dan tenang ketika membuat keputusan jangka panjang.',
    adviceLow: 'Luangkan masa hening tanpa skrin setiap hari untuk menilai semula nilai teras dan tujuan tindakan anda.',
  },
  MQ: {
    id: 'MQ',
    name: 'Moral',
    englishRef: 'Moral Quotient',
    shortDesc: 'Integriti, keadilan, kejujuran, dan tanggungjawab apabila tiada siapa memerhati.',
    accentColor: '#D9A441',
    adviceHigh: 'Prinsip etika anda kukuh dan konsisten. Keputusan anda membina kepercayaan tinggi dalam kalangan orang sekeliling.',
    adviceLow: 'Sebelum bertindak, tanya diri sendiri: adakah keputusan ini kekal adil jika diumumkan secara terbuka?',
  },
  EQ: {
    id: 'EQ',
    name: 'Emosi',
    englishRef: 'Emotional Quotient',
    shortDesc: 'Empati, kawalan emosi, pendengaran aktif, dan pengurusan hubungan sosial.',
    accentColor: '#E39774',
    adviceHigh: 'Kepekaan anda terhadap perasaan diri dan orang lain memudahkan kerjasama dan meredakan konflik.',
    adviceLow: 'Amalkan jeda 5 saat sebelum membalas dalam situasi tegang dan cuba namakan emosi sebenar yang dirasai.',
  },
  PQ: {
    id: 'PQ',
    name: 'Fizikal',
    englishRef: 'Physical Quotient',
    shortDesc: 'Penjagaan tubuh, tenaga harian, tidur, pemakanan, dan refleks koordinasi.',
    accentColor: '#34B387',
    adviceHigh: 'Anda memahami bahawa tubuh yang cergas adalah enjin utama kepada fokus mental dan kestabilan emosi.',
    adviceLow: 'Utamakan kitaran tidur konsisten, hidrasi mencukupi, dan rehat pergerakan ringkas setiap 60 minit.',
  },
  TQ: {
    id: 'TQ',
    name: 'Teknologi',
    englishRef: 'Technological Quotient',
    shortDesc: 'Literasi digital, keselamatan siber, logik pengkomputeran, dan adaptasi alat.',
    accentColor: '#56B4B8',
    adviceHigh: 'Anda cekap menilai risiko digital serta memahami cara sistem moden berfungsi untuk kerja lebih pintar.',
    adviceLow: 'Kuasai asas keselamatan akaun (2FA, pengurus kata laluan) dan fahami logik aliran data serta automasi asas.',
  },
};

export function getLevelLabel(score: number): string {
  if (score >= 88) return 'Cemerlang';
  if (score >= 76) return 'Tinggi';
  if (score >= 62) return 'Baik';
  if (score >= 48) return 'Berkembang';
  return 'Asas';
}

export function resolveArchetype(top1: QuotientId, top2: QuotientId, overallScore: number, aqGainTotal: number): ArchetypeResult {
  const pair = new Set<QuotientId>([top1, top2]);

  if (pair.has('IQ') && pair.has('TQ')) {
    return {
      title: 'Arkitek Sistem Digital',
      tagline: 'Logik tajam digabungkan dengan kefahaman mendalam tentang alat dan masa depan.',
      description: 'Anda cemerlang menguraikan kerumitan teknikal serta membina penyelesaian sistematik yang tersusun.',
      primaryPair: [top1, top2],
    };
  }
  if (pair.has('AQ') && (pair.has('EQ') || pair.has('SQ'))) {
    return {
      title: 'Penghadang Badai Berjiwa',
      tagline: 'Ketenangan batin dan daya tahan tinggi menjadikan anda sauh dalam situasi getir.',
      description: 'Tekanan dan gangguan tidak meruntuhkan fokus anda; sebaliknya ia mengasah empati dan kematangan keputusan.',
      primaryPair: [top1, top2],
    };
  }
  if (pair.has('MQ') && pair.has('SQ')) {
    return {
      title: 'Penjaga Kompas Nilai',
      tagline: 'Setiap langkah ditimbang dengan prinsip etika dan makna yang mendalam.',
      description: 'Anda tidak sekadar mengejar kemenangan pantas, tetapi memastikan cara mencapainya kekal bermaruah.',
      primaryPair: [top1, top2],
    };
  }
  if (pair.has('EQ') && pair.has('MQ')) {
    return {
      title: 'Pemimpin Berintegriti',
      tagline: 'Gabungan hati yang empati dan pendirian moral yang tidak tergugat.',
      description: 'Orang sekeliling mudah mempercayai pertimbangan anda kerana ia adil, manusiawi, dan telus.',
      primaryPair: [top1, top2],
    };
  }
  if (pair.has('IQ') && pair.has('AQ')) {
    return {
      title: 'Ahli Strategi Kental',
      tagline: 'Akal analitikal yang enggan menyerah walaupun pelan asal dirombak.',
      description: 'Apabila menemui ralat, anda bukan sahaja mengulangnya dengan tenang, malah mengoptimumkan strategi.',
      primaryPair: [top1, top2],
    };
  }
  if (pair.has('PQ') && pair.has('AQ')) {
    return {
      title: 'Pejuang Momentum',
      tagline: 'Tenaga fizikal dan ketabahan mental saling memperkukuh daya saing anda.',
      description: 'Refleks pantas serta semangat bangkit semula menjadikan anda konsisten dalam jangka panjang.',
      primaryPair: [top1, top2],
    };
  }
  if (pair.has('TQ') && pair.has('PQ')) {
    return {
      title: 'Pengendali Prestasi Moden',
      tagline: 'Menggabungkan ketangkasan tubuh dengan penguasaan sistem dan teknologi.',
      description: 'Anda peka terhadap kecekapan manusia dan mesin serta tahu bagaimana mengoptimumkan kedua-duanya.',
      primaryPair: [top1, top2],
    };
  }
  if (pair.has('EQ') && pair.has('IQ')) {
    return {
      title: 'Penterjemah Manusia & Logik',
      tagline: 'Mampu membaca data sejelas membaca emosi dalam sesebuah bilik.',
      description: 'Kelebihan ini jarang dimiliki dan amat berharga dalam menyelesaikan konflik kompleks secara rasional.',
      primaryPair: [top1, top2],
    };
  }
  if (aqGainTotal >= 30) {
    return {
      title: 'Pengembara Bangkit Semula',
      tagline: 'Setiap kegagalan dan rombakan bot dijadikan tangga peningkatan AQ.',
      description: 'Kekuatan utama anda ialah keberanian mengulang cabaran hingga benar-benar dikuasai.',
      primaryPair: [top1, top2],
    };
  }
  if (overallScore >= 80) {
    return {
      title: 'Polimat Seimbang',
      tagline: 'Prestasi merentasi ketujuh-tujuh dimensi kecerdasan berada pada paras tinggi.',
      description: 'Keseimbangan antara akal, emosi, etika, tenaga fizikal, dan adaptasi digital adalah tunjang kejayaan anda.',
      primaryPair: [top1, top2],
    };
  }

  return {
    title: 'Peneroka Tujuh Dimensi',
    tagline: `Asas kukuh pada ${QUOTIENT_META[top1].name} dan ${QUOTIENT_META[top2].name}.`,
    description: 'Teruskan bereksperimen dan ulangi soalan yang mencabar untuk menaikkan indeks keseluruhan anda.',
    primaryPair: [top1, top2],
  };
}
