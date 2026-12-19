import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { SITE_CONFIG } from './config/site';
import { fetchWishes } from './services/rsvpService';
import type { WishItem } from './types/rsvp';
import type { Lang } from './types/wedding';
import { fireRoyalCelebration } from './utils/confetti';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { MusicPlayer } from './components/layout/MusicPlayer';
import { WaxSealGate } from './components/sections/WaxSealGate';
import { HeroSection } from './components/sections/HeroSection';
import { StorySection } from './components/sections/StorySection';
import { EventsSection } from './components/sections/EventsSection';
import { GallerySection } from './components/sections/GallerySection';
import { FamilySection } from './components/sections/FamilySection';
import { VenueSection } from './components/sections/VenueSection';
import { RsvpSection } from './components/sections/RsvpSection';
import { WishesWall } from './components/sections/WishesWall';
import { ContactSection } from './components/sections/ContactSection';
import { QrCodeModal } from './components/modals/QrCodeModal';
import { HostAdminModal } from './components/admin/HostAdminModal';
import { PrintableCard } from './components/print/PrintableCard';
import { ROYAL_EASE } from './components/ui/RoyalPrimitives';

export default function App() {
  const [entered, setEntered] = useState(false);
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(SITE_CONFIG.storageKeys.lang) as Lang | null;
      return saved === 'gu' || saved === 'hi' ? saved : 'en';
    } catch {
      return 'en';
    }
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [wishes, setWishes] = useState<WishItem[]>([]);

  const refreshWishes = useCallback(async () => {
    setWishes(await fetchWishes());
  }, []);

  useEffect(() => {
    refreshWishes();
  }, [refreshWishes]);

  useEffect(() => {
    try {
      localStorage.setItem(SITE_CONFIG.storageKeys.lang, lang);
    } catch {
      // noop
    }
  }, [lang]);

  const handleOpened = () => {
    setEntered(true);
    setIsPlaying(true);
    fireRoyalCelebration();
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handlePrint = () => window.print();

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {!entered ? (
          <WaxSealGate key="seal-gate" lang={lang} setLang={setLang} onOpened={handleOpened} />
        ) : (
          <motion.div
            key="main-site"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.72, ease: ROYAL_EASE }}
            className="no-print"
          >
            <Navbar lang={lang} setLang={setLang} onOpenQr={() => setQrOpen(true)} onPrint={handlePrint} />
            <main>
              <HeroSection
                lang={lang}
                onOpenQr={() => setQrOpen(true)}
                onPrint={handlePrint}
                onReplaySeal={() => setEntered(false)}
              />
              <StorySection lang={lang} />
              <EventsSection lang={lang} />
              <GallerySection lang={lang} />
              <FamilySection lang={lang} />
              <VenueSection lang={lang} />
              <RsvpSection lang={lang} onWishSubmitted={refreshWishes} />
              <WishesWall lang={lang} wishes={wishes} />
              <ContactSection
                lang={lang}
                onOpenQr={() => setQrOpen(true)}
                onPrint={handlePrint}
                onOpenAdmin={() => setAdminOpen(true)}
              />
            </main>
            <Footer lang={lang} onOpenAdmin={() => setAdminOpen(true)} />
            <MusicPlayer lang={lang} isPlaying={isPlaying} setIsPlaying={setIsPlaying} />
            <QrCodeModal open={qrOpen} onClose={() => setQrOpen(false)} lang={lang} />
            <HostAdminModal open={adminOpen} onClose={() => setAdminOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
      <PrintableCard lang={lang} />
    </MotionConfig>
  );
}
