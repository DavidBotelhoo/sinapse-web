"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { useCurrentUser } from "@/components/app/MeProvider";
import { ProfileCard, ProfileStatus } from "./ProfileCard";
import { ChangePasswordDialog } from "./ChangePasswordDialog";

/** Segurança: a linha da senha (pf-line) e o modal de trocar. */
export function SecurityCard() {
  const me = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [changed, setChanged] = useState(false);
  const t = useTranslations("profile");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });

  return (
    <ProfileCard titleId="pf-seguranca" title={t("securityTitle")}>
      <div className="flex items-center gap-[14px] py-1">
        <span aria-hidden className="grid place-items-center size-10 shrink-0 rounded-md bg-surface-2 text-ink-muted [&_svg]:size-5">
          <KeyRound strokeWidth={1.75} />
        </span>
        <div className="flex-1 min-w-0 flex flex-col">
          <b className="font-sans font-semibold text-[15px] leading-5 text-ink">{t("password")}</b>
          <span className="font-sans font-medium text-[13px] leading-[18px] text-ink-muted">
            {me.passwordChangedAt
              ? t("passwordChanged", { when: format.relativeTime(new Date(me.passwordChangedAt), now) })
              : t("passwordSinceSignUp")}
          </span>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)} className="shrink-0">
          {t("changePassword")}
        </Button>
      </div>
      {changed ? <ProfileStatus>{t("passwordChangedStatus")}</ProfileStatus> : null}
      <ChangePasswordDialog open={open} onClose={() => setOpen(false)} onChanged={() => setChanged(true)} />
    </ProfileCard>
  );
}
