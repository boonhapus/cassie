import type { BackgroundAction } from '../../core/plugin-loader';
import { browser } from 'wxt/browser';

type GetTabDetailsResponse = { url?: string; width: number; height: number };


const getTabDetails: BackgroundAction<any, GetTabDetailsResponse> = async (_, sender) => {
  const tab = sender.tab ?? (await browser.tabs.query({ active: true, currentWindow: true }))[0];
  return { url: tab.url, width: tab.width ?? 0, height: tab.height ?? 0 };
};


const captureVisibleTab: BackgroundAction = async (_, sender) => {
  if (!sender.tab?.windowId) {
    throw new Error('Could not determine the window to capture.');
  }
  return browser.tabs.captureVisibleTab(sender.tab.windowId, { format: 'png' });
};


export const actions: { [name: string]: BackgroundAction } = {
  getTabDetails,
  captureVisibleTab,
};
