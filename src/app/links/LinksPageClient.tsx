"use client";

import { motion } from "framer-motion";
import {
  VerticalImageStack,
  type PortfolioItem,
} from "@/components/ui/vertical-image-stack";
import { Sparkles } from "lucide-react";

const portfolioItems: PortfolioItem[] = [
  // Video #1
  {
    id: 1,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1771597438/ck-1_ysnohh.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1771597438/ck-1_ysnohh.mp4",
    alt: "Charles Krypell Signature Basket Weave bracelet",
    href: "https://www.instagram.com/reel/DVBaxDXjh3h/",
    client: "charleskrypellstore",
    jewelerName: "Charles Krypell Jewelry",
    caption: "A true icon in 18K yellow gold, hand-set with diamonds, sapphires, and emeralds.",
    followersCount: "145K",
  },
  // Video #2
  {
    id: 2,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1769068573/su_vid-1_wmwjf2.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1769068573/su_vid-1_wmwjf2.mp4",
    alt: "Elgrissy Diamonds Wedding Jewelry",
    href: "https://www.instagram.com/reels/DSVnftwDilB/",
    client: "elgrissydiamonds",
    jewelerName: "Elgrissy Diamonds",
    caption: "Make your wedding day truly unforgettable with Elgrissy Diamonds!",
    followersCount: "8.2K",
  },
  // Video #3
  {
    id: 3,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1778812852/var2_bgp4vn.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1778812852/var2_bgp4vn.mp4",
    alt: "Charles Krypell Jewelry AI portfolio video",
    href: "https://www.instagram.com/p/DX5GtDNJm1f/",
    client: "charleskrypellstore",
    jewelerName: "Charles Krypell Jewelry",
    caption: "A dramatic JewelryAI creative concept for Charles Krypell's fine jewelry world.",
    followersCount: "145K",
  },
  // Video #4 (Confidential Project - Horizontal)
  {
    id: 4,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_jpg,q_auto,so_0,c_limit,w_800/v1787462596/fab21_i1blgi.mov",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1787462596/fab21_i1blgi.mov",
    alt: "Confidential Project website banner video featuring bestseller collections",
    href: "https://www.instagram.com/yusrattention/",
    client: "yusrattention",
    jewelerName: "Confidential Project",
    caption: "A website banner video featuring bestseller collections...",
    followersCount: "1.1M",
    aspectRatio: "horizontal",
  },
  // Video #5
  {
    id: 5,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1778812437/mdr-video_xdj3hi.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1778812437/mdr-video_xdj3hi.mp4",
    alt: "Miss Diamond Ring JewelryAI creative concept",
    href: "https://www.instagram.com/p/DYHvEPLvnIn/",
    client: "missdiamondring",
    jewelerName: "Miss Diamond Ring",
    caption: "JewelryAI creative concepts made for a diamond ring audience at scale.",
    followersCount: "520K",
  },
  // Video #6
  {
    id: 6,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1778812927/s6-2_xm9bfv.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1778812927/s6-2_xm9bfv.mp4",
    alt: "Charles Krypell JewelryAI portfolio video",
    href: "https://www.instagram.com/charleskrypellstore/",
    client: "charleskrypellstore",
    jewelerName: "Charles Krypell Jewelry",
    caption: "Another cinematic JewelryAI concept for Charles Krypell's fine jewelry collection.",
    followersCount: "145K",
  },
  // Video #7
  {
    id: 7,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1778812402/fab-1_ooromf.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1778812402/fab-1_ooromf.mp4",
    alt: "Waltz Diamonds JewelryAI portfolio video",
    href: "https://www.instagram.com/p/DYSXGJ8OOHT/",
    client: "waltzdiamonds",
    jewelerName: "Waltz Diamonds",
    caption: "Fine diamond jewelry presented through a polished JewelryAI editorial video.",
    followersCount: "11K",
  },
  // Video #8
  {
    id: 8,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1778812522/noor-1_zvw2cb.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1778812522/noor-1_zvw2cb.mp4",
    alt: "Al Mahmood Pearls JewelryAI portfolio video",
    href: "https://www.instagram.com/almahmoodpearls/",
    client: "almahmoodpearls",
    jewelerName: "Al Mahmood Pearls",
    caption: "Pearl jewelry brought into a refined JewelryAI visual story.",
    followersCount: "51K",
  },
  // Video #9
  {
    id: 9,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1778812579/faberge_fqq7bg.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1778812579/faberge_fqq7bg.mp4",
    alt: "Faberge JewelryAI portfolio video",
    href: "https://www.instagram.com/officialfaberge",
    client: "officialfaberge",
    jewelerName: "Faberge",
    caption: "A heritage jewelry house reimagined through a cinematic JewelryAI concept.",
    followersCount: "307K",
  },
  // Video #10
  {
    id: 10,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1773567445/usda_lglsby.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1773567445/usda_lglsby.mp4",
    alt: "House of Diamonds Solitaire Bracelet",
    href: "https://www.instagram.com/reel/DV1GzzGgiBl/",
    client: "houseofdiamonds_dxb",
    jewelerName: "House of Diamonds",
    caption: "14.09 carats of natural diamonds. Don't miss out on seeing this sparkle!",
    followersCount: "26K",
  },
  // Video #11
  {
    id: 11,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1783010913/0702_sjoije.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1783010913/0702_sjoije.mp4",
    alt: "Almas Jewelry Beirut",
    href: "https://www.instagram.com/almas_jewelry/",
    client: "almas_jewelry",
    jewelerName: "Almas Jewelry",
    caption: "Luxury jewelry brand based in Beirut...",
    followersCount: "80K",
  },
  // Video #12 (Salsa - Roberto Bravo - Horizontal)
  {
    id: 12,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_jpg,q_auto,so_0,c_limit,w_800/v1786031199/salsa_cmojit.mov",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1786031199/salsa_cmojit.mov",
    alt: "Roberto Bravo Fine Jewelry AI horizontal video",
    href: "https://www.instagram.com/robertobravo/",
    client: "robertobravo",
    jewelerName: "Roberto Bravo",
    caption: "Widescreen fine jewelry collection created with JewelryAI.",
    followersCount: "170K",
    aspectRatio: "horizontal",
  },
  // Video #13
  {
    id: 13,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1773561965/ck-2_ae9bmm.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1773561965/ck-2_ae9bmm.mp4",
    alt: "Charles Krypell Frame Ring",
    href: "https://www.instagram.com/reel/DVrPnYcCUZv/",
    client: "charleskrypellstore",
    jewelerName: "Charles Krypell Jewelry",
    caption: "Emerald-cut diamond dramatically framed by hand-cut, channel-set baguettes.",
    followersCount: "145K",
  },
  // Video #14
  {
    id: 14,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1783087812/Pink_bracelet_and_ring_10_00pm_zvjajq.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1783087812/Pink_bracelet_and_ring_10_00pm_zvjajq.mp4",
    alt: "Gema Jewelry Pink Bracelet and Ring",
    href: "https://www.instagram.com/gema.qa",
    client: "gema",
    jewelerName: "Gema Jewelry",
    caption: "A multi-brand fine jewelry store with roots of Arts&Gems history, featuring exclusive jewelry pieces",
    followersCount: "15K",
  },
  // Video #15
  {
    id: 15,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1773567511/o11_rdrogx.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1773567511/o11_rdrogx.mp4",
    alt: "Louiza Jewellery D-Color Diamond Pendant",
    href: "https://www.instagram.com/reel/DVQQj8hjD9h/",
    client: "louizajewellery",
    jewelerName: "Louiza Jewellery",
    caption: "Dripping in quiet power. A 3.5 carat D-color diamond pendant set in sleek carbon fiber.",
    followersCount: "16K",
  },
  // Video #16 (Hakan - Orrling Jewellery - Horizontal)
  {
    id: 16,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_jpg,q_auto,so_0,c_limit,w_800/v1786031297/hakan_cjhbzm.mov",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1786031297/hakan_cjhbzm.mov",
    alt: "Orrling Jewellery AI horizontal video",
    href: "https://www.instagram.com/orrlingjewellery/",
    client: "orrlingjewellery",
    jewelerName: "Orrling Jewellery",
    caption: "Widescreen fine jewelry design created with JewelryAI.",
    followersCount: "10K",
    aspectRatio: "horizontal",
  },
  // Video #17
  {
    id: 17,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1783087863/Sample_video_xpufue.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1783087863/Sample_video_xpufue.mp4",
    alt: "Almas Jewelry Collection piece",
    href: "https://www.instagram.com/almas_jewelry/",
    client: "almas_jewelry",
    jewelerName: "Almas Jewelry",
    caption: "Luxury jewelry brand based in Beirut...",
    followersCount: "80K",
  },
  // Video #18
  {
    id: 18,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1771597581/cube_n11q00.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1771597581/cube_n11q00.mp4",
    alt: "Hidden Space Aurel Ring",
    href: "https://www.instagram.com/p/DU69KSnD8CK/",
    client: "hiddenspacejewelry",
    jewelerName: "Hidden Space Jewelry",
    caption: "A pear sapphire cut in deliberate angles, more structure than sentiment.",
    followersCount: "143K",
  },
  // Video #19
  {
    id: 19,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1771597570/rachel_vid_1_eruazc.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1771597570/rachel_vid_1_eruazc.mp4",
    alt: "The Honest Jeweler Spinner Ring",
    href: "https://www.instagram.com/reel/DVPtFLZkhzg/",
    client: "thehonestjeweler",
    jewelerName: "The Honest Jeweler",
    caption: "When life feels uncertain… what you carry matters.",
    followersCount: "18K",
  },
  // Video #20
  {
    id: 20,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1783087783/lzx_glymyc.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1783087783/lzx_glymyc.mp4",
    alt: "Louiza Jewellery collection showcase",
    href: "https://www.instagram.com/reel/DVQQj8hjD9h/",
    client: "louizajewellery",
    jewelerName: "Louiza Jewellery",
    caption: "Dripping in quiet power. Elegant Louiza Jewellery collection showcase.",
    followersCount: "16K",
  },
  // Video #21
  {
    id: 21,
    thumbnail: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1783010879/almas_video1_uzct6w.jpg",
    videoUrl: "https://res.cloudinary.com/dc4ezu6y8/video/upload/f_auto,q_auto/v1783010879/almas_video1_uzct6w.mp4",
    alt: "Almas Jewelry Beirut Collection",
    href: "https://www.instagram.com/almas_jewelry/",
    client: "almas_jewelry",
    jewelerName: "Almas Jewelry",
    caption: "Luxury jewelry brand based in Beirut...",
    followersCount: "80K",
  },
];


export default function LinksPageClient() {
  return (
    <main className="min-h-screen w-full select-none bg-black text-white overflow-hidden">
      {/* Header Section */}
      <motion.section
        className="relative z-10 flex flex-col items-center justify-center pt-16 pb-4 px-6 text-center"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight bg-gradient-to-b from-white via-white/90 to-white/50 bg-clip-text text-transparent">
          Curated Portfolio
        </h1>
        <p className="mt-3 max-w-md text-sm sm:text-base text-zinc-400 leading-relaxed mx-auto">
          A curated list of instagram reels made with JewelryAI
        </p>

        {/* Subtle divider */}
        <div className="mt-6 h-px w-16 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      </motion.section>

      {/* Vertical Image Stack */}
      <VerticalImageStack items={portfolioItems} />
    </main>
  );
}
