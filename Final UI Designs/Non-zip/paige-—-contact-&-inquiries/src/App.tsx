/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import ContactForm from './components/ContactForm';
import SpeakingInquiriesCard from './components/SpeakingInquiriesCard';
import SpeakerPacketModal from './components/SpeakerPacketModal';

export default function App() {
  const [isSpeakerPacketOpen, setIsSpeakerPacketOpen] = useState(false);

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-x-hidden bg-[#ffffff] text-[#0c2940] selection:bg-[#f8c51c]/30 selection:text-[#0c2940]">
      {/* Subtle brand ambient backdrop decorations */}
      <div 
        className="absolute top-0 right-0 -z-10 w-[500px] h-[500px] bg-[#39918d]/5 rounded-full blur-3xl pointer-events-none transform translate-x-1/3 -translate-y-1/3" 
        aria-hidden="true" 
      />
      <div 
        className="absolute bottom-0 left-0 -z-10 w-[450px] h-[450px] bg-[#c57b4b]/5 rounded-full blur-3xl pointer-events-none transform -translate-x-1/3 translate-y-1/3" 
        aria-hidden="true" 
      />

      <div className="mx-auto box-border min-h-screen w-full max-w-[1920px] p-5 sm:p-8 lg:p-10 2xl:aspect-[16/9] 2xl:max-h-[1080px] 2xl:min-h-0 2xl:px-16 2xl:py-12">
        <div className="grid min-h-full grid-cols-1 items-stretch gap-6 lg:gap-8 2xl:grid-cols-2 2xl:gap-10">
          <section className="flex min-h-full flex-col gap-5 sm:gap-6">
            <header className="shrink-0">
              <div className="mb-2 flex items-center gap-2">
                <span className="font-caption text-xs font-semibold uppercase tracking-wider text-[#c57b4b] sm:text-sm">
                  Contact
                </span>
                <span className="h-[2px] w-8 bg-[#f8c51c]" aria-hidden="true" />
              </div>

              <h1 className="mb-2 font-h1 text-3xl font-extrabold leading-tight tracking-tight text-[#0c2940] sm:text-4xl lg:text-5xl">
                Let&apos;s talk
              </h1>

              <p className="max-w-2xl font-body text-base leading-relaxed text-[#3f6d67] sm:text-lg">
                Whether you&apos;re looking for training, consulting, or a keynote speaker, the first step is a conversation.
              </p>
            </header>

            <div className="min-h-[560px] flex-1 2xl:min-h-0">
            <ContactForm />
            </div>

          </section>

          <section className="min-h-[640px] 2xl:min-h-0">
            <SpeakingInquiriesCard
              onOpenSpeakerPacket={() => setIsSpeakerPacketOpen(true)}
            />
          </section>
        </div>
      </div>

      {/* Interactive Modals */}
      <SpeakerPacketModal
        isOpen={isSpeakerPacketOpen}
        onClose={() => setIsSpeakerPacketOpen(false)}
      />
    </main>
  );
}
