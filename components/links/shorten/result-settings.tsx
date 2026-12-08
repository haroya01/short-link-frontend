"use client";

import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { useTranslations } from "next-intl";
import { LinkBlockedCountriesSection, LinkDestinationsSection } from "@/components/links/destinations-section";
import { LinkPeriodSection } from "@/components/links/link-period-section";
import { LinkProtectionSection } from "@/components/links/link-protection-section";
import type { ResultSettingsProps } from "@/components/links/shorten/shorten-panel";
import { inert } from "@/lib/utils";
import type { DestinationClick } from "@/types";

type Key = "password" | "period" | "destinations" | "blocked";

const CHIP =
  "focus-ring rounded-sm underline decoration-1 underline-offset-[3px] transition-colors aria-expanded:text-slate-900 aria-expanded:decoration-slate-900 dark:aria-expanded:text-slate-100 dark:aria-expanded:decoration-slate-100";
const CHIP_OFF =
  "text-slate-500 decoration-slate-300 hover:text-slate-800 hover:decoration-slate-500 dark:text-slate-400 dark:decoration-slate-600 dark:hover:text-slate-200";
const CHIP_ON =
  "font-medium text-slate-900 decoration-slate-400 hover:decoration-slate-900 dark:text-slate-100 dark:decoration-slate-500 dark:hover:decoration-slate-100";
const PANEL_OPEN =
  "visible grid-rows-[1fr] opacity-100 [transition:grid-template-rows_280ms_var(--ease),opacity_280ms_var(--ease),visibility_0s]";
const PANEL_CLOSED =
  "invisible grid-rows-[0fr] opacity-0 [transition:grid-template-rows_280ms_var(--ease),opacity_280ms_var(--ease),visibility_0s_linear_280ms]";

const NO_CLICKS: DestinationClick[] = [];
const noop = () => {};

export function ResultSettings({ result, expiryRequested, open, onOpenChange }: ResultSettingsProps) {
  const t = useTranslations("result");
  const baseId = useId();
  const code = result.shortCode;
  const [locked, setLocked] = useState(Boolean(result.passwordProtected));
  const [timed, setTimed] = useState(expiryRequested);
  const [destinations, setDestinations] = useState(0);
  const [blocked, setBlocked] = useState(0);
  const [passwordLoaded, setPasswordLoaded] = useState(false);
  const passwordPanel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open !== "password" || !passwordLoaded) return;
    const frame = requestAnimationFrame(() =>
      passwordPanel.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus({ preventScroll: true }),
    );
    return () => cancelAnimationFrame(frame);
  }, [open, passwordLoaded]);

  const chips: { key: Key; label: string; on: boolean; count?: number }[] = [
    { key: "password", label: locked ? t("passwordProtected") : t("settings.password"), on: locked },
    { key: "period", label: timed ? t("settings.periodOn") : t("settings.period"), on: timed },
    { key: "destinations", label: t("settings.destinations"), on: destinations > 0, count: destinations },
    { key: "blocked", label: t("settings.blocked"), on: blocked > 0, count: blocked },
  ];
  const panel = (key: Key) => ({
    id: `${baseId}-${key}-panel`,
    labelledBy: `${baseId}-${key}`,
    open: open === key,
  });

  return (
    <div data-testid="result-settings">
      <div
        className="sweep-after mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px]"
        style={{ ["--after" as string]: "340ms" } as React.CSSProperties}
      >
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            id={`${baseId}-${chip.key}`}
            aria-expanded={open === chip.key}
            aria-controls={`${baseId}-${chip.key}-panel`}
            data-setting={chip.key}
            data-on={chip.on}
            onClick={() => onOpenChange(open === chip.key ? null : chip.key)}
            className={`${CHIP} ${chip.on ? CHIP_ON : CHIP_OFF}`}
          >
            {chip.label}
            {chip.count ? <span className="tabular-nums"> {chip.count}</span> : null}
          </button>
        ))}
      </div>

      <Panel {...panel("password")} panelRef={passwordPanel}>
        <LinkProtectionSection
          embedded
          shortCode={code}
          onProtectedChange={(next) => {
            setLocked(next);
            setPasswordLoaded(true);
          }}
        />
      </Panel>
      <Panel {...panel("period")}>
        <LinkPeriodSection
          embedded
          shortCode={code}
          onPeriodChange={(period) => setTimed(Boolean(period.opensAt || period.expiresAt))}
        />
      </Panel>
      <Panel {...panel("destinations")}>
        <LinkDestinationsSection
          embedded
          shortCode={code}
          destinationClicks={NO_CLICKS}
          onChanged={noop}
          onCountChange={setDestinations}
        />
      </Panel>
      <Panel {...panel("blocked")}>
        <LinkBlockedCountriesSection embedded shortCode={code} onCountChange={setBlocked} />
      </Panel>
    </div>
  );
}

function Panel({
  id,
  labelledBy,
  open,
  panelRef,
  children,
}: {
  id: string;
  labelledBy: string;
  open: boolean;
  panelRef?: RefObject<HTMLDivElement>;
  children: ReactNode;
}) {
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);

  return (
    <div
      id={id}
      ref={panelRef}
      role="region"
      aria-labelledby={labelledBy}
      {...inert(!open)}
      className={`grid motion-reduce:transition-none ${open ? PANEL_OPEN : PANEL_CLOSED}`}
    >
      <div className="overflow-hidden">
        <div className="pt-2.5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            {opened && children}
          </div>
        </div>
      </div>
    </div>
  );
}
