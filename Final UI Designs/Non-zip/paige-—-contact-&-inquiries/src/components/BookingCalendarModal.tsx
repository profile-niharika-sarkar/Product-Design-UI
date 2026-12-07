import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Globe, X, Check, ChevronLeft, ChevronRight, User, Mail } from 'lucide-react';

interface BookingCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function BookingCalendarModal({ isOpen, onClose }: BookingCalendarModalProps) {
  // Today or upcoming dates
  const today = new Date(2026, 9, 27); // Oct 27, 2026
  const [selectedDate, setSelectedDate] = useState<number>(28); // 28th
  const [selectedTime, setSelectedTime] = useState<string>('10:00 AM');
  const [timezone, setTimezone] = useState<string>('America/New_York (ET)');
  const [attendeeName, setAttendeeName] = useState<string>('');
  const [attendeeEmail, setAttendeeEmail] = useState<string>('');
  const [isBooked, setIsBooked] = useState<boolean>(false);
  const [bookingError, setBookingError] = useState<string>('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const timeSlots = [
    '09:00 AM',
    '10:00 AM',
    '11:30 AM',
    '02:00 PM',
    '03:30 PM',
    '04:30 PM'
  ];

  const availableDays = [
    { dayNumber: 27, weekday: 'Tue', available: true },
    { dayNumber: 28, weekday: 'Wed', available: true },
    { dayNumber: 29, weekday: 'Thu', available: true },
    { dayNumber: 30, weekday: 'Fri', available: true },
    { dayNumber: 2, weekday: 'Mon', available: true, monthName: 'Nov' },
    { dayNumber: 3, weekday: 'Tue', available: true, monthName: 'Nov' },
    { dayNumber: 4, weekday: 'Wed', available: true, monthName: 'Nov' },
  ];

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!attendeeName.trim() || !attendeeEmail.trim()) {
      setBookingError('Please enter both your name and email.');
      return;
    }
    setBookingError('');
    setIsBooked(true);
  };

  const handleDownloadIcs = () => {
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Paige AI//Discovery Call//EN',
      'BEGIN:VEVENT',
      `SUMMARY:Discovery Call with Paige (AI Keynotes & Consulting)`,
      `DESCRIPTION:30-minute discovery session regarding AI training, advisory consulting, or speaking engagements.`,
      `DTSTART:20261028T140000Z`,
      `DTEND:20261028T143000Z`,
      `LOCATION:Google Meet / Zoom (link in confirmation email)`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute('download', `Paige_Discovery_Call_Oct${selectedDate}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0c2940]/70 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calendar-modal-title"
    >
      <div 
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-[#0c2940]/10 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#0c2940]/10 bg-[#0c2940] text-white">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-[#f8c51c]" />
            <h2 id="calendar-modal-title" className="font-h2 text-lg font-semibold tracking-tight text-white">
              Discovery Call with Paige
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close booking modal"
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {isBooked ? (
            <div className="text-center py-8 px-4 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#39918d]/15 text-[#39918d] flex items-center justify-center mx-auto">
                <Check className="w-9 h-9" />
              </div>
              <h3 className="font-h2 text-2xl font-semibold text-[#0c2940]">
                Discovery Call Confirmed!
              </h3>
              <p className="font-body text-[#3f6d67] max-w-md mx-auto">
                A calendar invitation with video conference coordinates has been generated for{' '}
                <strong className="text-[#0c2940]">{attendeeName}</strong> at{' '}
                <span className="text-[#0c2940] underline">{attendeeEmail}</span>.
              </p>

              <div className="bg-[#0c2940]/5 rounded-xl p-4 max-w-sm mx-auto text-left border border-[#0c2940]/10 font-body text-sm space-y-1.5">
                <div className="flex items-center gap-2 text-[#0c2940]">
                  <Calendar className="w-4 h-4 text-[#c57b4b]" />
                  <span>October {selectedDate}, 2026</span>
                </div>
                <div className="flex items-center gap-2 text-[#0c2940]">
                  <Clock className="w-4 h-4 text-[#39918d]" />
                  <span>{selectedTime} ({timezone}) · 30 minutes</span>
                </div>
              </div>

              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleDownloadIcs}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#39918d] hover:bg-[#3f6d67] text-white font-h3 text-sm font-medium transition-colors cursor-pointer"
                >
                  Download .ICS Calendar Event
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg border border-[#0c2940]/20 text-[#0c2940] hover:bg-[#0c2940]/5 font-h3 text-sm font-medium transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Meeting Meta */}
              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-body text-[#3f6d67] pb-2 border-b border-[#0c2940]/10">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#c57b4b]" />
                  <span>30 min discovery call</span>
                </div>
                <span className="text-[#0c2940]/30">·</span>
                <div className="flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-[#39918d]" />
                  <span>Google Meet / Zoom</span>
                </div>
                <span className="text-[#0c2940]/30">·</span>
                <span className="text-[#0c2940] font-medium">Free Initial Assessment</span>
              </div>

              {/* Step 1: Select Day */}
              <div>
                <label className="block font-h3 text-sm font-medium text-[#0c2940] mb-2.5">
                  1. Select a Date (October – November 2026)
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {availableDays.map((slot) => {
                    const isSelected = selectedDate === slot.dayNumber;
                    return (
                      <button
                        key={`${slot.monthName || 'Oct'}-${slot.dayNumber}`}
                        type="button"
                        onClick={() => setSelectedDate(slot.dayNumber)}
                        className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#0c2940] bg-[#0c2940] text-white shadow-xs'
                            : 'border-[#0c2940]/15 hover:border-[#39918d] bg-white text-[#0c2940]'
                        }`}
                      >
                        <span className={`block text-[11px] font-caption ${isSelected ? 'text-[#f8c51c]' : 'text-[#3f6d67]'}`}>
                          {slot.monthName ? `${slot.monthName} ` : ''}{slot.weekday}
                        </span>
                        <span className="block text-lg font-h2 font-semibold">
                          {slot.dayNumber}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Select Time */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <label className="font-h3 text-sm font-medium text-[#0c2940]">
                    2. Select a Time Slot
                  </label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="text-xs font-caption text-[#3f6d67] border border-[#0c2940]/20 rounded-md px-2 py-1 bg-white focus:outline-none focus:border-[#39918d]"
                  >
                    <option value="America/New_York (ET)">ET (Eastern)</option>
                    <option value="America/Chicago (CT)">CT (Central)</option>
                    <option value="America/Los_Angeles (PT)">PT (Pacific)</option>
                    <option value="Europe/London (GMT)">GMT / BST</option>
                    <option value="Europe/Paris (CET)">CET (Central Europe)</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {timeSlots.map((time) => {
                    const isSelected = selectedTime === time;
                    return (
                      <button
                        key={time}
                        type="button"
                        onClick={() => setSelectedTime(time)}
                        className={`py-2.5 px-3 rounded-lg border text-sm font-body font-medium transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#39918d] bg-[#39918d] text-white shadow-xs'
                            : 'border-[#0c2940]/15 hover:border-[#39918d] text-[#0c2940] bg-white'
                        }`}
                      >
                        {time}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Attendee Details */}
              <form onSubmit={handleConfirmBooking} className="space-y-3 pt-2 border-t border-[#0c2940]/10">
                <label className="block font-h3 text-sm font-medium text-[#0c2940]">
                  3. Your Contact Details
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#3f6d67] absolute left-3 top-3.5" />
                      <input
                        type="text"
                        required
                        placeholder="Your Full Name"
                        value={attendeeName}
                        onChange={(e) => setAttendeeName(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#0c2940]/20 font-body text-sm text-[#0c2940] placeholder:text-[#3f6d67]/50 focus:border-[#39918d] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#3f6d67] absolute left-3 top-3.5" />
                      <input
                        type="email"
                        required
                        placeholder="Work Email"
                        value={attendeeEmail}
                        onChange={(e) => setAttendeeEmail(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#0c2940]/20 font-body text-sm text-[#0c2940] placeholder:text-[#3f6d67]/50 focus:border-[#39918d] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {bookingError && (
                  <p className="text-xs text-[#c57b4b] font-body">{bookingError}</p>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 px-4 rounded-lg bg-[#0c2940] hover:bg-[#3f6d67] text-white font-h3 text-sm font-medium shadow-sm cursor-pointer flex items-center justify-center gap-2 btn-hover-glow-navy"
                  >
                    Confirm Call · Oct {selectedDate} at {selectedTime}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
