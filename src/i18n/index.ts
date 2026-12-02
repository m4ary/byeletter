import type { Locale } from "./config";
import type { Shape } from "./format";
import * as account from "./messages/account";
import * as admin from "./messages/admin";
import * as app from "./messages/app";
import * as common from "./messages/common";
import * as legal from "./messages/legal";
import * as mailbox from "./messages/mailbox";
import * as settings from "./messages/settings";
import * as welcome from "./messages/welcome";

const en = {
  common: common.en,
  welcome: welcome.en,
  legal: legal.en,
  account: account.en,
  settings: settings.en,
  admin: admin.en,
  app: app.en,
  mailbox: mailbox.en,
};

export type Dictionary = typeof en;

const ar: Shape<Dictionary> = {
  common: common.ar,
  welcome: welcome.ar,
  legal: legal.ar,
  account: account.ar,
  settings: settings.ar,
  admin: admin.ar,
  app: app.ar,
  mailbox: mailbox.ar,
};

export const DICTIONARIES: Record<Locale, Shape<Dictionary>> = { en, ar };
export const ENGLISH = en;
