"use client";

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import { toPng } from "html-to-image";
import { QRCodeSVG } from "qrcode.react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Cloud, Clock, Download, MapPin, User } from "lucide-react";

export type EventTicketCardProps = Readonly<
  {
    title?: string;
    organizer?: string;
    date?: string;
    month?: string;
    time?: string;
    location?: string;
    attendeeName?: string;
    institute?: string;
    ticketId?: string;
    ticketType?: string;
    qrToken?: string;
    showDownloadButton?: boolean;
  } & ComponentPropsWithoutRef<"div">
>;

export const EventTicketCard = forwardRef<HTMLDivElement, EventTicketCardProps>(
  (
    {
      className,
      title = "AWS Community Day Dharan",
      organizer = "AWS Student Builder Group • IOE Purwanchal Campus",
      date = "14",
      month = "Jun",
      time = "10:00 AM — 5:00 PM",
      location = "IOE Purwanchal Campus, Dharan",
      attendeeName = "Attendee Name",
      institute,
      ticketId = "#ACD-DHN-0001",
      ticketType = "Event Pass",
      qrToken,
      showDownloadButton = true,
      ...props
    },
    ref,
  ) => {
    const internalRef = useRef<HTMLDivElement>(null);
    const [isDownloading, setIsDownloading] = useState(false);

    useImperativeHandle(ref, () => internalRef.current as HTMLDivElement);

    async function handleDownload() {
      if (!internalRef.current) return;
      try {
        setIsDownloading(true);
        const dataUrl = await toPng(internalRef.current, {
          cacheBust: true,
          pixelRatio: 3, // Crisp 3x resolution for phone screens & printing
        });

        const link = document.createElement("a");
        const safeName = attendeeName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        link.download = `aws-community-day-dharan-${safeName}.png`;
        link.href = dataUrl;
        link.click();
      } finally {
        setIsDownloading(false);
      }
    }

    return (
      <div className="flex w-full max-w-md flex-col items-center gap-3">
        {/* Exportable ticket */}
        <div
          ref={internalRef}
          data-slot="event-ticket-card"
          className={cn(
            "flex w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-50 font-sans shadow-sm",
            className,
          )}
          {...props}
        >
          {/* Left stub */}
          <div
            data-slot="event-ticket-card-cover"
            className="relative flex w-[72px] shrink-0 flex-col items-center justify-between bg-gradient-to-b from-[#232F3E] via-[#1B2531] to-[#131A22] px-1.5 py-3 text-white min-[400px]:w-24 sm:w-28 sm:px-2 sm:py-4"
          >
            <div className="pointer-events-none absolute -top-8 -left-8 size-24 rounded-full bg-[#FF9900]/20 blur-xl" />

            <div className="relative z-10 flex flex-col items-center gap-1 text-center">
              <div className="flex size-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 sm:size-9">
                <Cloud className="size-4 text-[#FF9900] sm:size-5" />
              </div>
              <span className="font-mono text-[8px] font-semibold tracking-wider text-[#FF9900] uppercase">
                AWS SBG
              </span>
            </div>

            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="font-mono text-[10px] tracking-wider text-neutral-300 uppercase">
                {month}
              </span>
              <span className="text-3xl leading-none font-bold tracking-tight">
                {date}
              </span>
            </div>

            <span className="relative z-10 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[8px] tracking-wider text-neutral-200 uppercase">
              IOE ERC
            </span>
          </div>

          {/* Right: details + QR */}
          <div
            data-slot="event-ticket-card-content"
            className="relative flex min-w-0 flex-1 flex-col justify-between p-3 sm:p-4"
          >
            {/* Perforation + notches */}
            <div className="absolute top-3 bottom-3 left-0 w-px border-l border-dashed border-neutral-300" />
            <div className="absolute -top-2.5 -left-2.5 size-5 rounded-full border border-neutral-200 bg-background" />
            <div className="absolute -bottom-2.5 -left-2.5 size-5 rounded-full border border-neutral-200 bg-background" />

            <div className="min-w-0">
              <span className="block truncate font-mono text-[9px] font-semibold tracking-widest text-[#FF9900] uppercase">
                {organizer}
              </span>

              <h3 className="mt-1 text-[15px] leading-tight font-bold text-neutral-900 sm:text-base">
                {title}
              </h3>

              {/* Attendee */}
              <div className="mt-2.5 rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-neutral-200/80">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
                  <User className="size-3.5 shrink-0 text-[#FF9900]" />
                  <span className="truncate">{attendeeName}</span>
                </div>
                {institute && (
                  <p className="mt-0.5 truncate pl-5 text-[10px] text-neutral-500">
                    {institute}
                  </p>
                )}
              </div>

              {/* Time & location */}
              <div className="mt-2.5 space-y-1 text-[11px] text-neutral-600">
                <div className="flex items-center gap-1.5">
                  <Clock className="size-3 shrink-0 text-neutral-400" />
                  <span className="truncate">{time}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="size-3 shrink-0 text-neutral-400" />
                  <span className="truncate">{location}</span>
                </div>
              </div>
            </div>

            {/* Bottom: ticket id, access, QR */}
            <div className="mt-3 flex items-end justify-between gap-2 border-t border-neutral-200/80 pt-3">
              <div className="min-w-0">
                <span className="block text-[9px] tracking-wider text-neutral-400 uppercase">
                  Ticket ID
                </span>
                <span className="block truncate font-mono text-xs font-semibold tracking-wider text-neutral-900">
                  {ticketId}
                </span>
                <span className="mt-0.5 inline-block max-w-full truncate rounded-full bg-[#232F3E] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                  {ticketType}
                </span>
              </div>

              {qrToken && (
                <div className="shrink-0 rounded-lg border border-neutral-200 bg-white p-1.5">
                  <QRCodeSVG
                    value={qrToken}
                    size={68}
                    level="M"
                    className="size-14 sm:size-[68px]"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {showDownloadButton && (
          <Button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading}
            className="h-12 w-full"
          >
            <Download />
            {isDownloading ? "Preparing ticket..." : "Download ticket PNG"}
          </Button>
        )}
      </div>
    );
  },
);

EventTicketCard.displayName = "EventTicketCard";
