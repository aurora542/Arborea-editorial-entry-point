"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { useI18n } from "@/app/context/I18nContext";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/Footer";
import {
  GUIDE_CATEGORIES, CHECKLIST_GROUPS, GUIDE_PLACES, TIDE_CHART_URL,
  WEATHER_SEASONS, WEATHER_SEASON_ORDER, WEATHER_MONTHS, RAIN_SCALE_MAX,
  FOOD_SUBSECTIONS,
} from "@/data/guide";
import {
  TbArrowLeft, TbArrowUp, TbPhoto, TbMapPin, TbExternalLink, TbPhone,
  TbBrandWhatsapp, TbWorld, TbCheck, TbX, TbAlertTriangle, TbWaveSine,
  TbCloudRain, TbShoe, TbBackpack, TbLuggage, TbCompass, TbSparkles,
  TbMoodKid, TbRotateClockwise, TbTicket, TbSquareCheck, TbSquare, TbBulb,
  TbSun, TbClock, TbCalendarMonth, TbCar,
} from "react-icons/tb";

/*
 * Guest Guide — the hub at /guide/.
 *
 * Two topics, exactly as the brief frames them: what to prepare BEFORE the trip,
 * and where to go DURING the stay. They are genuinely different moments in a
 * guest's head, so they are tabs rather than one endless scroll — but inside a
 * topic nothing is collapsed or filtered away. Everything is on the page; the
 * sticky bar only moves you through it.
 *
 * Three UX decisions worth keeping:
 *
 *   1) Chips jump, they don't filter. A guest reading about beaches should be
 *      able to keep scrolling into waterfalls without re-selecting anything, so
 *      the sticky chips are anchors with an IntersectionObserver driving the
 *      active state. Nothing is ever hidden behind a filter.
 *
 *   2) Hierarchy comes from the palette, not from size alone. Dark forest
 *      (#213B2F) is structure, gold (#C9974F) is advice worth stopping for,
 *      terracotta (#8B5A3C) is a caution, and each category carries its own
 *      accent from `GUIDE_CATEGORIES` so a long scroll stays navigable
 *      peripherally. Same vocabulary as EmergencyContactsSection.
 *
 *   3) Photos are rationed. Only `featured` places get an image frame — four
 *      beaches plus the two topic cards and the banner. Any more and the
 *      density that makes a 53-place directory readable collapses.
 *
 * Checklist state is sessionStorage, same contract as the cart: never read
 * during render (the page is prerendered), hydrate in an effect, write after.
 */

const WHATSAPP = "50685011042";
const STORAGE_KEY = "arborea.guide.checklist.v1";

const FOREST = "#213B2F";
const GOLD = "#C9974F";
const CLAY = "#8B5A3C";

/* Anchors sit under the fixed navbar AND the sticky section bar. */
const SCROLL_MT = "scroll-mt-[11rem]";

const WEATHER_PATH = "guide.checklist.weather";

const telHref = (phone) => `tel:${phone.replace(/[^\d+]/g, "")}`;
const waHref = (phone) => `https://wa.me/${phone.replace(/\D/g, "")}`;

/* `t()` returns whatever node it lands on, so a missing key yields the key
 * string itself. Every reader below normalises rather than trusting the shape. */
const asArray = (v) => (Array.isArray(v) ? v : []);
const asText = (v) => (typeof v === "string" ? v : "");

/* ── small shared pieces ──────────────────────────────────────── */

function PhotoSlot({ src, alt, className = "" }) {
  return (
    <div className={`bg-[#D8CEBC] overflow-hidden flex items-center justify-center ${className}`}>
      {src ? (
        <img src={src} alt={alt} className="w-full h-full object-cover" loading="lazy" decoding="async" />
      ) : (
        <div className="flex flex-col items-center gap-1.5 text-[#222E2C]/25">
          <TbPhoto size={24} />
          <span className="font-sans text-[10px] uppercase tracking-widest">Arbórea</span>
        </div>
      )}
    </div>
  );
}

function SectionHeading({ kicker, title, description, accent = FOREST, Icon }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        {Icon && (
          <span
            className="size-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: accent }}
          >
            <Icon size={17} className="text-[#EDE5D8]" />
          </span>
        )}
        {kicker && (
          <p className="font-sans text-[10px] font-bold uppercase tracking-widest" style={{ color: accent }}>
            {kicker}
          </p>
        )}
      </div>
      <h2
        className="text-3xl md:text-4xl tracking-tight leading-tight text-[#213B2F]"
        style={{ fontFamily: "var(--font-alpina)" }}
      >
        {title}
      </h2>
      {description && (
        <p className="font-sans text-sm md:text-base text-[#222E2C]/60 leading-relaxed max-w-2xl">
          {description}
        </p>
      )}
      <span className="h-px w-full bg-[#213B2F]/12 mt-1" />
    </div>
  );
}

/* Gold = advice you should stop and read. Clay = a caution. */
function Callout({ badge, title, body, tone = "gold", Icon = TbBulb, children }) {
  const isWarn = tone === "clay";
  const accent = isWarn ? CLAY : GOLD;
  return (
    <div
      className="flex items-start gap-4 rounded-2xl border px-5 py-5 md:px-6 md:py-6"
      style={{
        backgroundColor: isWarn ? "rgba(139,90,60,0.08)" : "rgba(201,151,79,0.12)",
        borderColor: isWarn ? "rgba(139,90,60,0.35)" : "rgba(201,151,79,0.4)",
      }}
    >
      <span
        className="size-9 rounded-full flex items-center justify-center shrink-0"
        style={{ backgroundColor: accent }}
      >
        <Icon size={17} className="text-[#EDE5D8]" />
      </span>
      <div className="flex flex-col gap-1.5 min-w-0">
        {badge && (
          <p className="font-sans text-[10px] font-bold uppercase tracking-widest" style={{ color: accent }}>
            {badge}
          </p>
        )}
        {title && (
          <p className="font-sans font-semibold text-base text-[#222E2C] leading-snug">{title}</p>
        )}
        {body && (
          <p className="font-sans text-sm text-[#222E2C]/70 leading-relaxed">{body}</p>
        )}
        {children}
      </div>
    </div>
  );
}

/*
 * The long-form card: one subject, four deliberate levels of attention.
 *
 *   1. a solid accent band carrying the kicker and the Alpina title
 *   2. a lead paragraph set a notch larger than body copy
 *   3. labelled blocks of bullets on a tinted ground, two columns from lg:
 *   4. a tinted footer strip for the single line worth leaving with
 *
 * Used for the two subjects that outgrew a callout — rain-season packing and
 * travelling with children. The levels are what make a long read scannable;
 * don't flatten them into one list.
 */
function LayeredCard({ accent = FOREST, Icon, kicker, title, lead, blocks = [], footerLabel, footer, image, imageAlt }) {
  return (
    <article className="rounded-3xl overflow-hidden border border-[#213B2F]/10 bg-white">
      {image && (
        /* The photo sits above the accent band rather than behind the title:
         * these are wide panoramas, and text over them would need an overlay
         * dark enough to waste the picture. */
        <img
          src={image}
          alt={imageAlt || ""}
          className="w-full h-56 sm:h-72 md:h-[22rem] object-cover"
          loading="lazy"
          decoding="async"
        />
      )}
      <header
        className="px-6 md:px-9 py-7 md:py-8 flex flex-col gap-3"
        style={{ backgroundColor: accent }}
      >
        <div className="flex items-center gap-3">
          {Icon && (
            <span className="size-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Icon size={19} className="text-[#EDE5D8]" />
            </span>
          )}
          <p className="font-sans text-[10px] font-bold uppercase tracking-widest text-[#EDE5D8]/60">
            {kicker}
          </p>
        </div>
        <h3
          className="text-2xl md:text-3xl text-[#EDE5D8] tracking-tight leading-tight"
          style={{ fontFamily: "var(--font-alpina)" }}
        >
          {title}
        </h3>
      </header>

      {lead && (
        <p className="px-6 md:px-9 pt-6 pb-2 font-sans text-base md:text-[17px] text-[#222E2C]/75 leading-relaxed max-w-3xl">
          {lead}
        </p>
      )}

      <div className="px-6 md:px-9 py-6 grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-7">
        {blocks.map((block, i) => (
          <div key={i} className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-px w-5 shrink-0" style={{ backgroundColor: accent }} />
              <p
                className="font-sans text-[11px] font-bold uppercase tracking-widest"
                style={{ color: accent }}
              >
                {asText(block.label)}
              </p>
            </div>
            <ul className="flex flex-col gap-2.5 list-none p-0 m-0">
              {asArray(block.points).map((point, j) => (
                <li key={j} className="flex items-start gap-2.5">
                  <span
                    className="mt-[7px] size-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: `${accent}73` }}
                  />
                  <span className="font-sans text-sm text-[#222E2C]/70 leading-relaxed">{point}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {footer && (
        <div
          className="px-6 md:px-9 py-5 flex flex-col gap-1"
          style={{ backgroundColor: `${accent}14` }}
        >
          {footerLabel && (
            <p className="font-sans text-[10px] font-bold uppercase tracking-widest" style={{ color: accent }}>
              {footerLabel}
            </p>
          )}
          <p className="font-sans text-[15px] font-semibold text-[#222E2C]/85 leading-relaxed">
            {footer}
          </p>
        </div>
      )}
    </article>
  );
}

function Tag({ children, accent = FOREST }) {
  return (
    <span
      className="inline-flex items-center px-2.5 py-1 rounded-full font-sans text-[11px] font-semibold leading-none"
      style={{ backgroundColor: `${accent}14`, color: accent }}
    >
      {children}
    </span>
  );
}

/*
 * How far away a place is, in the form a guest actually asks the question:
 * minutes first, kilometres as the smaller supporting number. `~` marks the
 * entries whose coordinates had to be borrowed from a neighbour — see the
 * methodology note in data/guide.js.
 */
function DistancePill({ place, labels, accent = FOREST, tone = "light" }) {
  if (!place.minutes) return null;
  const prefix = place.approxDistance ? "~" : "";
  const dark = tone === "dark";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-sans text-[11px] font-semibold tabular-nums ${
        dark ? "bg-white/15 text-[#EDE5D8]" : ""
      }`}
      style={dark ? undefined : { backgroundColor: `${accent}14`, color: accent }}
      title={labels.driveAria}
    >
      <TbCar size={12} className="shrink-0" aria-hidden="true" />
      <span className="sr-only">{labels.driveAria}: </span>
      {prefix}{place.minutes} {labels.driveShort}
      {place.km ? <span className="opacity-55">· {place.km} km</span> : null}
    </span>
  );
}

function TideButton({ href, label, accent = FOREST }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 font-sans text-sm font-semibold transition-colors border bg-white hover:opacity-80"
      style={{ borderColor: `${accent}33`, color: accent }}
    >
      <TbWaveSine size={15} className="shrink-0" />
      <span>{label}</span>
      <TbExternalLink size={13} className="shrink-0 opacity-60" />
    </a>
  );
}

function MapButton({ href, label, accent = FOREST, solid = false }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 font-sans text-sm font-semibold transition-colors border"
      style={
        solid
          ? { backgroundColor: accent, borderColor: accent, color: "#EDE5D8" }
          : { backgroundColor: "#fff", borderColor: `${accent}33`, color: accent }
      }
    >
      <TbMapPin size={15} className="shrink-0" />
      <span>{label}</span>
      <TbExternalLink size={13} className="shrink-0 opacity-60" />
    </a>
  );
}

function ContactLinks({ place, labels, accent }) {
  const { phone, whatsapp, website } = place;
  if (!phone && !website) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {phone && (
        <a
          href={whatsapp ? waHref(phone) : telHref(phone)}
          target={whatsapp ? "_blank" : undefined}
          rel={whatsapp ? "noopener noreferrer" : undefined}
          aria-label={`${whatsapp ? labels.whatsapp : labels.call} ${phone}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#213B2F]/15 bg-white px-3 py-2 font-sans text-[13px] font-semibold tabular-nums text-[#213B2F] hover:bg-[#213B2F]/5 transition-colors"
        >
          {whatsapp ? <TbBrandWhatsapp size={14} /> : <TbPhone size={14} />}
          <span>{phone}</span>
        </a>
      )}
      {website && (
        <a
          href={website}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-sans text-[13px] font-semibold transition-colors hover:opacity-80"
          style={{ borderColor: `${accent}33`, color: accent, backgroundColor: "#fff" }}
        >
          <TbWorld size={14} />
          <span>{labels.website}</span>
        </a>
      )}
    </div>
  );
}

/* ── place cards ──────────────────────────────────────────────── */

function FeaturedPlaceCard({ place, copy, labels, accent }) {
  return (
    <article className="bg-white rounded-2xl border border-[#213B2F]/10 overflow-hidden flex flex-col lg:flex-row">
      <PhotoSlot
        src={place.image}
        alt={place.name}
        className="w-full h-52 lg:h-auto lg:w-[38%] shrink-0"
      />
      <div className="flex flex-col gap-4 px-6 py-6 md:px-7 md:py-7 flex-1 min-w-0">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-sans text-[10px] font-bold uppercase tracking-widest text-[#222E2C]"
              style={{ backgroundColor: GOLD }}
            >
              <TbSparkles size={11} />
              {labels.localPick}
            </span>
            <div className="flex flex-wrap gap-1.5">
          <DistancePill place={place} labels={labels} accent={accent} />
        </div>
          </div>
          <h3 className="font-sans font-semibold text-xl md:text-2xl text-[#222E2C] leading-snug tracking-tight">
            {place.name}
          </h3>
        </div>

        {copy.blurb && (
          <p className="font-sans text-sm text-[#222E2C]/70 leading-relaxed">{copy.blurb}</p>
        )}

        {copy.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {copy.tags.map((tag, i) => <Tag key={i} accent={accent}>{tag}</Tag>)}
          </div>
        )}

        {copy.notes.length > 0 && (
          <div className="flex flex-col gap-2 rounded-xl bg-[#EDE5D8]/70 px-4 py-4">
            <p className="font-sans text-[10px] font-bold uppercase tracking-widest text-[#213B2F]/45">
              {labels.goodToKnow}
            </p>
            <ul className="flex flex-col gap-2 list-none p-0 m-0">
              {copy.notes.map((note, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-[7px] size-1.5 rounded-full shrink-0" style={{ backgroundColor: accent }} />
                  <span className="font-sans text-[13px] text-[#222E2C]/70 leading-relaxed">{note}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-auto pt-1 flex flex-wrap items-center gap-2">
          <MapButton href={place.map} label={labels.map} accent={accent} solid />
          {place.tide && <TideButton href={place.tide} label={labels.tide} accent={accent} />}
          <ContactLinks place={place} labels={labels} accent={accent} />
        </div>
      </div>
    </article>
  );
}

function PlaceCard({ place, copy, labels, accent, withPhoto = false }) {
  return (
    <article className="bg-white rounded-2xl border border-[#213B2F]/10 overflow-hidden flex flex-col">
      <div className="h-1 w-full shrink-0" style={{ backgroundColor: accent }} />
      {withPhoto && (
        <PhotoSlot src={place.image} alt={place.name} className="h-36 w-full shrink-0" />
      )}
      <div className="flex flex-col gap-3 px-5 py-5 flex-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-sans font-semibold text-base text-[#222E2C] leading-snug">
            {place.name}
          </h3>
          {place.price && (
            <span className="font-sans text-xs font-bold tabular-nums shrink-0 mt-0.5" style={{ color: accent }}>
              {place.price}
            </span>
          )}
        </div>

        <DistancePill place={place} labels={labels} accent={accent} />

        {copy.blurb && (
          <p className="font-sans text-[13px] text-[#222E2C]/65 leading-relaxed">{copy.blurb}</p>
        )}

        {copy.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {copy.tags.map((tag, i) => <Tag key={i} accent={accent}>{tag}</Tag>)}
          </div>
        )}

        {copy.notes.length > 0 && (
          <ul className="flex flex-col gap-1.5 list-none p-0 m-0">
            {copy.notes.map((note, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-[6px] size-1 rounded-full shrink-0" style={{ backgroundColor: accent }} />
                <span className="font-sans text-xs text-[#222E2C]/60 leading-relaxed">{note}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto pt-3 border-t border-[#213B2F]/8 flex flex-wrap items-center gap-2">
          <MapButton href={place.map} label={labels.mapShort} accent={accent} />
          {place.tide && <TideButton href={place.tide} label={labels.tide} accent={accent} />}
          <ContactLinks place={place} labels={labels} accent={accent} />
        </div>
      </div>
    </article>
  );
}

/* ── topic 01: packing checklist ──────────────────────────────── */

function RainMeter({ level, color, label }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1.5">
        {Array.from({ length: RAIN_SCALE_MAX }, (_, i) => (
          <span
            key={i}
            className="h-2 flex-1 rounded-full"
            style={{ backgroundColor: i < level ? color : "rgba(34,46,44,0.12)" }}
          />
        ))}
      </div>
      <p className="font-sans text-sm font-semibold" style={{ color }}>{label}</p>
    </div>
  );
}

function WeatherSection({ t }) {
  /* Lives under `checklist`, alongside tips/lists/family — same topic. */
  const w = t(`${WEATHER_PATH}`);
  const [monthId, setMonthId] = useState(null);

  /* Default to the month the guest is reading in — but set it in an effect, not
   * in the initialiser. The page is prerendered at build time, so a `new Date()`
   * during render would bake the build month into the HTML and then disagree
   * with the client on hydration. */
  useEffect(() => {
    const now = WEATHER_MONTHS[new Date().getMonth()];
    setMonthId(now?.id ?? WEATHER_MONTHS[0].id);
  }, []);

  const month = WEATHER_MONTHS.find((m) => m.id === monthId) ?? null;
  const season = month ? WEATHER_SEASONS[month.season] : null;
  const monthCopy = month ? t(`${WEATHER_PATH}.months.${month.id}`) : null;
  const seasonCopy = month ? t(`${WEATHER_PATH}.seasons.${month.season}`) : null;
  const scale = asArray(w?.selector?.scale);

  return (
    <section id="weather" className={`flex flex-col gap-6 ${SCROLL_MT}`} data-guide-section="weather">
      <SectionHeading
        Icon={TbSun}
        accent={GOLD}
        kicker={asText(w?.kicker)}
        title={asText(w?.heading)}
        description={asText(w?.description)}
      />

      {/* Level 1 — the two (and a half) halves of the year. */}
      <div className="flex flex-col gap-3">
        <p className="font-sans text-[10px] font-bold uppercase tracking-widest text-[#213B2F]/45">
          {asText(w?.seasonsLabel)}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {WEATHER_SEASON_ORDER.map((id) => {
            const def = WEATHER_SEASONS[id];
            const copy = w?.seasons?.[id] ?? {};
            const Icon = def.icon;
            return (
              <div
                key={id}
                className="bg-white rounded-2xl border border-[#213B2F]/10 overflow-hidden flex flex-col"
              >
                <div className="h-1.5 w-full shrink-0" style={{ backgroundColor: def.color }} />
                <div className="px-5 py-5 flex flex-col gap-3 flex-1">
                  <div className="flex items-center gap-3">
                    <span
                      className="size-9 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: def.color }}
                    >
                      <Icon size={17} className="text-[#EDE5D8]" />
                    </span>
                    <div className="flex flex-col">
                      <p className="font-sans font-semibold text-base text-[#222E2C] leading-snug">
                        {asText(copy.label)}
                      </p>
                      <p className="font-sans text-xs font-medium" style={{ color: def.color }}>
                        {asText(copy.range)}
                      </p>
                    </div>
                  </div>
                  <p className="font-sans text-sm text-[#222E2C]/65 leading-relaxed">
                    {asText(copy.body)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Level 2 — the daily rhythm. The dark anchor of this topic, mirroring
       * the tides panel over in Explore. */}
      <div className="rounded-3xl px-6 md:px-10 py-8 md:py-9 flex flex-col gap-6" style={{ backgroundColor: FOREST }}>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span className="size-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <TbClock size={17} className="text-[#D8DDB8]" />
            </span>
            <h3
              className="text-2xl md:text-3xl text-[#EDE5D8] tracking-tight leading-tight"
              style={{ fontFamily: "var(--font-alpina)" }}
            >
              {asText(w?.rhythm?.heading)}
            </h3>
          </div>
          <p className="font-sans text-sm md:text-base text-[#D8DDB8]/75 leading-relaxed max-w-3xl">
            {asText(w?.rhythm?.body)}
          </p>
        </div>
        <ul className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-3 list-none p-0 m-0">
          {asArray(w?.rhythm?.points).map((point, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="mt-0.5 size-5 rounded-full bg-[#D8DDB8]/15 flex items-center justify-center shrink-0">
                <span className="font-sans text-[10px] font-bold text-[#D8DDB8] tabular-nums">{i + 1}</span>
              </span>
              <span className="font-sans text-sm text-[#D8DDB8]/70 leading-relaxed">{point}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Level 3 — month by month. */}
      <div className="bg-white rounded-3xl border border-[#213B2F]/10 overflow-hidden">
        <div className="px-6 md:px-8 pt-6 pb-5 flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <span className="size-9 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: GOLD }}>
              <TbCalendarMonth size={17} className="text-[#222E2C]" />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="font-sans font-semibold text-base text-[#222E2C] leading-snug">
                {asText(w?.selector?.label)}
              </p>
              <p className="font-sans text-sm text-[#222E2C]/55 leading-snug">
                {asText(w?.selector?.hint)}
              </p>
            </div>
          </div>

          <div role="radiogroup" className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
            {WEATHER_MONTHS.map((m) => {
              const active = m.id === monthId;
              const color = WEATHER_SEASONS[m.season].color;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setMonthId(m.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 border transition-colors ${
                    active
                      ? "border-transparent"
                      : "border-[#213B2F]/12 bg-white hover:border-[#213B2F]/30"
                  }`}
                  style={active ? { backgroundColor: color } : undefined}
                >
                  <span
                    className={`font-sans text-xs font-semibold ${
                      active ? "text-[#EDE5D8]" : "text-[#222E2C]/70"
                    }`}
                  >
                    {asText(t(`${WEATHER_PATH}.months.${m.id}.short`))}
                  </span>
                  {/* Rain level as a two-dot hint, so the whole year reads at a
                   * glance before anything is selected. */}
                  <span className="flex items-center gap-[2px]" aria-hidden="true">
                    {Array.from({ length: RAIN_SCALE_MAX }, (_, i) => (
                      <span
                        key={i}
                        className="size-[3px] rounded-full"
                        style={{
                          backgroundColor:
                            i < m.rain
                              ? active ? "rgba(237,229,216,0.9)" : color
                              : active ? "rgba(237,229,216,0.25)" : "rgba(34,46,44,0.15)",
                        }}
                      />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {month && season && (
          <div
            className="px-6 md:px-8 py-6 border-t border-[#213B2F]/8 grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-6 lg:gap-10"
            style={{ backgroundColor: `${season.color}0A` }}
          >
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-sans text-[10px] font-bold uppercase tracking-widest text-[#EDE5D8]"
                  style={{ backgroundColor: season.color }}
                >
                  {asText(seasonCopy?.label)}
                </span>
                <span className="font-sans text-xs text-[#222E2C]/45">
                  {asText(monthCopy?.label)}
                </span>
              </div>
              <h4
                className="text-2xl md:text-3xl tracking-tight leading-tight text-[#213B2F]"
                style={{ fontFamily: "var(--font-alpina)" }}
              >
                {asText(monthCopy?.headline)}
              </h4>
              <p className="font-sans text-sm md:text-base text-[#222E2C]/70 leading-relaxed">
                {asText(monthCopy?.body)}
              </p>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <p className="font-sans text-[10px] font-bold uppercase tracking-widest text-[#222E2C]/45">
                  {asText(w?.selector?.rainLabel)}
                </p>
                <RainMeter
                  level={month.rain}
                  color={season.color}
                  label={asText(scale[month.rain - 1])}
                />
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-white px-4 py-3.5 border border-[#213B2F]/10">
                <TbBackpack size={16} className="shrink-0 mt-0.5" style={{ color: season.color }} />
                <div className="flex flex-col gap-0.5">
                  <p className="font-sans text-[10px] font-bold uppercase tracking-widest text-[#222E2C]/45">
                    {asText(w?.selector?.packLabel)}
                  </p>
                  <p className="font-sans text-sm text-[#222E2C]/75 leading-relaxed">
                    {asText(monthCopy?.pack)}
                  </p>
                </div>
              </div>

              {asText(monthCopy?.highlight) && (
                <div className="flex items-start gap-2.5 rounded-xl px-4 py-3.5" style={{ backgroundColor: `${GOLD}20` }}>
                  <TbSparkles size={16} className="shrink-0 mt-0.5" style={{ color: "#A8783A" }} />
                  <div className="flex flex-col gap-0.5">
                    <p className="font-sans text-[10px] font-bold uppercase tracking-widest" style={{ color: "#A8783A" }}>
                      {asText(w?.selector?.highlightLabel)}
                    </p>
                    <p className="font-sans text-sm text-[#222E2C]/75 leading-relaxed">
                      {asText(monthCopy?.highlight)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function TipCard({ tip, labels }) {
  const isDo = asText(tip.tone) !== "dont";
  const accent = isDo ? FOREST : CLAY;
  const Icon = isDo ? TbCheck : TbX;
  return (
    <div className="bg-white rounded-2xl border border-[#213B2F]/10 px-5 py-5 md:px-6 md:py-6 flex flex-col gap-4 h-full">
      <div className="flex items-center gap-3">
        <span
          className="size-8 rounded-full flex items-center justify-center shrink-0"
          style={{ backgroundColor: accent }}
        >
          <Icon size={15} className="text-[#EDE5D8]" strokeWidth={3} />
        </span>
        <span
          className="font-sans text-[10px] font-bold uppercase tracking-widest"
          style={{ color: accent }}
        >
          {isDo ? labels.doLabel : labels.dontLabel}
        </span>
      </div>
      <h3 className="font-sans font-semibold text-base md:text-lg text-[#222E2C] leading-snug">
        {asText(tip.title)}
      </h3>
      <ul className="flex flex-col gap-2.5 list-none p-0 m-0">
        {asArray(tip.points).map((point, i) => (
          <li key={i} className="flex items-start gap-2.5">
            <span className="mt-[7px] size-1.5 rounded-full shrink-0" style={{ backgroundColor: accent }} />
            <span className="font-sans text-sm text-[#222E2C]/65 leading-relaxed">{point}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ChecklistGroup({ group, copy, checked, onToggle, labels }) {
  const Icon = group.icon;
  const items = asArray(copy.items);
  const done = items.reduce((n, _, i) => (checked.has(`${group.id}-${i}`) ? n + 1 : n), 0);
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;

  return (
    <div className="bg-white rounded-2xl border border-[#213B2F]/10 overflow-hidden flex flex-col">
      <div className="px-5 py-5 flex flex-col gap-3" style={{ backgroundColor: `${group.color}0D` }}>
        <div className="flex items-start gap-3">
          <span
            className="size-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: group.color }}
          >
            <Icon size={19} className="text-[#EDE5D8]" />
          </span>
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
            <h3 className="font-sans font-semibold text-base text-[#222E2C] leading-snug">
              {asText(copy.title)}
            </h3>
            <p className="font-sans text-xs text-[#222E2C]/50 leading-snug">{asText(copy.subtitle)}</p>
          </div>
          <span className="font-sans text-xs font-bold tabular-nums shrink-0" style={{ color: group.color }}>
            {done}/{items.length}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#213B2F]/10 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${pct}%`, backgroundColor: group.color }}
          />
        </div>
      </div>

      {/* Each group spans the full width and splits its own items into two
       * columns from sm: — categories stack, items don't. The right-hand rule
       * is dropped on the last left-column cell so an odd-length list doesn't
       * leave a divider hanging next to empty space. */}
      <ul className="grid grid-cols-1 sm:grid-cols-2 list-none p-0 m-0">
        {items.map((item, i) => {
          const id = `${group.id}-${i}`;
          const isChecked = checked.has(id);
          const Box = isChecked ? TbSquareCheck : TbSquare;
          const rule = i % 2 === 0 && i !== items.length - 1 ? "sm:border-r" : "";
          return (
            <li key={id} className={`border-t border-[#213B2F]/8 ${rule}`}>
              <button
                type="button"
                onClick={() => onToggle(id)}
                aria-pressed={isChecked}
                className="w-full flex items-center gap-3 px-5 py-3 text-left hover:bg-[#213B2F]/[0.04] transition-colors"
              >
                <Box
                  size={19}
                  className="shrink-0 transition-colors"
                  style={{ color: isChecked ? group.color : "rgba(34,46,44,0.25)" }}
                />
                <span
                  className={`font-sans text-sm leading-snug transition-colors ${
                    isChecked ? "text-[#222E2C]/40 line-through" : "text-[#222E2C]/80"
                  }`}
                >
                  {item}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {items.length === 0 && (
        <p className="px-5 py-4 font-sans text-sm text-[#222E2C]/40">{labels.empty}</p>
      )}
    </div>
  );
}

function ChecklistTopic({ t, checked, onToggle, onReset, totalItems }) {
  const tips = t("guide.checklist.tips");
  const groupsCopy = t("guide.checklist.groups");
  const tipLabels = {
    doLabel: asText(tips?.doLabel) || "Do",
    dontLabel: asText(tips?.dontLabel) || "Don't",
  };

  const doneCount = checked.size;
  const pct = totalItems ? Math.round((doneCount / totalItems) * 100) : 0;
  const family = t("guide.checklist.family");
  const greenSeason = t("guide.checklist.greenSeason");

  /* Every "do" first, then every "don't". The locale file keeps the five rules
   * in the order they appear in the printed checklist; grouping them here means
   * a new rule can be added at its natural place in the content without
   * breaking the two blocks the page reads as. */
  const tipItems = useMemo(() => {
    const items = asArray(tips?.items);
    const isDont = (tip) => asText(tip?.tone) === "dont";
    return [...items.filter((tip) => !isDont(tip)), ...items.filter(isDont)];
  }, [tips]);

  return (
    <div className="flex flex-col gap-16 md:gap-20">

      {/* 1 — Weather & seasons: what you pack depends on when you come. */}
      <WeatherSection t={t} />

      {/* 2 — Do's and don'ts */}
      <section id="tips" className={`flex flex-col gap-6 ${SCROLL_MT}`} data-guide-section="tips">
        <SectionHeading
          Icon={TbLuggage}
          kicker={asText(tips?.kicker)}
          title={asText(tips?.heading)}
          description={t("guide.checklist.description")}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {tipItems.map((tip, i) => (
            <TipCard key={i} tip={tip} labels={tipLabels} />
          ))}
        </div>

        <Callout
          tone="gold"
          Icon={TbShoe}
          badge={t("guide.checklist.proTip.badge")}
          title={t("guide.checklist.proTip.title")}
          body={t("guide.checklist.proTip.body")}
        />

      </section>

      {/* 3 — The lists */}
      <section id="lists" className={`flex flex-col gap-6 ${SCROLL_MT}`} data-guide-section="lists">
        <SectionHeading
          Icon={TbBackpack}
          kicker={t("guide.checklist.lists.kicker")}
          title={t("guide.checklist.lists.heading")}
          description={t("guide.checklist.lists.description")}
        />

        {/* Overall progress — the one piece of state worth seeing at a glance. */}
        <div className="rounded-2xl px-5 py-5 md:px-7 md:py-6 flex flex-col sm:flex-row sm:items-center gap-5" style={{ backgroundColor: FOREST }}>
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <span className="size-12 rounded-full bg-[#D8DDB8]/15 flex items-center justify-center shrink-0">
              <TbBackpack size={22} className="text-[#D8DDB8]" />
            </span>
            <div className="flex flex-col gap-2 flex-1 min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="font-sans text-2xl font-bold text-[#EDE5D8] tabular-nums">{doneCount}</span>
                <span className="font-sans text-sm text-[#D8DDB8]/60 tabular-nums">
                  {t("guide.checklist.lists.ofLabel")} {totalItems} {t("guide.checklist.lists.progressLabel")}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-black/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#D8DDB8] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
              {doneCount === totalItems && totalItems > 0 && (
                <p className="font-sans text-xs text-[#D8DDB8]/80">{t("guide.checklist.lists.allDone")}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onReset}
            disabled={doneCount === 0}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-4 py-2.5 font-sans text-sm font-semibold text-[#D8DDB8] transition-colors hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent shrink-0"
          >
            <TbRotateClockwise size={15} />
            {t("guide.checklist.lists.reset")}
          </button>
        </div>

        {/* Categories stack full-width; the two-column split happens inside each
         * one. Side-by-side categories made the reader hop between two unrelated
         * lists to work down the page. */}
        <div className="flex flex-col gap-3">
          {CHECKLIST_GROUPS.map((group) => (
            <ChecklistGroup
              key={group.id}
              group={group}
              copy={groupsCopy?.[group.id] ?? {}}
              checked={checked}
              onToggle={onToggle}
              labels={{ empty: "—" }}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <Callout
            tone="gold"
            Icon={TbSparkles}
            badge={t("guide.checklist.waterShoes.badge")}
            title={t("guide.checklist.waterShoes.title")}
            body={t("guide.checklist.waterShoes.body")}
          />
          <Callout
            tone="gold"
            Icon={TbCompass}
            badge={t("guide.checklist.daypack.badge")}
            title={t("guide.checklist.daypack.title")}
            body={t("guide.checklist.daypack.body")}
          />
        </div>
      </section>

      {/* 4 — Travelling with children */}
      <section id="family" className={`flex flex-col gap-6 ${SCROLL_MT}`} data-guide-section="family">
        <LayeredCard
          accent="#6B5A2E"
          Icon={TbMoodKid}
          image="/assets/guide/children.avif"
          imageAlt={asText(family?.heading)}
          kicker={asText(family?.kicker)}
          title={asText(family?.heading)}
          lead={asText(family?.lead)}
          blocks={asArray(family?.blocks)}
          footerLabel={asText(family?.footerLabel)}
          footer={asText(family?.footer)}
        />
      </section>

      {/* 5 — Packing for rain. Last on purpose: it is the one block that only
       * applies to half the year, so it closes the topic rather than
       * interrupting the rules everyone needs. */}
      <section id="rain" className={`flex flex-col gap-6 ${SCROLL_MT}`} data-guide-section="rain">
        <LayeredCard
          accent={FOREST}
          Icon={TbCloudRain}
          image="/assets/guide/rain.avif"
          imageAlt={asText(greenSeason?.heading)}
          kicker={asText(greenSeason?.kicker)}
          title={asText(greenSeason?.heading)}
          lead={asText(greenSeason?.lead)}
          blocks={asArray(greenSeason?.blocks)}
          footerLabel={asText(greenSeason?.footerLabel)}
          footer={asText(greenSeason?.footer)}
        />
      </section>
    </div>
  );
}

/* ── topic 02: explore ────────────────────────────────────────── */

function TidesPanel({ t }) {
  const tides = t("guide.explore.tides");
  return (
    <section id="tides" className={`flex flex-col gap-4 ${SCROLL_MT}`} data-guide-section="tides">
      <div className="rounded-3xl overflow-hidden" style={{ backgroundColor: FOREST }}>
        <div className="px-6 md:px-10 py-8 md:py-10 flex flex-col gap-7">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2.5 w-fit rounded-full px-3.5 py-1.5" style={{ backgroundColor: GOLD }}>
              <TbAlertTriangle size={14} className="text-[#222E2C]" />
              <span className="font-sans text-[11px] font-bold uppercase tracking-widest text-[#222E2C]">
                {asText(tides?.badge)}
              </span>
            </div>
            <h2
              className="text-3xl md:text-4xl text-[#EDE5D8] tracking-tight leading-tight"
              style={{ fontFamily: "var(--font-alpina)" }}
            >
              {asText(tides?.heading)}
            </h2>
            <p className="font-sans text-sm md:text-base text-[#D8DDB8]/75 leading-relaxed max-w-3xl">
              {asText(tides?.intro)}
            </p>
            <p className="font-sans text-sm text-[#D8DDB8]/55 leading-relaxed max-w-3xl">
              {asText(tides?.cycle)}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <p className="font-sans text-[10px] font-bold uppercase tracking-widest text-[#D8DDB8]/45">
              {asText(tides?.statesLabel)}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
              {asArray(tides?.states).map((state, i) => (
                <div key={i} className="rounded-2xl bg-white/[0.07] px-4 py-4 flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <span className="size-6 rounded-full bg-[#D8DDB8]/15 flex items-center justify-center shrink-0">
                      <TbWaveSine size={13} className="text-[#D8DDB8]" />
                    </span>
                    <span className="font-sans text-sm font-semibold text-[#EDE5D8]">
                      {asText(state.label)}
                    </span>
                  </div>
                  <p className="font-sans text-xs text-[#D8DDB8]/60 leading-relaxed">
                    {asText(state.body)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="rounded-2xl px-5 py-5 flex flex-col gap-2" style={{ backgroundColor: "rgba(216,221,184,0.12)" }}>
              <p className="font-sans text-[10px] font-bold uppercase tracking-widest text-[#D8DDB8]/70">
                {asText(tides?.recommendationLabel)}
              </p>
              <p className="font-sans text-sm text-[#EDE5D8]/90 leading-relaxed">
                {asText(tides?.recommendation)}
              </p>
            </div>
            <div className="rounded-2xl px-5 py-5 flex items-start gap-3" style={{ backgroundColor: "rgba(201,151,79,0.18)" }}>
              <TbAlertTriangle size={17} className="shrink-0 mt-0.5" style={{ color: GOLD }} />
              <p className="font-sans text-sm text-[#EDE5D8]/85 leading-relaxed">
                {asText(tides?.warning)}
              </p>
            </div>
          </div>

          <a
            href={TIDE_CHART_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-2 rounded-full px-5 py-3 font-sans text-sm font-semibold text-[#222E2C] transition-opacity hover:opacity-90"
            style={{ backgroundColor: GOLD }}
          >
            <TbWaveSine size={16} />
            {asText(tides?.cta)}
            <TbExternalLink size={14} className="opacity-70" />
          </a>
        </div>
      </div>
    </section>
  );
}

function PlaceGrid({ places, placeCopy, labels, accent }) {
  if (!places.length) return null;
  /* All-or-nothing per grid: as soon as one place in a row has a photograph the
   * others show the empty frame, so the row keeps one shape and the gap reads
   * as "a picture goes here" rather than as a broken card. */
  const withPhoto = places.some((p) => p.image);
  return (
    /* No `items-start`: the cards stretch so every card in a row ends at the
     * same baseline. PlaceCard is a flex column with an `mt-auto` footer, so the
     * extra height lands as whitespace above the buttons rather than stretching
     * the text. */
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
      {places.map((place) => (
        <PlaceCard
          key={place.id}
          place={place}
          copy={placeCopy(place.id)}
          labels={labels}
          accent={accent}
          withPhoto={withPhoto}
        />
      ))}
    </div>
  );
}

function CategorySection({ category, places, copy, labels, placeCopy, extra, subsections }) {
  const featured = places.filter((p) => p.featured);
  const rest = places.filter((p) => !p.featured);

  return (
    <section
      id={category.id}
      className={`flex flex-col gap-6 ${SCROLL_MT}`}
      data-guide-section={category.id}
    >
      <SectionHeading
        Icon={category.icon}
        accent={category.color}
        kicker={`${places.length} ${labels.placeCount}`}
        title={asText(copy?.heading)}
        description={asText(copy?.description)}
      />

      {subsections
        ? subsections.map((sub) => (
            <div key={sub.id} className="flex flex-col gap-4">
              {/* Subsection rule: a labelled divider rather than another heading,
               * so Ojochal / Uvita / breakfast read as parts of one answer to
               * "where do we eat" instead of three competing sections. */}
              <div className="flex flex-col gap-1.5 pt-1">
                <div className="flex items-center gap-3">
                  <span className="h-px w-6 shrink-0" style={{ backgroundColor: category.color }} />
                  <h3
                    className="font-sans text-sm font-bold uppercase tracking-widest"
                    style={{ color: category.color }}
                  >
                    {sub.label}
                  </h3>
                  <span className="font-sans text-xs tabular-nums text-[#222E2C]/35">
                    {sub.places.length}
                  </span>
                  <span className="flex-1 h-px bg-[#213B2F]/10" />
                </div>
                {sub.description && (
                  <p className="font-sans text-sm text-[#222E2C]/55 leading-relaxed max-w-2xl pl-9">
                    {sub.description}
                  </p>
                )}
              </div>
              <PlaceGrid
                places={sub.places}
                placeCopy={placeCopy}
                labels={labels}
                accent={category.color}
              />
            </div>
          ))
        : (
          <>
            {featured.length > 0 && (
              <div className="flex flex-col gap-3">
                {featured.map((place) => (
                  <FeaturedPlaceCard
                    key={place.id}
                    place={place}
                    copy={placeCopy(place.id)}
                    labels={labels}
                    accent={category.color}
                  />
                ))}
              </div>
            )}
            {rest.length > 0 && (
              <PlaceGrid
                places={rest}
                placeCopy={placeCopy}
                labels={labels}
                accent={category.color}
              />
            )}
          </>
        )}

      {extra}
    </section>
  );
}

function ExploreTopic({ t }) {
  /* Read a place's copy defensively: an id with no locale entry degrades to
   * "name + map button" rather than rendering the dot path as text. */
  const placeCopy = useCallback(
    (id) => {
      const node = t(`guide.places.${id}`);
      const ok = node && typeof node === "object" && !Array.isArray(node);
      return {
        blurb: ok ? asText(node.blurb) : "",
        tags: ok ? asArray(node.tags).filter((x) => typeof x === "string") : [],
        notes: ok ? asArray(node.notes).filter((x) => typeof x === "string") : [],
      };
    },
    [t]
  );

  const labels = useMemo(
    () => ({
      map: asText(t("guide.explore.mapCta")),
      mapShort: asText(t("guide.explore.mapCtaShort")),
      call: asText(t("guide.explore.callCta")),
      whatsapp: asText(t("guide.explore.whatsappCta")),
      website: asText(t("guide.explore.websiteCta")),
      localPick: asText(t("guide.explore.localPick")),
      goodToKnow: asText(t("guide.explore.goodToKnow")),
      placeCount: asText(t("guide.explore.placeCount")),
      tide: asText(t("guide.explore.tideCta")),
      driveShort: asText(t("guide.explore.driveShort")),
      driveAria: asText(t("guide.explore.driveAria")),
    }),
    [t]
  );

  const ma = t("guide.explore.manuelAntonio");

  return (
    <div className="flex flex-col gap-16 md:gap-20">
      <TidesPanel t={t} />

      {/* Says once, up front, what every drive-time pill below means — so the
       * numbers don't have to carry a disclaimer each. */}
      <p className="flex items-start gap-2.5 -mb-8 md:-mb-12 font-sans text-xs text-[#222E2C]/45 leading-relaxed max-w-2xl">
        <TbCar size={14} className="shrink-0 mt-0.5" />
        {t("guide.explore.approxNote")}
      </p>

      {GUIDE_CATEGORIES.map((category) => {
        const places = GUIDE_PLACES.filter((p) => p.category === category.id);
        if (!places.length) return null;
        /* Only Food is subdivided. Driven off the places' own `sub` field so an
         * empty subsection simply disappears instead of rendering a bare rule. */
        const subsections =
          category.id === "food"
            ? FOOD_SUBSECTIONS.map((id) => ({
                id,
                label: asText(t(`guide.explore.categories.food.subs.${id}.label`)),
                description: asText(t(`guide.explore.categories.food.subs.${id}.description`)),
                places: places.filter((p) => p.sub === id),
              })).filter((sub) => sub.places.length > 0)
            : null;
        return (
          <CategorySection
            key={category.id}
            category={category}
            places={places}
            subsections={subsections}
            copy={t(`guide.explore.categories.${category.id}`)}
            labels={labels}
            placeCopy={placeCopy}
            extra={
              category.id === "parks" ? (
                <Callout
                  tone="gold"
                  Icon={TbTicket}
                  badge={asText(ma?.badge)}
                  title={asText(ma?.title)}
                  body={asText(ma?.body)}
                >
                  <p className="mt-1 font-sans text-sm font-medium text-[#213B2F]">{asText(ma?.tip)}</p>
                </Callout>
              ) : null
            }
          />
        );
      })}

      {/* Closing safety reminder — deliberately the last thing on the topic. */}
      <Callout
        tone="clay"
        Icon={TbAlertTriangle}
        title={t("guide.explore.closing.title")}
        body={t("guide.explore.closing.body")}
      />
    </div>
  );
}

/* ── page ─────────────────────────────────────────────────────── */

const TOPICS = [
  { id: "checklist", icon: TbLuggage, image: "/assets/guide/packing.avif" },
  { id: "explore", icon: TbCompass, image: "/assets/guide/nature.avif" },
];

export default function GuidePage() {
  const { t } = useI18n();
  const [topic, setTopic] = useState("checklist");
  const [checked, setChecked] = useState(() => new Set());
  const [hydrated, setHydrated] = useState(false);
  const [activeSection, setActiveSection] = useState("");

  const totalItems = useMemo(() => {
    const groups = t("guide.checklist.groups");
    return CHECKLIST_GROUPS.reduce(
      (n, g) => n + asArray(groups?.[g.id]?.items).length,
      0
    );
  }, [t]);

  /* Prerendered page: never touch sessionStorage during render. */
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const ids = JSON.parse(saved);
        if (Array.isArray(ids)) setChecked(new Set(ids.filter((x) => typeof x === "string")));
      }
    } catch {
      /* private mode / corrupt payload — start empty */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...checked]));
    } catch {
      /* storage full or disabled — the checklist still works in memory */
    }
  }, [checked, hydrated]);

  const toggleItem = useCallback((id) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const resetChecklist = useCallback(() => setChecked(new Set()), []);

  /* Sections of the ACTIVE topic, in document order — these drive the sticky bar. */
  const sections = useMemo(() => {
    if (topic === "checklist") {
      return [
        /* Gold is the one accent on this page light enough to need dark text
         * on top of it; every other chip is bone-on-dark. */
        { id: "weather", label: asText(t("guide.checklist.nav.weather")), color: GOLD, onColor: "#222E2C" },
        { id: "tips", label: asText(t("guide.checklist.nav.tips")) },
        { id: "lists", label: asText(t("guide.checklist.nav.lists")) },
        { id: "family", label: asText(t("guide.checklist.nav.family")), color: "#6B5A2E" },
        { id: "rain", label: asText(t("guide.checklist.nav.rain")) },
      ];
    }
    return [
      { id: "tides", label: asText(t("guide.explore.tides.navLabel")) },
      ...GUIDE_CATEGORIES.map((c) => ({
        id: c.id,
        label: asText(t(`guide.explore.categories.${c.id}.label`)),
        color: c.color,
      })),
    ];
  }, [topic, t]);

  /* Active-chip tracking. Re-created whenever the topic changes, because the
   * previous topic's sections are no longer in the DOM. */
  const chipRowRef = useRef(null);
  useEffect(() => {
    const nodes = sections
      .map((s) => document.getElementById(s.id))
      .filter(Boolean);
    if (!nodes.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) setActiveSection(visible[0].target.id);
      },
      /* Top band only: a section counts as "current" once its heading reaches
       * the sticky bar, which is how a reader perceives it. */
      { rootMargin: "-12% 0px -70% 0px", threshold: 0 }
    );
    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [sections]);

  /* Keep the active chip in view on narrow screens.
   *
   * This drives the row's own `scrollLeft` rather than calling
   * `chip.scrollIntoView()`. The effect fires while the guest is scrolling the
   * page, and scrollIntoView — even with `block: "nearest"` — is allowed to move
   * the document too, which would mean the page yanking itself around under a
   * reader's thumb. Setting scrollLeft can only ever move this one row. */
  useEffect(() => {
    const row = chipRowRef.current;
    if (!activeSection || !row) return;
    if (row.scrollWidth <= row.clientWidth) return;
    const chip = row.querySelector(`[data-chip="${activeSection}"]`);
    if (!chip) return;
    const left = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [activeSection]);

  /*
   * Jump to a section — a button and `scrollIntoView`, deliberately NOT an
   * `<a href="#id">`.
   *
   * LenisProvider runs with `anchors: { offset: -96 }`, and Lenis catches every
   * same-page anchor click on `window` (it filters on HTMLAnchorElement, and it
   * does not check `defaultPrevented`). That lands the target 96px down the
   * viewport, which on this page is squarely behind the sticky section bar —
   * and Lenis ignores `scroll-margin-top`, so `scroll-mt-*` cannot correct it.
   * A button is invisible to that handler, and the browser's own
   * `scrollIntoView` does respect `scroll-mt-[11rem]`. Lenis adopts the
   * resulting native scroll (see its `onNativeScroll`), so smooth scrolling
   * elsewhere on the page is unaffected.
   */
  const jumpTo = useCallback((id) => {
    const el = document.getElementById(id);
    if (el?.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const switchTopic = (next) => {
    if (next === topic) return;
    setTopic(next);
    setActiveSection("");
    jumpTo("guide-topics");
  };

  return (
    <>
      <Navbar />
      <main className="pt-24 bg-[#EDE5D8]">

        {/* ── Header ── */}
        <div className="px-6 sm:px-8 md:px-16 pt-8 pb-8 flex flex-col gap-6">
          <Link
            href="/"
            className="flex items-center gap-1.5 w-fit text-sm font-sans font-medium text-[#213B2F]/50 hover:text-[#213B2F] transition-colors duration-200"
          >
            <TbArrowLeft size={16} />
            {t("common.back")}
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 w-fit border border-[#213B2F]/20 rounded-full px-4 py-2">
                <TbCompass size={15} className="text-[#213B2F]" />
                <span className="font-sans text-sm text-[#213B2F]">{t("guide.pill")}</span>
              </div>
              <h1
                className="text-4xl md:text-6xl text-[#213B2F] tracking-tight leading-[1.05]"
                style={{ fontFamily: "var(--font-alpina)" }}
              >
                {t("guide.title")}
              </h1>
            </div>
            <p className="font-sans text-base text-[#222E2C]/55 leading-relaxed max-w-xl">
              {t("guide.subtitle")}
            </p>
          </div>
        </div>

        {/* ── Two topics ── */}
        <div id="guide-topics" className="px-6 sm:px-8 md:px-16 pb-8 scroll-mt-28">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {TOPICS.map(({ id, icon: Icon, image }) => {
              const active = topic === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => switchTopic(id)}
                  aria-pressed={active}
                  className={`group text-left rounded-3xl overflow-hidden border transition-all duration-200 flex flex-col ${
                    active
                      ? "border-[#213B2F]/30 shadow-md"
                      : "border-[#213B2F]/10 hover:border-[#213B2F]/25"
                  }`}
                  style={{ backgroundColor: active ? FOREST : "#fff" }}
                >
                  <PhotoSlot
                    src={image}
                    alt=""
                    className="h-48 sm:h-60 lg:h-72 w-full shrink-0"
                  />
                  <div className="px-6 py-6 flex flex-col gap-3 flex-1">
                    <div className="flex items-center gap-3">
                      <span
                        className="size-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: active ? "rgba(216,221,184,0.18)" : FOREST }}
                      >
                        <Icon size={19} className="text-[#D8DDB8]" />
                      </span>
                      <span
                        className={`font-sans text-[10px] font-bold uppercase tracking-widest ${
                          active ? "text-[#D8DDB8]/60" : "text-[#213B2F]/45"
                        }`}
                      >
                        {t(`guide.topics.${id}.kicker`)}
                      </span>
                    </div>
                    <h2
                      className={`text-2xl md:text-3xl tracking-tight leading-tight ${
                        active ? "text-[#EDE5D8]" : "text-[#213B2F]"
                      }`}
                      style={{ fontFamily: "var(--font-alpina)" }}
                    >
                      {t(`guide.topics.${id}.title`)}
                    </h2>
                    <p
                      className={`font-sans text-sm leading-relaxed ${
                        active ? "text-[#D8DDB8]/70" : "text-[#222E2C]/55"
                      }`}
                    >
                      {t(`guide.topics.${id}.description`)}
                    </p>
                    <span className="flex-1" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Sticky section bar ──
         * top-[6.5rem] clears the fixed navbar at every breakpoint; z-30 keeps it
         * under the navbar (z-40) so the two never fight when the navbar
         * re-appears on scroll up. */}
        <div className="sticky top-[6.5rem] z-30 px-6 sm:px-8 md:px-16 pb-4">
          <div className="flex items-center gap-2 rounded-full bg-[#EDE5D8]/95 backdrop-blur-sm border border-[#213B2F]/12 shadow-sm px-2 py-2">
            {/* Topic toggle */}
            <div className="flex items-center gap-1 shrink-0 pr-2 border-r border-[#213B2F]/12">
              {TOPICS.map(({ id, icon: Icon }) => {
                const active = topic === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => switchTopic(id)}
                    aria-pressed={active}
                    title={asText(t(`guide.topics.${id}.label`))}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-2 font-sans text-[13px] font-semibold transition-colors ${
                      active
                        ? "bg-[#213B2F] text-[#D8DDB8]"
                        : "text-[#213B2F]/55 hover:text-[#213B2F] hover:bg-[#213B2F]/8"
                    }`}
                  >
                    <Icon size={15} className="shrink-0" />
                    <span className="hidden sm:inline whitespace-nowrap">
                      {t(`guide.topics.${id}.short`)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Section anchors — jump, never filter. */}
            <div
              ref={chipRowRef}
              className="flex items-center gap-1 overflow-x-auto no-scrollbar flex-1"
            >
              {sections.map((section) => {
                const active = activeSection === section.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => jumpTo(section.id)}
                    data-chip={section.id}
                    aria-current={active ? "true" : undefined}
                    className={`shrink-0 rounded-full px-3.5 py-2 font-sans text-[13px] font-medium whitespace-nowrap transition-colors ${
                      active ? "" : "text-[#213B2F]/60 hover:bg-[#213B2F]/8"
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: section.color || FOREST,
                            color: section.onColor || "#EDE5D8",
                          }
                        : undefined
                    }
                  >
                    {section.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Active topic ── */}
        <div className="px-6 sm:px-8 md:px-16 pt-6 pb-20 flex flex-col gap-16 md:gap-20">
          {topic === "checklist" ? (
            <ChecklistTopic
              t={t}
              checked={checked}
              onToggle={toggleItem}
              onReset={resetChecklist}
              totalItems={totalItems}
            />
          ) : (
            <ExploreTopic t={t} />
          )}

          {/* Concierge hand-off — the guide's one outbound action. */}
          <section className="rounded-3xl px-6 md:px-10 py-8 md:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6" style={{ backgroundColor: "#E0D4C4" }}>
            <div className="flex flex-col gap-2 max-w-xl">
              <h2
                className="text-2xl md:text-3xl text-[#213B2F] tracking-tight leading-tight"
                style={{ fontFamily: "var(--font-alpina)" }}
              >
                {t("guide.explore.help.title")}
              </h2>
              <p className="font-sans text-sm text-[#222E2C]/65 leading-relaxed">
                {t("guide.explore.help.body")}
              </p>
            </div>
            <a
              href={`https://wa.me/${WHATSAPP}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 font-sans font-semibold text-sm text-[#D8DDB8] transition-colors hover:opacity-90 shrink-0 w-fit"
              style={{ backgroundColor: FOREST }}
            >
              <TbBrandWhatsapp size={17} />
              {t("guide.explore.help.cta")}
            </a>
          </section>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => jumpTo("guide-topics")}
              className="inline-flex items-center gap-2 rounded-full border border-[#222E2C]/20 px-5 py-2.5 font-sans text-sm font-medium text-[#222E2C]/60 hover:text-[#222E2C] hover:border-[#222E2C]/45 transition-colors"
            >
              <TbArrowUp size={15} />
              {t("guide.backToTop")}
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
